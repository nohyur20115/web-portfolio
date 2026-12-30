// 여러 화면에서 함께 쓰는 조각. 모두 HTML 문자열을 돌려준다.
// 누를 수 있는 요소는 data-act(동작 이름)와 data-val(값)을 갖고, 동작은 app.js의 ACTIONS에 있다.

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const act = (name, val) => `data-act="${name}"${val === undefined ? '' : ` data-val="${esc(val)}"`}`;

const icon = (name, size = 24, width = 1.75, filled) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const statusBar = (cls = '') => `<div class="status ${cls}" aria-hidden="true"><b>9:41</b><svg width="42" height="13" viewBox="0 0 42 13" fill="currentColor"><rect y="8.5" width="3" height="4" rx="1"/><rect x="5" y="6" width="3" height="6.5" rx="1"/><rect x="10" y="3.5" width="3" height="9" rx="1"/><rect x="15" y=".5" width="3" height="12" rx="1"/><rect x="24.5" y="1.5" width="16" height="10" rx="3" fill="none" stroke="currentColor"/><rect x="26.3" y="3.3" width="12.4" height="6.4" rx="1.6"/></svg></div>`;

// 사진. crop은 [가로 위치 %, 세로 위치 %, 확대]
const photo = (name, [x, y, zoom = 1], { inner = '', style = '', cls = '' } = {}) =>
  `<div class="photo ${cls}" style="${style}"><img src="${PHOTOS[name]}" alt="" draggable="false" style="width:${zoom * 100}%;height:${zoom * 100}%;left:${-(zoom - 1) * x}%;top:${-(zoom - 1) * y}%;object-position:${x}% ${y}%">${inner}</div>`;

const photoButton = (name, label, action, { cls = '', filled, pressed } = {}) =>
  `<button type="button" class="photo-btn ${cls}" aria-label="${label}" ${pressed === undefined ? '' : `aria-pressed="${pressed}"`} ${action}>${icon(name, cls.includes('small') ? 18 : 20, 1.8, filled)}</button>`;
const saveOnPhoto = (id, cls) => {
  const on = S.saved.includes(id);
  return photoButton('bookmark', '모임 저장', act('save', id), { cls, filled: on, pressed: on });
};

const badge = (text, { cls = '', ic = '' } = {}) => `<div class="badge ${cls}">${ic ? icon(ic, 14, 2) : ''}${text}</div>`;
// 고르면 체크가 붙고 글자가 굵어져도 칩의 너비는 그대로라 줄이 바뀌지 않는다 (.pick)
const chip = (text, on, action, { ic, close } = {}) =>
  `<button type="button" class="chip ${on ? 'on' : ''} ${ic || close ? '' : 'pick'}" aria-pressed="${!!on}" ${action}>${ic ? icon(ic, 16, 1.8) : on ? icon('check', 16, 1.8) : ''}<span data-text="${esc(text)}">${esc(text)}</span>${close ? icon('x', 14, 1.8) : ''}</button>`;
const tag = text => `<span class="chip">${text}</span>`;
const option = (text, on, action) =>
  `<button type="button" class="option ${on ? 'on' : ''}" aria-pressed="${on}" ${action}><span>${text}</span>${on ? `<span class="picked">${icon('check', 18, 1.8)}선택됨</span>` : ''}</button>`;
const link = (text, action, cls = 'label mid', ic = 'chevron-right') => `<button type="button" class="link ${cls}" ${action}>${text}${icon(ic, 16)}</button>`;
const button = (text, action, { cls = '', off } = {}) =>
  `<button type="button" class="btn ${cls} ${off ? 'off' : ''}" ${off ? 'aria-disabled="true"' : ''} ${action}>${text}</button>`;

const footer = (note, buttons, cls = '') => `<div class="footer ${cls}">${note ? `<p role="status">${note}</p>` : ''}${buttons}</div>`;
const bottomNav = current => `<nav class="nav footer-area">${[['홈', 'house', 'home'], ['검색', 'search', 'search-tab'], ['만들기', 'circle-plus', 'make'], ['채팅', 'message-circle', 'chat'], ['마이', 'user-round', 'my']]
  .map(([t, i, a]) => `<button type="button" class="${t === current ? 'on' : ''}" ${t === current ? 'aria-current="page"' : ''} ${act(a)}>${icon(i, 24, t === current ? 2 : 1.75)}<span>${t}</span></button>`).join('')}</nav>`;

// 하단 메뉴로 바로 연 화면은 backAction을 비워서 뒤로 버튼을 두지 않는다
const topBar = (title, backAction, saveId) => {
  const on = S.saved.includes(saveId);
  return `${statusBar()}<header class="top"><span>${backAction ? `<button type="button" class="icon-btn" aria-label="뒤로" ${backAction}>${icon('arrow-left', 24, 1.8)}</button>` : ''}</span><h1 class="title">${title}</h1><span>${saveId ? `<button type="button" class="icon-btn" aria-label="모임 저장" aria-pressed="${on}" ${act('save', saveId)}>${icon('bookmark', 22, 1.8, on)}</button>` : ''}</span></header>`;
};
const tabs = current => `<div class="tabs">${['소개', '활동 일정', '참여 후기']
  .map(t => `<button type="button" class="${t === current ? 'on' : ''}" ${t === current ? 'aria-current="true"' : ''} ${act('tab', t)}>${t}</button>`).join('')}</div>`;

// 이름과 값 목록. 값이 비어 있으면 아직 정해지지 않은 내용이라 회색 막대를 둔다
const facts = (rows, cls = '') => `<dl class="facts ${cls}">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v || '<i class="blank"></i>'}</dd>`).join('')}</dl>`;
const searchLink = (text, action) => `<button type="button" class="search" ${action}>${icon('search', 20)}<span>${esc(text)}</span></button>`;
// 처음 와도 되는지 알려 주는 한 줄
const firstNote = g => `<p class="first cap">${icon('check', 16, 2)}<span>${g.first}</span></p>`;
const why = text => `<div class="why"><b>추천 이유</b>&nbsp; ${text}</div>`;
