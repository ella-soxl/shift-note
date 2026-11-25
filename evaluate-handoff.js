import { parseHandoff, uncoveredLines } from './handoff.js';

const cases = [
  { name: 'Warehouse', quoted: 'Morgan calls the supplier by 17:00.', missed: 'Return the dock key at closing.', owner: 'Morgan', deadline: '17:00' },
  { name: 'Campus facilities', quoted: 'Riley checks the west-door lock at 08:30.', missed: 'Collect the replacement cylinder from reception.', owner: 'Riley', deadline: '08:30' },
  { name: 'Retail', quoted: 'Avery reconciles the till before 21:00.', missed: 'Put the returned gift cards in the safe.', owner: 'Avery', deadline: '21:00' },
  { name: '한국어 시설 인수인계', quoted: '민지가 19:30까지 2층 출입문을 확인한다.', missed: '예비 열쇠는 안내 데스크에서 수령한다.', owner: '민지', deadline: '19:30' }
];

const results = cases.map(({ name, quoted, missed, owner, deadline }) => {
  const note = [quoted, missed].join('\n');
  // Each fixed draft deliberately omits one line and contains unsupported metadata.
  const draft = [
    { kind: 'Next action', action: quoted, source: quoted, owner, deadline },
    { kind: 'Open issue', action: quoted, source: quoted, owner: 'Unlisted person', deadline: '23:59' }
  ];
  const parsed = parseHandoff(JSON.stringify(draft), note);
  const gaps = uncoveredLines(note, parsed);
  return {
    case: name,
    'Omission surfaced': gaps.length === 1 && gaps[0] === missed,
    'Grounded fields preserved': parsed[0].owner === owner && parsed[0].deadline === deadline,
    'Unsupported fields removed': parsed[1].owner === null && parsed[1].deadline === null
  };
});

console.log('Synthetic fixed drafts. No live model or human-participant measurements.');
console.table(results);
if (results.some(row => Object.values(row).includes(false))) process.exitCode = 1;
