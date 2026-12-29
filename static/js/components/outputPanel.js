import { state } from '../state.js';

function renderInline(text) {
  const fragment = document.createDocumentFragment();
  const tokens = text.split(/(\*\*.*?\*\*|`[^`]+`)/g);
  tokens.forEach((token) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      const strong = document.createElement('strong');
      strong.className = 'font-semibold text-gray-900';
      strong.textContent = token.slice(2, -2);
      fragment.append(strong);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const code = document.createElement('code');
      code.className = 'rounded border border-gray-200 bg-gray-50 px-1 py-0.5 font-mono text-[11px] text-gray-800';
      code.textContent = token.slice(1, -1);
      fragment.append(code);
    } else fragment.append(document.createTextNode(token));
  });
  return fragment;
}

function renderMarkdown(markdown) {
  const content = document.createElement('div');
  content.className = 'space-y-2';
  const lines = markdown.split('\n');
  let codeLines = null;
  let codeLanguage = 'text';
  let paragraph = [];
  const flushParagraph = () => {
    if (!paragraph.length) return;
    const p = document.createElement('p');
    p.className = 'text-sm leading-6 text-gray-700';
    p.append(renderInline(paragraph.join(' ')));
    content.append(p);
    paragraph = [];
  };

  lines.forEach((line) => {
    if (line.startsWith('```')) {
      flushParagraph();
      if (!codeLines) {
        codeLines = [];
        codeLanguage = line.slice(3).trim() || 'text';
      } else {
        const block = document.createElement('div');
        block.className = 'overflow-hidden rounded-lg border border-gray-200 bg-gray-50';
        const label = document.createElement('div');
        label.className = 'border-b border-gray-200 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-gray-500';
        label.textContent = `${codeLanguage} · Fix`;
        const pre = document.createElement('pre');
        pre.className = 'overflow-x-auto p-3 font-mono text-xs leading-5 text-gray-900';
        pre.textContent = codeLines.join('\n');
        block.append(label, pre);
        content.append(block);
        codeLines = null;
      }
    } else if (codeLines) codeLines.push(line);
    else if (line.startsWith('## ')) {
      flushParagraph();
      const heading = document.createElement('h3');
      heading.className = 'mt-4 border-l-2 border-blue-600 pl-2 text-sm font-semibold text-gray-900';
      heading.textContent = line.slice(3);
      content.append(heading);
    } else if (line.trim()) paragraph.push(line.trim());
    else flushParagraph();
  });
  flushParagraph();
  return content;
}

function escapeHtml(text) {
  const span = document.createElement('span');
  span.textContent = text;
  return span.innerHTML;
}

function renderAnalogy(analogy) {
  if (analogy.loading) {
    return `<section class="analogy-enter rounded-lg border border-orange-200 bg-orange-50 p-3" role="status"><p class="text-xs font-semibold text-orange-900">Making that step simpler…</p></section>`;
  }
  if (analogy.error) {
    return `<section class="rounded-lg border border-orange-200 bg-orange-50 p-3" role="alert"><p class="text-xs text-orange-900">${escapeHtml(analogy.error)}</p></section>`;
  }
  return `<section class="analogy-enter rounded-lg border border-orange-200 bg-orange-50 p-3" aria-label="Simplified analogy">
    <div class="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-orange-900"><i data-lucide="lightbulb" class="h-3.5 w-3.5"></i>Simplified analogy<span class="ml-auto">Step ${analogy.currentStepId}</span></div>
    <h4 class="mt-2 text-sm font-semibold text-gray-900">${escapeHtml(analogy.analogy_title)}</h4>
    <div class="mt-2 space-y-1">${analogy.simplified_beats.map((beat, index) => `<div class="flex items-start gap-2 rounded-md px-2 py-1.5 ${index === analogy.activeBeatIndex && state.isPlaying ? 'bg-orange-100' : ''}"><span class="pt-0.5 font-mono text-[10px] text-orange-800">${String(index + 1).padStart(2, '0')}</span><p class="m-0 flex-1 text-xs leading-5 text-gray-800">${escapeHtml(beat.text)}</p>${index === analogy.activeBeatIndex && state.isPlaying ? '<span class="text-[9px] font-semibold text-orange-800">Playing</span>' : ''}</div>`).join('')}</div>
    <button id="resume-next" type="button" class="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100"><i data-lucide="check" class="h-4 w-4"></i>Clear! Resume Next Step<i data-lucide="arrow-right" class="ml-auto h-4 w-4"></i></button>
  </section>`;
}

function renderEmptyState() {
  return `<section class="flex min-h-[320px] flex-col justify-center rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
    <span class="mb-5 grid h-12 w-12 place-items-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700"><i data-lucide="lightbulb" class="h-6 w-6"></i></span>
    <p class="text-[11px] font-semibold uppercase tracking-[.1em] text-gray-500">02 · Your study space</p>
    <h2 class="mt-2 text-2xl font-semibold tracking-tight text-gray-900">Your next “aha!” starts here.</h2>
    <p class="mt-2 max-w-md text-sm leading-6 text-gray-600">Add a question or choose a quick test. Your explanation and spoken beats will appear here.</p>
    <div class="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-blue-700"><i data-lucide="arrow-left" class="h-4 w-4"></i>Choose a quick test</div>
  </section>`;
}

export function renderOutput(container, actions) {
  if (state.loading) {
    container.innerHTML = `<section class="rounded-xl border border-gray-200 bg-white p-6 sm:p-8" role="status" aria-live="polite"><div class="flex items-start gap-3"><i data-lucide="loader-circle" class="mt-0.5 h-5 w-5 animate-spin text-blue-700"></i><div><h2 class="font-semibold text-gray-900">Working through your question…</h2><p class="mt-1 text-sm text-gray-600">Preparing the explanation and spoken beats.</p></div></div></section>`;
    window.lucide?.createIcons();
    return;
  }
  if (state.error) {
    container.innerHTML = `<section class="rounded-xl border border-orange-200 bg-orange-50 p-5" role="alert"><div class="flex items-start gap-3"><i data-lucide="circle-alert" class="mt-0.5 h-5 w-5 flex-none text-orange-700"></i><div><h2 class="font-semibold text-orange-900">We couldn’t load a usable explanation.</h2><p class="mt-1 text-sm leading-5 text-orange-900/80">${escapeHtml(state.error)}</p><button id="retry-explain" type="button" class="mt-3 inline-flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"><i data-lucide="rotate-ccw" class="h-3.5 w-3.5"></i>Try again</button></div></div></section>`;
    container.querySelector('#retry-explain').addEventListener('click', actions.onRetry);
    window.lucide?.createIcons();
    return;
  }
  if (!state.explanation) {
    container.innerHTML = renderEmptyState();
    window.lucide?.createIcons();
    return;
  }

  const explanation = state.explanation;
  const rows = state.beats.map((beat, index) => {
    const active = index === state.currentBeatIndex;
    const row = `<article class="${active && state.isPlaying ? 'active-beat' : ''} flex items-start gap-3 rounded-lg border border-transparent px-3 py-2.5 ${active && !state.isPlaying ? 'border-orange-200 bg-orange-50' : ''}"><span class="grid h-7 w-7 flex-none place-items-center rounded-md border border-gray-200 bg-white font-mono text-[10px] text-gray-700">${String(beat.step_id ?? index + 1).padStart(2, '0')}</span><p class="m-0 flex-1 pt-0.5 text-sm leading-5 text-gray-800">${escapeHtml(beat.text)}</p><span class="min-w-[36px] pt-1 text-right text-[9px] font-semibold uppercase text-blue-700">${active && state.isPlaying ? 'Live' : ''}</span></article>`;
    const analogy = state.simplifiedAnalogy?.currentStepId === beat.step_id ? renderAnalogy(state.simplifiedAnalogy) : '';
    const gap = index < state.beats.length - 1 ? `<div class="flex items-center gap-2 py-1 pl-5 text-[10px] text-gray-500"><span class="h-px flex-1 bg-gray-200"></span><span>Ⅱ &nbsp;${beat.pause_after_ms ?? 550} ms pause</span><span class="h-px flex-1 bg-gray-200"></span></div>` : '';
    return `<div class="space-y-1.5">${row}${analogy}${gap}</div>`;
  }).join('');

  container.innerHTML = `<section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-5"><div class="flex flex-wrap items-center justify-between gap-2"><p class="text-[11px] font-semibold uppercase tracking-[.1em] text-gray-500">02 · The explanation</p><span class="rounded border border-gray-200 bg-gray-50 px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-gray-600">${escapeHtml(explanation.topic || 'Study notes')}</span></div><h2 class="mt-2 text-xl font-semibold tracking-tight text-gray-900">Let’s untangle this.</h2><div id="display-markdown" class="mt-3"></div></section>
  <section class="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white" aria-label="Spoken explanation"><div class="flex items-center justify-between border-b border-gray-200 px-4 py-3"><span class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-gray-600"><i data-lucide="audio-lines" class="h-4 w-4 text-blue-700"></i>Listen along</span><span class="text-[10px] text-gray-500">Text and audio, in step</span></div>
    <div class="flex flex-wrap items-center gap-2 border-b border-gray-100 px-4 py-3"><button id="play-toggle" type="button" class="inline-flex min-h-10 items-center gap-2 rounded-md bg-gray-900 px-3.5 text-xs font-semibold text-white hover:bg-black"><i data-lucide="${state.isPlaying ? 'pause' : 'play'}" class="h-4 w-4"></i>${state.isPlaying ? 'Pause' : 'Play'}</button><button id="restart-playback" type="button" class="inline-flex min-h-9 items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-800 hover:bg-blue-100"><i data-lucide="rotate-ccw" class="h-3.5 w-3.5"></i>Restart</button><label class="ml-auto flex min-w-[150px] flex-1 items-center gap-3 sm:max-w-[230px]"><span class="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Pace</span><input id="pace-slider" type="range" min="0.8" max="1.2" step="0.01" value="${state.pace}" class="w-full accent-blue-600" aria-label="Playback pace"><span id="pace-value" class="w-10 text-right font-mono text-[11px] text-gray-700">${state.pace.toFixed(2)}x</span></label></div>
    <div class="px-4 pt-3"><button id="interrupt-button" type="button" class="inline-flex min-h-12 w-full items-center gap-3 rounded-lg border border-orange-300 bg-orange-50 px-3.5 text-left text-orange-900 transition-colors hover:bg-orange-100"><span class="grid h-8 w-8 flex-none place-items-center rounded-md border border-orange-200 bg-white"><i data-lucide="message-circle-warning" class="h-4 w-4"></i></span><span class="flex flex-col"><strong class="text-sm">Wait, Pause &amp; Simplify</strong><small class="text-[11px] text-orange-900/75">Interrupt the current beat at any time</small></span><i data-lucide="arrow-right" class="ml-auto h-4 w-4"></i></button></div>
    <div class="flex items-center justify-between px-4 pb-2 pt-4"><h3 class="text-[11px] font-semibold uppercase tracking-[.1em] text-gray-600">Spoken beats</h3><span class="text-[10px] text-gray-500">${String(state.beats.length).padStart(2, '0')} steps</span></div><div class="space-y-1 px-3 pb-2">${rows}</div></section>`;

  container.querySelector('#display-markdown').append(renderMarkdown(explanation.display_text));
  container.querySelector('#play-toggle').addEventListener('click', actions.onTogglePlayback);
  container.querySelector('#restart-playback').addEventListener('click', actions.onRestart);
  container.querySelector('#interrupt-button').addEventListener('click', actions.onInterrupt);
  container.querySelector('#resume-next')?.addEventListener('click', actions.onResumeNext);
  container.querySelector('#pace-slider').addEventListener('input', (event) => {
    const pace = Number(event.target.value);
    container.querySelector('#pace-value').textContent = `${pace.toFixed(2)}x`;
    actions.onPaceChange(pace);
  });
  window.lucide?.createIcons();
}