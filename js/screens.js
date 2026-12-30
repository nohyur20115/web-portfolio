// 화면별 모양. S(현재 상태)를 읽어 HTML 문자열을 만든다. 상태는 app.js에서만 바꾼다.

/* ── 상태에서 계산하는 값 ── */
const sortInterests = list => [...INTEREST_ORDER.filter(x => list.includes(x)), ...list.filter(x => !INTEREST_ORDER.includes(x))];
const shortRegion = r => r.replace('서울 ', '');
const isNear = g => S.done && g.region === S.region;
const isMine = g => S.done && S.interests.includes(g.interest);
const groupById = id => GROUPS.find(g => g.id === id);
const groupOf = a => groupById(ACTIVITIES[a].group);
const current = () => groupOf(S.sel); // 상세와 신청 화면에서 보고 있는 모임
const reviewOf = g => REVIEWS.find(r => r.group === g.id);
const activityIds = g => Object.keys(ACTIVITIES).filter(a => ACTIVITIES[a].group === g.id && (a !== 'a2' || S.hasA2));
const isApplied = a => ['pending', 'confirmed'].includes(S.status[a]);
const appliedIds = () => GROUPS.flatMap(activityIds).filter(isApplied);
const cardActivity = g => activityIds(g).find(isApplied) || activityIds(g)[0]; // 카드에는 신청한 활동을, 없으면 가장 가까운 활동을 보여 준다
const isRecruiting = g => S.status[activityIds(g)[0]] !== 'closed';
const otherOpenActivity = () => activityIds(current()).find(a => S.status[a] === 'open');
const activityTime = a => `${ACTIVITIES[a].day} ${ACTIVITIES[a].time}`;
const activityStart = a => `${ACTIVITIES[a].day} ${ACTIVITIES[a].time.slice(0, 5)}`;

const activityBadge = (a, long) =>
  ({ closed: '모집 마감', pending: '승인 대기 중', confirmed: '참여 확정' })[S.status[a]] || `모집 중 · ${ACTIVITIES[a].left}자리${long ? ' 남음' : ''}`;
const badgeIcon = a => (S.status[a] === 'pending' ? 'clock' : '');

const noFilter = () => ({ status: '전체', interest: [], region: [], when: [] });
const countFilters = f => (f.status !== '전체') + !!f.interest.length + !!f.region.length + !!f.when.length;
// 같은 종류의 조건은 하나만 맞아도 되고, 다른 종류는 모두 맞아야 한다
function findGroups(f) {
  const word = S.query.replace(/\s/g, '').toLowerCase();
  return GROUPS.filter(g =>
    (f.status === '전체' || isRecruiting(g))
    && (!f.interest.length || f.interest.includes(g.interest))
    && (!f.region.length || f.region.includes(g.region))
    && (!f.when.length || f.when.some(w => WHEN[w](g)))
    && S.keys.every(k => KEYWORDS[k](g))
    && (!word || (g.name + g.interest + g.region + g.search).replace(/\s/g, '').toLowerCase().includes(word)));
}

/* ── S01 시작, S02~S04 소개(범위 밖) ── */
const startScreen = () => `<div class="cover">${photo('knit', [50, 40])}<span class="shade cover-shade"></span>
  ${statusBar()}<h1 class="cover-title">처음 가는 모임도 <br>걱정 없이</h1><p class="cover-sub">다녀온 사람들의 활동 기록을 먼저 보고<br>나에게 맞는 모임을 찾아보세요</p>
  <div class="cover-buttons">${button('내 관심사 설정하기', act('go', 'age'))}<button type="button" class="later" ${act('skip')}>먼저 둘러보기</button></div></div>`;

// 소개 화면마다 메시지 하나와 앱 미리보기 하나. 미리보기의 칩은 실제 화면과 같은 모양을 쓴다
const miniChip = (text, on) => `<span class="chip ${on ? 'on' : ''}">${on ? icon('check', 16, 1.8) : ''}<span>${text}</span></span>`;
const INTROS = [
  ['좋아하는 것만 고르면<br>모임을 추천해요', '왜 추천했는지도 함께 알려드려요', () => `<h3>관심사에 맞는 모임</h3><div class="chips">${['전체', '클라이밍', 'AI 툴'].map((t, i) => miniChip(t, !i)).join('')}</div>
    <div class="mini-card">${photo('climb', [68, 62, 1.53])}<div><h3>${GROUPS[0].name}</h3><p class="cap sub">${activityStart('a1')} · ${GROUPS[0].cost}</p><p class="cap mid mt8">‘클라이밍’에 관심 있고, 마포구에서 열려요</p></div></div>`],
  ['어떤 분위기인지<br>사진으로 먼저 봐요', '다녀온 분들이 익명으로 남긴 후기예요', () => `<h3>먼저 참여한 분의 후기</h3>
    <div class="mini-card mt12">${photo('climb', [63, 74, 2.04])}<div><p>${REVIEWS[0].words}</p><p class="cap sub mt8">익명 참여자 · 참여 확인</p></div></div>`],
  ['신청은<br>한 화면이면 끝나요', '운영자가 보통 1일 안에 확인해요', () => `<h3>참여하고 싶은 이유</h3><p class="cap sub">하나만 골라도 돼요.</p>
    <div class="chips">${REASONS.map((t, i) => miniChip(t, !i)).join('')}</div>
    <p class="check-row label mt16"><span class="checkbox on">${icon('check', 16, 2.2)}</span>운영 규칙을 확인했어요</p><p class="mini-btn">신청 보내기</p>`],
];
const progress = step => `<div class="progress" role="img" aria-label="4단계 중 ${step}단계">${[1, 2, 3, 4].map(i => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>`;
// 소개는 점, 처음 설정은 막대로 표시해서 서로 다른 단계로 보이게 한다
const introTop = () => `<header class="top intro-top"><span></span><div class="dots" role="img" aria-label="소개 ${INTROS.length}개 중 ${S.intro + 1}번째">${INTROS.map((_, i) => `<i class="${i === S.intro ? 'on' : ''}"></i>`).join('')}</div>
  <span>${S.intro < INTROS.length - 1 ? `<button type="button" class="label mid" ${act('go', 'age')}>건너뛰기</button>` : ''}</span></header>`;
const intro = () => `${statusBar()}${introTop()}
  <div class="intro" data-swipe="intro" tabindex="0" role="group" aria-label="앱 소개 ${S.intro + 1} / ${INTROS.length}, 좌우 화살표로 넘기기">
    <div class="track full" style="transform:translateX(${-S.intro * 100}%)">${INTROS.map(([title, sub, preview], i) => `<section class="intro-page" aria-hidden="${i !== S.intro}"><h1 class="big">${title}</h1><p class="intro-sub">${sub}</p><div class="preview" aria-hidden="true"><div class="mini">${preview()}</div></div></section>`).join('')}</div></div>
  ${footer('', button(S.intro < INTROS.length - 1 ? '다음' : '시작하기', act('intro-next')), 'bare')}`;

/* ── S01-1, S05~S07 처음 설정 ── */
const SETUP = ['age', 's01', 's02', 's03'];
const ageOut = () => !!S.age && !AGES_IN.includes(S.age);
const setupScreen = (step, title, sub, body, note, next) => `
  ${statusBar()}
  ${progress(step)}
  <header class="top setup"><span>${step > 1 ? `<button type="button" class="icon-btn" aria-label="뒤로" ${act('go-back', SETUP[step - 2])}>${icon('arrow-left', 24, 1.8)}</button>` : ''}</span><span><button type="button" class="label mid" ${act('skip')}>나중에 하기</button></span></header>
  <div class="body"><h1 class="big">${title}</h1><p class="sub mt8 mb20">${sub}</p>${body}</div>
  ${footer(note, next, 'bare')}`;

const chipGroup = (items, isOn, name) => `<div class="chips">${items.map(t => chip(t, isOn(t), act(name, t))).join('')}</div>`;

// 나이대를 고르기만 하고 본인 확인은 하지 않는다. 25~69세 밖이면 둘러보기로 안내한다
const ageBody = () => `<div class="tiles">${AGES.map(t => {
    const on = S.age === t;
    return `<button type="button" class="tile plain ${on ? 'on' : ''}" aria-pressed="${on}" ${act('age', t)}>${on ? icon('check', 18, 2) : ''}<span>${t}</span></button>`;
  }).join('')}</div>${ageOut() ? `<div class="note mt16" role="alert"><h3>지금은 25~69세만 참여할 수 있어요</h3><p class="label mid mt4">참여 신청은 할 수 없지만, 모임과 활동 후기는 둘러볼 수 있어요.</p></div>` : ''}`;
const ageNote = () => (ageOut() ? '' : S.age ? `${S.age}를 선택했어요` : '하나를 골라 주세요');
const age = () => setupScreen(1, '나이대를<br>알려주세요', '25~69세가 함께하는 모임이에요. 고른 나이대는 다른 사람에게 보이지 않아요.', ageBody(), ageNote(),
  ageOut() ? button('모임 둘러보기', act('skip')) : button('다음', act('go', 's01'), { off: !S.age }));

const breakable = t => t.replace('·', '·<wbr>'); // 긴 이름은 가운뎃점 뒤에서 줄을 바꾼다
const s01 = () => setupScreen(2, '요즘 관심 있는 활동은<br>무엇인가요?', '여러 개 고를 수 있어요. 고른 관심사로 홈에서 모임을 추천해 드려요.',
  INTEREST_GROUPS.map(([name, list]) => `<section class="tile-group"><h2>${name}</h2><div class="tiles">${list.map(([t, ic]) => {
    const on = S.interests.includes(t);
    return `<button type="button" class="tile ${on ? 'on' : ''}" aria-pressed="${on}" ${act('interest', t)}>${icon(on ? 'check' : ic, 24, on ? 2 : 1.75)}<span>${breakable(t)}</span></button>`;
  }).join('')}</div></section>`).join(''),
  `${S.interests.length}개 선택했어요`, button('다음', act('go', 's02'), { off: !S.interests.length }));

const s02 = () => setupScreen(3, '어떤 경험을<br>기대하나요?', '아직 추천에는 반영되지 않아요.',
  `<h2>참여 목적</h2>${chipGroup(PURPOSES, t => S.purposes.includes(t), 'purpose')}
   <h2 class="section">선호하는 교류 방식</h2>${chipGroup(STYLES, t => S.style === t, 'style')}`,
  '고르지 않아도 되고, 나중에 바꿀 수 있어요', button('다음', act('go', 's03')));

const foundRegions = () => REGIONS.filter(r => r.replace(/\s/g, '').includes(S.regionQuery.replace(/\s/g, '')));
const s03 = () => setupScreen(4, '주로 활동할 지역은<br>어디인가요?', '지금은 서울 네 지역 중에서 고를 수 있어요.',
  `<label class="search mb12">${icon('search', 20)}<input id="region-query" type="search" placeholder="지역 이름으로 검색" aria-label="지역 이름으로 검색" autocomplete="off"></label>
   ${foundRegions().length ? `<div class="options">${foundRegions().map(r => option(r, S.region === r, act('region', r))).join('')}</div>` : '<p class="sub mt20" role="status">찾는 지역이 없어요. 지금은 서울 네 지역에서 고를 수 있어요.</p>'}`,
  [sortInterests(S.interests).join(' · '), S.region].filter(Boolean).join(' / '),
  button('설정 완료', act('go', 'ready'), { off: !S.region }));

/* ── S07-1 설정 완료 ── */
const ready = () => `${statusBar()}<div class="body ready"><span class="ready-mark">${icon('check', 32, 2)}</span><h1 class="big">지우님을 위한 준비가<br>완료됐어요</h1><p class="sub mt8">활동 경험이 잘 드러나는 모임부터 보여드릴게요.</p>
  <div class="note roomy mt20">${facts([['나이대', S.age ? `${S.age} <span class="cap sub">나만 볼 수 있어요</span>` : '고르지 않았어요'], ['관심 활동', sortInterests(S.interests).join(' · ')], ['참여 목적', S.purposes.join(' · ') || '고르지 않았어요'], ['교류 방식', S.style || '고르지 않았어요'], ['활동 지역', S.region]], 'wide')}</div></div>
  ${footer('', button('관심 모임 둘러보기', act('finish-setup')), 'bare')}`;

/* ── S08-7 관심사 수정: 처음 설정에서 고른 것을 한 화면에서 고친다 ── */
const editProfile = () => {
  const p = S.profile, none = !p.interests.length;
  return `${statusBar()}<header class="top"><span><button type="button" class="icon-btn" aria-label="닫기" ${act('close-edit')}>${icon('x', 24, 1.8)}</button></span><h1 class="title">관심사 수정</h1><span></span></header>
    <div class="body"><h2 class="mt4">관심 있는 활동 (필수)</h2><p class="cap sub">고른 관심사로 홈에서 모임을 추천해 드려요.</p>${INTEREST_GROUPS.map(([name, list]) => `<h3 class="mt14">${name}</h3>${chipGroup(list.map(([t]) => t), t => p.interests.includes(t), 'edit-interest')}`).join('')}
    <h2 class="section">참여 목적</h2><p class="cap sub">참여 목적과 교류 방식은 아직 추천에 반영되지 않아요.</p>${chipGroup(PURPOSES, t => p.purposes.includes(t), 'edit-purpose')}
    <h2 class="section">선호하는 교류 방식</h2>${chipGroup(STYLES, t => p.style === t, 'edit-style')}
    <h2 class="section">활동 지역</h2>${chipGroup(REGIONS, t => p.region === t, 'edit-region')}
    <h2 class="section">나이대</h2><p class="cap sub">다른 사람에게 보이지 않아요.</p>${chipGroup(AGES_IN, t => p.age === t, 'edit-age')}</div>
    ${footer(none ? '관심 있는 활동을 하나 이상 골라 주세요' : `관심사 ${p.interests.length}개 선택했어요`, button('수정 완료', act('save-edit'), { off: none }))}`;
};

/* ── S08 홈, S08-1 관심사 미설정 ── */
const homeTop = () => `${statusBar()}<header class="top"><span class="logo">LOGO</span><button type="button" class="link label" id="region-button" ${act('open-region')}>${S.region || '지역 선택'}${icon('chevron-down', 16)}</button></header>`;
const homeSearch = () => searchLink('어떤 활동을 해보고 싶나요?', act('search'));

const regionSheet = () => !S.regionOpen ? '' : `
  <div class="dim" ${act('close-region')}></div>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="활동 지역">
    <div class="row mb16"><h2>활동 지역</h2><button type="button" class="label mid" ${act('close-region')}>닫기</button></div>
    <div class="options">${REGIONS.map(r => option(r, S.region === r, act('region-now', r))).join('')}</div>
  </div>`;

// 만드는 과정이 있는 모임은 홈 카드 아래에 단계별 사진을 같이 보여 준다
const processThumbs = g => (g.intro.type !== 'process' ? '' : `<div class="situations thumbs" ${act('open', g.id)}>${g.intro.steps.map(([t, , c]) => `<div>${photo(g.id, c)}<span class="cap mid">${t}</span></div>`).join('')}</div>`);
const bigCard = g => {
  const a = cardActivity(g);
  return `<div class="photo-card" ${act('open', g.id)}>${photo(g.id, g.crops.card, {
    cls: 'tall',
    inner: `${badge(activityBadge(a, true), { cls: 'at-top', ic: badgeIcon(a) })}${saveOnPhoto(g.id, 'at-right')}
      <div class="band"><h3><button type="button" ${act('open', g.id)}>${g.name}</button></h3><p class="value">${activityTime(a)}</p><p class="value">${g.region}${isNear(g) ? ' · 내 활동 지역' : ''} · ${g.cost}</p><p class="value">${g.trait.join(' ')}</p>${firstNote(g)}</div>`,
  })}</div>`;
};
const smallCard = (g, note = '') => {
  const a = cardActivity(g);
  return `<div class="item" ${act('open', g.id)}>${photo(g.id, g.crops.small, { inner: saveOnPhoto(g.id, 'small at-right') })}
    <div class="grow"><p class="state ${S.status[a] === 'closed' ? 'sub' : ''}">${activityBadge(a, true)}</p><h3><button type="button" ${act('open', g.id)}>${g.name}</button></h3>
    ${facts([['일정', activityStart(a)], ['지역', g.region], ['비용', g.cost], g.trait])}${firstNote(g)}${note ? `<p class="cap mid mt4">${note}</p>` : ''}</div></div>`;
};

// 홈에 보여 줄 모임. "전체"는 고른 관심사의 모임 모두, 관심사를 고르면 그 관심사의 모임만
function homeGroups() {
  const list = S.homeChip === '전체'
    ? GROUPS.filter(g => S.interests.includes(g.interest))
    : GROUPS.filter(g => g.interest === S.homeChip);
  const empty = !list.length;
  return { empty, list: (empty ? GROUPS.filter(isRecruiting) : list).sort((a, b) => isNear(b) - isNear(a)) };
}
const homeReviews = () => REVIEWS.filter(r => homeGroups().list.some(g => g.id === r.group));

// 후기 문장과 작성 정보. 후기가 나오는 모든 화면에서 같은 모양을 쓴다
const reviewText = (words, by) => `<p class="quote">${words}</p>${by ? `<p class="cap sub mt4">${by}</p>` : ''}`;
const reviewLink = (text, action) => link(text, action, 'cap mid');

const reviewBy = (r, extra = '') => `익명 참여자 · 참여 확인${extra} · ${r.date}`;
const reviewStrip = () => {
  const list = homeReviews();
  if (!list.length) return '<p class="label mid mt12">아직 참여 후기가 없어요</p>';
  const at = Math.min(S.review, list.length - 1);
  return `<div class="strip" data-swipe="review" tabindex="0" role="group" aria-label="후기 ${at + 1} / ${list.length}, 좌우 화살표로 넘기기">
      <div class="track" style="--at:${at}">${list.map((r, i) => `<div class="review-card" aria-hidden="${i !== at}">${photo(r.group, groupById(r.group).crops.review)}${reviewText(r.words, reviewBy(r))}<div class="mt8">${reviewLink('활동 과정 보기', act('record', r.group))}</div></div>`).join('')}</div></div>`;
};

const SITUATION = [['혼자 참여', 'climb', [58, 68, 1.7]], ['소규모', 'knit', [50, 40, 1]], ['주말', 'ai', [72, 0, 1.3]], ['퇴근 후', 'climb', [25, 32, 1.4]]];
const s04 = () => {
  const { empty, list } = homeGroups();
  const reason = g => `‘${g.interest}’에 관심 있${isNear(g) ? `고, ${shortRegion(g.region)}에서 열려요` : '어요'}`;
  const cards = list.map((g, i) => (i ? smallCard(g, empty ? '' : reason(g)) : bigCard(g) + (empty ? '' : why(reason(g)))) + processThumbs(g)).join('');
  return `<div class="page" ${S.regionOpen ? 'inert' : ''}>${homeTop()}<div class="body">${homeSearch()}
    <h2 class="mt16">어떤 상황에서 참여하고 싶나요?</h2>
    <div class="situations">${SITUATION.map(([t, p, c]) => `<button type="button" ${act('keyword-only', t)}>${photo(p, c)}<span class="cap">${t}</span></button>`).join('')}</div>
    <div class="row mt20"><h2 class="lead"><span class="accent">지우님의 관심사</span>에 맞는 모임</h2>${link('관심사 수정', act('edit'), 'cap mid')}</div>
    ${chipGroup(['전체', ...sortInterests(S.interests)], t => S.homeChip === t, 'home-chip')}
    ${empty ? `<div class="note mt12"><h3>고른 관심사의 모임이 아직 없어요</h3><p class="label mid mt4 mb12">관심사를 더 고르거나, 지금 모집 중인 다른 모임을 둘러보세요.</p>${button('관심사 추가하기', act('edit'))}</div><h2 class="section lead">지금 모집 중인 모임</h2>` : ''}
    <div class="home-list">${cards}</div>
    <div class="center mt16">${link('모임 더 보기', act('more'), 'label')}</div>
    <div class="line"></div>
    <div class="row mt20"><h2>먼저 다녀온 분들의 후기</h2>${reviewLink('후기 전체 보기', act('soon'))}</div>
    ${reviewStrip()}</div>${bottomNav('홈')}</div>${regionSheet()}`;
};

const e1 = () => `<div class="page" ${S.regionOpen ? 'inert' : ''}>${homeTop()}<div class="body">${homeSearch()}
    <h2 class="mt16">어떤 상황에서 참여하고 싶나요?</h2>
    <div class="chips tight">${Object.keys(KEYWORDS).map(t => chip(t, false, act('keyword-only', t))).join('')}</div>
    <div class="note section roomy"><h2>관심사를 알려주시면<br>맞는 모임을 추천해 드려요</h2><p class="label mid mt8 mb16">나이대, 관심사, 기대하는 경험, 활동 지역을 고르면 돼요.</p>${button('관심사 설정하기', act('go', 'age'))}</div>
    <h2 class="section lead">지금 모집 중인 모임</h2>
    ${smallCard(GROUPS.find(isRecruiting))}
    <div class="center mt16">${link('모임 더 보기', act('more-all'), 'label')}</div></div>${bottomNav('홈')}</div>${regionSheet()}`;

/* ── S13 모임 찾기, S13-1 결과 없음 ── */
const gridCard = g => {
  const a = cardActivity(g);
  const inner = badge(activityBadge(a), { cls: 'small at-bottom', ic: badgeIcon(a) }) + saveOnPhoto(g.id, 'small at-right');
  return `<div class="grid-card" ${act('open', g.id)}>${photo(g.id, g.crops.small, { inner })}
    <h3><button type="button" ${act('open', g.id)}>${g.name}</button></h3>
    ${facts([['일정', ACTIVITIES[a].short], ['지역', g.region], ['비용', g.cost], g.trait])}${firstNote(g)}
    ${isMine(g) ? why(g.interest + (isNear(g) ? ` · ${shortRegion(g.region)}` : '')) : ''}</div>`;
};
const emptyState = (ic, title, text, buttons) => `<div class="empty">${icon(ic, 32, 1.8)}<h2 class="lead">${title}</h2><p class="sub mt8 mb20">${text}</p>${buttons}</div>`;

const s05 = () => {
  const f = S.filter, list = findGroups(f), n = countFilters(f), word = S.query.trim();
  const filterChip = chip(n ? `필터 ${n}` : '필터', n > 0, act('open-filter'), { ic: 'sliders-horizontal' });
  const named = (name, a) => (a.length ? `${name}: ${a[0]}${a.length > 1 ? ` 외 ${a.length - 1}개` : ''}` : name);
  const drop = (kind, v, text = v) => chip(text, false, act('drop', `${kind}|${v}`), { close: true });
  const body = list.length
    ? `<div class="chips tight">${filterChip}${chip(named('관심사', f.interest), false, act('open-filter', 'interest'))}${chip(named('지역', f.region), false, act('open-filter', 'region'))}${chip(named('일정', f.when), false, act('open-filter', 'when'))}</div>
       <p class="cap sub mt12">상황별 키워드</p><div class="chips tight mt6">${Object.keys(KEYWORDS).map(k => chip(k, S.keys.includes(k), act('keyword', k))).join('')}</div>
       <div class="line"></div><h2 class="lead mt16" role="status">${word ? `‘${esc(word)}’ 검색 결과 ${list.length}개` : f.interest.length === 1 ? `‘${f.interest[0]}’ 모임 ${list.length}개` : `모임 ${list.length}개`}</h2>
       <div class="grid">${list.map(gridCard).join('')}</div>`
    : `<div class="chips tight">${filterChip}${word ? drop('query', '', `‘${word}’`) : ''}${S.keys.map(k => drop('key', k)).join('')}${f.status !== '전체' ? drop('status', f.status) : ''}${['interest', 'region', 'when'].flatMap(k => f[k].map(v => drop(k, v))).join('')}</div>
       ${emptyState('search-x', '조건에 맞는 모임이 없어요', '조건을 하나씩 지우거나 초기화해 보세요.', button('조건 초기화', act('clear-all')) + button('추천 모임 보기', act('home'), { cls: 'second' }))}`;
  return `${topBar('모임 찾기', S.fromTab ? '' : act('go-back', 'home'))}<div class="body">
    <label class="search">${icon('search', 20)}<input id="query" type="search" placeholder="모임이나 활동 검색" aria-label="모임이나 활동 검색" autocomplete="off" enterkeyhint="search"></label>${body}</div>${bottomNav('검색')}`;
};

/* ── S13-5 불러오기 실패 ── */
const e5 = () => `${topBar('모임 찾기', act('leave-error'))}<div class="body"><div class="search">${icon('search', 20)}<span>모임이나 활동 검색</span></div>
  <div class="mt80">${emptyState('wifi-off', '모임을 불러오지 못했어요', '인터넷 연결을 확인하고 다시 시도해 주세요.', button(S.loading ? '불러오는 중' : '다시 시도', act('retry'), { off: S.loading }))}</div></div>${bottomNav('검색')}`;

/* ── S14 필터 ── */
const s06 = () => {
  const d = S.draft;
  const group = (kind, title, items, isOn) => `<section data-group="${kind}"><h3 class="section">${title}</h3><div class="chips">${items.map(v => chip(v, isOn(v), act('draft', `${kind}|${v}`))).join('')}</div></section>`;
  const interests = [...new Set(['클라이밍', 'AI 툴', '공예', '독서·문해력', ...S.interests, ...d.interest])];
  return `${statusBar()}<div class="top" aria-hidden="true"><span></span><b class="title">모임 찾기</b><span></span></div><div class="dim" ${act('close-filter')}></div>
    <div class="sheet tall" role="dialog" aria-modal="true" aria-label="필터"><div class="row"><span class="w30"></span><h2>필터</h2><button type="button" class="label mid" ${act('close-filter')}>닫기</button></div>
    <div class="sheet-body">${group('status', '모집 상태', ['전체', '모집 중만'], v => d.status === v)}${group('interest', '관심사', interests, v => d.interest.includes(v))}${group('region', '지역', REGIONS, v => d.region.includes(v))}${group('when', '일정', Object.keys(WHEN), v => d.when.includes(v))}</div>
    ${footer('', `<div class="duo">${button('초기화', act('reset-draft'), { cls: 'second' })}${button(`모임 ${findGroups(d).length}개 보기`, act('apply-filter'))}</div>`)}</div>`;
};

/* ── S21 활동 후기: 지난 활동이 어떻게 진행됐는지 시간 순서로 보여 준다 ── */
const recordOf = g => RECORDS[g.id];
const recordName = g => `${recordOf(g).title} · ${recordOf(g).date}`;
const timeline = g => `<ol class="timeline">${recordOf(g).flow.map(([time, title, text, crop]) => `<li><time>${time}</time><div><b>${title}</b><p class="label mid">${text}</p>${crop ? photo(g.id, crop) : ''}</div></li>`).join('')}</ol>`;
const record = () => {
  const g = current(), d = recordOf(g), r = reviewOf(g);
  return `${topBar('활동 후기', act('go-back', S.recordFrom))}<div class="body flush">${photo(g.id, g.crops.review, { cls: 'hero', style: 'height:240px' })}
    <div class="part"><div class="badge small past">지난 활동</div><h1 class="big mt8">${d.title}</h1><div class="mt4">${link(g.name, act('record-group'), 'label')}</div>
      <ul class="when label mid"><li>${icon('calendar', 16)}${d.date} (${d.day})</li><li>${icon('clock', 16)}${d.time}</li><li>${icon('map-pin', 16)}${d.place}</li></ul></div>
    <div class="part"><div class="row"><h2 class="lead">이번 활동에서 한 일</h2><span class="cap sub">운영자 ${g.host.name}의 기록</span></div><h3 class="mt12">${d.did.replace('\n', '<br>')}</h3><p class="mid mt4">${d.text}</p>
      <div class="pair">${g.crops.record.slice(0, 2).map(c => photo(g.id, c)).join('')}</div></div>
    <div class="part"><h2>활동은 이렇게 진행됐어요</h2><p class="cap sub mt4">운영자가 등록한 진행 기록</p>${timeline(g)}</div>
    <div class="part"><h2>참여자의 이야기</h2><p class="cap sub mt4">실제 참여자의 개인적인 경험이에요</p>
      <div class="note mt12"><div class="row"><div class="person"><span class="avatar">익</span><div><p><b>익명 참여자</b></p><p class="cap sub">참여 확인 · 이 모임 첫 참여</p></div></div><span class="cap sub">${r.date}</span></div>
      ${reviewText(r.words)}<div class="mt10">${facts([['좋았던 점', r.good.slice(0, 2).join(', ')], ['아쉬운 점', r.bad]], 'plain')}</div><div class="mt10">${reviewLink('후기 전체 읽기', act('open-review'))}</div></div></div></div>`;
};

/* ── S09 모임 상세, S15 활동 일정, S10 참여 후기, S16 후기 전체 보기 ── */
// 하단 영역은 고른 활동의 상태를 따른다
function detailFooter() {
  const a = ACTIVITIES[S.sel];
  if (ageOut() && S.status[S.sel] === 'open') return footer('지금은 25~69세만 참여할 수 있어요', button('참여 신청하기', act('none'), { off: true }));
  const [note, text, off] = {
    open: [`${activityStart(S.sel)} · ${current().cost} · ${a.left}자리 남음`, '참여 신청하기'],
    pending: ['운영자가 신청 내용을 확인하고 있어요', '승인 대기 중', true],
    confirmed: [`참여가 확정됐어요 · ${activityStart(S.sel)}`, '참여 확정', true],
    closed: otherOpenActivity() ? ['이번 활동은 모집이 끝났어요', '다른 일정 보기'] : ['모집이 끝났고, 지금은 다른 일정이 없어요', '모집 중인 모임 보기'],
  }[S.status[S.sel]];
  return footer(note, button(text, act('main'), { off }));
}
const activityFacts = status => { const g = current(); return facts([['모집', status], ['일정', activityTime(S.sel)], ['장소', g.place], ['비용', `${g.cost} (${g.costNote})`], ['참여 조건', g.who]], 'wide') + firstNote(g); };

// 모임마다 다른 소개. 클라이밍은 난이도, AI 툴은 함께 해 볼 것, 뜨개질은 만드는 과정
const INTRO_BODY = {
  level: v => `<div class="levels">${v.levels.map((t, i) => `<span class="${i === v.at ? 'on' : ''}"${i === v.at ? ' aria-current="true"' : ''}>${t}</span>`).join('')}</div>`,
  route: v => `<ol class="route">${v.stops.map(([t, s]) => `<li><b>${t}</b><span class="cap mid">${s}</span></li>`).join('')}</ol>`,
  process: (v, g) => `<ol class="process">${v.steps.map(([t, s, c], i) => `<li>${photo(g.id, c)}<b>${i + 1}. ${t}</b><p class="cap mid">${s}</p></li>`).join('')}</ol>`,
};
const groupIntro = () => { const g = current(), v = g.intro; return `<h2 class="mt18">${v.title}</h2><p class="label mid mt4">${v.text}</p>${INTRO_BODY[v.type](v, g)}`; };

// 어떤 모임인지: 소개, 교류 방식, 운영자, 규칙, 문의
const meter = (name, n) => `<div class="meter"><span class="cap sub">${name}</span><span class="dots5" role="img" aria-label="5단계 중 ${n}단계">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span></div>`;
const groupAbout = () => {
  const g = current(), h = g.host;
  return `<div class="line"></div><h2 class="mt20">어떤 모임인가요?</h2><p class="mid mt8">${g.about}</p>
    <h2 class="section">활동과 교류 방식</h2>${meter('활동', g.mix.do)}${meter('대화', g.mix.talk)}<p class="mid mt8">${g.mix.text}</p>
    <h2 class="section">운영자와 구성원</h2><div class="person mt12"><span class="avatar host">${h.name[0]}</span><div><p><b>운영자 ${h.name}</b></p><p class="cap sub">${h.career} · 구성원 ${h.members}명</p></div></div>
    <h2 class="section">운영 방식과 규칙</h2><ul class="rules mid mt8">${g.rules.map(t => `<li>${t}</li>`).join('')}</ul>
    <button type="button" class="ask" ${act('soon')}>${icon('message-question', 22)}<span class="grow"><b>가입 전 궁금한 점이 있나요?</b><span class="cap mid">운영자에게 문의하기</span></span>${icon('chevron-right', 18)}</button>`;
};

// 좌우로 넘기는 사진
const hero = (key, crops, height, inner) => `<div class="photo hero" data-swipe="${key}" tabindex="0" role="group" aria-label="사진 ${S[key] + 1} / ${crops.length}, 좌우 화살표로 넘기기" style="height:${height}px">
  <div class="track full" style="transform:translateX(${-S[key] * 100}%)">${crops.map(c => photo(current().id, c)).join('')}</div>${inner}
  <button type="button" class="counter ${key}" aria-label="다음 사진" ${act('next-photo', key)}>사진 ${S[key] + 1} / ${crops.length}</button></div>`;

const detailHero = () => { const g = current(), a = ACTIVITIES[S.sel], r = reviewOf(g); return `<div class="hero-top">${statusBar()}${photoButton('arrow-left', '뒤로', act('leave-detail'), { cls: 'hero-left' })}${saveOnPhoto(g.id, 'hero-right')}</div>
  <div class="scroll body-hero">${hero('heroPhoto', g.crops.hero, 374, `<div class="shade strong"></div>
    <div class="hero-text"><p class="cap soft">${g.interest} · ${g.region}</p><h1 class="name">${g.name}</h1><p class="label">${g.tagline}</p></div>`)}
  <div class="panel"><h2 class="lead mb10">다음 활동: ${a.title}</h2>
    ${activityFacts(S.status[S.sel] === 'confirmed' ? '<b>참여 확정</b>' : `모집 중 · ${a.left}자리 남음 (최대 ${g.max}명)`)}
    <div class="mt18">${tabs('소개')}</div>${groupIntro()}
    <div class="row section"><h2>먼저 참여한 분의 후기</h2>${reviewLink('모두 보기', act('tab', '참여 후기'))}</div>
    <div class="pair">${g.crops.pair.map(c => photo(g.id, c)).join('')}</div>${reviewText(r.words, reviewBy(r))}<div class="mt8">${reviewLink('활동 과정 보기', act('record', g.id))}</div>${groupAbout()}</div></div>${detailFooter()}`; };

const applySteps = () => `<ol class="steps">${[['참여 신청 완료', ACTIVITIES[S.sel].title], ['운영자 확인 중', '보통 1일 안에 확인돼요'], ['참여 확정', '마이 &gt; 내 모임에서 확인할 수 있어요']]
  .map(([t, s], i) => `<li><i class="${i ? '' : 'on'}">${i + 1}</i><div><p><b>${t}</b></p><p class="label mid">${s}</p></div></li>`).join('')}</ol>`;
const reviewNote = r => `<h2 class="mt16">먼저 참여한 분의 후기</h2><div class="note mt12"><div class="row"><div class="person"><span class="avatar">익</span><div><p><b>익명 참여자</b></p><p class="cap sub">참여 확인 · 이 모임 첫 참여</p></div></div><span class="cap sub">${r.date}</span></div>
  ${reviewText(r.words)}<div class="mt8">${reviewLink('후기 전체 보기', act('tab', '참여 후기'))}</div></div>`;

// 신청했거나 모집이 끝난 활동의 소개
const detailPlain = () => {
  const g = current(), closed = S.status[S.sel] === 'closed', missed = closed && S.missed === S.sel;
  return `${topBar('모임 상세', act('leave-detail'), g.id)}<div class="body">
    ${missed ? `<div class="note mb12" role="alert"><h3 class="alert">${icon('circle-alert', 18, 1.8)}신청되지 않았어요</h3><p class="label mid mt4">신청을 보내는 사이에 모집이 끝났어요.${otherOpenActivity() ? ' 고른 이유와 한마디는 남아 있어서 다른 일정에 바로 쓸 수 있어요.' : ''}</p></div>` : ''}
    ${photo(g.id, g.crops.wide, { style: `height:${closed ? (missed ? 84 : 96) : 74}px` })}
    <p class="cap sub mt12">${g.interest} · ${g.region}</p><p class="name">${g.name}</p><p class="label mid">${g.tagline}</p>
    <h2 class="lead mt16 mb10">다음 활동: ${ACTIVITIES[S.sel].title}</h2>${activityFacts(closed ? `<b>모집 마감</b> · 최대 ${g.max}명` : '<b>승인 대기 중</b>')}
    <div class="mt18">${tabs('소개')}</div>${closed ? reviewNote(reviewOf(g)) : `<h2 class="mt16 mb12">내 신청 상태</h2>${applySteps()}`}${groupIntro()}${groupAbout()}</div>${detailFooter()}`;
};
const s07 = () => (['open', 'confirmed'].includes(S.status[S.sel]) ? detailHero() : detailPlain());

const s08 = () => { const g = current(); return `${topBar(g.name, act('leave-detail'), g.id)}<div class="body"><div class="mt8">${tabs('활동 일정')}</div><h2 class="lead mt22">앞으로 열릴 활동</h2>
  ${activityIds(g).map((a, i) => {
    const on = S.sel === a;
    return `<button type="button" class="activity ${on ? 'on' : ''}" aria-pressed="${on}" ${act('pick', a)}>${photo(g.id, g.crops.activity[i], { inner: badge(activityBadge(a, true), { cls: 'at-top', ic: badgeIcon(a) }) + (on ? badge('선택한 활동', { cls: 'at-right', ic: 'check' }) : '') })}
      <div class="inside"><h3>${ACTIVITIES[a].title}</h3>${facts([['일정', activityTime(a)], ['장소', g.place], ['비용', g.cost], ['준비물', g.bring], ['취소 기한', ACTIVITIES[a].cancel]], 'wide')}</div></button>`;
  }).join('')}<h2 class="section">지난 활동</h2><button type="button" class="past-item" ${act('record', g.id)}>${photo(g.id, g.crops.review)}<span class="grow"><span class="state sub">종료된 활동</span><b class="h3">${recordOf(g).title}</b><span class="label mid">${recordOf(g).date} (${recordOf(g).day}) ${recordOf(g).time}</span><span class="label mid">${recordOf(g).place} · ${recordOf(g).cost}</span><span class="cap mid past-link">활동 과정 보기</span></span>${icon('chevron-right', 18)}</button></div>${detailFooter()}`; };

const s09 = () => { const g = current(), r = reviewOf(g); return `${topBar(g.name, act('leave-detail'), g.id)}<div class="body"><div class="mt8">${tabs('참여 후기')}</div><h2 class="lead mt22">참여 후기 1개</h2>
  <p class="cap sub mt4">후기는 익명으로 공개돼요. 운영자도 작성자를 알 수 없어요.</p>
  <button type="button" class="check-row mt12" ${act('soon')}><span class="toggle"><i></i></span><span>첫 참여자의 후기만 보기</span></button>
  ${photo(g.id, g.crops.review, { style: 'height:204px;margin-top:14px' })}
  ${reviewText(r.words, reviewBy(r, ' · 이 모임 첫 참여'))}<div class="mt10">
  ${facts([['좋았던 점', r.good.slice(0, 2).join(', ')], ['아쉬운 점', r.bad], ['활동', recordName(g)]], 'plain')}</div>
  <div class="mt10">${reviewLink('후기 전체 보기', act('open-review'))}</div><div class="line"></div>
  <div class="row mt16"><h2>운영자가 남긴 활동 기록</h2>${reviewLink('활동 과정 보기', act('record', g.id))}</div>
  <div class="thirds round mt12">${g.crops.record.map(c => photo(g.id, c, { style: 'height:88px' })).join('')}</div><p class="cap sub mt8">${recordName(g)}</p></div>${detailFooter()}`; };

const s10 = () => { const g = current(), r = reviewOf(g); return `<div class="hero-top">${statusBar()}${photoButton('arrow-left', '뒤로', act('go-back', S.reviewFrom), { cls: 'hero-left' })}</div>
  <div class="scroll body-hero">${hero('reviewPhoto', g.crops.reviewHero, 316, '<div class="shade light"></div>')}
  <div class="panel"><h1 class="h2 lead">익명 참여자의 후기</h1><p class="cap sub mt4">참여 확인 · 이 모임 첫 참여 · ${r.date}</p><p class="cap sub">${recordName(g)}</p>
  <h2 class="h3 mt12">한 줄 후기</h2>${reviewText(r.words)}
  <h2 class="h3 mt12">좋았던 점</h2><div class="chips">${r.good.map(tag).join('')}</div>
  <h2 class="h3 mt12">아쉬웠던 점</h2><div class="chips">${tag(r.bad)}</div></div></div>${detailFooter()}`; };

/* ── S11-2 신청 전 나이대: 나이대를 고르지 않고 둘러보던 사람에게만 묻는다 ── */
const applyAge = () => `${topBar('참여 신청', act('go-back', S.applyFrom))}<div class="body"><h1 class="big mt8">신청하기 전에<br>나이대를 알려주세요</h1><p class="sub mt8 mb20">25~69세가 함께하는 모임이에요. 고른 나이대는 다른 사람에게 보이지 않아요.</p>${ageBody()}</div>
  ${footer(ageNote(), ageOut() ? button('모임으로 돌아가기', act('go-back', S.applyFrom)) : button('계속 신청하기', act('go', 's11'), { off: !S.age }), 'bare')}`;

/* ── S11 참여 신청 ── */
function applyNote() {
  if (!S.reasons.length && !S.agree) return '참여 이유 선택과 규칙 확인 체크가 남았어요';
  if (!S.reasons.length) return '참여 이유 선택이 남았어요';
  if (!S.agree) return '규칙 확인 체크가 남았어요';
  return S.sendError ? '신청을 보내지 못했어요. 다시 시도해 주세요.' : '모임 가입도 함께 신청돼요. 보통 1일 안에 확인해요.';
}
const s11 = () => {
  const g = current(), ready = S.reasons.length && S.agree;
  return `${topBar('참여 신청', act('go-back', S.applyFrom))}<div class="body">
    ${photo(g.id, g.crops.wide, { style: 'height:92px', inner: `<div class="shade low"></div><div class="on-photo"><h2 class="h3">${ACTIVITIES[S.sel].title}</h2><p class="cap">${g.name}</p></div>` })}
    <div class="mt12">${facts([['일정', activityTime(S.sel)], ['장소', g.place], ['비용', g.cost], ['납부 방법', ''], ['취소 기한', ACTIVITIES[S.sel].cancel]], 'wide dense')}</div>
    <h2 class="mt16" id="reasons">참여하고 싶은 이유 (필수)</h2><p class="cap sub">하나만 골라도 돼요. 운영자가 확인할 때 참고해요.</p>
    <div class="chips reasons">${REASONS.map(t => chip(t, S.reasons.includes(t), act('reason', t))).join('')}</div>
    <label class="search mt8"><input id="word" placeholder="운영자에게 한마디 (선택)" aria-label="운영자에게 한마디 (선택)" autocomplete="off" ${S.sending ? 'disabled' : ''}></label>
    <h2 class="mt14">함께 지킬 약속</h2><ul class="rules cap mid"><li>활동과 무관한 사적 만남 권유는 제한해요.</li><li>불참 시 활동 하루 전까지 알려주세요.</li><li>다른 참여자의 사진은 동의 후 촬영해주세요.</li></ul>
    <button type="button" class="check-row mt10" id="agree" role="checkbox" aria-checked="${S.agree}" ${act('agree')}><span class="checkbox ${S.agree ? 'on' : ''}">${S.agree ? icon('check', 16, 2.2) : ''}</span><b class="label">운영 규칙과 참여 조건을 확인했어요 (필수)</b></button></div>
    ${footer(applyNote(), button(S.sending ? '보내는 중' : ready && S.sendError ? '다시 시도' : '신청 보내기', act('send'), { off: !ready || S.sending }), 'dense')}`;
};

/* ── S12 신청 완료 ── */
const s12 = () => { const g = current(); return `<div class="hero-top">${statusBar()}${photoButton('x', '닫기', act('go', 's07'), { cls: 'hero-left' })}</div>
  <div class="scroll body-hero">${photo(g.id, g.crops.done, { cls: 'hero', style: 'height:310px', inner: '<div class="shade strong"></div><div class="hero-text"><h1 class="big">참여 신청을 보냈어요</h1><p>운영자가 신청 내용을 확인하고 있어요.</p></div>' })}
  <div class="panel">${applySteps()}<div class="line inset"></div>${facts([['일정', activityTime(S.sel)], ['장소', g.place], ['자리 안내', '']], 'wide')}</div></div>
  ${footer('', button('마이에서 신청 상태 보기', act('my')) + button('다른 모임 둘러보기', act('home'), { cls: 'second' }), 'bare')}`; };

/* ── S19 채팅, S19-1 채팅방 ── */
const canChat = g => JOINED_BEFORE.includes(g.id) || activityIds(g).some(a => S.status[a] === 'confirmed');
const messagesOf = g => [...CHATS[g.id], ...(S.sent[g.id] || [])];
const chat = () => {
  const rooms = GROUPS.filter(g => canChat(g) || activityIds(g).some(isApplied));
  return `${topBar('채팅')}<div class="body"><p class="label mid mt4">참여가 확정된 모임의 사람들과 이야기할 수 있어요.</p>
    ${rooms.map(g => {
    const last = messagesOf(g).at(-1), open = canChat(g);
    return `<button type="button" class="room" ${open ? act('open-room', g.id) : act('room-wait')}>${photo(g.id, g.crops.small)}<span class="grow"><b class="h3">${g.name}</b><span class="label mid room-last">${open ? esc(last.text) : '승인을 기다리고 있어요. 확정되면 열려요.'}</span></span><span class="cap sub">${open ? last.time : ''}</span></button>`;
  }).join('')}</div>${bottomNav('채팅')}`;
};
const room = () => {
  const g = groupById(S.room);
  return `${topBar(g.name, act('go-back', 'chat'))}<div class="body"><p class="note cap mid">활동과 무관한 사적 만남 권유는 제한해요. 다른 참여자의 사진은 동의 후 올려주세요.</p>
    <ol class="messages">${messagesOf(g).map(m => `<li class="${m.who ? '' : 'mine'}">${m.who ? `<b class="cap">${m.who}</b>` : ''}<p>${esc(m.text)}</p><span class="cap sub">${m.time}</span></li>`).join('')}</ol></div>
    <div class="footer send-row"><label class="search"><input id="message" placeholder="메시지 보내기" aria-label="메시지 보내기" autocomplete="off" enterkeyhint="send"></label><button type="button" class="send-btn" aria-label="보내기" ${act('send-message')}>${icon('send-horizontal', 22)}</button></div>`;
};

/* ── S20 모임 만들기, S20-1 만들기 완료 ── */
const field = (key, label, max = 20) => `<label class="search mt8"><input data-field="${key}" maxlength="${max}" placeholder="${label}" aria-label="${label}" autocomplete="off"></label>`;
const makePhoto = src => `<img src="${src}" alt="" style="inset:0;width:100%;height:100%">`;
function makeLeft() {
  const m = S.make;
  return [[m.interest, '활동 분야'], [m.name.trim(), '모임 이름'], [m.region, '지역'], [m.when, '일정']].filter(([v]) => !v).map(([, t]) => t);
}
const make = () => {
  const m = S.make, left = makeLeft(), trait = MAKE_TRAITS[m.trait], [min, max] = MAKE_MAX;
  const one = (key, items) => chipGroup(items, t => m[key] === t, `make-${key}`);
  const step = (n, label, ic, off) => `<button type="button" class="step-btn" aria-label="${label}" ${off ? 'aria-disabled="true"' : ''} ${act('make-max', n)}>${icon(ic, 20)}</button>`;
  return `${statusBar()}<header class="top"><span><button type="button" class="icon-btn" aria-label="닫기" ${act('close-make')}>${icon('x', 24, 1.8)}</button></span><h1 class="title">모임 만들기</h1><span></span></header>
    <div class="body"><label class="make-photo mt4 ${m.photo ? 'has' : ''}">${m.photo ? makePhoto(m.photo) : ''}<span>${icon('image-plus', 20)}${m.photo ? '사진 바꾸기' : '대표 사진 넣기 (선택)'}</span><input type="file" id="make-photo" accept="image/*" aria-label="대표 사진"></label>
    <h2 class="section" data-need="활동 분야">어떤 활동인가요? (필수)</h2>${one('interest', INTERESTS.map(([t]) => t))}
    <h2 class="section" data-need="모임 이름">모임 이름 (필수)</h2>${field('name', '예: 일요일 오후 함께 뜨개질')}${field('tagline', '한 줄 소개 (선택)', 30)}
    <h2 class="section">무엇을 보여줄까요?</h2><p class="cap sub mt4">${trait ? trait.help : '모임의 특징을 하나 골라 소개에 보여줘요. 고르지 않아도 돼요.'}</p>
    <div class="chips">${Object.entries(MAKE_TRAITS).map(([k, t]) => chip(t.name, m.trait === k, act('make-trait', k))).join('')}</div>
    ${!trait ? '' : trait.levels ? `<div class="chips tight">${trait.levels.map(t => chip(t, m.level === t, act('make-level', t))).join('')}</div>` : trait.inputs.map((t, i) => field(`${m.trait}${i}`, t)).join('')}
    <h2 class="section" data-need="지역">어디에서 모이나요? (필수)</h2>${one('region', REGIONS)}
    <h2 class="section" data-need="일정">언제 모이나요? (필수)</h2>${one('when', MAKE_WHEN)}
    <div class="row section"><h2>최대 인원</h2><div class="stepper">${step(-1, '한 명 줄이기', 'minus', m.max <= min)}<b role="status">${m.max}명</b>${step(1, '한 명 늘리기', 'plus', m.max >= max)}</div></div>
    <h2 class="section">참가비</h2>${field('cost', '예: 15,000원 (비워두면 무료)')}</div>
    ${footer(left.length ? `${left.join(', ')} 항목이 남았어요` : '만든 모임은 마이에서 볼 수 있어요', button('모임 만들기', act('finish-make'), { off: left.length }), 'dense')}`;
};
// 직접 만든 모임의 카드. 고른 특성은 다른 모임 카드처럼 마지막 줄에 보여 준다
const madeTrait = m => {
  if (!m.trait) return [];
  const t = MAKE_TRAITS[m.trait], text = t.levels ? m.level : t.inputs.map((_, i) => (m[`${m.trait}${i}`] || '').trim()).filter(Boolean).join(' · ');
  return text ? [[t.name, esc(text)]] : [];
};
const madeCard = m => `<div class="item still"><div class="photo ${m.photo ? '' : 'none'}">${m.photo ? makePhoto(m.photo) : icon(INTERESTS.find(([t]) => t === m.interest)[1], 28, 1.8)}</div>
  <div class="grow"><p class="state">${m.interest} · 최대 ${m.max}명</p><h3>${esc(m.name.trim())}</h3>${m.tagline.trim() ? `<p class="label mid made-line">${esc(m.tagline.trim())}</p>` : ''}
  ${facts([['일정', m.when], ['지역', m.region], ['비용', esc(m.cost.trim()) || '무료'], ...madeTrait(m)])}</div></div>`;
const made = () => `${statusBar()}<div class="body"><h1 class="big mt20">모임을 만들었어요</h1><p class="sub mt8">마이의 ‘내가 만든 모임’에서 다시 볼 수 있어요.</p>${madeCard(S.made.at(-1))}</div>
  ${footer('', button('마이에서 보기', act('my')) + button('홈으로 가기', act('home'), { cls: 'second' }), 'bare')}`;

/* ── S17 마이 ── */
const PAST_PHOTOS = [['knit', [78, 17, 1.6]], ['ai', [60, 0]], ['climb', [58, 80, 1.3]], ['knit', [78, 62, 1.4]], ['ai', [72, 0, 1.8]]];
const s13 = () => {
  const list = appliedIds();
  return `${statusBar()}<div class="body"><div class="row"><h1 class="name">지우</h1><button type="button" class="icon-btn end" aria-label="설정" ${act('soon')}>${icon('settings', 24)}</button></div>
    <p class="label mid">${S.done ? `${sortInterests(S.interests).join(' · ')} / ${S.region}` : '관심사를 아직 고르지 않았어요'}</p><div class="mt4">${link('관심사·지역 수정', act('edit'), 'cap')}</div>
    <h2 class="lead mt16">내 모임</h2><div class="chips">${chip(`신청·참여 중 ${list.length}`, true, act('none'))}${chip('지난 활동 1', false, act('soon'))}</div>
    ${list.length ? list.map(a => { const g = groupOf(a); return `<div class="photo-card" ${act('open-applied', a)}>${photo(g.id, g.crops.card, { style: 'height:200px', inner: `${badge(activityBadge(a), { cls: 'at-top', ic: badgeIcon(a) })}<div class="band"><h3>${g.name}</h3><p class="label">${ACTIVITIES[a].title}</p><p class="value">${activityStart(a)} · ${g.place}</p></div>` })}</div><div class="mt12">${link('신청 상태 보기', act('open-applied', a), 'label')}</div>`; }).join('') : '<p class="label mid mt16">신청한 모임이 아직 없어요</p>'}
    ${S.made.length ? `<h2 class="section">내가 만든 모임</h2>${S.made.map(madeCard).join('')}` : ''}
    <div class="row mt20"><h2>지난 활동 사진</h2>${link('저장한 모임', act('soon'), 'cap mid')}</div><p class="cap sub mt4">내 활동 기록은 나만 볼 수 있어요</p>
    <div class="thirds round mt12">${photo('knit', [8, 37, 1.7], { style: 'height:150px', inner: `<div class="shade top"></div><b class="cap past-name">첫 코 잡아보기</b><button type="button" class="badge small action at-bottom" ${act('soon')}>후기 남기기</button>` })}${PAST_PHOTOS.map(([p, c]) => photo(p, c, { style: 'height:150px' })).join('')}</div></div>${bottomNav('마이')}`;
};

const SCREENS = { start: startScreen, intro, age, s01, s02, s03, s04, e1, s05, e5, s06, s07, s08, s09, s10, s11, s12, s13, chat, room, make, made, ready, record, applyAge, edit: editProfile };
