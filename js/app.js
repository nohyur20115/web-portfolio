// 상태, 동작, 화면 바꾸기. 서버와 저장소는 쓰지 않아서 새로고침하면 처음으로 돌아간다.

const ALL_OPEN = Object.fromEntries(Object.keys(ACTIVITIES).map(a => [a, 'open']));
const newMake = () => ({ interest: null, name: '', tagline: '', trait: null, level: null, region: null, when: null, max: 6, cost: '', photo: '' });
const newState = () => ({
  screen: 'start', intro: 0, done: false,
  age: null, interests: [], purposes: [], style: null, region: null, regionQuery: '', // 처음 설정
  profile: null, editFrom: 's04',                                // 관심사 수정에서 고르는 중인 값
  homeChip: '전체', review: 0, regionOpen: false, saved: [],    // 홈
  query: '', keys: [], filter: noFilter(), draft: noFilter(),   // 모임 찾기
  loading: false, loadResult: 'ok', fromTab: false,
  sel: 'a1', status: { ...ALL_OPEN }, hasA2: true,   // 모임 상세
  from: 's04', recordFrom: 's04', reviewFrom: 's09', heroPhoto: 0, reviewPhoto: 0,
  applyFrom: 's07', reasons: [], word: '', agree: false,        // 참여 신청
  sending: false, sendResult: 'ok', sendError: false, missed: null,
  room: 'knit', message: '', sent: {},                          // 채팅
  make: newMake(), made: [], makeFrom: 's04',                   // 모임 만들기
  scroll: {},
});
// 관심사 수정은 복사본을 고치고, "수정 완료"를 눌렀을 때만 옮긴다
const copyProfile = s => structuredClone({ age: s.age, interests: s.interests, purposes: s.purposes, style: s.style, region: s.region });
let S = newState();

const $ = (q, root = document) => root.querySelector(q);
const screenBox = $('#screen'), phone = $('#phone'), toastBox = $('#toast');
const toggle = (list, v) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v]);
const scroller = () => $('.body, .scroll, .sheet-body', screenBox);
const homeId = () => (S.done ? 's04' : 'e1');

/* ── 그리기 ── */
// 바뀐 부분만 고쳐서 스크롤, 초점, 한글 입력이 끊기지 않게 한다
function patch(old, next) {
  if (old.nodeType !== next.nodeType || old.nodeName !== next.nodeName) return old.replaceWith(next);
  if (old.nodeType === Node.TEXT_NODE) { if (old.data !== next.data) old.data = next.data; return; }
  for (const { name } of [...old.attributes]) if (!next.hasAttribute(name)) old.removeAttribute(name);
  for (const { name, value } of [...next.attributes]) if (old.getAttribute(name) !== value) old.setAttribute(name, value);
  const a = [...old.childNodes], b = [...next.childNodes];
  b.forEach((n, i) => (a[i] ? patch(a[i], n) : old.append(n)));
  a.slice(b.length).forEach(n => n.remove());
}

let drawn = null, typing = null;
function render() {
  // 입력 직후 다른 것을 눌러도 쓴 검색어를 잃지 않는다
  if (typing) { stopTyping(); if (drawn === 's05') S.query = $('#query').value; }
  if (S.homeChip !== '전체' && !S.interests.includes(S.homeChip)) S.homeChip = '전체';
  const html = SCREENS[S.screen]();
  if (drawn === S.screen) {
    const next = document.createElement('div');
    next.id = 'screen';
    next.innerHTML = html;
    patch(screenBox, next);
  } else {
    screenBox.innerHTML = html;
    drawn = S.screen;
  }
  for (const [id, key] of [['#query', 'query'], ['#word', 'word'], ['#message', 'message'], ['#region-query', 'regionQuery']]) {
    const input = $(id);
    if (input && input.value !== S[key]) input.value = S[key];
  }
  for (const input of screenBox.querySelectorAll('[data-field]')) {
    const value = S.make[input.dataset.field] || '';
    if (input.value !== value) input.value = value;
  }
  onScroll();
  syncTools();
}

function go(id, back) {
  if (typing) render();
  const box = scroller();
  if (box && drawn) S.scroll[drawn] = box.scrollTop;
  hideToast();
  S.screen = id;
  render();
  if (scroller()) scroller().scrollTop = back ? S.scroll[id] || 0 : 0;
  onScroll();
}
// 사진 위의 이름이 상단 버튼에 닿기 전에 위쪽을 흰 상단바로 바꾸고, 사진 번호는 그보다 먼저 숨긴다.
// 아래에 내용이 더 있으면 .more를 붙여 하단 버튼 위를 흐리게 한다
function onScroll() {
  const box = $('.body-hero', screenBox), top = $('.hero-top', screenBox);
  const at = box && top ? box.scrollTop : 0;
  phone.classList.toggle('scrolled', at > 8);
  const hero = at > 0 && $('.hero', box), text = hero && $('.hero-text', hero);
  const bar = hero && $('.status', top).offsetHeight + 56;
  phone.classList.toggle('past-hero', !!hero && at > (text ? text.offsetTop - bar : hero.offsetHeight - 20 - bar));
  const list = scroller();
  phone.classList.toggle('more', !!list && list.scrollHeight - list.clientHeight - list.scrollTop > 4);
}
screenBox.addEventListener('scroll', onScroll, true);
window.addEventListener('resize', onScroll);

let toastTimer;
function toast(text) {
  const bar = $('.footer, .nav', screenBox);
  toastBox.style.bottom = `${(bar ? bar.offsetHeight : 0) + 12}px`;
  toastBox.textContent = text;
  toastBox.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 3000);
}
function hideToast() {
  clearTimeout(toastTimer);
  toastBox.classList.remove('show');
  toastBox.textContent = '';
}

/* ── 이동 ── */
function openList(filter, { keys = [], focus, fromTab = false } = {}) {
  S.fromTab = fromTab;
  S.filter = filter; S.keys = keys; S.query = '';
  if (S.loadResult === 'fail') return go('e5');
  go('s05');
  if (focus) $('#query').focus();
}
function selectActivity(from, activity) {
  // 다른 모임을 열면 앞 모임에 쓰던 신청 내용은 비운다
  if (groupOf(activity) !== current()) Object.assign(S, { reasons: [], word: '', agree: false, sendError: false });
  Object.assign(S, { missed: null, from, heroPhoto: 0, reviewPhoto: 0, sel: activity });
}
function openDetail(from, activity) {
  selectActivity(from, activity);
  go('s07');
}
function closeRegion() {
  S.regionOpen = false;
  render();
  $('#region-button').focus({ preventScroll: true });
}

// 기다리는 동안 다른 화면으로 가면 결과를 버린다
let waiting = null;
function wait(done, ms = 900) {
  clearTimeout(waiting);
  waiting = setTimeout(() => { waiting = null; done(); }, ms);
}

/* ── 동작: data-act 이름마다 하나 ── */
const SAVED_NOTE = '저장했어요';
const update = fn => v => { fn(v); render(); };
const ACTIONS = {
  none() {},
  soon: () => toast('아직 준비 중이에요'),
  go: id => go(id),
  'go-back': id => go(id === 'home' ? homeId() : id, true),
  home: () => go(homeId()),
  my: () => go('s13'),
  'search-tab': () => openList(noFilter(), { fromTab: true }),

  // 채팅
  chat: () => go('chat'),
  'room-wait': () => toast('참여가 확정되면 채팅방이 열려요'),
  'open-room'(id) { S.room = id; S.message = ''; go('room'); scroller().scrollTop = 1e6; },
  'send-message'() {
    const text = S.message.trim();
    if (!text) return $('#message').focus();
    const now = new Date(), hour = now.getHours();
    const time = `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
    S.sent[S.room] = [...(S.sent[S.room] || []), { text, time }];
    S.message = '';
    render();
    scroller().scrollTop = 1e6;
  },

  // 모임 만들기. 닫아도 쓰던 내용은 남는다
  make() { S.makeFrom = S.screen; go('make'); },
  'close-make': () => go(S.makeFrom, true),
  'make-interest': update(v => { S.make.interest = v; }),
  'make-region': update(v => { S.make.region = v; }),
  'make-when': update(v => { S.make.when = v; }),
  'make-trait': update(v => { S.make.trait = S.make.trait === v ? null : v; }),
  'make-level': update(v => { S.make.level = v; }),
  'make-max': update(v => { S.make.max = Math.max(MAKE_MAX[0], Math.min(MAKE_MAX[1], S.make.max + Number(v))); }),
  'finish-make'() {
    const [left] = makeLeft();
    if (left) return $(`[data-need="${left}"]`, screenBox).scrollIntoView({ block: 'start', behavior: 'smooth' });
    S.made.push(S.make);
    S.make = newMake();
    go('made');
  },

  // 온보딩
  'intro-next'() { if (S.intro < INTROS.length - 1) turn('intro', 1); else go('age'); },
  age: update(v => { S.age = v; }),
  interest: update(v => { S.interests = toggle(S.interests, v); }),
  purpose: update(v => { S.purposes = toggle(S.purposes, v); }),
  style: update(v => { S.style = S.style === v ? null : v; }),
  region: update(v => { S.region = v; }),
  skip() { S.done = false; go('e1'); },
  'finish-setup'() { S.done = true; S.homeChip = '전체'; S.review = 0; go('s04'); },

  // 관심사 수정. 아직 설정하지 않았으면 처음 설정을 연다
  edit() {
    if (!S.done) return go('age');
    S.profile = copyProfile(S); S.editFrom = S.screen;
    go('edit');
  },
  'close-edit': () => go(S.editFrom, true),
  'edit-interest': update(v => { S.profile.interests = toggle(S.profile.interests, v); }),
  'edit-purpose': update(v => { S.profile.purposes = toggle(S.profile.purposes, v); }),
  'edit-style': update(v => { S.profile.style = S.profile.style === v ? null : v; }),
  'edit-region': update(v => { S.profile.region = v; }),
  'edit-age': update(v => { S.profile.age = v; }),
  'save-edit'() { Object.assign(S, S.profile, { review: 0 }); go(S.editFrom, true); toast('수정했어요'); },

  // 홈
  'open-region'() { S.regionOpen = true; render(); ($('.sheet .option.on', screenBox) || $('.sheet .option', screenBox)).focus({ preventScroll: true }); },
  'close-region': closeRegion,
  'region-now'(v) { S.region = v; S.review = 0; closeRegion(); },
  'home-chip': update(v => { S.homeChip = v; S.review = 0; }),
  search: () => openList(noFilter(), { focus: true }),
  'keyword-only': k => openList(noFilter(), { keys: [k] }),
  more() {
    if (homeGroups().empty) return openList({ ...noFilter(), status: '모집 중만' });
    openList({ ...noFilter(), interest: S.homeChip === '전체' ? sortInterests(S.interests) : [S.homeChip] });
  },
  'more-all': () => openList(noFilter()),
  save(id) {
    const on = !S.saved.includes(id);
    S.saved = toggle(S.saved, id);
    render();
    if (on) toast(SAVED_NOTE);
    else if (toastBox.textContent === SAVED_NOTE) hideToast();
  },
  open: id => openDetail(S.screen, cardActivity(groupById(id))),

  // 모임 찾기
  keyword: update(k => { S.keys = toggle(S.keys, k); }),
  drop: update(v => {
    const [kind, value] = v.split('|');
    if (kind === 'query') { stopTyping(); S.query = ''; }
    else if (kind === 'key') S.keys = S.keys.filter(k => k !== value);
    else if (kind === 'status') S.filter.status = '전체';
    else S.filter[kind] = S.filter[kind].filter(x => x !== value);
  }),
  'clear-all': update(() => { stopTyping(); S.query = ''; S.keys = []; S.filter = noFilter(); }),
  'open-filter'(group) {
    if (typing) render();
    S.draft = structuredClone(S.filter);
    go('s06');
    const box = group && $(`[data-group="${group}"]`, screenBox);
    if (box) { box.scrollIntoView({ block: 'nearest' }); $('.chip', box).focus({ preventScroll: true }); }
  },
  draft: update(v => {
    const [kind, value] = v.split('|');
    S.draft[kind] = kind === 'status' ? value : toggle(S.draft[kind], value);
  }),
  'reset-draft': update(() => { S.draft = noFilter(); }),
  'close-filter': () => go('s05', true),
  'apply-filter'() { S.filter = structuredClone(S.draft); go('s05'); },
  retry() {
    S.loading = true; render();
    wait(() => { S.loading = false; S.loadResult = 'ok'; go('s05'); });
  },
  'leave-error'() { clearTimeout(waiting); S.loading = false; go(homeId(), true); },

  // 활동 후기. 홈에서 열면 그 모임을 고르고, 상세에서 열면 보던 활동을 그대로 둔다
  record(id) {
    if (S.screen === 's04') selectActivity('s04', cardActivity(groupById(id)));
    S.recordFrom = S.screen;
    go('record');
  },
  'record-group': () => go('s07'),
  'open-review'() { S.reviewFrom = S.screen; S.reviewPhoto = 0; go('s10'); },

  // 모임 상세
  'leave-detail': () => go(S.from, true),
  tab(t) { go({ '소개': 's07', '활동 일정': 's08', '참여 후기': 's09' }[t]); },
  pick: update(a => { S.sel = a; }),
  'next-photo': key => turn(key, 1, true),
  main() {
    if (S.status[S.sel] === 'open') { S.applyFrom = S.screen; S.sendError = false; return go(S.age ? 's11' : 'applyAge'); }
    if (S.status[S.sel] !== 'closed') return;
    const other = otherOpenActivity();
    if (other) { S.sel = other; go('s08'); } else openList({ ...noFilter(), status: '모집 중만' });
  },

  // 참여 신청
  reason: update(v => { S.reasons = toggle(S.reasons, v); }),
  agree: update(() => { S.agree = !S.agree; }),
  send() {
    if (!S.reasons.length || !S.agree) {
      const target = S.reasons.length ? $('#agree') : $('#reasons');
      target.scrollIntoView({ block: 'center' });
      (S.reasons.length ? target : $('.reasons .chip', screenBox)).focus({ preventScroll: true });
      return;
    }
    S.sending = true; S.sendError = false; render();
    wait(() => {
      const result = S.sendResult;
      S.sending = false; S.sendResult = 'ok';
      if (result === 'fail') { S.sendError = true; return render(); }
      if (result === 'closed') { S.status[S.sel] = 'closed'; S.missed = S.sel; return go('s07'); }
      Object.assign(S, { missed: null, reasons: [], word: '', agree: false });
      S.status[S.sel] = 'pending';
      go('s12');
    });
  },

  // 마이
  'open-applied': a => openDetail('s13', a),
};

let dragged = false;
phone.addEventListener('click', e => {
  if (dragged) { dragged = false; return; }
  const el = e.target.closest('[data-act]');
  if (!el || S.sending || S.loading && el.dataset.act === 'retry') return;
  // 남은 항목으로 데려가는 "신청 보내기"와 "모임 만들기"만 비활성일 때도 누를 수 있다
  if (el.getAttribute('aria-disabled') === 'true' && !['send', 'finish-make'].includes(el.dataset.act)) return;
  ACTIONS[el.dataset.act](el.dataset.val);
});

/* ── 입력 ── */
function stopTyping() { clearTimeout(typing); typing = null; }
phone.addEventListener('input', e => {
  if (e.target.id === 'word') S.word = e.target.value;
  if (e.target.id === 'region-query') { S.regionQuery = e.target.value; render(); }
  if (e.target.id === 'message') S.message = e.target.value;
  if (e.target.dataset.field) { S.make[e.target.dataset.field] = e.target.value; render(); }
  if (e.target.id === 'query') { stopTyping(); typing = setTimeout(render, 300); }
});

phone.addEventListener('change', e => {
  if (e.target.id !== 'make-photo' || !e.target.files[0]) return;
  S.make.photo = URL.createObjectURL(e.target.files[0]);
  render();
});

/* ── 옆으로 넘기기: 후기와 상세 사진 ── */
const swipeCount = key => ({ intro: () => INTROS.length, review: () => homeReviews().length, heroPhoto: () => current().crops.hero.length, reviewPhoto: () => current().crops.reviewHero.length })[key]();
function turn(key, step, loop) {
  const n = swipeCount(key);
  S[key] = loop ? (S[key] + step) % n : Math.max(0, Math.min(n - 1, S[key] + step));
  render();
}
let drag = null;
phone.addEventListener('pointerdown', e => {
  dragged = false;
  const el = e.target.closest('[data-swipe]');
  if (el && !e.button && !e.target.closest('button')) drag = { el, x: e.clientX, track: $('.track', el), key: el.dataset.swipe };
});
window.addEventListener('pointermove', e => {
  if (!drag) return;
  let dx = e.clientX - drag.x;
  if (Math.abs(dx) > 6) dragged = true;
  const at = S[drag.key];
  if (dx > 0 ? at === 0 : at >= swipeCount(drag.key) - 1) dx /= 4; // 처음과 끝에서는 조금만 끌린다
  drag.track.style.transition = 'none';
  drag.track.style.translate = `${dx}px`;
});
function endDrag(e) {
  if (!drag) return;
  const { track, key, x } = drag, dx = e.type === 'pointerup' ? e.clientX - x : 0;
  drag = null;
  track.style.transition = track.style.translate = '';
  if (Math.abs(dx) > 40) turn(key, dx < 0 ? 1 : -1);
  setTimeout(() => { dragged = false; });
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

phone.addEventListener('keydown', e => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (step && e.target.dataset.swipe) { e.preventDefault(); turn(e.target.dataset.swipe, step); }
  if (e.key === 'Enter' && e.target.id === 'query' && !e.isComposing) e.target.blur();
  if (e.key === 'Enter' && e.target.id === 'message' && !e.isComposing) ACTIONS['send-message']();
  if (e.key === 'Escape' && S.regionOpen) closeRegion();
  if (e.key === 'Escape' && S.screen === 's06') ACTIONS['close-filter']();
});

/* ── 확인용 설정 ── */
const ME = () => ({ ...newState(), screen: 's04', done: true, age: '30대', interests: ['클라이밍', 'AI 툴', '공예'], purposes: ['배우고 성장하기'], style: '활동과 대화의 균형', region: '서울 마포구' });
const two = extra => ({ ...noFilter(), interest: ['클라이밍', 'AI 툴'], ...extra });
const applied = { ...ALL_OPEN, a1: 'pending' }, closed = { ...ALL_OPEN, a1: 'closed' };
const evening = two({ status: '모집 중만', when: ['평일 저녁'] });
const sample = { ...newMake(), interest: '공예', name: '주말 오전 손바느질', tagline: '단추 달기부터 천천히 배우기', trait: 'process', process0: '천 고르기', process1: '바느질하기', process2: '단추 달기', region: '서울 마포구', when: '주말 오전' };
const openOnly = { ...noFilter(), status: '모집 중만' };
// 화면 번호는 기획 문서(structure.md)와 같다. S08-1처럼 뒤에 붙은 번호는 같은 화면의 다른 상태이고, S01-1과 S07-1은 S01과 S07 바로 다음 화면이다.
// SCREENS의 이름(s01, e1 등)은 코드 안에서만 쓰는 이름이라 화면 번호와 다르다.
// CORE는 이번 범위의 화면 12개다
const CORE = [
  ['S01 시작', { ...newState(), screen: 'start' }],
  ['S01-1 나이대', { screen: 'age' }],
  ['S05 관심사 선택', { screen: 's01' }],
  ['S06 기대하는 경험', { screen: 's02' }],
  ['S07 활동 지역', { screen: 's03' }],
  ['S07-1 설정 완료', { screen: 'ready' }],
  ['S08 홈', { screen: 's04' }],
  ['S09 모임 상세', { screen: 's07' }],
  ['S15 활동 일정', { screen: 's08' }],
  ['S21 활동 후기', { screen: 'record', recordFrom: 's08' }],
  ['S11 참여 신청', { screen: 's11', reasons: [REASONS[0]], agree: true }],
  ['S12 신청 완료', { screen: 's12', status: applied }],
];
// 고르면 그 화면의 상태로 바로 간다
const JUMPS = [
  ['이번 범위', CORE],
  ['그 밖의 화면', [
    ['S02 소개: 추천', { ...newState(), screen: 'intro', intro: 0 }],
    ['S03 소개: 후기', { ...newState(), screen: 'intro', intro: 1 }],
    ['S04 소개: 신청', { ...newState(), screen: 'intro', intro: 2 }],
    ['S10 참여 후기', { screen: 's09' }],
    ['S13 모임 찾기', { screen: 's05', filter: two() }],
    ['S14 필터', { screen: 's06', filter: two(), draft: evening }],
    ['S16 후기 전체 보기', { screen: 's10' }],
    ['S17 마이', { screen: 's13', status: applied }],
    ['S19 채팅', { screen: 'chat', status: applied }],
    ['S20 모임 만들기', { screen: 'make' }]]],
  ['화면의 다른 상태', [
    ['S01-2 참여할 수 없는 나이', { screen: 'age', age: '70세 이상', done: false, interests: [], region: null }],
    ['S08-1 관심사 미설정', { screen: 'e1', done: false, interests: [], region: null }],
    ['S08-2 관심사 고르기', { homeChip: '클라이밍' }],
    ['S08-3 활동 지역 바꾸기', { regionOpen: true }],
    ['S08-4 모임 저장', { saved: ['climb'] }, () => toast(SAVED_NOTE)],
    ['S08-5 추천 모임 없음', { interests: ['독서·문해력'] }],
    ['S08-6 신청한 뒤 홈', { status: applied }],
    ['S08-7 관심사 수정', { screen: 'edit', profile: copyProfile(ME()) }],
    ['S09-1 모집 마감', { screen: 's07', status: closed }],
    ['S09-2 신청 중 모집 마감', { screen: 's07', status: closed, missed: 'a1' }],
    ['S09-3 다른 일정도 없음', { screen: 's07', status: closed, hasA2: false }],
    ['S09-4 신청 후 상세', { screen: 's07', status: applied }],
    ['S09-5 AI 툴 상세', { screen: 's07', sel: 't1' }],
    ['S09-6 뜨개질 상세', { screen: 's07', sel: 'k1' }],
    ['S21-1 AI 툴 활동 후기', { screen: 'record', sel: 't1' }],
    ['S21-2 뜨개질 활동 후기', { screen: 'record', sel: 'k1' }],
    ['S11-1 남은 항목 안내', { screen: 's11' }],
    ['S11-2 신청 전 나이대', { screen: 'applyAge', age: null, done: false, interests: [], region: null }],
    ['S13-1 결과 없음', { screen: 's05', filter: two({ region: ['서울 용산구'] }) }],
    ['S13-2 필터를 적용한 목록', { screen: 's05', filter: evening }],
    ['S13-3 키워드를 켠 목록', { screen: 's05', filter: two(), keys: ['퇴근 후'] }],
    ['S13-4 모집 중인 다른 모임', { screen: 's05', filter: openOnly, status: closed, hasA2: false }],
    ['S13-5 불러오기 실패', { screen: 'e5' }],
    ['S15-1 신청한 뒤 활동 일정', { screen: 's08', status: applied }],
    ['S19-1 채팅방', { screen: 'room' }],
    ['S20-1 모임 만들기 완료', { screen: 'made', made: [sample] }]]],
];
const jumpList = JUMPS.flatMap(([, list]) => list);

function start(state) {
  clearTimeout(waiting); stopTyping(); hideToast();
  S = structuredClone(state);
  drawn = null;
  render();
  if (scroller()) scroller().scrollTop = 0;
}
// 이번 범위 밖에서 보고 있는 화면의 번호
function otherNo() {
  if (S.screen === 'intro') return `S0${S.intro + 2}`;
  if (S.screen === 'age') return 'S01-2';
  if (S.screen === 'record') return { ai: 'S21-1', knit: 'S21-2' }[current().id];
  if (S.screen === 's05') return findGroups(S.filter).length ? 'S13' : 'S13-1';
  if (S.screen === 's07') return S.status[S.sel] === 'pending' ? 'S09-4' : S.status[S.sel] === 'confirmed' ? 'S09' : S.status[S.sel] === 'open' ? { climb: 'S09', ai: 'S09-5', knit: 'S09-6' }[current().id] : S.missed === S.sel ? 'S09-2' : otherOpenActivity() ? 'S09-1' : 'S09-3';
  return { e1: 'S08-1', applyAge: 'S11-2', edit: 'S08-7', e5: 'S13-5', s06: 'S14', s09: 'S10', s10: 'S16', s13: 'S17', chat: 'S19', room: 'S19-1', make: 'S20', made: 'S20-1' }[S.screen];
}
// 지금 보는 화면이 이번 범위의 몇 번째인지. 그 밖의 화면이면 마지막으로 본 위치를 기억한다
let coreAt = 0;
function syncTools() {
  const at = CORE.findIndex(([, c]) => c.screen === S.screen && (S.screen !== 'age' || !ageOut()) && (S.screen !== 'record' || current().id === 'climb') && (S.screen !== 's07' || S.status[S.sel] === 'open' && current().id === 'climb'));
  if (at >= 0) coreAt = at;
  $('#core-now').textContent = (at >= 0 ? CORE[at] : jumpList.find(([name]) => name.startsWith(`${otherNo()} `)))[0];
  $('#core-prev').disabled = at === 0;
  $('#core-next').disabled = at === CORE.length - 1;
  $('#set-load').value = S.loadResult;
  $('#set-send').value = S.sendResult;
  $('#set-a1').value = S.status.a1;
  $('#set-a2').value = S.hasA2 ? 'yes' : 'no';
}
$('#jump').innerHTML = '<option value="">화면 고르기</option>' + JUMPS.map(([group, list]) =>
  `<optgroup label="${group}">${list.map(item => `<option value="${jumpList.indexOf(item)}">${item[0]}</option>`).join('')}</optgroup>`).join('');
function jump(i) {
  const [, state, after] = jumpList[i];
  start({ ...ME(), ...state });
  if (after) after();
}
$('#jump').onchange = e => { if (e.target.value !== '') jump(e.target.value); };
$('#core-prev').onclick = () => { $('#jump').value = ''; jump(Math.max(0, coreAt - 1)); };
$('#core-next').onclick = () => { $('#jump').value = ''; jump(Math.min(CORE.length - 1, coreAt + 1)); };
$('#restart').onclick = () => { $('#jump').value = ''; start(newState()); };
$('#demo').onclick = () => { $('#jump').value = ''; start(ME()); };
$('#set-load').onchange = e => { S.loadResult = e.target.value; };
$('#set-send').onchange = e => { S.sendResult = e.target.value; };
// 신청할 수 없는 상태로 바꾸면 신청 화면에서 상세로 돌려보낸다
function afterStatusChange() {
  const leaving = ['s11', 'applyAge'].includes(S.screen) && S.status[S.sel] !== 'open' || S.screen === 's12' && S.status[S.sel] !== 'pending';
  if (leaving) { clearTimeout(waiting); S.sending = false; go('s07'); } else render();
}
$('#set-a1').onchange = e => { S.status.a1 = e.target.value; S.missed = null; afterStatusChange(); };
$('#set-a2').onchange = e => {
  S.hasA2 = e.target.value === 'yes';
  if (!S.hasA2 && S.sel === 'a2') S.sel = 'a1';
  afterStatusChange();
};

render();
