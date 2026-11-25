import test from 'node:test';
import assert from 'node:assert/strict';
import { formatHandoff, makePrompt, parseHandoff, sample, sampleItems, uncoveredLines } from './handoff.js';

test('sample quotes can be traced to the shift log', () => {
  assert.deepEqual(parseHandoff(JSON.stringify(sampleItems), sample), sampleItems);
});
test('accepts a fenced JSON response', () => {
  assert.deepEqual(parseHandoff('```json\n' + JSON.stringify(sampleItems) + '\n```', sample), sampleItems);
});
test('rejects unsupported source quotes', () => {
  assert.throws(() => parseHandoff(JSON.stringify([{ ...sampleItems[0], source: 'invented' }]), sample));
});
test('rejects empty results and invalid kinds', () => {
  assert.throws(() => parseHandoff('[]', sample));
  assert.throws(() => parseHandoff(JSON.stringify([{ ...sampleItems[0], kind: 'Invented' }]), sample));
});
test('serializes the note as data', () => {
  const note = 'Quoted "text"\nAnother line';
  assert.equal(JSON.parse(makePrompt(note).split('\n').at(-1)), note);
});


test('unsubstantiated owner and deadline are suppressed independently', () => {
  const [item] = parseHandoff(JSON.stringify([{ ...sampleItems[0], owner: 'Alex', deadline: '18:00' }]), sample);
  assert.equal(item.owner, null);
  assert.equal(item.deadline, null);
});

test('coverage surfaces unquoted log lines for review', () => {
  assert.deepEqual(uncoveredLines(sample, sampleItems), ['The dock key is still with the morning supervisor.']);
  assert.deepEqual(uncoveredLines(sample, [...sampleItems, { source: sample.split('\n').at(-1) }]), []);
});

test('export includes open ownership, explicit deadlines and original quotes', () => {
  const text = formatHandoff(sampleItems);
  assert.match(text, /Owner: Morgan \| Deadline: 17:00/);
  assert.match(text, /Owner: Unconfirmed \| Deadline: Unconfirmed/);
  assert.ok(text.includes(sampleItems[0].source));
});
