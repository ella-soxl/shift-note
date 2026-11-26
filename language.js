const korean = {
  'Workspace': '작업 공간',
  'Language': '언어',
  'Shift handoff': '교대 인수인계',
  'Paste a shift note. Check the draft. Send it to your team.': '교대 메모를 붙여넣고 초안을 확인한 뒤 팀에 공유하세요.',
  'Load example': '예제 보기',
  'New shift': '새 기록',
  'Shift log': '교대 메모',
  'Paste a shift log or write down events and follow-ups.': '교대 메모를 붙여넣거나 다음 근무자에게 전달할 내용을 적으세요.',
  'Allow cloud fallback': '필요할 때 클라우드 사용',
  'Send this log to Google only if the device model is unavailable.': '기기에서 AI를 실행할 수 없을 때만 이 메모를 Google에 보냅니다.',
  'Draft with AI': 'AI 초안 만들기',
  'Start manually': '직접 작성',
  'Go to missing excerpts': '빠진 내용으로 이동',
  'Go to handoff review ↓': '인수인계 초안 보기 ↓',
  'Changed instructions': '바뀐 지시',
  'Updated instruction': '변경 확인 필요',
  'Handoff review': '인수인계 초안',
  'Confirm and copy for chat': '확인하고 복사',
  'Draft with AI or start a manual handoff.': '메모를 입력한 뒤 AI로 초안을 만들거나 직접 작성하세요.',
  'Confirmed changed instructions': '확인한 변경 지시',
  'Copy with source quotes': '원문과 함께 복사',
  'Current': '현재 지시',
  'Replaced': '이전 지시',
  'Cloud fallback allowed': '클라우드 사용 허용',
  'Device only by default': '기기에서만 처리',
  'confirm changed instructions': '바뀐 지시 확인',
  'resolve unchecked excerpts': '빠진 내용 확인',
  'Check the draft, then copy it to your team chat.': '초안을 훑어보고 복사한 뒤 팀 채팅에 붙여넣으세요.',
  'Add to handoff': '인수인계에 추가',
  'No handoff needed': '전달할 필요 없음',
  'Next action': '다음 근무자가 할 일',
  'Open issue': '미해결 사항',
  'Completed': '완료한 일',
  'Owner': '담당자',
  'Source': '원문',
  'Owner unconfirmed': '담당자 미확인',
  'Deadline unconfirmed': '마감 미확인',
  'Due': '마감',
  'Deadline': '마감',
  'Unconfirmed': '미확인',
  'I checked the updated instruction': '바뀐 지시를 확인했습니다',
  'Confirm updated instruction': '바뀐 지시 확인',
  'Edit item': '수정',
  'Category': '분류',
  'Handoff text': '전달할 내용',
  'Owner (copy from quote)': '담당자 (원문에서 복사)',
  'Deadline (copy from quote)': '마감 (원문에서 복사)',
  'Save item': '저장',
  'Enter handoff text and use only exact text from the quote for owner and deadline.': '전달할 내용을 입력하고 담당자와 마감은 원문에 적힌 그대로 입력하세요.',
  'Example mode. Connect Firebase to generate from your own notes.': '예제와 직접 작성은 바로 사용할 수 있습니다. AI 기능에는 Firebase 연결이 필요합니다.',
  'Example draft · prewritten': '사용 방법을 보여주는 예제 초안',
  'Create a handoff from the updated log.': '메모를 확인한 뒤 인수인계 초안을 만드세요.',
  'Enter a shift log first.': '먼저 교대 메모를 입력하세요.',
  'Add each line the next shift needs.': '다음 근무자에게 필요한 내용을 골라 추가하세요.',
  'Manual handoff · no AI request': '직접 작성한 초안',
  'Creating a checklist…': '초안을 만드는 중…',
  'Starting inference. The first device-model download can take several minutes.': 'AI를 실행하고 있습니다. 처음 기기 모델을 내려받을 때는 몇 분 걸릴 수 있어요.',
  'Device model is ready.': '기기에서 AI를 사용할 수 있습니다.',
  'The device model can be downloaded when you create a draft.': '초안을 만들 때 기기 모델을 내려받을 수 있습니다.',
  'The device model is downloading.': '기기 모델을 내려받고 있습니다.',
  'Device AI is unavailable here. Use cloud fallback or start manually.': '이 환경에서는 기기 내 AI를 사용할 수 없습니다. 클라우드를 허용하거나 직접 작성하세요.',
  'Device AI support could not be checked.': '기기 내 AI 지원 여부를 확인하지 못했습니다.',
  'On-device AI': '기기 내 AI',
  'Google cloud AI': 'Google 클라우드 AI',
  'review against the source before sharing': '공유하기 전에 원문과 대조하세요',
  'Handoff ready for review.': '초안을 만들었습니다. 인수인계 내용을 확인하세요.',
  'The AI draft had no usable quotes. Add the relevant excerpts below.': '초안에서 원문을 확인할 수 없었습니다. 아래에서 전달할 내용을 추가하세요.',
  'The earlier draft is still available.': '이전 초안을 그대로 사용할 수 있습니다.',
  'The handoff could not be generated.': '초안을 만들지 못했습니다.',
  'Check your connection and Firebase setup, then try again.': '인터넷 연결과 Firebase 설정을 확인한 뒤 다시 시도하세요.',
  'Check Chrome’s device-model availability, or allow cloud processing for the next attempt.': 'Chrome에서 기기 내 AI를 사용할 수 있는지 확인하거나 클라우드 사용을 허용한 뒤 다시 시도하세요.',
  'Clipboard access failed. Select the handoff text to copy it manually.': '자동 복사를 할 수 없었습니다. 화면에서 내용을 선택해 직접 복사하세요.',
  'Copied. Paste into your team chat.': '복사했습니다. 팀 채팅에 붙여넣으세요.',
  'Copied with original quotes.': '원문과 함께 복사했습니다.'
};

export function languageFor(requested) {
  return requested === 'ko' ? 'ko' : 'en';
}

export function translate(language, text) {
  return language === 'ko' ? korean[text] ?? text : text;
}

export function localizePage(language, document) {
  document.documentElement.lang = language;
  document.documentElement.translate = false;
  for (const node of document.querySelectorAll('[data-localize]')) {
    node.dataset.originalText ??= node.textContent;
    node.textContent = translate(language, node.dataset.originalText);
  }
  for (const node of document.querySelectorAll('[data-localize-label]')) {
    node.dataset.originalLabel ??= node.getAttribute('aria-label');
    node.setAttribute('aria-label', translate(language, node.dataset.originalLabel));
  }
  const note = document.querySelector('#note');
  note.dataset.originalPlaceholder ??= note.placeholder;
  note.placeholder = translate(language, note.dataset.originalPlaceholder);
}
