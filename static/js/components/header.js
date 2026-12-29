import { languages, state } from '../state.js';

export function renderHeader(container, onLanguageChange) {
  container.innerHTML = `
    <div class="mx-auto flex min-h-[72px] max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
      <a href="#top" class="flex items-center gap-3 text-gray-900 no-underline" aria-label="Tenglish Study Buddy home">
        <span class="grid h-10 w-10 place-items-center rounded-lg border border-gray-200 bg-white text-gray-900"><i data-lucide="audio-lines" class="h-5 w-5"></i></span>
        <span class="flex flex-col gap-1"><span class="text-sm font-bold leading-none">Tenglish <span class="font-medium text-gray-600">Study Buddy</span></span><span class="text-[10px] text-gray-500">Sarvam AI Hackathon <span class="mx-1 text-gray-300">·</span> Bulbul V4 Flash</span></span>
      </a>
      <div class="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-gray-200 bg-white p-1" role="group" aria-label="Response language">
        ${languages.map((language) => `
          <button type="button" data-language="${language.code}" aria-pressed="${state.language === language.code}"
            class="whitespace-nowrap rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${state.language === language.code ? 'border border-blue-200 bg-blue-50 text-blue-800' : 'border border-transparent text-gray-600 hover:bg-gray-50'}">
            ${language.label}${language.beta ? ' <span class="text-blue-700">Beta</span>' : ''}
          </button>
        `).join('')}
      </div>
    </div>`;

  container.querySelectorAll('[data-language]').forEach((button) => {
    button.addEventListener('click', () => onLanguageChange(button.dataset.language));
  });
  window.lucide?.createIcons();
}