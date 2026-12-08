(() => {
  const CFG = window.CONFIG || {};
  const MASCOT = CFG.MASCOT_NAME || '별이';

  /* ---------- 섬(영역)별 화면 설정 (자기평가와 같은 섬) ---------- */
  const META = {
    study:   { island: '배움 섬', emoji: '📘', color: '#2f8fd8', light: '#e3f0fb' },
    role:    { island: '책임 섬', emoji: '🧹', color: '#d9568a', light: '#fce6ef' },
    friend:  { island: '우정 섬', emoji: '🤝', color: '#3e9e6a', light: '#e2f4ea' },
    teacher: { island: '존중 섬', emoji: '🍎', color: '#e07b2e', light: '#fdebdc' },
    life:    { island: '습관 섬', emoji: '⏰', color: '#7c6bc4', light: '#ece8fa' },
    growth:  { island: '성장 섬', emoji: '🌱', color: '#1f9c8f', light: '#ddf3f0' }
  };
  const STARTERS = ['___ 시간에 ___을/를 하는 걸 봤어요.', '___ 때 ___을/를 도와주었어요.', '시키지 않았는데 ___을/를 했어요.', '예전에는 ___했는데 이번 달에는 ___했어요.'];
  const POS = [[24, 12], [74, 25], [28, 42], [74, 57], [27, 74], [72, 88]];
  const HINTS = [
    { label: '언제', re: /(월요일|화요일|수요일|목요일|금요일|주말|아침|점심|저녁|오전|오후|쉬는\s*시간|수업|시간|급식|방과\s*후|어제|날|때|처음|매일|날마다|\d+\s*(일|번|교시|주))/, tip: '언제 본 장면인지 써 볼까? (예: 쉬는 시간에, 체육 시간에)' },
    { label: '무엇을', re: /(했|하였|하는|도와|도움|정리|청소|발표|공부|읽|썼|풀|만들|챙기|챙겼|지켰|말했|양보|사과|인사|연습|나눠|봤|치웠|들어)/, tip: '친구가 무엇을 했는지 행동으로 써 볼까?' }
  ];

  const MASCOT_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="94" rx="26" ry="4" fill="#000" opacity=".08"/>
    <circle cx="50" cy="60" r="32" fill="#ffd46b" stroke="#e8a93a" stroke-width="3"/>
    <path d="M27 36 Q30 12 50 12 Q70 12 73 36 Z" fill="#a8835b"/>
    <rect x="28" y="30" width="44" height="6" rx="2" fill="#6f5235"/>
    <ellipse cx="50" cy="37" rx="36" ry="6" fill="#8b6a48"/>
    <circle cx="39" cy="58" r="4.5" fill="#3a2e25"/><circle cx="61" cy="58" r="4.5" fill="#3a2e25"/>
    <circle cx="40.5" cy="56.5" r="1.5" fill="#fff"/><circle cx="62.5" cy="56.5" r="1.5" fill="#fff"/>
    <ellipse cx="31" cy="68" rx="5" ry="3" fill="#f59a8f" opacity=".7"/><ellipse cx="69" cy="68" rx="5" ry="3" fill="#f59a8f" opacity=".7"/>
    <path d="M44 69 Q50 75 56 69" fill="none" stroke="#3a2e25" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;

  /* ---------- 상태 ---------- */
  let S = null;          // {num, code, name, month, areas, roster, answers:{key:{none, picks:[{num,text}]}}}
  let cur = 0;           // 지금 섬
  let edit = null;       // 편집 중 {index(-1이면 새로), num}
  let rec = null;

  const $ = id => document.getElementById(id);
  const SCREENS = ['login', 'intro', 'map', 'area', 'review', 'done', 'info'];
  function show(id) { stopMic(); SCREENS.forEach(s => $(s).classList.toggle('hidden', s !== id)); window.scrollTo(0, 0); }
  function busy(on, text) { $('busy').classList.toggle('hidden', !on); if (text) $('busyText').textContent = text; }
  function toast(text) {
    const t = $('toast'); t.textContent = text; t.classList.remove('hidden');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.add('hidden'), 1800);
  }
  function monthLabel(m) { const p = String(m || '').split('-'); return p.length === 2 ? Number(p[1]) + '월' : ''; }
  function meta(a) { return META[a.key] || { island: a.name, emoji: '🏝️', color: '#2f8fd8', light: '#e3f0fb' }; }
  function setTheme(node, m) { node.style.setProperty('--c', m.color); node.style.setProperty('--cl', m.light); }
  function ans(a) { return S.answers[a.key]; }
  function isDone(a) { const v = ans(a); return !!(v && (v.picks.length || v.none)); }
  function doneCount() { return S.areas.filter(isDone).length; }
  function kidName(num) { const k = S.roster.find(r => r.num === String(num)); return k ? k.num + '번 ' + k.name : num + '번'; }
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }

  document.querySelectorAll('[data-mascot]').forEach(n => { n.innerHTML = MASCOT_SVG; });
  $('loginSub').textContent = (CFG.CLASS_NAME ? CFG.CLASS_NAME + ' 탐험대! ' : '') + '6개의 섬에서 친구의 멋진 모습을 찾아 추천해요.';

  /* ---------- 서버 연결 ---------- */
  async function api(action, data) {
    if (!CFG.GAS_URL || CFG.GAS_URL.indexOf('여기에') >= 0) throw new Error('config.js에 서버 주소(GAS_URL)를 넣어 주세요.');
    const res = await fetch(CFG.GAS_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action: action }, data))
    });
    if (!res.ok) throw new Error('서버 응답 오류 (' + res.status + ')');
    return res.json();
  }

  /* ---------- 로그인 ---------- */
  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const num = $('num').value.trim(), code = $('code').value.trim();
    $('loginMsg').textContent = '';
    if (!num || !code) { $('loginMsg').textContent = '번호와 개인코드를 입력해 줘.'; return; }
    busy(true, '발견 지도를 펼치는 중...');
    try {
      const r = await api('peerLogin', { num: num, code: code });
      busy(false); onLogin(r, code);
    } catch (err) {
      busy(false);
      $('loginMsg').textContent = err.message.indexOf('config.js') >= 0 ? err.message : '연결에 문제가 생겼어. 잠시 후 다시 해 줘.';
    }
  });

  function onLogin(r, code) {
    if (!r.ok) { $('loginMsg').textContent = r.message; return; }
    S = { num: String(r.num), code: code, name: r.name, month: r.month, areas: r.areas, roster: r.roster || [], answers: {} };
    $('who').textContent = r.num + '번 ' + r.name + ' · ' + monthLabel(r.month) + ' 친구 발견';
    if (!r.open) return info('지금은 동료평가 기간이 아니야.', '선생님이 안내하는 기간에 다시 들어와 줘.');
    const src = loadDraft() || r.existing || {};
    S.areas.forEach(a => {
      const v = src[a.key] || {};
      const picks = (Array.isArray(v.picks) ? v.picks : [])
        .filter(p => p && S.roster.some(k => k.num === String(p.num)) && String(p.num) !== S.num)
        .map(p => ({ num: String(p.num), text: String(p.text || '') }));
      S.answers[a.key] = { none: !!v.none && !picks.length, picks: picks };
    });
    if (r.submittedAt) toast('이미 제출했어. 고쳐서 다시 내면 새로 바뀌어!');
    if (seenIntro()) showMap(); else show('intro');
  }
  $('introBtn').addEventListener('click', () => { markIntro(); showMap(); });

  function info(title, text) { $('infoTitle').textContent = title; $('infoText').textContent = text; show('info'); }
  document.querySelectorAll('[data-logout]').forEach(b => b.addEventListener('click', () => {
    S = null; $('who').textContent = ''; $('num').value = ''; $('code').value = ''; $('loginMsg').textContent = '';
    show('login');
  }));

  /* ---------- 지도 ---------- */
  function showMap() {
    const sea = $('sea');
    sea.querySelectorAll('.island').forEach(n => n.remove());
    const n = doneCount(), total = S.areas.length, next = S.areas.findIndex(a => !isDone(a));
    $('routeLine').setAttribute('points', S.areas.map((_, i) => (POS[i] || [50, 50]).join(',')).join(' '));
    S.areas.forEach((a, i) => {
      const m = meta(a), p = POS[i] || [50, 50];
      const b = el('button', 'island' + (isDone(a) ? ' done' : '') + (i === next ? ' current' : ''));
      b.type = 'button'; b.style.left = p[0] + '%'; b.style.top = p[1] + '%';
      b.style.setProperty('--il', m.light);
      b.setAttribute('aria-label', m.island + (isDone(a) ? ' (완료)' : ''));
      b.append(el('span', 'land', m.emoji), el('span', 'name', m.island));
      if (isDone(a)) b.appendChild(el('span', 'flag', '🚩'));
      b.addEventListener('click', () => openArea(i));
      sea.appendChild(b);
    });
    let talk;
    if (n === 0) talk = S.name + ', 안녕! 나는 ' + MASCOT + '야. 섬마다 친구의 멋진 장면을 찾아보자. ' + meta(S.areas[0]).island + '부터!';
    else if (n < total) talk = n + '개 섬을 둘러봤어! 다음은 ' + meta(S.areas[next]).island + '이야.';
    else talk = '모든 섬을 둘러봤어! 항구에서 확인하고 제출하자.';
    $('mapTalk').textContent = talk;
    $('portBtn').classList.toggle('locked', n < total);
    $('mapMsg').textContent = '';
    show('map');
  }
  $('portBtn').addEventListener('click', () => {
    const left = S.areas.filter(a => !isDone(a)).map(a => meta(a).island);
    if (left.length) { $('mapMsg').textContent = '아직 둘러보지 않은 섬이 있어: ' + left.join(', '); return; }
    renderReview();
  });

  /* ---------- 섬 ---------- */
  function openArea(i) { cur = i; edit = null; renderArea(); }

  function renderArea() {
    const a = S.areas[cur], m = meta(a), v = ans(a);
    setTheme($('area'), m);
    const st = $('stones'); st.innerHTML = '';
    S.areas.forEach((x, i) => {
      if (i > 0) st.appendChild(el('span', 'bar'));
      const s = el('button', 'stone' + (isDone(x) ? ' done' : '') + (i === cur ? ' current' : ''), meta(x).emoji);
      s.type = 'button'; s.setAttribute('aria-label', meta(x).island);
      s.addEventListener('click', () => openArea(i));
      st.appendChild(s);
    });
    $('areaTalk').textContent = m.emoji + ' ' + (a.question || '');
    $('areaEmoji').textContent = m.emoji;
    $('areaIsland').textContent = m.island + ' · ' + a.name;
    $('areaDesc').textContent = a.desc;

    const list = $('pickList'); list.innerHTML = '';
    v.picks.forEach((p, k) => {
      const d = el('div', 'pick');
      const h = el('div', 'log-h');
      const acts = el('span', 'acts');
      const e1 = el('button', 'link', '고치기'); e1.type = 'button'; e1.addEventListener('click', () => openEditor(k));
      const e2 = el('button', 'link', '빼기'); e2.type = 'button';
      e2.addEventListener('click', () => { if (confirm(kidName(p.num) + ' 추천을 뺄까?')) { v.picks.splice(k, 1); saveDraft(); renderArea(); } });
      acts.append(e1, e2);
      h.append(el('span', '', '⭐ ' + kidName(p.num)), acts);
      d.append(h, el('p', '', p.text));
      list.appendChild(d);
    });
    if (v.none) list.appendChild(el('p', 'empty-note', '🤷 이 섬에서는 못 봤어요 (선택함)'));
    else if (!v.picks.length) list.appendChild(el('p', 'empty-note', '아직 추천한 친구가 없어요.'));

    $('editor').classList.toggle('hidden', !edit);
    $('newBtn').classList.toggle('hidden', !!edit);
    $('noneBtn').classList.toggle('hidden', !!edit || v.picks.length > 0);
    $('noneBtn').classList.toggle('on', v.none);
    $('noneBtn').textContent = v.none ? '✓ 이 섬에서는 못 봤어요 (다시 누르면 취소)' : '🤷 이 섬에서는 못 봤어요';
    $('nextBtn').textContent = cur === S.areas.length - 1 ? '⚓ 둘러보기 마치기' : '다음 섬으로 →';
    $('areaMsg').textContent = '';
    if (edit) renderEditor();
    show('area');
  }

  function openEditor(index) {
    const v = ans(S.areas[cur]);
    edit = index >= 0 ? { index: index, num: v.picks[index].num, text: v.picks[index].text } : { index: -1, num: null, text: '' };
    renderArea();
    $('editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderEditor() {
    const v = ans(S.areas[cur]);
    const taken = new Set(v.picks.filter((_, k) => k !== edit.index).map(p => p.num));
    const box = $('roster'); box.innerHTML = '';
    box.classList.toggle('hidden', !!edit.num);
    $('writeBox').classList.toggle('hidden', !edit.num);
    $('editorTitle').textContent = edit.num ? '✏️ 어떤 장면을 봤나요?' : '👆 누구를 봤나요?';
    if (!edit.num) {
      S.roster.forEach(k => {
        const b = el('button', 'kid'); b.type = 'button';
        b.append(el('small', '', k.num + '번'), document.createTextNode(k.name));
        b.disabled = k.num === S.num || taken.has(k.num);
        if (k.num === S.num) b.title = '나는 추천할 수 없어요';
        b.addEventListener('click', () => { edit.num = k.num; renderEditor(); $('evidence').focus(); });
        box.appendChild(b);
      });
    } else {
      const pn = $('pickedName'); pn.innerHTML = '';
      const ch = el('button', 'link', '친구 바꾸기'); ch.type = 'button';
      ch.addEventListener('click', () => { edit.text = $('evidence').value; edit.num = null; renderEditor(); });
      pn.append(document.createTextNode('⭐ ' + kidName(edit.num)), ch);
      fillStarters();
      $('evidence').value = edit.text || '';
      updateHints();
    }
    $('addBtn').textContent = edit.index >= 0 ? '고친 내용 저장' : '추천 넣기';
    $('editorMsg').textContent = '';
  }

  function fillStarters() {
    const box = $('starters'); box.innerHTML = '';
    STARTERS.forEach(t => {
      const c = el('button', 'chip', '+ ' + t); c.type = 'button';
      c.addEventListener('click', () => insertStarter($('evidence'), t));
      box.appendChild(c);
    });
  }
  function insertStarter(ta, text) {
    const before = ta.value, sep = before && !/\s$/.test(before) ? ' ' : '', start = before.length + sep.length;
    ta.value = before + sep + text; ta.focus();
    const k = ta.value.indexOf('___', start);
    if (k >= 0) ta.setSelectionRange(k, k + 3); else ta.setSelectionRange(ta.value.length, ta.value.length);
    ta.dispatchEvent(new Event('input'));
  }
  function updateHints() {
    const text = $('evidence').value, box = $('hints'); box.innerHTML = '';
    let miss = null;
    HINTS.forEach(h => { const on = h.re.test(text); if (!on && !miss) miss = h; box.appendChild(el('span', 'hint' + (on ? ' on' : ''), h.label)); });
    $('hintTip').textContent = text.trim().length >= 6 ? (miss ? miss.tip : '좋아! 언제, 무엇을 했는지 잘 들어 있어.') : '';
  }
  $('evidence').addEventListener('input', () => { if (edit) edit.text = $('evidence').value; updateHints(); });

  $('newBtn').addEventListener('click', () => {
    const v = ans(S.areas[cur]);
    const left = S.roster.filter(k => k.num !== S.num && !v.picks.some(p => p.num === k.num));
    if (!left.length) { $('areaMsg').textContent = '이 섬에서는 반 친구 모두를 추천했어! 대단해.'; return; }
    v.none = false; openEditor(-1);
  });
  $('cancelBtn').addEventListener('click', () => { edit = null; renderArea(); });
  $('addBtn').addEventListener('click', () => {
    const msg = $('editorMsg');
    if (!edit.num) { msg.textContent = '먼저 친구를 골라 줘.'; return; }
    const text = $('evidence').value.trim();
    if (!text) { msg.textContent = '어떤 장면을 봤는지 써 줘.'; return; }
    if (text.indexOf('___') >= 0) { msg.textContent = '빈칸(___)을 내가 본 장면으로 채워 줘!'; return; }
    if (text.length < 10) { msg.textContent = '조금만 더 자세히! 언제, 무엇을 했는지 써 줘.'; return; }
    const v = ans(S.areas[cur]);
    const item = { num: edit.num, text: text };
    if (edit.index >= 0) v.picks[edit.index] = item; else v.picks.push(item);
    v.none = false;
    edit = null; saveDraft();
    toast('⭐ 추천을 넣었어!');
    renderArea();
  });
  $('noneBtn').addEventListener('click', () => {
    const v = ans(S.areas[cur]);
    if (v.picks.length) return;
    v.none = !v.none; saveDraft(); renderArea();
  });
  $('toMapBtn').addEventListener('click', () => { edit = null; showMap(); });
  $('nextBtn').addEventListener('click', () => {
    const a = S.areas[cur], m = meta(a);
    if (edit) { $('areaMsg').textContent = '쓰던 추천을 먼저 넣거나 취소해 줘.'; return; }
    if (!isDone(a)) { $('areaMsg').textContent = '친구를 추천하거나 "이 섬에서는 못 봤어요"를 눌러 줘.'; return; }
    toast('🚩 ' + m.island + ' 완료!');
    const next = S.areas.findIndex((x, i) => i > cur && !isDone(x));
    const anyLeft = S.areas.findIndex(x => !isDone(x));
    if (next >= 0) openArea(next); else if (anyLeft >= 0) showMap(); else renderReview();
  });

  /* ---------- 말로 쓰기 ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  document.querySelectorAll('.mic').forEach(btn => {
    if (!SR) { btn.classList.add('hidden'); return; }
    btn.addEventListener('click', () => {
      if (rec) { stopMic(); return; }
      const ta = $(btn.dataset.for);
      rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = false; rec.continuous = true;
      rec.onresult = ev => {
        let t = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) t += ev.results[i][0].transcript;
        if (t.trim()) { ta.value += (ta.value && !/\s$/.test(ta.value) ? ' ' : '') + t.trim(); ta.dispatchEvent(new Event('input')); }
      };
      rec.onerror = ev => { if (ev.error === 'not-allowed') toast('마이크 사용을 허락해 줘야 말로 쓸 수 있어'); };
      rec.onend = () => { rec = null; document.querySelectorAll('.mic').forEach(b => b.classList.remove('on')); };
      btn.classList.add('on');
      try { rec.start(); } catch (e) { rec = null; btn.classList.remove('on'); }
    });
  });
  function stopMic() { if (rec) { try { rec.stop(); } catch (e) {} } }

  /* ---------- 항구(확인) 및 제출 ---------- */
  function renderReview() {
    const box = $('reviewList'); box.innerHTML = '';
    let total = 0;
    S.areas.forEach((a, i) => {
      const m = meta(a), v = ans(a);
      const d = el('div', 'log'); d.style.setProperty('--lc', m.color);
      const h = el('div', 'log-h');
      const e = el('button', 'link', '고치기'); e.type = 'button'; e.addEventListener('click', () => openArea(i));
      h.append(el('span', '', m.emoji + ' ' + m.island + ' · ' + a.name), e);
      d.appendChild(h);
      if (!v.picks.length) d.appendChild(el('p', '', '🤷 이 섬에서는 못 봤어요'));
      v.picks.forEach(p => { total++; d.appendChild(el('p', 'goal', '⭐ ' + kidName(p.num) + ' — ' + p.text)); });
      box.appendChild(d);
    });
    $('reviewMsg').textContent = '';
    $('submitBtn').textContent = '📮 추천 ' + total + '개 제출하기';
    show('review');
  }
  $('reviewMapBtn').addEventListener('click', showMap);

  $('submitBtn').addEventListener('click', async () => {
    const btn = $('submitBtn');
    btn.disabled = true; $('reviewMsg').textContent = '';
    busy(true, '추천 일지를 보내는 중...');
    try {
      const r = await api('peerSubmit', { num: S.num, code: S.code, answers: S.answers });
      busy(false); btn.disabled = false;
      if (!r.ok) { $('reviewMsg').textContent = r.message; return; }
      clearDraft();
      const n = S.areas.reduce((t, a) => t + ans(a).picks.length, 0);
      $('doneTitle').textContent = S.name + ', 발견 완료!';
      $('doneText').textContent = n ? '친구의 멋진 장면을 ' + n + '개나 찾아 줬어. 고마워!' : '솔직하게 써 줘서 고마워!';
      show('done');
      if (window.confetti) {
        window.confetti({ particleCount: 140, spread: 80, origin: { y: 0.6 } });
        setTimeout(() => window.confetti({ particleCount: 80, spread: 110, origin: { y: 0.5 } }), 400);
      }
    } catch (err) {
      busy(false); btn.disabled = false;
      $('reviewMsg').textContent = '연결에 문제가 생겼어. 쓴 내용은 저장되어 있으니 잠시 후 다시 눌러 줘.';
    }
  });

  /* ---------- 임시 저장 (같은 기기) ---------- */
  function draftKey() { return 'month-map-peer_' + S.month + '_' + S.num; }
  function saveDraft() { try { localStorage.setItem(draftKey(), JSON.stringify(S.answers)); } catch (e) {} }
  function loadDraft() { try { const v = localStorage.getItem(draftKey()); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function clearDraft() { try { localStorage.removeItem(draftKey()); } catch (e) {} }
  function seenIntro() { try { return localStorage.getItem('month-map-peer_intro') === '1'; } catch (e) { return false; } }
  function markIntro() { try { localStorage.setItem('month-map-peer_intro', '1'); } catch (e) {} }
})();
