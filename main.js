import './style.css';
import { configured, generateHandoff } from './inference.js';
import { formatChatHandoff, formatHandoff, instructionChanges, sample, sampleItems, uncoveredLines } from './handoff.js';

const find = id => document.getElementById(id);
const note = find('note');
const cloud = find('cloud');
const generate = find('generate');
const manual = find('manual');
const clear = find('clear');
const status = find('status');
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
const skipped = new Set();

function renderChanges() {
  const changes = instructionChanges(note.value);
  find('instruction-changes').hidden = !changes.length;
  find('change-list').replaceChildren(...changes.map(({ current, previous }) => {
    const group = document.createElement('div');
    group.className = 'instruction-change';
    const latest = document.createElement('p');
    latest.className = 'current-instruction';
    latest.textContent = 'Current · ' + current.owner + ' · ' + current.deadline;
    const currentQuote = document.createElement('blockquote');
    currentQuote.textContent = current.source;
    const history = document.createElement('details');
    const summary = document.createElement('summary');
    const last = previous.at(-1);
    summary.textContent = 'Replaced · ' + last.owner + ' · ' + last.deadline;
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
  const reviewedCount = reviewed.filter(Boolean).length;
  find('review-meter').hidden = !items.length;
  find('review-bar').max = items.length || 1;
  find('review-bar').value = reviewedCount;
  find('char-count').textContent = note.value.length.toLocaleString('en-US') + ' / 4,000';
  find('privacy').textContent = cloud.checked ? 'Cloud fallback allowed' : 'Device only by default';
  const uncovered = reviewing ? uncoveredLines(note.value, items).filter(line => !skipped.has(line)) : [];
  reviewProgress.textContent = reviewedCount + ' of ' + items.length + ' items reviewed' +
    (uncovered.length ? ' · ' + uncovered.length + (uncovered.length === 1 ? ' excerpt' : ' excerpts') + ' still to check' : '');
  copy.disabled = !items.length || reviewedCount !== items.length || uncovered.length > 0;
  copyFull.disabled = copy.disabled;
  copyFull.hidden = !items.length;
  find('review-link').hidden = !items.length;
  copyStatus.textContent = copy.disabled && items.length ? 'Review the items and outstanding excerpts to enable copying.' : '';
  coverage.hidden = !uncovered.length;
  find('coverage-summary').textContent = uncovered.length === 1 ? '1 excerpt to double-check' : uncovered.length + ' excerpts to double-check';
  find('coverage-lines').replaceChildren(...uncovered.map(line => {
    const entry = document.createElement('li');
    const quote = document.createElement('p');
    quote.textContent = line;
    const add = document.createElement('button');
    add.className = 'secondary';
    add.type = 'button';
    add.textContent = 'Add to handoff';
    add.setAttribute('aria-label', 'Add to handoff: ' + line);
    add.addEventListener('click', () => {
      render([...items, { kind: 'Next action', action: line, source: line }], outputState.textContent, reviewed);
      list.lastElementChild.querySelector('summary').focus();
    });
    const skip = document.createElement('button');
    skip.className = 'secondary';
    skip.type = 'button';
    skip.textContent = 'No handoff needed';
    skip.setAttribute('aria-label', 'No handoff needed: ' + line);
    skip.addEventListener('click', () => {
      skipped.add(line);
      updateProgress();
      (coverage.hidden ? (items.length ? list.querySelector('.review-control input') : manual) : find('coverage-summary')).focus();
    });
    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.append(add, skip);
    entry.append(quote, actions);
    return entry;
  }));
}

function render(result, label, previousReviews = []) {
  items = result;
  reviewed = result.map((_, index) => previousReviews[index] ?? false);
  outputState.textContent = label;
  copyStatus.textContent = '';
  renderChanges();
  list.replaceChildren(...items.map((item, index) => {
    const row = document.createElement('li');
    row.className = 'handoff-card';
    row.dataset.kind = item.kind;
    const kind = document.createElement('strong');
    kind.className = 'kind';
    kind.textContent = item.kind;
    const action = document.createElement('p');
    action.className = 'action';
    action.textContent = item.action;
    const source = document.createElement('blockquote');
    source.textContent = item.source;
    row.append(kind, action);
    if (item.kind !== 'Completed') {
      const logistics = document.createElement('p');
      logistics.className = 'logistics';
      logistics.textContent = 'Owner: ' + (item.owner ?? 'Unconfirmed') +
        ' · Deadline: ' + (item.deadline ?? 'Unconfirmed');
      row.append(logistics);
    }
    const review = document.createElement('label');
    review.className = 'review-control';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = reviewed[index];
    check.setAttribute('aria-label', 'Mark reviewed: ' + item.action);
    check.addEventListener('change', () => {
      reviewed[index] = check.checked;
      updateProgress();
    });
    review.append(check, 'Reviewed against the log');
    row.append(source, editItem(item, index), review);
    return row;
  }));
  updateProgress();
}

function editItem(item, index) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Edit item';
  const form = document.createElement('form');
  const category = document.createElement('select');
  for (const value of ['Next action', 'Open issue', 'Completed']) {
    category.add(new Option(value, value));
  }
  category.value = item.kind;

  function field(label, input) {
    const element = document.createElement('label');
    element.append(label, input);
    form.append(element);
    return input;
  }

  field('Category', category);
  const action = field('Handoff text', document.createElement('textarea'));
  action.value = item.action;
  action.required = true;
  action.rows = 2;
  const owner = field('Owner (copy from quote)', document.createElement('input'));
  owner.value = item.owner ?? '';
  const deadline = field('Deadline (copy from quote)', document.createElement('input'));
  deadline.value = item.deadline ?? '';
  const message = document.createElement('p');
  message.setAttribute('role', 'status');
  const save = document.createElement('button');
  save.textContent = 'Save item';
  form.append(message, save);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const edited = { ...item, kind: category.value, action: action.value.trim(), owner: owner.value.trim(), deadline: deadline.value.trim() };
    if (!edited.action || [edited.owner, edited.deadline].some(value => value && !item.source.includes(value))) {
      message.textContent = 'Enter handoff text and use only exact text from the quote for owner and deadline.';
      return;
    }
    edited.owner ||= null;
    edited.deadline ||= null;
    items[index] = edited;
    reviewed[index] = false;
    render(items, outputState.textContent, reviewed);
    list.children[index].querySelector('.review-control input').focus();
  });
  details.append(summary, form);
  return details;
}

if (!configured) {
  generate.disabled = true;
  cloud.disabled = true;
  status.textContent = 'Example mode. Connect Firebase to generate from your own notes.';
}

function loadExample() {
  reviewing = true;
  skipped.clear();
  note.value = sample;
  cloud.checked = false;
  render(sampleItems, 'Example draft · prewritten');
  coverage.open = true;
}
find('sample').addEventListener('click', loadExample);
clear.addEventListener('click', () => {
  note.value = '';
  note.dispatchEvent(new Event('input'));
  if (configured) status.textContent = '';
  note.focus();
});
cloud.addEventListener('change', updateProgress);
loadExample();

note.addEventListener('input', () => {
  reviewing = false;
  skipped.clear();
  cloud.checked = false;
  render([], 'Create a handoff from the updated log.');
});

manual.addEventListener('click', () => {
  if (!note.value.trim()) {
    status.textContent = 'Enter a shift log first.';
    note.focus();
    return;
  }
  reviewing = true;
  skipped.clear();
  cloud.checked = false;
  status.textContent = 'Add each line the next shift needs.';
  render([], 'Manual handoff · no AI request');
  coverage.open = true;
});

generate.addEventListener('click', async () => {
  const input = note.value.trim();
  if (!input) {
    status.textContent = 'Enter a shift log first.';
    note.focus();
    return;
  }

  const allowCloud = cloud.checked;
  cloud.checked = false;
  const controls = [note, cloud, generate, manual, clear, find('sample')];
  reviewing = false;
  skipped.clear();
  controls.forEach(control => { control.disabled = true; });
  render([], 'Creating a checklist…');
  status.textContent = 'Starting inference. The first device-model download can take several minutes.';
  try {
    const { items, source } = await generateHandoff(input, allowCloud);
    const route = { on_device: 'On-device AI', in_cloud: 'Google cloud AI' }[source] ?? 'AI';
    reviewing = true;
    render(items, route + ' · review against the source before sharing');
    coverage.open = !coverage.hidden;
    status.textContent = items.length
      ? 'Handoff ready for review.'
      : 'The AI draft had no usable quotes. Add the relevant excerpts below.';
  } catch (error) {
    console.error(error);
    render([], 'The handoff could not be generated.');
    status.textContent = allowCloud
      ? 'Check your connection and Firebase setup, then try again.'
      : 'Check Chrome’s device-model availability, or allow cloud processing for the next attempt.';
  } finally {
    controls.forEach(control => { control.disabled = false; });
  }
});

async function copyHandoff(format, confirmation) {
  try {
    await navigator.clipboard.writeText(format(items));
    copyStatus.textContent = confirmation;
  } catch {
    copyStatus.textContent = 'Clipboard access failed. Select the handoff text to copy it manually.';
  }
}

copy.addEventListener('click', () => copyHandoff(formatChatHandoff, 'Copied. Paste into your team chat.'));
copyFull.addEventListener('click', () => copyHandoff(formatHandoff, 'Copied with original quotes.'));
