/* app.js — the student-facing interface. */
(function () {
  'use strict';

  var CFG = window.CONFIG || {};
  var Engine = window.Engine, Problems = window.Problems, Figures = window.Figures;
  var qs = new URLSearchParams(location.search);
  var TEACHER = qs.get('teacher') === '1';               // preview mode: shows the key, reports nothing
  var MAX = CFG.maxAttempts || 5;
  var VERSION = 'web-0.1';

  /* ---------- storage that never throws ---------- */
  var mem = {};
  var store = {
    get: function (k) { try { var v = localStorage.getItem(k); return v === null ? (mem[k] || null) : v; } catch (e) { return mem[k] || null; } },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* private window or blocked: memory only */ } },
    del: function (k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  function loadJSON(k, d) { try { var v = store.get(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function saveJSON(k, v) { store.set(k, JSON.stringify(v)); }

  /* ---------- tiny helpers ---------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function h(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function typeset(el) {
    if (!window.renderMathInElement) return;
    window.renderMathInElement(el, { delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false });
  }
  function fixPunct(html) { return html.replace(/\\\)([.,;])/g, '$1\\)'); }   // keep ", ." with its formula so it cannot wrap onto its own line
  function texInline(t) { try { return window.katex.renderToString(t, { throwOnError: false }); } catch (e) { return h(t); } }
  var ICON = {
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    cross: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16M8 7h8"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/></svg>'
  };

  /* ---------- theme ---------- */
  function applyTheme(t) { if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); }
  applyTheme(store.get('pcem:theme'));
  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme');
    var dark = cur ? cur === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    var next = dark ? 'light' : 'dark'; applyTheme(next); store.set('pcem:theme', next);
  }

  /* ---------- state ---------- */
  var state = { student: null, progress: {}, active: null, solutionOpen: {}, openedAt: {}, inst: {} };
  var list = Problems.list.filter(function (p) { return !CFG.problems || CFG.problems.indexOf(p.id) > -1; });
  if (CFG.problems) list.sort(function (a, b) { return CFG.problems.indexOf(a.id) - CFG.problems.indexOf(b.id); });

  function progKey() { return 'pcem:progress:' + CFG.assignmentId + ':' + state.student.email; }
  function getPart(pid, part) {
    var P = state.progress[pid] || (state.progress[pid] = {});
    return P[part] || (P[part] = { attempts: 0, correct: false, lastRaw: '', lastMsg: '', lastStatus: '' });
  }
  function inst(pid) { return state.inst[pid] || (state.inst[pid] = Problems.instantiate(Problems.byId(pid), state.student.email, CFG.seedSalt)); }
  function maxFor(pr, pt) { return Engine.triesFor(pt, inst(pr.id), MAX); }
  function partDone(pr, pt) { var ps = getPart(pr.id, pt.id); return ps.correct || ps.attempts >= maxFor(pr, pt); }
  function problemDone(pr) { return pr.parts.every(function (pt) { return partDone(pr, pt); }); }
  function totals() {
    var t = 0, ok = 0;
    list.forEach(function (pr) { pr.parts.forEach(function (pt) { t++; if (getPart(pr.id, pt.id).correct) ok++; }); });
    return { total: t, correct: ok };
  }
  function isLate() { return !!CFG.dueDate && Date.now() > Date.parse(CFG.dueDate); }

  /* ---------- reporting to the Google Sheet ---------- */
  var Reporter = {
    queue: loadJSON('pcem:queue', []), busy: false, lastOk: false,
    enabled: function () { return !!CFG.sheetsUrl && !TEACHER; },
    status: function () { if (!this.enabled()) return 'demo'; return this.queue.length ? 'pending' : 'ok'; },
    push: function (payload) {
      if (!this.enabled()) { this.paint(); return; }
      this.queue.push(payload); saveJSON('pcem:queue', this.queue); this.paint(); this.flush();
    },
    flush: function () {
      var self = this;
      if (self.busy || !self.queue.length || !self.enabled()) return;
      self.busy = true;
      var item = self.queue[0];
      fetch(CFG.sheetsUrl, { method: 'POST', body: JSON.stringify(item) })     // text/plain body: no CORS preflight
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok === false && j.error === 'duplicate') { /* already recorded: fine */ }
          else if (j && j.ok === false) { throw new Error(j.error || 'rejected'); }
          self.queue.shift(); saveJSON('pcem:queue', self.queue); self.busy = false; self.paint(); self.flush();
        })
        .catch(function () { self.busy = false; self.paint(); setTimeout(function () { self.flush(); }, 15000); });
    },
    paint: function () {
      var el = $('#sync'); if (!el) return;
      var s = this.status(), n = this.queue.length;
      el.className = 'chip sync-' + s;
      el.innerHTML = '<span class="dotmark"></span><span class="txt">' +
        (s === 'ok' ? 'Saved to gradebook' : s === 'pending' ? 'Saving (' + n + ' waiting)' : TEACHER ? 'Preview: not recorded' : 'Demo: not recorded') + '</span>';
      el.title = s === 'demo' ? (TEACHER ? 'Teacher preview mode does not write to the gradebook.' : 'No gradebook is connected, so attempts are only kept in this browser.') :
        s === 'pending' ? 'Your answers are saved on this device and will upload when the connection returns.' : 'Every attempt is recorded.';
    },
    call: function (params) {
      var u = new URL(CFG.sheetsUrl); Object.keys(params).forEach(function (k) { u.searchParams.set(k, params[k]); });
      return fetch(u.toString()).then(function (r) { return r.json(); });
    }
  };
  window.addEventListener('online', function () { Reporter.flush(); });

  /* ---------- screens ---------- */
  var app = $('#app');

  function showSignin(msg) {
    document.title = 'Sign in \u00b7 ' + CFG.assignmentTitle;
    var last = loadJSON('pcem:lastStudent', {}), demo = !CFG.sheetsUrl;
    if (demo && !last.email) last = { name: 'Demo Student', email: 'demo.student@school.org' };
    app.innerHTML =
      '<header class="topbar"><div class="topbar-in"><div class="brand"><b>' + h(CFG.courseTitle) + '</b><span>' + h(CFG.assignmentTitle) + '</span></div>' +
      '<div class="top-actions" style="margin-left:auto"><button class="icon-btn" id="theme" aria-label="Switch light or dark theme">' + ICON.sun + '</button></div></div></header>' +
      '<main class="signin"><div class="hero">' + Figures.hero(new Date().getDate()) + '</div>' +
      '<div><h1>' + h(CFG.assignmentTitle) + ': ' + h(CFG.unitSubtitle) + '</h1>' +
      '<p class="lede">Each problem uses numbers generated for you alone, so your answers will not match anyone else\u2019s. Sign in with your school email and you will get the same numbers on any device.</p>' +
      '<form class="form" id="signin" novalidate>' +
      (msg ? '<p class="error" role="alert">' + h(msg) + '</p>' : '') +
      '<div class="field"><label for="nm">Your name</label><input id="nm" type="text" autocomplete="name" required value="' + h(last.name || '') + '"></div>' +
      '<div class="field"><label for="em">School email</label><input id="em" type="email" autocomplete="email" inputmode="email" required value="' + h(last.email || '') + '"><p class="hint">Type it exactly as the school has it. Your number set depends on it.</p></div>' +
      '<button class="btn block" type="submit" id="go">Start the problem set</button>' +
      (demo ? '<p class="hint">Demo mode: no gradebook is connected, so nothing is recorded. Change the email to see a different set of numbers.</p>' : '') + '</form></div></main>';
    $('#theme').onclick = toggleTheme;
    $('#signin').onsubmit = function (ev) {
      ev.preventDefault();
      var name = $('#nm').value.trim(), email = $('#em').value.trim().toLowerCase();
      if (!name) return showSignin('Enter your name.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return showSignin('Enter a full email address, such as name@school.org.');
      saveJSON('pcem:lastStudent', { name: name, email: email });
      if (!Reporter.enabled()) return beginSession({ name: name, email: email }, []);
      var btn = $('#go'); btn.disabled = true; btn.textContent = 'Checking class list\u2026';
      Reporter.call({ action: 'login', email: email, token: CFG.token || '' })
        .then(function (j) {
          if (!j || j.ok !== true) return showSignin(j && j.error === 'roster' ? 'That email is not on the class list. Check the spelling, or ask your teacher to add it.' : 'The gradebook refused the sign-in (' + ((j && j.error) || 'unknown error') + '). Tell your teacher.');
          beginSession({ name: j.name || name, email: email }, j.attempts || []);
        })
        .catch(function () { showSignin('Could not reach the gradebook. Check your internet connection and try again.'); });
    };
  }

  function beginSession(student, serverAttempts) {
    state.student = student; state.progress = {}; state.inst = {}; state.solutionOpen = {};
    if (!TEACHER) saveJSON('pcem:student', student);
    // local progress first, then fold in what the gradebook already has (another device, cleared browser)
    var local = loadJSON(progKey(), {});
    Object.keys(local).forEach(function (pid) { Object.keys(local[pid]).forEach(function (pt) { state.progress[pid] = state.progress[pid] || {}; state.progress[pid][pt] = local[pid][pt]; }); });
    (serverAttempts || []).forEach(function (a) {
      var ps = getPart(a.problem, a.part);
      if (a.attempt > ps.attempts) { ps.attempts = a.attempt; ps.lastRaw = a.raw || ''; }
      if (a.correct) { ps.correct = true; if (!ps.lastRaw) ps.lastRaw = a.raw || ''; }
    });
    persist();
    var hash = decodeURIComponent((location.hash || '').slice(1));
    state.active = (hash && Problems.byId(hash) && list.some(function (p) { return p.id === hash; })) ? hash : firstOpen();
    renderShell();
    Reporter.flush();
  }
  function firstOpen() { for (var i = 0; i < list.length; i++) if (!problemDone(list[i])) return list[i].id; return list[0].id; }
  function persist() { if (!TEACHER) saveJSON(progKey(), state.progress); }

  function signOut() {
    store.del('pcem:student'); state.student = null; history.replaceState(null, '', location.pathname + location.search);
    showSignin();
  }

  /* ---------- main shell ---------- */
  function renderShell() {
    document.title = CFG.assignmentTitle + ' \u00b7 ' + CFG.courseTitle;
    app.innerHTML =
      '<header class="topbar"><div class="topbar-in">' +
      '<div class="brand"><b>' + h(CFG.assignmentTitle) + '</b><span>' + h(CFG.unitSubtitle) + '</span></div>' +
      '<div class="top-progress"><div class="label"><span id="ptxt"></span><span id="ppct"></span></div><div class="bar" role="progressbar" aria-label="Parts answered correctly" id="pbar"><i></i></div></div>' +
      '<div class="top-actions"><span id="sync" class="chip" role="status"></span>' +
      '<button class="icon-btn has-label" id="refbtn" title="Constants and answer-entry tips">' + ICON.book + '<span class="txt">Constants</span></button>' +
      '<button class="icon-btn" id="theme" aria-label="Switch light or dark theme">' + ICON.sun + '</button>' +
      '<button class="icon-btn has-label" id="signout" title="Signed in as ' + h(state.student.email) + '">' + ICON.out + '<span class="txt">' + h(state.student.name.split(' ')[0]) + '</span></button></div></div></header>' +
      '<div class="shell"><nav class="rail" aria-label="Problems"><h2>Problems</h2><ol id="rail"></ol>' +
      '<div class="rail-foot">Numbers are checked to within ' + Math.round((CFG.tolerance || 0.02) * 100) + '%. Numerical and symbolic parts allow ' + MAX + ' tries; multiple-choice and ranking parts allow fewer.</div></nav>' +
      '<main id="main"></main></div>' + refDialog() + outDialog();
    $('#theme').onclick = toggleTheme;
    $('#signout').onclick = function () { $('#outd').showModal(); };
    $('#outd .close').onclick = function () { $('#outd').close(); };
    $('#outd .go').onclick = function () { $('#outd').close(); signOut(); };
    $('#refbtn').onclick = function () { $('#ref').showModal(); };
    $('#ref .close').onclick = function () { $('#ref').close(); };
    if ($('#keyck')) $('#keyck').onchange = function () { state.showKey = this.checked; renderProblem(state.active, true); };
    typeset($('#ref'));
    renderRail(); renderProblem(state.active, true); updateTop(); Reporter.paint();
  }

  function outDialog() {
    return '<dialog id="outd" aria-labelledby="outt"><div class="d-in"><h2 id="outt">Sign out?</h2><p>You are signed in as <b>' + h(state.student.email) + '</b>. Your answers are saved' + (Reporter.enabled() ? ' in the gradebook' : ' on this device') + ', and signing back in with the same email restores them.</p>' +
      '<div class="row"><button class="btn secondary small close" type="button">Stay signed in</button><button class="btn small go" type="button">Sign out</button></div></div></dialog>';
  }

  function refDialog() {
    var demoKey = Reporter.enabled() || TEACHER ? '' : '<label class="keytoggle"><input type="checkbox" id="keyck"' + (state.showKey ? ' checked' : '') + '> Show answer key (demo mode only)</label>';
    return '<dialog id="ref" aria-labelledby="reft"><div class="d-in"><h2 id="reft">Constants and answer entry</h2><table>' +
      '<tr><td>Coulomb constant \\(k=1/4\\pi\\varepsilon_0\\)</td><td>\\(8.99\\times10^{9}\\ \\text{N\\,m}^2/\\text{C}^2\\)</td></tr>' +
      '<tr><td>Permittivity of free space \\(\\varepsilon_0\\)</td><td>\\(8.85\\times10^{-12}\\ \\text{C}^2/\\text{N\\,m}^2\\)</td></tr>' +
      '<tr><td>Elementary charge \\(e\\)</td><td>\\(1.60\\times10^{-19}\\ \\text{C}\\)</td></tr>' +
      '<tr><td>Electron mass \\(m_e\\)</td><td>\\(9.11\\times10^{-31}\\ \\text{kg}\\)</td></tr>' +
      '<tr><td>Proton mass \\(m_p\\)</td><td>\\(1.67\\times10^{-27}\\ \\text{kg}\\)</td></tr></table>' +
      '<ul><li>Enter a number only. The unit is printed beside each box.</li><li>Scientific notation works: <b>3.2e-6</b> or <b>3.2x10^-6</b>.</li>' +
      '<li>For an expression, type symbols such as <b>Q r/(4 pi eps0 a^3)</b> or <b>k Q r/a^3</b>. Check the preview under the box: it shows how your entry was read. Put a whole denominator in parentheses.</li>' +
      '<li>For a ranking, list the greatest first with &gt; and use = for ties, like <b>C &gt; A = D &gt; B</b>.</li>' +
      '<li>Answers within ' + Math.round((CFG.tolerance || 0.02) * 100) + '% count as correct. Carry extra digits until the last step.</li>' +
      '<li>An entry that is not a number does not use up a try.</li></ul>' + demoKey +
      '<div class="row"><button class="btn secondary small close" type="button">Close</button></div></div></dialog>';
  }

  function renderRail() {
    $('#rail').innerHTML = list.map(function (pr) {
      var pips = pr.parts.map(function (pt) {
        var ps = getPart(pr.id, pt.id);
        return '<i class="' + (ps.correct ? 'done' : ps.attempts >= maxFor(pr, pt) ? 'out' : ps.attempts ? 'some' : '') + '" title="Part ' + pt.label + '"></i>';
      }).join('');
      return '<li><button data-pid="' + pr.id + '"' + (pr.id === state.active ? ' aria-current="true"' : '') + '><span class="p-title">' + h(pr.title) + '</span><span class="p-topic">' + h(pr.topic) + '</span><span class="pips" aria-label="' +
        pr.parts.filter(function (pt) { return getPart(pr.id, pt.id).correct; }).length + ' of ' + pr.parts.length + ' parts correct">' + pips + '</span></button></li>';
    }).join('');
    $$('#rail button').forEach(function (b) { b.onclick = function () { state.active = b.getAttribute('data-pid'); renderRail(); renderProblem(state.active, true); window.scrollTo({ top: 0 }); }; });
  }

  function updateTop() {
    var t = totals(), pct = t.total ? Math.round(100 * t.correct / t.total) : 0;
    $('#ptxt').textContent = t.correct + ' of ' + t.total + ' parts correct'; $('#ppct').textContent = pct + '%';
    $('#pbar i').style.width = pct + '%'; $('#pbar').setAttribute('aria-valuenow', pct);
  }

  /* ---------- a problem ---------- */
  function renderProblem(pid, scrollTop) {
    var pr = Problems.byId(pid), p = inst(pid), idx = list.indexOf(pr);
    history.replaceState(null, '', location.pathname + location.search + '#' + pid);
    state.openedAt[pid] = state.openedAt[pid] || Date.now();
    var figure = Figures.problem[pid](p, pr.calc(p));
    var diff = '<span class="diff" aria-label="Difficulty ' + pr.difficulty + ' of 5" title="Difficulty">' + [1, 2, 3, 4, 5].map(function (i) { return '<i class="' + (i <= pr.difficulty ? 'on' : '') + '"></i>'; }).join('') + '</span>';
    var banner = isLate() ? '<p class="banner">This assignment is past due. Your attempts are still recorded and marked late.</p>' : '';
    if (TEACHER) banner += '<p class="banner">Teacher preview of <b>' + h(state.student.email) + '</b>. The key is shown below each part, and nothing is sent to the gradebook.</p>';
    $('#main').innerHTML =
      '<article class="sheet" aria-labelledby="ptitle">' +
      '<div class="sheet-head">' + banner + '<h2 id="ptitle">' + h(pr.title) + '</h2><div class="meta"><span>' + h(pr.topic) + '</span>' + diff + '<span>about ' + pr.minutes + ' minutes</span></div></div>' +
      '<div class="figure-wrap" tabindex="0" role="region" aria-label="Figure for this problem">' + figure + '</div><p class="fig-hint">Swipe the figure sideways to see all of it.</p>' +
      '<div class="statement">' + fixPunct(pr.statement(p)) + '</div>' +
      '<div class="parts" id="parts">' + pr.parts.map(function (pt) { return partMarkup(pr, pt, p); }).join('') + '</div>' +
      '<div id="solbox"></div>' +
      '<div class="sheet-foot"><div class="grp"><button class="btn secondary" id="solbtn">Show worked solution</button></div><div class="grp">' +
      '<button class="btn secondary" id="prev"' + (idx === 0 ? ' disabled' : '') + '>Previous problem</button>' +
      '<button class="btn" id="next"' + (idx === list.length - 1 ? ' disabled' : '') + '>Next problem</button></div></div></article>';
    typeset($('#main'));
    pr.parts.forEach(function (pt) { paintPart(pr, pt); });
    paintSolutionButton(pr);
    $$('.part').forEach(function (el) {
      var pt = pr.parts.filter(function (x) { return x.id === el.getAttribute('data-part'); })[0];
      $('.check', el).onclick = function () { submit(pr, pt, el); };
      $$('input', el).forEach(function (input) {
        input.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); submit(pr, pt, el); } };
      });
      if (pt.type === 'expr') { var inp = $('input', el); inp.oninput = function () { paintPreview(pt, el); }; paintPreview(pt, el); }
    });
    $('#solbtn').onclick = function () { openSolution(pr); };
    $('#prev').onclick = function () { go(idx - 1); }; $('#next').onclick = function () { go(idx + 1); };
    if (state.solutionOpen[pid]) showSolution(pr);
    if (scrollTop) window.scrollTo({ top: 0 });
  }
  function go(i) { if (i < 0 || i >= list.length) return; state.active = list[i].id; renderRail(); renderProblem(state.active, true); }

  function keyMarkup(pt, p) {
    if (!(TEACHER || state.showKey)) return '';
    var k = Engine.keyFor(pt, p);
    if (k) return '<span class="key">Key: ' + (k.tex ? '\\(' + k.tex + '\\)' : h(k.text)) + '</span>';
    return '<span class="key">Key: ' + Engine.sig(pt.answer(p) / (pt.scale || 1), 4).replace('×10^{', 'e').replace('}', '') + ' ' + h(pt.unit.replace(/\\text\{|\}|\\,|\\ /g, ' ').replace(/\s+/g, ' ').trim()) + '</span>';
  }
  function partMarkup(pr, pt, p) {
    var aria = ' aria-label="Answer for part ' + pt.label + '" aria-describedby="fb-' + pt.id + '"', field;
    var check = '<button class="btn small check" type="button">Check</button><span class="status" id="st-' + pt.id + '"></span>';
    if (pt.type === 'choice') {
      field = '<fieldset class="choices" aria-label="Choices for part ' + pt.label + '">' + Engine.choiceOptions(pt, p).map(function (o) {
        return '<label class="choice" data-opt="' + h(o.id) + '"><input type="radio" name="ch-' + pt.id + '" value="' + h(o.id) + '"><span>' + o.text + '</span></label>';
      }).join('') + '</fieldset><div class="answer-row">' + check + '</div>';
    } else if (pt.type === 'expr') {
      var help = pt.vars.map(function (v) { return Engine.varNice(v) === v ? '<b>' + h(v) + '</b>' : '<b>' + h(Engine.varTyped(v)) + '</b> for ' + Engine.varNice(v); });
      if (pt.vars.indexOf('eps0') >= 0) help.push('<b>k</b>');
      help.push('<b>pi</b> for π');
      field = '<div class="answer-row"><input class="answer-input expr" id="in-' + pt.id + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"' + aria + ' placeholder="Type an expression">' + check + '</div>' +
        '<div class="expr-preview" id="pv-' + pt.id + '" aria-live="polite"></div>' +
        '<p class="expr-help">Symbols: ' + help.join(', ') + '. Use * or a space to multiply, ^ for powers, sqrt( ) for roots.</p>';
    } else if (pt.type === 'rank') {
      field = '<div class="answer-row"><input class="answer-input rank" id="in-' + pt.id + '" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false"' + aria + ' placeholder="Greatest first, = for ties">' + check + '</div>';
    } else {
      field = '<div class="answer-row"><input class="answer-input" id="in-' + pt.id + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"' + aria + '>' +
        '<span class="unit">' + texInline(pt.unit) + '</span>' + check + '</div>';
    }
    return '<section class="part" data-part="' + pt.id + '" data-type="' + (pt.type || 'numeric') + '" aria-labelledby="pl-' + pt.id + '">' +
      '<div class="part-label" id="pl-' + pt.id + '">(' + pt.label + ')</div><div>' +
      '<div class="part-prompt">' + fixPunct(pt.prompt(p)) + '</div>' + field +
      '<p class="fb" id="fb-' + pt.id + '" role="status" aria-live="polite"></p>' + keyMarkup(pt, p) + '</div></section>';
  }

  function paintPreview(pt, el) {
    var box = $('.expr-preview', el), v = $('input', el).value, r = Engine.previewExpr(v, pt.vars);
    if (!v.trim()) { box.innerHTML = ''; box.className = 'expr-preview'; return; }
    if (!r.ok) { box.className = 'expr-preview bad'; box.innerHTML = r.msg; return; }
    box.className = 'expr-preview';
    try { box.innerHTML = '<span class="lbl">Reads as</span> <span class="tex"></span>'; window.katex.render(r.tex, $('.tex', box), { throwOnError: false, displayMode: false }); }
    catch (e) { box.textContent = ''; }
  }

  function paintPart(pr, pt) {
    var el = $('.part[data-part="' + pt.id + '"]'); if (!el) return;
    var ps = getPart(pr.id, pt.id), max = maxFor(pr, pt), inputs = $$('input', el), btn = $('.check', el), st = $('.status', el), fb = $('.fb', el);
    var left = Math.max(0, max - ps.attempts), locked = ps.correct || left === 0;
    el.classList.toggle('is-correct', ps.correct);
    el.classList.toggle('is-wrong', !ps.correct && ps.lastStatus === 'wrong' && left > 0);
    el.classList.toggle('is-out', !ps.correct && left === 0);
    if (pt.type === 'choice') {
      inputs.forEach(function (r) {
        if (ps.lastRaw && r.value === ps.lastRaw && !$$('input:checked', el).length) r.checked = true;
        r.disabled = locked;
        var lab = r.parentNode;
        lab.classList.toggle('picked-right', ps.correct && r.value === ps.lastRaw);
        lab.classList.toggle('picked-wrong', !ps.correct && ((ps.tried || []).indexOf(r.value) >= 0 || (ps.lastStatus === 'wrong' && r.value === ps.lastRaw)));
      });
    } else {
      if (ps.lastRaw && !inputs[0].value) { inputs[0].value = ps.lastRaw; if (pt.type === 'expr') paintPreview(pt, el); }
      inputs[0].disabled = locked;
    }
    btn.disabled = locked;
    if (ps.correct) st.innerHTML = ICON.check + '<span>Correct, ' + ps.attempts + (ps.attempts === 1 ? ' try' : ' tries') + '</span>';
    else if (left === 0) st.innerHTML = ICON.lock + '<span>Out of tries</span>';
    else if (ps.attempts) st.innerHTML = ICON.cross + '<span>' + left + (left === 1 ? ' try left' : ' tries left') + '</span>';
    else st.innerHTML = '<span>' + max + (max === 1 ? ' try' : ' tries') + '</span>';
    if (ps.correct) { fb.className = 'fb ok'; fb.innerHTML = ''; }
    else if (ps.lastMsg) { fb.className = 'fb ' + (ps.lastStatus === 'info' ? 'info' : 'wrong'); fb.innerHTML = ps.lastMsg; }
    else { fb.className = 'fb'; fb.innerHTML = ''; }
    if (left === 0 && !ps.correct) { fb.className = 'fb info'; fb.innerHTML = (ps.lastMsg && ps.lastStatus === 'wrong' ? ps.lastMsg + ' ' : '') + 'You have used all ' + max + (max === 1 ? ' try' : ' tries') + ' on this part. ' + (CFG.showSolution === 'never' ? '' : 'The worked solution unlocks when every part is finished.'); }
  }

  function submit(pr, pt, el) {
    var ps = getPart(pr.id, pt.id), max = maxFor(pr, pt), input = $('input', el);
    var raw = pt.type === 'choice' ? (($('input:checked', el) || {}).value || '') : input.value.trim();
    if (pt.type === 'choice') input = $('input:checked', el) || input;
    if (ps.correct || ps.attempts >= max) return;
    var p = inst(pr.id), res = Engine.grade(pt, p, raw, { tolerance: CFG.tolerance });
    if (res.status === 'invalid') { ps.lastMsg = res.msg; ps.lastStatus = 'info'; paintPart(pr, pt); input.focus(); return; }  // free: no try is used
    var tried = ps.tried || (ps.tried = []);
    if (tried.indexOf(raw) >= 0 || (raw === ps.lastRaw && ps.lastStatus === 'wrong')) { ps.lastMsg = pt.type === 'choice' ? 'You already tried that choice. Pick a different one.' : 'You already tried that exact entry. Change something before checking again.'; ps.lastStatus = 'info'; paintPart(pr, pt); input.focus(); return; }
    ps.attempts += 1; ps.lastRaw = raw; ps.lastStatus = res.status; ps.lastMsg = res.status === 'correct' ? '' : res.msg;
    if (res.status === 'correct') ps.correct = true; else tried.push(raw);
    persist();
    Reporter.push({
      action: 'attempt', token: CFG.token || '', v: VERSION, assignment: CFG.assignmentId,
      email: state.student.email, name: state.student.name, problem: pr.id, part: pt.id, attempt: ps.attempts,
      raw: raw, value: res.value, expected: res.expected, unit: pt.unit || pt.type || '', correct: ps.correct, status: res.status,
      params: JSON.stringify(p), seconds: Math.round((Date.now() - (state.openedAt[pr.id] || Date.now())) / 1000),
      late: isLate(), clientTime: new Date().toISOString()
    });
    paintPart(pr, pt); renderRail(); updateTop(); paintSolutionButton(pr);
    if (!ps.correct && ps.attempts < max) input.focus();
    if (ps.correct) { var next = $$('.part input:not(:disabled)')[0]; if (next) next.focus(); }
  }

  /* ---------- worked solution ---------- */
  function solutionAllowed(pr) { return CFG.showSolution === 'always' || TEACHER || state.showKey || (CFG.showSolution !== 'never' && problemDone(pr)); }
  function paintSolutionButton(pr) {
    var b = $('#solbtn'); if (!b) return;
    var ok = solutionAllowed(pr);
    b.disabled = !ok; b.textContent = state.solutionOpen[pr.id] ? 'Hide worked solution' : 'Show worked solution';
    b.title = ok ? '' : (CFG.showSolution === 'never' ? 'Solutions are turned off for this assignment.' : 'Finish every part, or use all your tries, to unlock the solution.');
  }
  function openSolution(pr) {
    if (state.solutionOpen[pr.id]) { state.solutionOpen[pr.id] = false; $('#solbox').innerHTML = ''; paintSolutionButton(pr); return; }
    state.solutionOpen[pr.id] = true; showSolution(pr);
    Reporter.push({ action: 'event', token: CFG.token || '', v: VERSION, assignment: CFG.assignmentId, email: state.student.email, name: state.student.name, type: 'solution_view', problem: pr.id, clientTime: new Date().toISOString() });
  }
  function showSolution(pr) {
    var p = inst(pr.id), c = pr.calc(p), fig = pr.solutionFigure && Figures.solution[pr.id] ? '<div class="figure-wrap">' + Figures.solution[pr.id](p, c) + '</div>' : '';
    $('#solbox').innerHTML = '<div class="solution"><h3>Worked solution with your numbers</h3>' + fixPunct(pr.solution(p)) + fig + '</div>';
    typeset($('#solbox')); paintSolutionButton(pr);
    $('#solbox').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- go ---------- */
  function boot() {
    if (TEACHER) {
      var as = (qs.get('as') || 'preview.student@example.org').toLowerCase();
      return beginSession({ name: 'Teacher preview', email: as }, []);
    }
    var saved = loadJSON('pcem:student', null);
    if (saved && saved.email) {
      if (!Reporter.enabled()) return beginSession(saved, []);
      return Reporter.call({ action: 'login', email: saved.email, token: CFG.token || '' })
        .then(function (j) { if (j && j.ok) beginSession({ name: j.name || saved.name, email: saved.email }, j.attempts || []); else { store.del('pcem:student'); showSignin(); } })
        .catch(function () { beginSession(saved, []); });          // offline: carry on with what this device has
    }
    showSignin();
  }
  boot();
})();
