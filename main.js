import './style.css';
import { languageFor, localizePage, translate } from './language.js';

let language = languageFor(new URLSearchParams(location.search).get('lang'));
const t = text => translate(language, text);
localizePage(language, document);
import { configured, generateHandoff } from './inference.js';
import { formatChatHandoff, formatHandoff, instructionChanges, koreanSample, koreanSampleItems, sample, sampleItems, uncoveredLines } from './handoff.js';

const find = id => document.getElementById(id);
const note = find('note');
const cloud = find('cloud');
const generate = find('generate');
const manual = find('manual');
const clear = find('clear');
const status = find('status');
const languagePicker = find('language');
let statusMessage = '';
let draftLabel = '';
let draftRoute = '';
languagePicker.value = language;

let deviceSupport = '';

function showDeviceSupport() {
  const hint = find('device-support');
  hint.hidden = !deviceSupport;
  hint.textContent = t(deviceSupport);
}

async function checkDeviceSupport() {
  if (!configured) return;
  const model = globalThis.LanguageModel;
  try {
    const availability = await model?.availability();
    deviceSupport = {
      available: 'Device model is ready.',
      downloadable: 'The device model can be downloaded when you create a draft.',
      downloading: 'The device model is downloading.',
      unavailable: 'Device AI is unavailable here. Use cloud fallback or start manually.'
    }[availability] ?? 'Device AI is unavailable here. Use cloud fallback or start manually.';
  } catch {
    deviceSupport = 'Device AI support could not be checked.';
  }
  showDeviceSupport();
}

function setStatus(message) {
  statusMessage = message;
  status.textContent = t(message);
}

const copy = find('copy');
const copyFull = find('copy-full');
const copyStatus = find('copy-status');
const list = find('items');
const outputState = find('output-state');
const reviewProgress = find('review-progress');
const coverage = find('coverage');
let items = [];
let reviewed = [];
let reviewing = false;
let changedItems = [];
const skipped = new Set();

function renderChanges(changes) {
  find('instruction-changes').hidden = !changes.length;
  find('change-list').replaceChildren(...changes.map(({ current, previous }) => {
    const group = document.createElement('div');
    group.className = 'instruction-change';
    const latest = document.createElement('p');
    latest.className = 'current-instruction';
    latest.textContent = t('Current') + ' · ' + current.owner + ' · ' + current.deadline;
    const currentQuote = document.createElement('blockquote');
    currentQuote.textContent = current.source;
    const history = document.createElement('details');
    const summary = document.createElement('summary');
    const last = previous.at(-1);
    summary.textContent = t('Replaced') + ' · ' + last.owner + ' · ' + last.deadline;
    history.append(summary, ...previous.map(entry => {
      const quote = document.createElement('blockquote');
      quote.textContent = entry.source;
      return quote;
    }));
    group.append(latest, currentQuote, history);
    return group;
  }));
}

function updateProgress() {
  const changeCount = changedItems.filter(Boolean).length;
  const reviewedCount = reviewed.filter((value, index) => value && changedItems[index]).length;
  const pendingChanges = changeCount - reviewedCount;
  find('review-meter').hidden = !changeCount;
  find('review-bar').max = changeCount || 1;
  find('review-bar').value = reviewedCount;
  find('char-count').textContent = note.value.length.toLocaleString('en-US') + ' / 4,000';
  find('privacy').textContent = cloud.checked ? t('Cloud fallback allowed') : t('Device only by default');
  const uncovered = reviewing ? uncoveredLines(note.value, items).filter(line => !skipped.has(line)) : [];
  reviewProgress.textContent = language === 'ko'
    ? '바뀐 지시 ' + changeCount + '개 중 ' + reviewedCount + '개 확인'
    : reviewedCount + ' of ' + changeCount + ' changed items confirmed';
  copy.disabled = !items.length || pendingChanges > 0 || uncovered.length > 0;
  copyFull.disabled = copy.disabled;
  copyFull.hidden = !items.length;
  find('review-link').hidden = !items.length;
  const blockers = [];
  if (pendingChanges) blockers.push(t('confirm changed instructions'));
  if (uncovered.length) blockers.push(t('resolve unchecked excerpts'));
  copyStatus.textContent = !items.length ? '' : blockers.length
    ? (language === 'ko' ? '복사 전 확인: ' + blockers.join(' · ') : 'Before copying: ' + blockers.join(' and ') + '.')
    : t('Check the draft, then copy it to your team chat.');
  coverage.hidden = !uncovered.length;
  find('resolve-link').hidden = !uncovered.length;
  find('coverage-summary').textContent = language === 'ko' ? '빠진 내용 확인 ' + uncovered.length + '개' : uncovered.length === 1 ? '1 excerpt to double-check' : uncovered.length + ' excerpts to double-check';
  find('coverage-lines').replaceChildren(...uncovered.map(line => {
    const entry = document.createElement('li');
    const quote = document.createElement('p');
    quote.textContent = line;
    const add = document.createElement('button');
    add.className = 'secondary';
    add.type = 'button';
    add.textContent = t('Add to handoff');
    add.setAttribute('aria-label', t('Add to handoff') + ': ' + line);
    add.addEventListener('click', () => {
      render([...items, { kind: 'Next action', action: line, source: line }], draftLabel, reviewed);
      find('handoff-item-' + (items.length - 1)).querySelector('summary').focus();
    });
    const skip = document.createElement('button');
    skip.className = 'secondary';
    skip.type = 'button';
    skip.textContent = t('No handoff needed');
    skip.setAttribute('aria-label', t('No handoff needed') + ': ' + line);
    skip.addEventListener('click', () => {
      skipped.add(line);
      updateProgress();
      (coverage.hidden ? (items.length ? copy.disabled ? list.querySelector('summary') : copy : manual) : find('coverage-summary')).focus();
    });
    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.append(add, skip);
    entry.append(quote, actions);
    return entry;
  }));
}

function render(result, label, previousReviews = []) {
  items = [...result];
  reviewed = result.map((_, index) => previousReviews[index] ?? false);
  draftLabel = label;
  outputState.textContent = [draftRoute && t(draftRoute), t(label)].filter(Boolean).join(' · ');
  copyStatus.textContent = '';
  const changes = instructionChanges(note.value);
  changedItems = items.map(item => changes.some(({ current }) => current.source.includes(item.source.trim())));
  renderChanges(changes);
  const reviewOrder = items.map((item, index) => ({ item, index }))
    .sort((left, right) => Number(changedItems[right.index]) - Number(changedItems[left.index]));
  list.replaceChildren(...reviewOrder.map(({ item, index }) => {
    const row = document.createElement('li');
    row.className = 'handoff-card';
    row.id = 'handoff-item-' + index;
    row.classList.toggle('handoff-changed', changedItems[index]);
    row.dataset.kind = item.kind;
    const kind = document.createElement('strong');
    kind.className = 'kind';
    kind.textContent = t(item.kind);
    const action = document.createElement('p');
    action.className = 'action';
    action.textContent = item.action;
    const source = document.createElement('blockquote');
    source.textContent = item.source;
    row.append(kind);
    if (changedItems[index]) {
      const changed = document.createElement('strong');
      changed.className = 'changed-label';
      changed.textContent = t('Updated instruction');
      row.append(changed);
    }
    row.append(action);
    if (item.kind !== 'Completed') {
      const logistics = document.createElement('p');
      logistics.className = 'logistics';
      logistics.textContent = t('Owner') + ': ' + (item.owner ?? t('Unconfirmed')) +
        ' · ' + t('Deadline') + ': ' + (item.deadline ?? t('Unconfirmed'));
      row.append(logistics);
    }
    row.append(source, editItem(item, index));
    if (changedItems[index]) {
      const review = document.createElement('label');
      review.className = 'review-control';
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = reviewed[index];
      check.setAttribute('aria-label', t('Confirm updated instruction') + ': ' + item.action);
      check.addEventListener('change', () => {
        reviewed[index] = check.checked;
        updateProgress();
      });
      review.append(check, t('I checked the updated instruction'));
      row.append(review);
    }
    return row;
  }));
  updateProgress();
}

function editItem(item, index) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = t('Edit item');
  const form = document.createElement('form');
  const category = document.createElement('select');
  for (const value of ['Next action', 'Open issue', 'Completed']) {
    category.add(new Option(t(value), value));
  }
  category.value = item.kind;

  function field(label, input) {
    const element = document.createElement('label');
    element.append(label, input);
    form.append(element);
    return input;
  }

  field(t('Category'), category);
  const action = field(t('Handoff text'), document.createElement('textarea'));
  action.value = item.action;
  action.required = true;
  action.rows = 2;
  const owner = field(t('Owner (copy from quote)'), document.createElement('input'));
  owner.value = item.owner ?? '';
  const deadline = field(t('Deadline (copy from quote)'), document.createElement('input'));
  deadline.value = item.deadline ?? '';
  const message = document.createElement('p');
  message.setAttribute('role', 'status');
  const save = document.createElement('button');
  save.textContent = t('Save item');
  form.append(message, save);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const edited = { ...item, kind: category.value, action: action.value.trim(), owner: owner.value.trim(), deadline: deadline.value.trim() };
    if (!edited.action || [edited.owner, edited.deadline].some(value => value && !item.source.includes(value))) {
      message.textContent = t('Enter handoff text and use only exact text from the quote for owner and deadline.');
      return;
    }
    edited.owner ||= null;
    edited.deadline ||= null;
    items[index] = edited;
    reviewed[index] = false;
    render(items, draftLabel, reviewed);
    const updatedRow = find('handoff-item-' + index);
    (updatedRow.querySelector('.review-control input') ?? updatedRow.querySelector('summary')).focus();
  });
  details.append(summary, form);
  return details;
}

if (!configured) {
  generate.disabled = true;
  cloud.disabled = true;
  setStatus('Example mode. Connect Firebase to generate from your own notes.');
}

find('resolve-link').addEventListener('click', () => {
  coverage.open = true;
  find('coverage-summary').focus();
});

function loadExample() {
  reviewing = true;
  skipped.clear();
  draftRoute = '';
  note.value = language === 'ko' ? koreanSample : sample;
  cloud.checked = false;
  render(language === 'ko' ? koreanSampleItems : sampleItems, 'Example draft · prewritten');
  coverage.open = true;
}
find('sample').addEventListener('click', loadExample);
clear.addEventListener('click', () => {
  note.value = '';
  note.dispatchEvent(new Event('input'));
  if (configured) setStatus('');
  note.focus();
});
cloud.addEventListener('change', updateProgress);
languagePicker.addEventListener('change', () => {
  const exampleItems = language === 'ko' ? koreanSampleItems : sampleItems;
  const isUntouchedExample = draftLabel === 'Example draft · prewritten' &&
    items.length === exampleItems.length && items.every((item, index) => item === exampleItems[index]) &&
    !reviewed.some(Boolean) && !skipped.size && !cloud.checked;
  language = languageFor(languagePicker.value);
  const url = new URL(location.href);
  if (language === 'en') url.searchParams.delete('lang');
  else url.searchParams.set('lang', language);
  history.replaceState(null, '', url);
  localizePage(language, document);
  showDeviceSupport();
  setStatus(statusMessage);
  if (isUntouchedExample) loadExample();
  else render(items, draftLabel, reviewed);
});
if (new URLSearchParams(location.search).get('demo') === '1') loadExample();
else render([], 'Draft with AI or start a manual handoff.');
void checkDeviceSupport();

note.addEventListener('input', () => {
  reviewing = false;
  skipped.clear();
  cloud.checked = false;
  draftRoute = '';
  render([], 'Create a handoff from the updated log.');
});

manual.addEventListener('click', () => {
  if (!note.value.trim()) {
    setStatus('Enter a shift log first.');
    note.focus();
    return;
  }
  reviewing = true;
  skipped.clear();
  cloud.checked = false;
  setStatus('Add each line the next shift needs.');
  draftRoute = '';
  render([], 'Manual handoff · no AI request');
  coverage.open = true;
});

generate.addEventListener('click', async () => {
  const input = note.value.trim();
  if (!input) {
    setStatus('Enter a shift log first.');
    note.focus();
    return;
  }

  const previous = { items, reviewed, reviewing, draftLabel, draftRoute, skipped: [...skipped] };
  const allowCloud = cloud.checked;
  cloud.checked = false;
  const controls = [note, cloud, generate, manual, clear, find('sample')];
  reviewing = false;
  skipped.clear();
  controls.forEach(control => { control.disabled = true; });
  draftRoute = '';
  render([], 'Creating a checklist…');
  setStatus('Starting inference. The first device-model download can take several minutes.');
  try {
    const { items, source } = await generateHandoff(input, allowCloud);
    draftRoute = { on_device: 'On-device AI', in_cloud: 'Google cloud AI' }[source] ?? 'AI';
    reviewing = true;
    render(items, 'review against the source before sharing');
    coverage.open = !coverage.hidden;
    if (matchMedia('(max-width: 760px)').matches) {
      const next = coverage.hidden
        ? (list.querySelector('.review-control input') ?? find('handoff-title'))
        : find('coverage-summary');
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'start' });
    }
    setStatus(items.length
      ? 'Handoff ready for review.'
      : 'The AI draft had no usable quotes. Add the relevant excerpts below.');
  } catch (error) {
    console.error(error);
    if (previous.reviewing) {
      reviewing = true;
      previous.skipped.forEach(excerpt => skipped.add(excerpt));
      draftRoute = previous.draftRoute;
      render(previous.items, previous.draftLabel, previous.reviewed);
      setStatus('The earlier draft is still available.');
      return;
    }
    draftRoute = '';
    render([], 'The handoff could not be generated.');
    setStatus(allowCloud
      ? 'Check your connection and Firebase setup, then try again.'
      : 'Check Chrome’s device-model availability, or allow cloud processing for the next attempt.');
  } finally {
    controls.forEach(control => { control.disabled = false; });
  }
});

async function copyHandoff(format, confirmation) {
  try {
    await navigator.clipboard.writeText(format(items, t));
    copyStatus.textContent = confirmation;
  } catch {
    copyStatus.textContent = t('Clipboard access failed. Select the handoff text to copy it manually.');
  }
}

copy.addEventListener('click', () => copyHandoff(formatChatHandoff, t('Copied. Paste into your team chat.')));
copyFull.addEventListener('click', () => copyHandoff(formatHandoff, t('Copied with original quotes.')));
