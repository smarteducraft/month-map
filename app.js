(() => {
  const CFG = window.CONFIG || {};
  const MASCOT = CFG.MASCOT_NAME || '별이';

  /* ---------- 섬(영역)별 화면 설정 ---------- */
  const META = {
    study:   { island: '배움 섬', emoji: '📘', color: '#2f8fd8', light: '#e3f0fb', line: '배움 섬에 왔어! 이번 달 공부하면서 어떤 노력을 했는지 들려줘.' },
    role:    { island: '책임 섬', emoji: '🧹', color: '#d9568a', light: '#fce6ef', line: '책임 섬이야! 내가 맡은 역할을 어떻게 해냈는지 들려줘.' },
    friend:  { island: '우정 섬', emoji: '🤝', color: '#3e9e6a', light: '#e2f4ea', line: '우정 섬이야! 친구들과 있었던 일을 떠올려 볼까?' },
    teacher: { island: '존중 섬', emoji: '🍎', color: '#e07b2e', light: '#fdebdc', line: '존중 섬이야! 선생님과 지낸 한 달은 어땠어?' },
    life:    { island: '습관 섬', emoji: '⏰', color: '#7c6bc4', light: '#ece8fa', line: '습관 섬이야! 시간 약속, 정리정돈, 마음 다스리기는 어땠어?' },
    growth:  { island: '성장 섬', emoji: '🌱', color: '#1f9c8f', light: '#ddf3f0', line: '성장 섬이야! 예전의 나와 비교해서 달라진 점을 찾아보자.' }
  };
  const STARTERS = {
    reflect: ['나는 ___ 때 ___을/를 했다.', '가장 기억에 남는 일은 ___이다.', '잘한 점은 ___이다.', '아쉬웠던 점은 ___이다.', '왜냐하면 ___ 때문이다.'],
    growth: ['예전에는 ___했는데 지금은 ___한다.', '달라질 수 있었던 이유는 ___이다.', '아직 바꾸지 못한 점은 ___이다.', '왜냐하면 ___ 때문이다.'],
    goal: ['다음 달에는 ___ 때 ___을/를 하겠다.', '일주일에 ___번 ___하겠다.', '매일 ___하겠다.', '잘 지켰는지 ___로 확인하겠다.']
  };
  // 지도 위 섬 위치 (가로 %, 세로 %)
  const POS = [[24, 15], [74, 28], [28, 44], [74, 58], [27, 74], [72, 87]];
  // 쓰는 동안 켜지는 힌트 칩 (점수와 무관한 안내용)
  const HINTS = [
    { label: '언제', re: /(월요일|화요일|수요일|목요일|금요일|주말|아침|점심|저녁|오전|오후|쉬는\s*시간|수업\s*시간|급식|방과\s*후|어제|날|때|처음|매일|날마다|\d+\s*(일|번|교시|주))/, tip: '언제 있었던 일인지 써 볼까? (예: 월요일 아침, 쉬는 시간에)' },
    { label: '무엇을', re: /(했|하였|도와|도움|정리|청소|발표|공부|읽|썼|풀었|만들|챙겼|지켰|말했|양보|사과|인사|연습|외웠|나눠)/, tip: '무엇을 했는지 행동으로 써 볼까?' },
    { label: '어떻게', re: /(스스로|먼저|함께|같이|꼼꼼|끝까지|꾸준|천천히|방법|하면서|해서|도록)/, tip: '어떻게 했는지도 써 볼까? (예: 스스로, 친구와 함께, 끝까지)' },
    { label: '왜', re: /(왜냐하면|때문|그래서|덕분|이유|탓|느꼈|깨달|생각했)/, tip: '왜 그랬는지, 어떤 생각이 들었는지 쓰면 멋진 돌아보기가 돼!' }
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
  let S = null;        // 로그인한 학생 정보와 답안
  let cur = 0;         // 지금 쓰고 있는 섬 번호
  let warned = {};     // 짧은 글 안내를 이미 보여 준 섬
  let rec = null;      // 음성 인식

  const $ = id => document.getElementById(id);
  const SCREENS = ['login', 'map', 'area', 'review', 'done', 'info', 'results'];

  function show(id) {
    stopMic();
    SCREENS.forEach(s => $(s).classList.toggle('hidden', s !== id));
    window.scrollTo(0, 0);
  }
  function busy(on, text) { $('busy').classList.toggle('hidden', !on); if (text) $('busyText').textContent = text; }
  function toast(text) {
    const t = $('toast'); t.textContent = text; t.classList.remove('hidden');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.add('hidden'), 1800);
  }
  function monthLabel(m) { const p = String(m || '').split('-'); return p.length === 2 ? Number(p[1]) + '월' : ''; }
  function meta(a) { return META[a.key] || { island: a.name, emoji: '🏝️', color: '#2f8fd8', light: '#e3f0fb', line: '' }; }
  function setTheme(node, m) { node.style.setProperty('--c', m.color); node.style.setProperty('--cl', m.light); }
  function isDone(a) { const v = S.answers[a.key]; return !!(v && v.reflect.trim() && v.goal.trim()); }
  function doneCount() { return S.areas.filter(isDone).length; }

  document.querySelectorAll('[data-mascot]').forEach(n => { n.innerHTML = MASCOT_SVG; });
  $('loginSub').textContent = (CFG.CLASS_NAME ? CFG.CLASS_NAME + ' 탐험대! ' : '') + '6개의 섬을 탐험하며 이번 달의 나를 돌아봐요.';

  /* ---------- 서버(Apps Script) 연결 ---------- */
  async function api(action, data) {
    if (!CFG.GAS_URL || CFG.GAS_URL.indexOf('여기에') >= 0) throw new Error('config.js에 서버 주소(GAS_URL)를 넣어 주세요.');
    // text/plain으로 보내야 Apps Script가 추가 확인 요청(CORS) 없이 받을 수 있음
    const res = await fetch(CFG.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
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
    busy(true, '탐험 지도를 펼치는 중...');
    try {
      const r = await api('login', { num: num, code: code });
      busy(false);
      onLogin(r, code);
    } catch (err) {
      busy(false);
      $('loginMsg').textContent = err.message.indexOf('config.js') >= 0 ? err.message : '연결에 문제가 생겼어. 잠시 후 다시 해 줘.';
    }
  });

  function onLogin(r, code) {
    if (!r.ok) { $('loginMsg').textContent = r.message; return; }
    S = { num: r.num, code: code, name: r.name, month: r.month, areas: r.areas, prevGoals: r.prevGoals, answers: {} };
    warned = {};
    $('who').textContent = r.num + '번 ' + r.name + ' · ' + monthLabel(r.month) + ' 탐험';

    if (r.results) return showResults(r);
    if (r.status && r.status !== '대기' && r.status !== '오류') {
      return info('이번 달 탐험 일지는 이미 제출했어!', '선생님이 읽고 있어요. 편지가 도착하면 다시 들어와서 볼 수 있어요.');
    }
    if (!r.open) return info('지금은 탐험 기간이 아니야.', '선생님이 안내하는 기간에 다시 들어와 줘.');

    S.answers = loadDraft() || r.existing || {};
    S.areas.forEach(a => {
      const v = S.answers[a.key] || {};
      S.answers[a.key] = { reflect: String(v.reflect || ''), goal: String(v.goal || '') };
    });
    showMap();
  }

  function info(title, text) { $('infoTitle').textContent = title; $('infoText').textContent = text; show('info'); }

  document.querySelectorAll('[data-logout]').forEach(b => b.addEventListener('click', () => {
    S = null; $('who').textContent = ''; $('num').value = ''; $('code').value = ''; $('loginMsg').textContent = '';
    show('login');
  }));

  /* ---------- 지도 ---------- */
  function showMap() {
    const sea = $('sea');
    sea.querySelectorAll('.island').forEach(n => n.remove());
    const n = doneCount(), total = S.areas.length;
    const next = S.areas.findIndex(a => !isDone(a));

    $('routeLine').setAttribute('points', S.areas.map((_, i) => (POS[i] || [50, 50]).join(',')).join(' '));
    S.areas.forEach((a, i) => {
      const m = meta(a), p = POS[i] || [50, 50];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'island' + (isDone(a) ? ' done' : '') + (i === next ? ' current' : '');
      b.style.left = p[0] + '%'; b.style.top = p[1] + '%';
      b.style.setProperty('--il', m.light);
      b.setAttribute('aria-label', m.island + (isDone(a) ? ' (탐험 완료)' : ''));
      const land = document.createElement('span'); land.className = 'land'; land.textContent = m.emoji;
      const name = document.createElement('span'); name.className = 'name'; name.textContent = m.island;
      b.append(land, name);
      if (isDone(a)) { const f = document.createElement('span'); f.className = 'flag'; f.textContent = '🚩'; b.appendChild(f); }
      b.addEventListener('click', () => openArea(i));
      sea.appendChild(b);
    });

    let talk;
    if (n === 0) talk = S.name + ', 안녕! 나는 탐험 친구 ' + MASCOT + '야. 6개의 섬을 돌며 이번 달을 돌아보자. ' + meta(S.areas[0]).island + '부터 출발!';
    else if (n < total) talk = '벌써 ' + n + '개 섬을 탐험했어! 다음은 ' + meta(S.areas[next]).island + '이야.';
    else talk = '모든 섬에 깃발을 꽂았어! 항구에서 출항 준비를 하자.';
    $('mapTalk').textContent = talk;
    $('portBtn').classList.toggle('locked', n < total);
    $('mapMsg').textContent = '';
    show('map');
  }

  $('portBtn').addEventListener('click', () => {
    const left = S.areas.filter(a => !isDone(a)).map(a => meta(a).island);
    if (left.length) { $('mapMsg').textContent = '아직 탐험하지 않은 섬이 있어: ' + left.join(', '); return; }
    renderReview();
  });

  /* ---------- 섬(영역) 작성 ---------- */
  function openArea(i) { cur = i; renderArea(); }

  function renderArea() {
    const a = S.areas[cur], m = meta(a), ans = S.answers[a.key];
    setTheme($('area'), m);

    // 징검다리
    const st = $('stones'); st.innerHTML = '';
    S.areas.forEach((x, i) => {
      if (i > 0) { const bar = document.createElement('span'); bar.className = 'bar'; st.appendChild(bar); }
      const s = document.createElement('button');
      s.type = 'button';
      s.className = 'stone' + (isDone(x) ? ' done' : '') + (i === cur ? ' current' : '');
      s.textContent = meta(x).emoji;
      s.setAttribute('aria-label', meta(x).island);
      s.addEventListener('click', () => { saveArea(); openArea(i); });
      st.appendChild(s);
    });

    $('areaTalk').textContent = m.line;
    $('areaEmoji').textContent = m.emoji;
    $('areaIsland').textContent = m.island + ' · ' + a.name;
    $('areaDesc').textContent = a.desc;

    const pg = S.prevGoals && S.prevGoals[a.key];
    $('prevBox').classList.toggle('hidden', !pg);
    $('prevText').textContent = pg || '';

    const ul = $('reflectGuide'); ul.innerHTML = '';
    a.reflectGuide.forEach(g => { const li = document.createElement('li'); li.textContent = g; ul.appendChild(li); });
    $('goalGuide').textContent = a.goalGuide;
    fillStarters($('reflectStarters'), a.key === 'growth' ? STARTERS.growth : STARTERS.reflect, $('reflect'));
    fillStarters($('goalStarters'), STARTERS.goal, $('goal'));

    $('reflect').value = ans.reflect;
    $('goal').value = ans.goal;
    $('nextBtn').textContent = cur === S.areas.length - 1 ? '⚓ 탐험 마치기' : '다음 섬으로 →';
    $('areaMsg').textContent = '';
    updateHints();
    show('area');
  }

  function fillStarters(box, list, ta) {
    box.innerHTML = '';
    list.forEach(t => {
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'chip'; c.textContent = '+ ' + t;
      c.addEventListener('click', () => insertStarter(ta, t));
      box.appendChild(c);
    });
  }

  // 빈칸 도우미: 문장을 넣고 첫 번째 빈칸(___)을 선택해 바로 고쳐 쓰게 함
  function insertStarter(ta, text) {
    const before = ta.value;
    const sep = before && !/\s$/.test(before) ? ' ' : '';
    const start = before.length + sep.length;
    ta.value = before + sep + text;
    ta.focus();
    const k = ta.value.indexOf('___', start);
    if (k >= 0) ta.setSelectionRange(k, k + 3); else ta.setSelectionRange(ta.value.length, ta.value.length);
    ta.dispatchEvent(new Event('input'));
  }

  function updateHints() {
    const text = $('reflect').value;
    const box = $('hints'); box.innerHTML = '';
    let firstMissing = null;
    HINTS.forEach(h => {
      const on = h.re.test(text);
      if (!on && !firstMissing) firstMissing = h;
      const s = document.createElement('span'); s.className = 'hint' + (on ? ' on' : ''); s.textContent = h.label;
      box.appendChild(s);
    });
    let tip = '';
    if (text.trim().length >= 10) tip = firstMissing ? firstMissing.tip : '멋져! 언제, 무엇을, 어떻게, 왜가 모두 들어 있어.';
    $('hintTip').textContent = tip;
    $('reflectCount').textContent = text.trim().length + '자';
  }

  function saveArea() {
    if (!S || !S.areas[cur]) return;
    S.answers[S.areas[cur].key] = { reflect: $('reflect').value, goal: $('goal').value };
    saveDraft();
  }

  $('reflect').addEventListener('input', () => { updateHints(); saveArea(); });
  $('goal').addEventListener('input', saveArea);
  $('toMapBtn').addEventListener('click', () => { saveArea(); showMap(); });

  $('nextBtn').addEventListener('click', () => {
    saveArea();
    const a = S.areas[cur], m = meta(a), ans = S.answers[a.key];
    const msg = $('areaMsg');
    if (!ans.reflect.trim() || !ans.goal.trim()) { msg.textContent = '돌아보기와 다짐을 모두 써야 깃발을 꽂을 수 있어!'; return; }
    if (ans.reflect.indexOf('___') >= 0 || ans.goal.indexOf('___') >= 0) { msg.textContent = '빈칸(___)을 내 이야기로 채워 줘!'; return; }
    if (ans.reflect.trim().length < 40 && !warned[a.key]) {
      warned[a.key] = true;
      msg.textContent = '조금만 더 자세히 써 볼까? 언제, 무엇을, 어떻게, 왜 그랬는지 쓰면 좋아. (이대로 가려면 한 번 더 눌러 줘)';
      return;
    }
    toast('🚩 ' + m.island + ' 탐험 완료!');
    const next = S.areas.findIndex((x, i) => i > cur && !isDone(x));
    const anyLeft = S.areas.findIndex(x => !isDone(x));
    if (next >= 0) openArea(next);
    else if (anyLeft >= 0) showMap();
    else renderReview();
  });

  /* ---------- 말로 쓰기 (크롬 등 지원 브라우저만) ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  document.querySelectorAll('.mic').forEach(btn => {
    if (!SR) { btn.classList.add('hidden'); return; }
    btn.addEventListener('click', () => {
      if (rec) { stopMic(); return; }
      const ta = $(btn.dataset.for);
      rec = new SR();
      rec.lang = 'ko-KR'; rec.interimResults = false; rec.continuous = true;
      rec.onresult = ev => {
        let t = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) t += ev.results[i][0].transcript;
        if (t.trim()) {
          ta.value += (ta.value && !/\s$/.test(ta.value) ? ' ' : '') + t.trim();
          ta.dispatchEvent(new Event('input'));
        }
      };
      rec.onerror = ev => { if (ev.error === 'not-allowed') toast('마이크 사용을 허락해 줘야 말로 쓸 수 있어'); };
      rec.onend = () => { rec = null; document.querySelectorAll('.mic').forEach(b => b.classList.remove('on')); };
      btn.classList.add('on');
      try { rec.start(); } catch (e) { rec = null; btn.classList.remove('on'); }
    });
  });
  function stopMic() { if (rec) { try { rec.stop(); } catch (e) {} } }

  /* ---------- 출항 준비(확인) 및 제출 ---------- */
  function renderReview() {
    const box = $('reviewList'); box.innerHTML = '';
    S.areas.forEach((a, i) => {
      const m = meta(a), ans = S.answers[a.key];
      const d = document.createElement('div'); d.className = 'log'; d.style.setProperty('--lc', m.color);
      const h = document.createElement('div'); h.className = 'log-h';
      const t = document.createElement('span'); t.textContent = m.emoji + ' ' + m.island + ' · ' + a.name;
      const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'link'; edit.textContent = '고치기';
      edit.addEventListener('click', () => openArea(i));
      h.append(t, edit);
      const p = document.createElement('p'); p.textContent = ans.reflect;
      const g = document.createElement('p'); g.className = 'goal'; g.textContent = '🎯 ' + ans.goal;
      d.append(h, p, g);
      box.appendChild(d);
    });
    $('reviewMsg').textContent = '';
    show('review');
  }
  $('reviewMapBtn').addEventListener('click', showMap);

  $('submitBtn').addEventListener('click', async () => {
    const btn = $('submitBtn');
    btn.disabled = true; $('reviewMsg').textContent = '';
    busy(true, '탐험 일지를 보내는 중...');
    try {
      const r = await api('submit', { num: S.num, code: S.code, answers: S.answers });
      busy(false); btn.disabled = false;
      if (!r.ok) { $('reviewMsg').textContent = r.message; return; }
      clearDraft();
      $('doneTitle').textContent = S.name + ', 탐험 완료!';
      const flags = $('doneFlags'); flags.innerHTML = '';
      S.areas.forEach(a => { const m = meta(a); const s = document.createElement('span'); s.style.background = m.light; s.textContent = m.emoji; flags.appendChild(s); });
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

  /* ---------- 결과(선생님 편지) ---------- */
  function showResults(r) {
    $('resultTalk').textContent = '📬 ' + monthLabel(r.month) + ' 탐험 일지에 선생님의 편지가 도착했어!';
    const box = $('resultList'); box.innerHTML = '';
    let total = 0, hasScore = false;
    r.results.forEach(x => {
      const a = (r.areas || []).find(y => y.name === x.name) || { key: '', name: x.name };
      const m = meta(a);
      const c = document.createElement('div'); c.className = 'letter';
      const h = document.createElement('div'); h.className = 'log-h';
      const t = document.createElement('span'); t.textContent = m.emoji + ' ' + m.island + ' · ' + x.name;
      const s = document.createElement('span');
      if (x.score !== null && x.score !== undefined) { s.textContent = x.score + ' / 50'; total += Number(x.score) || 0; hasScore = true; }
      h.append(t, s);
      const p = document.createElement('p'); p.textContent = x.feedback;
      c.append(h, p);
      box.appendChild(c);
    });
    $('resultTotal').classList.toggle('hidden', !hasScore);
    $('resultTotal').textContent = hasScore ? '합계 ' + total + ' / ' + (r.results.length * 50) : '';
    show('results');
  }

  /* ---------- 임시 저장 (같은 기기) ---------- */
  function draftKey() { return 'monthly-map_' + S.month + '_' + S.num; }
  function saveDraft() { try { localStorage.setItem(draftKey(), JSON.stringify(S.answers)); } catch (e) {} }
  function loadDraft() { try { const v = localStorage.getItem(draftKey()); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function clearDraft() { try { localStorage.removeItem(draftKey()); } catch (e) {} }
})();
