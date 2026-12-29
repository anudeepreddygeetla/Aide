import json
import os
import re
from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
import requests
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
load_dotenv()
SARVAM_API_KEY = os.getenv("SARVAM_API_KEY")
SARVAM_CHAT_URL = "https://api.sarvam.ai/v2/chat/completions"
SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech"

app = FastAPI(title="Tenglish Study Buddy")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


class ExplainRequest(BaseModel):
    input_type: Literal["text", "voice", "image"] = "text"
    content: str
    language: Literal["te-IN", "hi-IN", "ta-IN"] = "te-IN"
    pace: float = Field(default=0.92, ge=0.5, le=2.0)


class SimplifyRequest(BaseModel):
    current_step_id: int
    current_step_text: str
    original_problem: str
    language: Literal["te-IN", "hi-IN", "ta-IN"] = "te-IN"
    pace: float = Field(default=0.92, ge=0.5, le=2.0)


class TTSRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2500)
    language: Literal["te-IN", "hi-IN", "ta-IN"] = "te-IN"
    pace: float = Field(default=0.92, ge=0.5, le=2.0)


def generate_tts_base64(text: str, language_code: str, pace: float) -> Optional[str]:
    if not SARVAM_API_KEY or not text.strip():
        print("Sarvam TTS failed: missing key or empty text")
        return None

    text = text.replace("*", "").replace("=", "").strip()

    try:
        response = requests.post(
            SARVAM_TTS_URL,
            headers={
                "api-subscription-key": SARVAM_API_KEY,
                "Content-Type": "application/json",
            },
            json={
                "text": text,
                "language_code": language_code,
                "model": "bulbul:v4-flash",
                "pace": pace,
                "output_audio_codec": "wav",
            },
            timeout=30,
        )
        print(f"Sarvam TTS status: {response.status_code}")
        response.raise_for_status()
        payload = response.json()
        audios = payload.get("audios", []) if isinstance(payload, dict) else []
        if isinstance(audios, list) and audios and isinstance(audios[0], str) and audios[0]:
            return audios[0]
        print("Sarvam TTS failed: response contained no audio")
        return None
    except (requests.RequestException, ValueError, TypeError, KeyError, IndexError) as error:
        print(f"Sarvam TTS failed: {type(error).__name__}")
        return None


def strip_markdown_fences(content: str) -> str:
    return re.sub(r"```(?:json)?", "", content, flags=re.IGNORECASE).strip()


def extract_chat_text(value: object) -> Optional[str]:
    if isinstance(value, str):
        return value.strip() or None
    if isinstance(value, list):
        text_blocks = [
            block["text"]
            for block in value
            if isinstance(block, dict)
            and block.get("type") in ("text", "output_text")
            and isinstance(block.get("text"), str)
            and block["text"].strip()
        ]
        return "\n".join(text_blocks).strip() or None
    return None


def parse_first_json_object(content: Optional[str], required_fields: tuple[str, str]) -> Optional[dict]:
    if not content:
        return None
    cleaned = strip_markdown_fences(content)
    if not cleaned:
        return None

    decoder = json.JSONDecoder()
    for index, character in enumerate(cleaned):
        if character != "{":
            continue
        try:
            _, object_length = decoder.raw_decode(cleaned[index:])
            result = json.loads(cleaned[index:index + object_length])
        except json.JSONDecodeError:
            continue
        if isinstance(result, dict):
            return result if all(field in result for field in required_fields) else None
    return None


def generate_chat_json(
    system_prompt: str,
    user_prompt: str,
    required_fields: tuple[str, str],
) -> dict:
    if not SARVAM_API_KEY:
        raise HTTPException(status_code=503, detail="SARVAM_API_KEY is not configured.")

    try:
        response = requests.post(
            SARVAM_CHAT_URL,
            headers={
                "api-subscription-key": SARVAM_API_KEY,
                "Content-Type": "application/json",
            },
            json={
                "model": "sarvam-105b",
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": 0.3,
                "max_tokens": 3072,
            },
            timeout=45,
        )
        print(f"Sarvam chat status: {response.status_code}")
        if not response.ok:
            print(
                f"Sarvam chat failed: url={SARVAM_CHAT_URL} "
                f"status={response.status_code} body={response.text}"
            )
            raise HTTPException(status_code=response.status_code, detail=response.text)
        data = response.json()
        print(f"Sarvam chat raw response: {repr(data)[:1200]}")
        choices = data.get("choices") if isinstance(data, dict) else None
        if not isinstance(choices, list) or not choices or not isinstance(choices[0], dict):
            raise HTTPException(status_code=502, detail="Sarvam returned an invalid chat response.")
        choice = choices[0]
        message = choice.get("message")
        if not isinstance(message, dict):
            raise HTTPException(status_code=502, detail="Sarvam returned an invalid chat response.")
        content = extract_chat_text(message.get("content"))
        result = parse_first_json_object(content, required_fields)
        if result is None:
            reasoning_content = extract_chat_text(message.get("reasoning_content"))
            result = parse_first_json_object(reasoning_content, required_fields)
        if result is None:
            raise HTTPException(
                status_code=502,
                detail="Sarvam returned no valid JSON response for the requested fields.",
            )
    except requests.RequestException as error:
        status = error.response.status_code if error.response is not None else 502
        body = error.response.text if error.response is not None else str(error)
        print(f"Sarvam chat failed: url={SARVAM_CHAT_URL} status={status} body={body}")
        raise HTTPException(status_code=status, detail=body) from error
    except HTTPException:
        raise
    except (ValueError, TypeError, KeyError, IndexError) as error:
        print(f"Sarvam chat response failed: {type(error).__name__}")
        raise HTTPException(status_code=502, detail="Sarvam returned an invalid chat response.") from error

    return result


def normalize_beats(raw_beats: object, language: str, pace: float) -> list[dict]:
    if not isinstance(raw_beats, list):
        return []

    beats = []
    for index, raw_beat in enumerate(raw_beats[:5], start=1):
        if not isinstance(raw_beat, dict) or not isinstance(raw_beat.get("text"), str):
            continue
        text = raw_beat["text"].replace("*", "").replace("=", "").strip()
        if not text:
            continue
        try:
            pause = int(raw_beat.get("pause_after_ms", 550))
        except (TypeError, ValueError):
            pause = 550
        beats.append({
            "step_id": index,
            "text": text,
            "pause_after_ms": max(450, min(700, pause)),
            "audio_base64": generate_tts_base64(text, language, pace),
        })
    return beats


def normalize_simplified_beats(raw_beats: object, language: str, pace: float) -> list[dict]:
    if not isinstance(raw_beats, list):
        return []
    normalized = []
    for raw_beat in raw_beats[:3]:
        if not isinstance(raw_beat, dict) or not isinstance(raw_beat.get("text"), str):
            continue
        text = raw_beat["text"].replace("*", "").replace("=", "").strip()
        if not text:
            continue
        try:
            pause = int(raw_beat.get("pause_after_ms", 550))
        except (TypeError, ValueError):
            pause = 550
        normalized.append({
            "text": text,
            "pause_after_ms": max(450, min(700, pause)),
            "audio_base64": generate_tts_base64(text, language, pace),
        })
    return normalized


@app.get("/")
def home() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.post("/explain")
def explain(request: ExplainRequest) -> dict:
    print(f"/explain input_type={request.input_type} language={request.language} content={request.content[:80]}")
    system_prompt = (
        "Explain only the exact user input; do not assume a topic. Output ONLY one valid JSON object, "
        "with no prose or Markdown fences, containing display_text and tts_beats. display_text must "
        "include the headings 'Bug / Trap', 'Why?', and 'Fix', tailored to the input. tts_beats must "
        "contain three to five short spoken chunks. Use the selected language "
        f"{request.language} in its native script for natural-language text, with English technical terms in Latin script. "
        "Each beat must have text and pause_after_ms from 450 to 700. Spoken text must not contain "
        "asterisk or equals symbols."
    )
    user_prompt = f"Input type: {request.input_type}\nUser content:\n{request.content}"
    generated = generate_chat_json(system_prompt, user_prompt, ("display_text", "tts_beats"))
    if "display_text" not in generated or "tts_beats" not in generated:
        raise HTTPException(status_code=502, detail="Sarvam explanation JSON is missing required fields.")
    display_text = generated.get("display_text")
    beats = normalize_beats(generated.get("tts_beats"), request.language, request.pace)
    if not isinstance(display_text, str) or not display_text.strip() or not 3 <= len(beats) <= 5:
        raise HTTPException(status_code=502, detail="Sarvam returned an incomplete explanation.")
    required_headings = ("Bug / Trap", "Why?", "Fix")
    if not all(heading in display_text for heading in required_headings):
        raise HTTPException(status_code=502, detail="Sarvam explanation is missing a required section.")

    return {
        "display_text": display_text,
        "tts_beats": beats,
        "topic": "STUDY NOTES",
        "original_problem": request.content,
    }


@app.post("/simplify_step")
def simplify_step(request: SimplifyRequest) -> dict:
    print(f"/simplify_step language={request.language} content={request.current_step_text[:80]}")
    system_prompt = (
        "Re-explain ONLY the provided current step; do not use or infer from another problem or step. "
        "Use a fresh everyday analogy. Output ONLY one valid JSON object, no prose or Markdown fences, "
        "with analogy_title and simplified_beats. Include two or three short beats with text and "
        f"pause_after_ms from 450 to 700. Use {request.language} in its native script for natural-language text, keep "
        "English technical terms in Latin script, and do not use asterisk or equals symbols in spoken text."
    )
    generated = generate_chat_json(
        system_prompt,
        request.current_step_text,
        ("analogy_title", "simplified_beats"),
    )
    beats = normalize_simplified_beats(
        generated.get("simplified_beats"),
        request.language,
        request.pace,
    )
    analogy_title = generated.get("analogy_title")
    if not isinstance(analogy_title, str) or not analogy_title.strip() or not 2 <= len(beats) <= 3:
        raise HTTPException(status_code=502, detail="Sarvam returned an incomplete simplification.")
    return {
        "analogy_title": analogy_title,
        "simplified_beats": beats,
    }


@app.post("/tts")
def tts(request: TTSRequest) -> dict:
    return {
        "audio_base64": generate_tts_base64(request.text, request.language, request.pace)
    }