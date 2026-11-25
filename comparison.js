import './style.css';
import { compareCloudDrafts, configured } from './inference.js';
import { comparisonCases } from './comparison-cases.js';
import { formatHandoff, uncoveredLines } from './handoff.js';

const run = document.querySelector('#run');
const download = document.querySelector('#download');
const status = document.querySelector('#status');
const results = document.querySelector('#results');
let records = [];

function block(parent, title, data) {
  const details = document.createElement('details');
  details.style.marginBlock = '.75rem';
  const summary = document.createElement('summary');
  summary.textContent = title;
  const content = document.createElement('pre');
  content.style.whiteSpace = 'pre-wrap';
  content.textContent = data;
  details.open = true;
  details.append(summary, content);
  parent.append(details);
}

run.disabled = !configured;
if (!configured) status.textContent = 'Set up Firebase configuration to enable live comparisons.';

run.addEventListener('click', async () => {
  run.disabled = true;
  download.disabled = true;
  results.replaceChildren();
  records = [];
  try {
    for (const fixture of comparisonCases) {
      status.textContent = 'Running ' + fixture.name + '…';
      const section = document.createElement('section');
      section.className = 'panel panel-body';
      section.style.marginBlock = '1rem';
      const heading = document.createElement('h2');
      heading.textContent = fixture.name;
      section.append(heading);
      block(section, 'Shift log', fixture.note);
      block(section, 'Reference actions', fixture.expected.join('\n'));
      results.append(section);
      const record = { ...fixture, drafts: [] };
      records.push(record);
      await compareCloudDrafts(fixture.note, draft => {
        const gaps = draft.items ? uncoveredLines(fixture.note, draft.items) : undefined;
        record.drafts.push({ ...draft, gaps });
        const label = draft.arm === 'baseline' ? 'Plain summary' : 'Shift Note';
        if (draft.error) block(section, label + ' error', draft.error);
        if (draft.raw) block(section, label + ' raw response', draft.raw);
        if (draft.items) {
          block(section, 'Shift Note accepted draft', formatHandoff(draft.items) || 'No accepted items');
          block(section, 'Excerpts needing review', gaps.join('\n') || 'None');
        }
      });
    }
    const completed = records.flatMap(r => r.drafts).filter(d => !d.error).length;
    status.textContent = completed + ' of ' + (comparisonCases.length * 2) + ' outputs available for scoring.';
    download.disabled = false;
  } catch (error) {
    status.textContent = 'Comparison interrupted: ' + (error.code ?? error.name);
    download.disabled = !records.length;
  } finally {
    run.disabled = !configured;
  }
});

download.addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'shift-note-comparison.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
