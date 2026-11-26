import test from 'node:test';
import assert from 'node:assert/strict';
import { formatChatHandoff, formatHandoff, instructionChanges, makePrompt, parseHandoff, sample, sampleItems, uncoveredLines } from './handoff.js';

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
  assert.deepEqual(uncoveredLines(sample, [...sampleItems, { source: sample.split('\n')[4] }]), []);
});

test('export includes open ownership, explicit deadlines and original quotes', () => {
  const text = formatHandoff(sampleItems);
  assert.match(text, /Owner: Morgan \| Deadline: 17:00/);
  assert.match(text, /Owner: Unconfirmed \| Deadline: Unconfirmed/);
  assert.ok(text.includes(sampleItems[0].source));
});

test('a broad Korean quote cannot hide an omitted second task or misbind its logistics', () => {
  const note = '민지는 17:00까지 공급업체에 전화하고 준은 18:00까지 도크 열쇠를 반납한다.';
  const first = '민지는 17:00까지 공급업체에 전화하고';
  const second = '준은 18:00까지 도크 열쇠를 반납한다.';
  const bad = { kind: 'Next action', action: '공급업체에 전화한다.', owner: '준', deadline: '18:00', source: note };
  const broad = parseHandoff(JSON.stringify([bad]), note);
  assert.deepEqual(broad, []);
  assert.deepEqual(uncoveredLines(note, broad), [first, second]);

  const narrow = parseHandoff(JSON.stringify([{ ...bad, source: first }]), note);
  assert.equal(narrow[0].owner, null);
  assert.equal(narrow[0].deadline, null);
  assert.deepEqual(uncoveredLines(note, narrow), [second]);
});

test('English clauses with separate assignees stay independent', () => {
  const first = 'Morgan must call the supplier by 17:00';
  const second = 'Jun must return the dock key by 18:00.';
  const note = first + ', and ' + second;
  const item = { kind: 'Next action', action: 'Call the supplier', source: first, owner: 'Morgan', deadline: '17:00' };
  assert.deepEqual(parseHandoff(JSON.stringify([item]), note), [item]);
  assert.deepEqual(uncoveredLines(note, [item]), [second]);
  assert.deepEqual(uncoveredLines(note, [{ source: note }]), [first, second]);
});

test('shared English tasks and punctuated times are not over-split', () => {
  const note = 'Morgan must count and label cartons by 17:00; hand the manifest to dispatch.';
  assert.deepEqual(uncoveredLines(note, []), ['Morgan must count and label cartons by 17:00', 'hand the manifest to dispatch.']);
});


test('explicit update to the same task replaces both owner and deadline with traceable history', () => {
  const old = 'Riley must check the west-door lock by 08:30.';
  const live = 'Update: Jun must check the west-door lock by 09:15 instead.';
  const note = old + '\n' + live;
  assert.deepEqual(instructionChanges(note), [{
    current: {source: live, owner: 'Jun', deadline: '09:15'},
    previous: [{source: old, owner: 'Riley', deadline: '08:30'}]
  }]);
  const staleDraft = {kind:'Next action', action:'Check the west-door lock', source:old, owner:'Riley', deadline:'08:30'};
  assert.deepEqual(parseHandoff(JSON.stringify([staleDraft]), note), []);
  assert.deepEqual(uncoveredLines(note, []), [live]);
});

test('similar tasks and unmarked or ambiguous updates remain for review', () => {
  const old = 'Riley must check the west-door lock by 08:30.';
  const cases = [
    old + '\nUpdate: Jun must check the east-door lock by 09:15.',
    old + '\nJun must check the west-door lock by 09:15.',
    old + '\nMorgan must check the west-door lock by 08:45.\nUpdate: Jun must check the west-door lock by 09:15.'
  ];
  for (const note of cases) assert.deepEqual(instructionChanges(note), []);
});


test('chat copy preserves active logistics while detailed copy retains source quotes', () => {
  const item = {kind:'Next action',action:'Check the lock',source:'Jun must check the lock by 09:15.',owner:'Jun',deadline:'09:15'};
  const chat = formatChatHandoff([item, {...item, kind:'Open issue', owner:null, deadline:null}]);
  assert.match(chat, /Check the lock · Jun · Due 09:15/);
  assert.match(chat, /Owner unconfirmed · Deadline unconfirmed/);
  assert.doesNotMatch(chat, /Jun must/);
  assert.match(formatHandoff([item]), /Source: Jun must/);
});

test('Korean example keeps the current instruction and localizes chat copy', async () => {
  const { koreanSample, koreanSampleItems, instructionChanges } = await import('./handoff.js');
  const { translate, languageFor } = await import('./language.js');
  assert.equal(languageFor(null), 'en');
  assert.equal(languageFor('ko'), 'ko');
  assert.equal(instructionChanges(koreanSample)[0].current.owner, '준');
  assert.deepEqual(uncoveredLines(koreanSample, koreanSampleItems), ['도크 열쇠는 아직 오전 조장이 가지고 있다.']);
  const copy = formatChatHandoff(koreanSampleItems, text => translate('ko', text));
  assert.match(copy, /준 · 마감 09:15/);
  assert.doesNotMatch(copy, /라일리|08:30/);
});

test('copies the recorded issue and spare-label location without an invented instruction', () => {
  const modelItem = {
    kind: 'Open issue',
    source: 'The label printer is jammed.',
    action: 'Check the label printer and replace spare labels.'
  };
  const items = parseHandoff(JSON.stringify([modelItem]), sample);
  const chat = formatChatHandoff(items);
  assert.match(chat, /The label printer is jammed\. Spare labels are in the top drawer\./);
  assert.doesNotMatch(chat, /replace spare labels/i);
});

test('keeps the original deadline wording for an updated instruction in the card and chat', () => {
  const source = sample.split('\n').at(-1);
  const raw = JSON.stringify([{
    kind: 'Next action',
    source: source.replace('Update: ', ''),
    action: 'Check the west-door lock at 09:15.'
  }]);
  const [item] = parseHandoff(raw, sample);
  assert.equal(item.action, source);
  assert.equal(item.owner, 'Jun');
  assert.equal(item.deadline, '09:15');
  assert.match(formatChatHandoff([item]), /by 09:15 instead/);
  assert.doesNotMatch(formatChatHandoff([item]), /at 09:15|Riley|08:30/);
});
