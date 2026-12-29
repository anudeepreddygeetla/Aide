import { state } from './state.js';

let onChange = () => {};
let requestSimplify = async () => { throw new Error('Simplification is not available.'); };
let requestTts = async () => null;

export function configurePlayer(options) {
  onChange = options.onChange || onChange;
  requestSimplify = options.requestSimplify || requestSimplify;
  requestTts = options.requestTts || requestTts;
}

function notify() { onChange(); }

function clearGapTimer() {
  if (state.gapTimer !== null) window.clearTimeout(state.gapTimer);
  state.gapTimer = null;
  if (state.gapTimerResolve) {
    const resolve = state.gapTimerResolve;
    state.gapTimerResolve = null;
    resolve();
  }
}

function waitGap(milliseconds) {
  return new Promise((resolve) => {
    clearGapTimer();
    state.gapTimerResolve = resolve;
    state.gapTimer = window.setTimeout(() => {
      state.gapTimer = null;
      state.gapTimerResolve = null;
      resolve();
    }, milliseconds);
  });
}

function stopCurrentAudio() {
  if (state.activeAudio) {
    state.activeAudio.pause();
    state.activeAudio.currentTime = 0;
    state.activeAudio = null;
  }
  if (state.activeAudioResolve) {
    const resolve = state.activeAudioResolve;
    state.activeAudioResolve = null;
    resolve();
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  if (state.activeSpeechResolve) {
    const resolve = state.activeSpeechResolve;
    state.activeSpeechResolve = null;
    resolve();
  }
}

export function stopPlayback() {
  state.playbackId += 1;
  state.isPlaying = false;
  clearGapTimer();
  stopCurrentAudio();
  notify();
}

function playAudio(audioBase64) {
  return new Promise((resolve) => {
    const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
    audio.playbackRate = state.pace;
    state.activeAudio = audio;
    state.activeAudioResolve = resolve;
    const finish = () => {
      if (state.activeAudio === audio) {
        state.activeAudio = null;
        state.activeAudioResolve = null;
      }
      resolve();
    };
    audio.addEventListener('ended', finish, { once: true });
    audio.addEventListener('error', finish, { once: true });
    audio.play().catch(finish);
  });
}

function speak(text, language) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) { resolve(); return; }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.rate = state.pace;
    const finish = () => { state.activeSpeechResolve = null; resolve(); };
    state.activeSpeechResolve = finish;
    utterance.onend = finish;
    utterance.onerror = finish;
    window.speechSynthesis.speak(utterance);
  });
}

async function playSequence(beats, startIndex, playbackId, kind) {
  for (let index = startIndex; index < beats.length; index += 1) {
    if (playbackId !== state.playbackId) return;
    state.isPlaying = true;
    if (kind === 'main') state.currentBeatIndex = index;
    else state.simplifiedAnalogy.activeBeatIndex = index;
    notify();

    const beat = beats[index];
    let audioBase64 = beat.audio_base64;
    if (!audioBase64) {
      try {
        audioBase64 = await requestTts(beat.text, state.language, state.pace);
        if (audioBase64) beat.audio_base64 = audioBase64;
      } catch { audioBase64 = null; }
    }
    if (playbackId !== state.playbackId) return;
    if (audioBase64) await playAudio(audioBase64);
    else await speak(beat.text, state.language);
    if (playbackId !== state.playbackId) return;
    await waitGap(beat.pause_after_ms || 0);
    if (playbackId !== state.playbackId) return;
  }
  if (playbackId === state.playbackId) {
    state.isPlaying = false;
    notify();
  }
}

function beginMainPlayback(startIndex) {
  if (!state.beats.length) return;
  stopPlayback();
  state.simplifiedAnalogy = null;
  const playbackId = state.playbackId;
  state.isPlaying = true;
  playSequence(state.beats, startIndex, playbackId, 'main');
}

export function togglePlayback() {
  if (state.isPlaying) { stopPlayback(); return; }
  if (state.simplifiedAnalogy?.simplified_beats?.length) {
    const next = Math.max(0, state.simplifiedAnalogy.activeBeatIndex);
    stopPlayback();
    playSequence(state.simplifiedAnalogy.simplified_beats, next, state.playbackId, 'simplified');
    return;
  }
  const start = state.currentBeatIndex >= 0 && state.currentBeatIndex < state.beats.length - 1 ? state.currentBeatIndex : 0;
  beginMainPlayback(start);
}

export function restartPlayback() { beginMainPlayback(0); }

export async function handleInterrupt() {
  if (!state.explanation || !state.beats.length) return;
  const index = Math.max(0, state.currentBeatIndex);
  const beat = state.beats[index];
  stopPlayback();
  state.currentBeatIndex = index;
  state.simplifiedAnalogy = { currentStepId: beat.step_id, loading: true, activeBeatIndex: -1 };
  notify();
  try {
    const result = await requestSimplify({
      current_step_id: beat.step_id,
      current_step_text: beat.text,
      original_problem: state.currentInput,
      language: state.language,
      pace: state.pace,
    });
    state.simplifiedAnalogy = { ...result, currentStepId: beat.step_id, activeBeatIndex: -1 };
    notify();
    playSequence(state.simplifiedAnalogy.simplified_beats, 0, state.playbackId, 'simplified');
  } catch (error) {
    state.simplifiedAnalogy = { currentStepId: beat.step_id, activeBeatIndex: -1, error: error.message || 'Could not simplify this step. Try again.' };
    notify();
  }
}

export function resumeNextStep() {
  const nextIndex = state.currentBeatIndex + 1;
  state.simplifiedAnalogy = null;
  if (nextIndex < state.beats.length) beginMainPlayback(nextIndex);
  else {
    stopPlayback();
    state.currentBeatIndex = state.beats.length - 1;
    notify();
  }
}

export function setPace(pace) {
  state.pace = pace;
  if (state.activeAudio) state.activeAudio.playbackRate = pace;
}