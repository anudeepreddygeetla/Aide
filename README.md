# VidyaVoice
> A voice-first, code-switched AI tutor built for tier-2/3 B.Tech and degree college students in India — explaining broken **DSA**, **SQL**, **System Design**, and **Aptitude & Reasoning** like a senior friend, not a news anchor.

Built for the **Sarvam AI Year-End Hackathon (Dec 25–30, 2026)**.

---

## Problem Statement
Students in tier-2/3 engineering and degree colleges have endless English tutorials, yet still get stuck on real debugging and aptitude doubts. Generic chatbots reply with long walls of English text or stiff, formal textbook translations.

**Our solution:** A multimodal study buddy where students send a **voice note**, **text**, or **photo** (laptop screen / notebook doubt) and get:
1. **`display_text`**: Clean, syntax-highlighted code fix or step-by-step aptitude breakdown.
2. **`tts_beats`**: Short, natural code-switched spoken chunks with deliberate silence gaps (`pause_after_ms`) so the voice never rushes or bores the learner.
3. **UI Language Toggle**: Generates only the selected language per turn — starting with **Telugu + English (Tenglish)**, with **Hindi + English** and **English** toggles (and **Tamil** as a stretch goal).

---

## Sarvam AI Stack
| Layer | Sarvam Product | Role |
|---|---|---|
| **Voice Input (STT)** | Saaras / Dictate | Transcribes spoken student doubts (code-switched) |
| **Photo / OCR** | Sarvam Vision / Document AI | Extracts broken code or aptitude questions from photos |
| **Reasoning & JSON** | Sarvam 105B (Token Factory) | Outputs strict `display_text` + dual-script `tts_beats` JSON |
| **Voice Output (TTS)** | Bulbul V4 Flash (`te-IN`, etc.) | Synthesizes natural code-switched beats with silence-gap pacing |

---

## Project Structure
```text
tenglish-study-buddy/
├── README.md
├── .env.example
├── .gitignore
├── prompts/
│   └── tutor_beats_system.txt   # Dual-script Tenglish + tts_beats system prompt
├── backend/
│   └── main.py                  # Multimodal input -> JSON -> Sarvam Bulbul TTS
└── frontend/
    └── ...                      # Java Script
