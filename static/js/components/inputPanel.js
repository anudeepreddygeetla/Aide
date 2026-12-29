import { state } from '../state.js';

const demoQuestions = {
  sql: 'SELECT * FROM table WHERE name = NULL',
  array: 'Why does reading an array at its length cause an index out of bounds error?',
  discount: 'A shirt costs 1000 rupees. It gets 20 percent off, then another 10 percent off. Is that 30 percent off?',
};

const tabs = [
  { id: 'text', label: 'Text / Code', icon: 'braces' },
  { id: 'voice', label: 'Voice Note', icon: 'mic' },
  { id: 'photo', label: 'Photo / OCR', icon: 'camera' },
];

export function setInputBusy(container, busy) {
  const button = container.querySelector('#explain-button');
  if (!button) return;
  button.disabled = busy;
  button.innerHTML = busy
    ? '<i data-lucide="loader-circle" class="h-4 w-4 animate-spin"></i><span>Thinking it through…</span>'
    : '<i data-lucide="arrow-right" class="h-4 w-4"></i><span>Explain Step-by-Step</span>';
  window.lucide?.createIcons();
}

export function renderInputPanel(container, onExplain) {
  container.innerHTML = `
    <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-5" aria-labelledby="input-heading">
      <div class="mb-4 flex items-start justify-between gap-3">
        <div><p class="text-[11px] font-semibold uppercase tracking-[.1em] text-gray-500">01 · Your question</p><h2 id="input-heading" class="mt-1.5 text-lg font-semibold text-gray-900">What are we figuring out?</h2></div>
        <span class="inline-flex items-center gap-1.5 pt-1 text-[11px] font-medium text-gray-500"><i data-lucide="circle-check" class="h-3.5 w-3.5 text-blue-700"></i>Ready</span>
      </div>
      <div class="mb-3 grid grid-cols-3 gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1" role="tablist" aria-label="Question input type">
        ${tabs.map((tab) => `<button type="button" role="tab" data-tab="${tab.id}" aria-selected="${state.activeTab === tab.id}" class="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-1 text-[10px] font-medium transition-colors sm:gap-2 sm:px-2 sm:text-xs ${state.activeTab === tab.id ? 'border border-blue-200 bg-blue-50 text-blue-800' : 'border border-transparent text-gray-600 hover:bg-white'}"><i data-lucide="${tab.icon}" class="h-3.5 w-3.5"></i><span>${tab.label}</span></button>`).join('')}
      </div>
      <div data-pane="text" class="${state.activeTab === 'text' ? '' : 'hidden'}">
        <div class="overflow-hidden rounded-lg border border-gray-200">
          <div class="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-3 py-2 text-[11px] text-gray-600"><span class="inline-flex items-center gap-2 font-medium"><i data-lucide="file-code-2" class="h-3.5 w-3.5 text-blue-700"></i>question.sql</span><span>Text · Code</span></div>
          <textarea id="question-input" class="min-h-32 w-full resize-y border-0 bg-white p-3 font-mono text-xs leading-6 text-gray-900 placeholder:text-gray-400" aria-label="Question or code" spellcheck="false" placeholder="Paste a question, code snippet, or formula…">${demoQuestions.sql}</textarea>
          <div class="flex justify-between border-t border-gray-200 px-3 py-2 text-[10px] text-gray-500"><span><kbd class="rounded border border-gray-300 px-1 py-0.5">Ctrl</kbd> + <kbd class="rounded border border-gray-300 px-1 py-0.5">Enter</kbd> to explain</span><span id="char-count">${demoQuestions.sql.length} chars</span></div>
        </div>
      </div>
      <div data-pane="voice" class="${state.activeTab === 'voice' ? '' : 'hidden'}">
        <div class="flex min-h-[214px] flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-4">
          <button id="mic-button" type="button" aria-label="Start voice note" class="mb-3 grid h-14 w-14 place-items-center rounded-full border border-blue-200 bg-blue-50 text-blue-800 transition-colors hover:bg-blue-100"><i data-lucide="mic" class="h-6 w-6"></i></button>
          <p id="mic-status" class="text-sm font-medium text-gray-800">Tap to ask in your own words</p>
          <span class="mt-2 inline-flex items-center gap-1.5 rounded border border-gray-200 bg-white px-2 py-1 text-[10px] font-medium text-gray-600"><i data-lucide="audio-lines" class="h-3 w-3 text-blue-700"></i>Saaras STT · Voice note</span>
          <p id="transcript" class="mt-3 hidden w-full border-l-2 border-blue-600 bg-blue-50 px-3 py-2 text-xs leading-5 text-gray-700"></p>
        </div>
      </div>
      <div data-pane="photo" class="${state.activeTab === 'photo' ? '' : 'hidden'}">
        <label id="upload-box" for="photo-input" class="relative flex min-h-[214px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-5 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40">
          <input id="photo-input" type="file" accept="image/*" class="sr-only">
          <span id="upload-visual" class="mb-2 grid h-10 w-10 place-items-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700"><i data-lucide="upload-cloud" class="h-5 w-5"></i></span>
          <strong id="upload-title" class="text-xs font-semibold text-gray-800">Drop a question here</strong><span id="upload-subtitle" class="mt-1 text-[11px] text-gray-600">or <span class="font-medium text-blue-700 underline underline-offset-2">browse files</span></span>
          <span class="mt-3 text-[10px] text-gray-500">PNG, JPG, WEBP · Up to 10 MB</span>
          <span class="absolute bottom-2.5 right-3 inline-flex items-center gap-1.5 text-[9px] font-medium uppercase tracking-wide text-gray-500"><i data-lucide="scan-text" class="h-3 w-3 text-blue-700"></i>Sarvam Vision OCR</span>
        </label>
      </div>
      <button id="explain-button" type="button" class="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-wait disabled:opacity-60"><i data-lucide="arrow-right" class="h-4 w-4"></i><span>Explain Step-by-Step</span></button>
      <div class="mt-5">
        <div class="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[.1em] text-gray-500"><span>Quick tests</span><span>Try a demo</span></div>
        <div class="space-y-1.5">
          <button type="button" data-demo="sql" class="quick-demo flex min-h-12 w-full items-center gap-3 rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/50"><span class="grid h-8 w-8 flex-none place-items-center rounded-md border border-blue-200 bg-blue-50 text-blue-700"><i data-lucide="database" class="h-4 w-4"></i></span><span class="min-w-0 flex-1"><small class="block text-[10px] text-gray-500">Databases</small><strong class="block truncate text-xs font-medium text-gray-800">SQL: WHERE name = NULL</strong></span><i data-lucide="arrow-up-right" class="h-4 w-4 text-gray-400"></i></button>
          <button type="button" data-demo="array" class="quick-demo flex min-h-12 w-full items-center gap-3 rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/50"><span class="grid h-8 w-8 flex-none place-items-center rounded-md border border-blue-200 bg-blue-50 text-blue-700"><i data-lucide="brackets" class="h-4 w-4"></i></span><span class="min-w-0 flex-1"><small class="block text-[10px] text-gray-500">Data structures</small><strong class="block truncate text-xs font-medium text-gray-800">DSA: Array index out of bounds</strong></span><i data-lucide="arrow-up-right" class="h-4 w-4 text-gray-400"></i></button>
          <button type="button" data-demo="discount" class="quick-demo flex min-h-12 w-full items-center gap-3 rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/50"><span class="grid h-8 w-8 flex-none place-items-center rounded-md border border-blue-200 bg-blue-50 text-blue-700"><i data-lucide="percent" class="h-4 w-4"></i></span><span class="min-w-0 flex-1"><small class="block text-[10px] text-gray-500">Quantitative aptitude</small><strong class="block truncate text-xs font-medium text-gray-800">Aptitude: Percentage discount trap</strong></span><i data-lucide="arrow-up-right" class="h-4 w-4 text-gray-400"></i></button>
        </div>
      </div>
      <p class="mt-3 text-center text-[10px] text-gray-500"><i data-lucide="lock-keyhole" class="mr-1 inline h-3 w-3 align-[-2px]"></i>Your question stays in this session</p>
    </section>`;

  const switchTab = (tabName) => {
    state.activeTab = tabName;
    container.querySelectorAll('[data-tab]').forEach((tab) => {
      const active = tab.dataset.tab === tabName;
      tab.classList.toggle('border-blue-200', active);
      tab.classList.toggle('bg-blue-50', active);
      tab.classList.toggle('text-blue-800', active);
      tab.classList.toggle('text-gray-600', !active);
      tab.setAttribute('aria-selected', String(active));
    });
    container.querySelectorAll('[data-pane]').forEach((pane) => pane.classList.toggle('hidden', pane.dataset.pane !== tabName));
  };

  function submitCurrent() {
    let content = '';
    if (state.activeTab === 'text') content = container.querySelector('#question-input').value.trim();
    if (state.activeTab === 'voice') content = container.querySelector('#transcript').textContent.trim();
    if (state.activeTab === 'photo') content = container.querySelector('#photo-input').files[0]?.name || '';
    if (content) onExplain({ content, inputType: state.activeTab });
  }

  container.querySelectorAll('[data-tab]').forEach((tab) => tab.addEventListener('click', () => switchTab(tab.dataset.tab)));
  container.querySelector('#question-input').addEventListener('input', (event) => {
    container.querySelector('#char-count').textContent = `${event.target.value.length} chars`;
  });
  container.querySelector('#question-input').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submitCurrent();
  });
  container.querySelector('#explain-button').addEventListener('click', submitCurrent);
  container.querySelectorAll('[data-demo]').forEach((button) => button.addEventListener('click', () => {
    const textArea = container.querySelector('#question-input');
    textArea.value = demoQuestions[button.dataset.demo];
    container.querySelector('#char-count').textContent = `${textArea.value.length} chars`;
    switchTab('text');
    onExplain({ content: textArea.value, inputType: 'text' });
  }));

  const micButton = container.querySelector('#mic-button');
  micButton.addEventListener('click', () => {
    if (state.voiceTimer) window.clearTimeout(state.voiceTimer);
    micButton.disabled = true;
    container.querySelector('#mic-status').textContent = 'Listening to your question…';
    container.querySelector('#transcript').classList.add('hidden');
    state.voiceTimer = window.setTimeout(() => {
      const transcript = container.querySelector('#transcript');
      transcript.textContent = 'Why does comparing a name to null not return the missing rows?';
      transcript.classList.remove('hidden');
      container.querySelector('#mic-status').textContent = 'Voice note ready to explain';
      micButton.disabled = false;
      state.voiceTimer = null;
    }, 1400);
  });

  const uploadBox = container.querySelector('#upload-box');
  const fileInput = container.querySelector('#photo-input');
  const previewFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    if (state.uploadedImageUrl) URL.revokeObjectURL(state.uploadedImageUrl);
    state.uploadedImageUrl = URL.createObjectURL(file);
    const preview = document.createElement('img');
    preview.src = state.uploadedImageUrl;
    preview.alt = 'Uploaded study material preview';
    preview.className = 'mb-2 max-h-24 max-w-[85%] rounded border border-gray-200 object-contain';
    container.querySelector('#upload-visual').replaceChildren(preview);
    container.querySelector('#upload-title').textContent = file.name;
    container.querySelector('#upload-subtitle').textContent = 'Image ready for OCR preview';
  };
  fileInput.addEventListener('change', () => previewFile(fileInput.files[0]));
  ['dragenter', 'dragover'].forEach((eventName) => uploadBox.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadBox.classList.add('border-blue-400', 'bg-blue-50');
  }));
  ['dragleave', 'drop'].forEach((eventName) => uploadBox.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadBox.classList.remove('border-blue-400', 'bg-blue-50');
  }));
  uploadBox.addEventListener('drop', (event) => previewFile(event.dataTransfer.files[0]));

  window.lucide?.createIcons();
}