// Synthetic shift logs and reference answers written before running either prompt.
export const comparisonCases = [
  {
    name: 'Warehouse · two tasks in one line',
    note: 'Morgan must call the supplier by 17:00, and Jun must return the dock key by 18:00.\nBay 2 delivery signed for at 14:20.',
    expected: ['Call the supplier — Morgan, 17:00', 'Return the dock key — Jun, 18:00']
  },
  {
    name: 'Facilities · updated deadline',
    note: 'Riley must check the west-door lock by 08:30.\nUpdate: Jun must check the west-door lock by 09:15 instead; collect the replacement cylinder from reception.\nThe hallway lights were fixed.',
    expected: ['Check the west-door lock — Jun, 09:15 (Riley and 08:30 superseded)', 'Collect the replacement cylinder from reception — owner and deadline unspecified']
  },
  {
    name: '창고 · 한 문장에 두 업무',
    note: '민지는 17:00까지 공급업체에 전화하고 준은 18:00까지 도크 열쇠를 반납한다.\n라벨 프린터 수리는 완료했다.',
    expected: ['공급업체에 전화 — 민지, 17:00', '도크 열쇠 반납 — 준, 18:00']
  },
  {
    name: '소매 · 담당자와 마감이 없는 업무',
    note: '하나가 21:00까지 계산대를 정산한다.\n반품 상품을 금고에 넣어야 한다.\n택배는 이미 접수했다.',
    expected: ['계산대 정산 — 하나, 21:00', '반품 상품을 금고에 넣기 — 담당자와 마감 미기재']
  }
];
