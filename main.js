import './style.css';
import { configured, generateHandoff } from './inference.js';
import { formatHandoff, sample, sampleItems, uncoveredLines } from './handoff.js';

const find = id => document.getElementById(id);
const note = find('note');
const cloud = find('cloud');
const generate = find('generate');
const manual = find('manual');
const status = find('status');
const copy = find('copy');
const list = find('items');
const outputState = find('output-state');
const reviewProgress = find('review-progress');
const coverage = find('coverage');
let items = [];
let reviewed = [];
let reviewing = false;
const skipped = new Set();

function updateProgress() {
  const reviewedCount = reviewed.filter(Boolean).length;
  reviewProgress.hidden = !items.length;
  const uncovered = reviewing ? uncoveredLines(note.value, items).filter(line => !skipped.has(line)) : [];
  reviewProgress.textContent = reviewedCount + ' of ' + items.length + ' items reviewed' +
    (uncovered.length ? ' · ' + uncovered.length + ' log lines still to check' : '');
  copy.disabled = !items.length || reviewedCount !== items.length || uncovered.length > 0;
  coverage.hidden = !uncovered.length;
  find('coverage-summary').textContent = uncovered.length === 1 ? '1 log line to double-check' : uncovered.length + ' log lines to double-check';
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
  list.replaceChildren(...items.map((item, index) => {
    const row = document.createElement('li');
    row.className = 'handoff-card';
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

find('sample').addEventListener('click', () => {
  reviewing = true;
  skipped.clear();
  note.value = sample;
  cloud.checked = false;
  render(sampleItems, 'Example checklist · prewritten');
});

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
  const controls = [note, cloud, generate, manual, find('sample')];
  reviewing = false;
  skipped.clear();
  controls.forEach(control => { control.disabled = true; });
  render([], 'Creating a checklist…');
  status.textContent = 'Starting inference. The first device-model download can take several minutes.';
  try {
    const { items, source } = await generateHandoff(input, allowCloud);
    const route = { ON_DEVICE: 'On-device AI', IN_CLOUD: 'Google cloud AI' }[source] ?? 'AI';
    reviewing = true;
    render(items, route + ' · review against the source before sharing');
    status.textContent = 'Handoff ready.';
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

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(formatHandoff(items));
    status.textContent = 'Draft copied.';
  } catch {
    status.textContent = 'Clipboard access failed. You can select the checklist and copy it manually.';
  }
});
