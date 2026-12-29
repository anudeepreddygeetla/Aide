export const languages = [
  { code: 'te-IN', label: 'Telugu' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'ta-IN', label: 'Tamil' },
];

export const state = {
  language: 'te-IN',
  activeTab: 'text',
  beats: [],
  currentBeatIndex: -1,
  isPlaying: false,
  pace: 0.92,
  simplifiedAnalogy: null,
  explanation: null,
  currentInput: '',
  currentInputType: 'text',
  loading: false,
  error: '',
  playbackId: 0,
  activeAudio: null,
  activeAudioResolve: null,
  activeSpeechResolve: null,
  gapTimer: null,
  gapTimerResolve: null,
  voiceTimer: null,
  uploadedImageUrl: null,
};