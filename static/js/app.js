import { renderHeader } from './components/header.js';
import { renderInputPanel, setInputBusy } from './components/inputPanel.js';
import { renderOutput } from './components/outputPanel.js';
import { state } from './state.js';
import { configurePlayer, handleInterrupt, restartPlayback, resumeNextStep, setPace, stopPlayback, togglePlayback } from './player.js';

const outputPanel = document.querySelector('#output-panel');
const inputPanel = document.querySelector('#input-panel');

async function postJson(path, payload) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); }
  catch { throw new Error(text ? 'The server returned a non-JSON response.' : 'The server returned an empty response.'); }
  if (!response.ok) throw new Error(data.detail || data.error || `Request failed (${response.status}).`);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('The server response did not contain a JSON object.');
  return data;
}

function render() {
  renderOutput(outputPanel, {
    onRetry: () => requestExplain({ content: state.currentInput, inputType: state.currentInputType }),
    onTogglePlayback: togglePlayback,
    onRestart: restartPlayback,
    onInterrupt: handleInterrupt,
    onResumeNext: resumeNextStep,
    onPaceChange: setPace,
  });
}

function hasUsableBeats(beats, min, max) {
  return Array.isArray(beats) && beats.length >= min && beats.length <= max
    && beats.every((beat) => beat && typeof beat.text === 'string' && beat.text.trim());
}

async function requestExplain({ content, inputType = 'text' }) {
  stopPlayback();
  state.currentInput = content;
  state.currentInputType = inputType;
  state.loading = true;
  state.error = '';
  state.explanation = null;
  state.beats = [];
  state.currentBeatIndex = -1;
  state.simplifiedAnalogy = null;
  render();
  setInputBusy(inputPanel, true);
  try {
    const data = await postJson('/explain', { input_type: inputType, content, language: state.language, pace: state.pace });
    if (typeof data.display_text !== 'string' || !data.display_text.trim()) throw new Error('The response did not include display_text.');
    if (!hasUsableBeats(data.tts_beats, 3, 5)) throw new Error('The response did not include three to five usable spoken beats.');
    state.explanation = data;
    state.beats = data.tts_beats;
  } catch (error) {
    state.error = error.message || 'Could not load the explanation. Please try again.';
  } finally {
    state.loading = false;
    setInputBusy(inputPanel, false);
    render();
  }
}

async function requestSimplify(payload) {
  const data = await postJson('/simplify_step', payload);
  if (typeof data.analogy_title !== 'string' || !data.analogy_title.trim()) throw new Error('The response did not include an analogy title.');
  if (!hasUsableBeats(data.simplified_beats, 2, 3)) throw new Error('The response did not include two or three usable analogy beats.');
  return data;
}

async function requestTts(text, language, pace) {
  try {
    const data = await postJson('/tts', { text, language, pace });
    return typeof data.audio_base64 === 'string' && data.audio_base64.length ? data.audio_base64 : null;
  } catch { return null; }
}

configurePlayer({ onChange: render, requestSimplify, requestTts });
function changeLanguage(language) {
  state.language = language;
  renderHeader(document.querySelector('#app-header'), changeLanguage);
  if (state.currentInput) requestExplain({ content: state.currentInput, inputType: state.currentInputType });
}

renderHeader(document.querySelector('#app-header'), changeLanguage);
renderInputPanel(inputPanel, requestExplain);
render();