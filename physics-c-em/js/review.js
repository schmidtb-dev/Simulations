/* review.js: the teacher's review page, opened from the Sheet (Physics C tools > Review student work).
   Shows each student's photo of their work beside their own numbers, what they typed, and any flags. */
(function () {
  'use strict';
  var CFG = window.CONFIG || {}, Engine = window.Engine, Problems = window.Problems, Figures = window.Figures;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function h(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function typeset(el) { if (window.renderMathInElement) window.renderMathInElement(el, { delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false }); }
  function run(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    return new Promise(function (res, rej) { var r = window.google.script.run.withSuccessHandler(res).withFailureHandler(rej); r[fn].apply(r, args); });
  }
  var FLAG_WORDS = {
    paste: 'pasted into the answer box', digits: 'typed far more digits than anyone writes by hand', fast: 'right on the first try within 15 seconds of the previous answer',
    perfect: 'every part right on the first try', nowork: 'no photo uploaded', late: 'answered after the due date'
  };

  var list = Problems.forAssignment(CFG);
  var RAW = null, D = null, sel = null, filter = 'all', photoCache = {};

  /* ---------- fold the raw rows into one record per student and problem ---------- */
  function build(raw) {
    var assign = CFG.assignmentId, cells = {};
    function cell(email, pid) {
      var k = email + '|' + pid;
      return cells[k] || (cells[k] = { email: email, pid: pid, parts: {}, flags: {}, seconds: 0, work: [], solution: false, pastes: 0, late: false });
    }
    raw.attempts.forEach(function (a) {
      var email = a[0], asg = a[1], pid = a[2], part = a[3], n = a[4], entered = a[5], correct = a[6], secs = a[7], flags = a[8], late = a[9];
      if (asg && asg !== assign) return;
      var c = cell(email, pid), p = c.parts[part] || (c.parts[part] = { tries: 0, correct: false, last: '', firstTry: false });
      if (n >= p.tries) { p.tries = n; p.last = entered; }
      if (correct) { p.correct = true; if (n === 1) p.firstTry = true; }
      c.seconds = Math.max(c.seconds, secs);
      String(flags || '').split(',').filter(Boolean).forEach(function (f) { c.flags[f] = (c.flags[f] || 0) + 1; });
      if (late) c.late = true;
    });
    raw.events.forEach(function (e) {
      if (e[1] && e[1] !== assign) return;
      var c = cell(e[0], e[2]);
      if (e[3] === 'solution_view') c.solution = true;
      if (e[3] === 'paste') c.pastes++;
    });
    raw.work.forEach(function (w) { if (w.assignment && w.assignment !== assign) return; cell(w.email, w.problem).work.push(w); });
    Object.keys(cells).forEach(function (k) {
      var c = cells[k], pr = Problems.byId(c.pid); if (!pr) return;
      var done = pr.parts.every(function (pt) { return c.parts[pt.id] && c.parts[pt.id].correct; });
      if (done && pr.parts.every(function (pt) { return c.parts[pt.id].firstTry; })) c.flags.perfect = 1;
      if (Object.keys(c.parts).length && !c.work.length && CFG.work !== 'off') c.flags.nowork = 1;
      if (c.late) c.flags.late = 1;
    });
    return { roster: raw.roster, cells: cells };
  }
  function C(email, pid) { return D.cells[email + '|' + pid] || null; }
  function status(c) {
    if (!c || !c.work.length) return c && Object.keys(c.parts).length ? 'missing' : 'none';
    var r = c.work.map(function (w) { return w.review; });
    if (r.indexOf('Follow up') >= 0) return 'follow';
    if (r.every(function (x) { return x === 'Looks good'; })) return 'ok';
    return 'new';
  }
  function concerning(c) { return !!c && Object.keys(c.flags).some(function (f) { return f !== 'nowork'; }); }

  /* ---------- the grid ---------- */
  function renderGrid() {
    var head = '<tr><th scope="col" class="nm">Student</th>' + list.map(function (pr, i) { return '<th scope="col" title="' + h(pr.title) + '">' + (i + 1) + '</th>'; }).join('') + '</tr>';
    var rows = D.roster.map(function (s) {
      var tds = list.map(function (pr) {
        var c = C(s.email, pr.id), st = status(c), got = c ? pr.parts.filter(function (pt) { return c.parts[pt.id] && c.parts[pt.id].correct; }).length : 0;
        var show = filter === 'all' || (filter === 'new' && st === 'new') || (filter === 'follow' && st === 'follow') || (filter === 'flagged' && concerning(c)) || (filter === 'missing' && st === 'missing');
        var label = (c && c.work.length ? c.work.length + ' photo' + (c.work.length > 1 ? 's' : '') : 'no photo') + ', ' + got + ' of ' + pr.parts.length + ' correct';
        return '<td><button class="cell st-' + st + (show ? '' : ' dim') + (sel && sel.email === s.email && sel.pid === pr.id ? ' on' : '') + '" data-e="' + h(s.email) + '" data-p="' + pr.id + '" title="' + h(label) + '" aria-label="' + h(s.name + ', problem ' + (list.indexOf(pr) + 1) + ': ' + label) + '">' +
          '<span class="frac">' + (c ? got + '/' + pr.parts.length : '') + '</span>' + (concerning(c) ? '<i class="flagdot"></i>' : '') + '</button></td>';
      }).join('');
      return '<tr><th scope="row" class="nm">' + h(s.name) + '</th>' + tds + '</tr>';
    }).join('');
    $('#grid').innerHTML = '<table><thead>' + head + '</thead><tbody>' + rows + '</tbody></table>';
    $$('#grid .cell').forEach(function (b) { b.onclick = function () { open(b.getAttribute('data-e'), b.getAttribute('data-p')); }; });
    var counts = { new: 0, follow: 0, flagged: 0, missing: 0 };
    D.roster.forEach(function (s) { list.forEach(function (pr) { var c = C(s.email, pr.id), st = status(c); if (counts[st] !== undefined) counts[st]++; if (concerning(c)) counts.flagged++; }); });
    $$('#filters button').forEach(function (b) { var f = b.getAttribute('data-f'); b.setAttribute('aria-pressed', f === filter ? 'true' : 'false'); var n = b.querySelector('.n'); if (n) n.textContent = counts[f]; });
  }

  /* ---------- one student, one problem ---------- */
  function open(email, pid) {
    sel = { email: email, pid: pid, photo: 0 }; renderGrid();
    var s = D.roster.filter(function (r) { return r.email === email; })[0] || { name: email, email: email };
    var pr = Problems.byId(pid), p = Problems.instantiate(pr, email, CFG.seedSalt), c = C(email, pid) || { parts: {}, flags: {}, work: [], seconds: 0 };
    var rows = pr.parts.map(function (pt) {
      var a = c.parts[pt.id], key = Engine.keyFor(pt, p);
      var keyHtml = key ? (key.tex ? '\\(' + key.tex + '\\)' : h(key.text)) : h(Engine.sig(pt.answer(p) / (pt.scale || 1), 4).replace('\u00d710^{', 'e').replace('}', ''));
      return '<tr><td>(' + pt.label + ')</td><td class="mono">' + (a ? h(a.last) : '<span class="muted">not tried</span>') + '</td><td>' + (a ? a.tries : 0) + '</td><td>' +
        (a ? (a.correct ? '<span class="good">Right</span>' : '<span class="bad">Not yet</span>') : '') + '</td><td>' + keyHtml + '</td></tr>';
    }).join('');
    var flags = Object.keys(c.flags).map(function (f) { return '<li>' + h(FLAG_WORDS[f] || f) + (c.flags[f] > 1 && f !== 'perfect' && f !== 'nowork' && f !== 'late' ? ' (' + c.flags[f] + ' times)' : '') + '</li>'; }).join('');
    var mins = Math.round(c.seconds / 60), pastes = c.pastes ? ' \u00b7 ' + c.pastes + ' paste' + (c.pastes > 1 ? 's' : '') : '';
    var note = c.work.length ? c.work[c.work.length - 1].note : '';
    $('#detail').innerHTML =
      '<div class="d-head"><div><h2>' + h(s.name) + '</h2><p class="muted">' + h(pr.title) + ' \u00b7 ' + (Object.keys(c.parts).length ? 'longest open ' + mins + ' min' : 'not started') + (c.solution ? ' \u00b7 opened the solution' : '') + pastes + '</p></div>' +
      '<div class="nav"><button class="btn secondary small" id="prevS">Previous student</button><button class="btn secondary small" id="nextS">Next student</button></div></div>' +
      '<div class="d-body"><div class="photo-col"><div class="photo" id="photo">' + (c.work.length ? '<span class="muted">Loading photo\u2026</span>' : '<span class="muted">No photo uploaded for this problem.</span>') + '</div>' +
      (c.work.length > 1 ? '<div class="pager">' + c.work.map(function (w, i) { return '<button class="btn secondary small pg" data-i="' + i + '">Page ' + (i + 1) + '</button>'; }).join('') + '</div>' : '') +
      (c.work.length ? '<p class="muted small">' + c.work.map(function (w, i) { return 'Page ' + (i + 1) + ': ' + new Date(w.time).toLocaleString() + ' (' + h(w.source) + ', ' + w.kb + ' KB)'; }).join('<br>') + '</p>' : '') +
      '<div class="mark"><label for="note">Note (saved with the photo)</label><textarea id="note" rows="2">' + h(note) + '</textarea>' +
      '<div class="row"><button class="btn small" id="okBtn"' + (c.work.length ? '' : ' disabled') + '>Looks good</button><button class="btn secondary small" id="fuBtn"' + (c.work.length ? '' : ' disabled') + '>Follow up</button><span id="saved" class="muted small" role="status"></span></div></div></div>' +
      '<div class="info-col">' + (flags ? '<div class="flags"><b>Worth a look:</b><ul>' + flags + '</ul></div>' : '') +
      '<h3>Their numbers</h3><div class="stmt">' + pr.statement(p) + '</div>' +
      '<div class="figbox">' + Figures.problem[pid](p, pr.calc(p)) + '</div>' +
      '<h3>Their answers</h3><table class="ans"><thead><tr><th>Part</th><th>Last entry</th><th>Tries</th><th></th><th>Key for their numbers</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    typeset($('#detail'));
    if (c.work.length) showPhoto(c, 0);
    $$('#detail .pg').forEach(function (b) { b.onclick = function () { showPhoto(c, +b.getAttribute('data-i')); }; });
    $('#okBtn').onclick = function () { mark(c, 'ok'); };
    $('#fuBtn').onclick = function () { mark(c, 'follow'); };
    $('#prevS').onclick = function () { step(-1); };
    $('#nextS').onclick = function () { step(1); };
  }
  function showPhoto(c, i) {
    var w = c.work[i], box = $('#photo'); sel.photo = i;
    $$('#detail .pg').forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    var paint = function (d) { if (sel && sel.photo === i && $('#photo') === box) box.innerHTML = '<a href="https://drive.google.com/file/d/' + h(w.fileId) + '/view" target="_blank" title="Open in Drive"><img src="' + d + '" alt="Photo of the student\u2019s work"></a>'; };
    if (photoCache[w.fileId]) return paint(photoCache[w.fileId]);
    box.innerHTML = '<span class="muted">Loading photo\u2026</span>';
    run('reviewPhoto', w.fileId).then(function (d) { photoCache[w.fileId] = d; paint(d); }, function (e) { box.innerHTML = '<span class="bad">Could not load the photo (' + h(e.message || e) + ').</span>'; });
  }
  function mark(c, how) {
    var note = $('#note').value;
    $('#saved').textContent = 'Saving\u2026';
    Promise.all(c.work.map(function (w) { return run('reviewMark', w.row, how, note); })).then(function () {
      c.work.forEach(function (w) { w.review = how === 'ok' ? 'Looks good' : 'Follow up'; w.note = note; });
      $('#saved').textContent = how === 'ok' ? 'Marked: looks good.' : 'Marked: follow up.';
      renderGrid();
      if (how === 'ok') setTimeout(function () { step(1); }, 450);
    }, function (e) { $('#saved').textContent = 'Not saved (' + (e.message || e) + ').'; });
  }
  /* next cell in the current filter, moving down the class for the same problem */
  function step(dir) {
    if (!sel) return;
    var emails = D.roster.map(function (r) { return r.email; }), i = emails.indexOf(sel.email);
    for (var k = 1; k <= emails.length; k++) {
      var e = emails[(i + dir * k + emails.length * 2) % emails.length], c = C(e, sel.pid), st = status(c);
      var ok = filter === 'all' || (filter === 'new' && st === 'new') || (filter === 'follow' && st === 'follow') || (filter === 'flagged' && concerning(c)) || (filter === 'missing' && st === 'missing');
      if (ok) return open(e, sel.pid);
    }
  }

  /* ---------- which problem set ---------- */
  function setButtons() {
    var ids = Object.keys(CFG.assignments || {});
    if (ids.length < 2) return '';
    return '<div id="sets" class="sets" role="group" aria-label="Problem set">' + ids.map(function (id) {
      return '<button class="btn secondary small" data-a="' + h(id) + '" aria-pressed="' + (id === CFG.assignmentId) + '">' + h(CFG.assignments[id].title) + '</button>';
    }).join('') + '</div>';
  }
  function useSet(id) {
    CFG.use(id); list = Problems.forAssignment(CFG); sel = null;
    $('#rtitle').textContent = CFG.assignmentTitle + ': student work';
    $$('#sets button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-a') === CFG.assignmentId ? 'true' : 'false'); });
    $('#detail').innerHTML = '<div class="empty"><p>Choose a student and problem on the left.</p></div>';
    if (RAW) { D = build(RAW); renderGrid(); }
  }

  /* ---------- start ---------- */
  var root = $('#review');
  root.innerHTML =
    '<header class="r-top"><div><h1 id="rtitle">' + h(CFG.assignmentTitle) + ': student work</h1><p class="muted">Each photo sits beside that student\u2019s own numbers and answers. Choose a cell to review it.</p>' + setButtons() + '</div>' +
    '<div id="filters" class="filters" role="group" aria-label="Show">' +
    '<button data-f="all" class="btn secondary small">Everyone</button>' +
    '<button data-f="new" class="btn secondary small">Not reviewed <span class="n"></span></button>' +
    '<button data-f="flagged" class="btn secondary small">Flagged <span class="n"></span></button>' +
    '<button data-f="follow" class="btn secondary small">Follow up <span class="n"></span></button>' +
    '<button data-f="missing" class="btn secondary small">Started, no photo <span class="n"></span></button></div></header>' +
    '<div class="r-main"><div class="grid" id="grid"><p class="muted">Loading the gradebook\u2026</p></div><section class="detail" id="detail" aria-live="polite">' +
    '<div class="empty"><p>Choose a student and problem on the left.</p><p class="legend"><span class="cell st-new"></span> photo, not reviewed <span class="cell st-ok"></span> looks good <span class="cell st-follow"></span> follow up <span class="cell st-missing"></span> started, no photo <i class="flagdot"></i> flagged</p></div></section></div>';
  $$('#filters button').forEach(function (b) { b.onclick = function () { filter = b.getAttribute('data-f'); renderGrid(); }; });
  $$('#sets button').forEach(function (b) { b.onclick = function () { useSet(b.getAttribute('data-a')); }; });
  run('reviewData').then(function (raw) { RAW = raw; D = build(raw); renderGrid(); },
    function (e) { $('#grid').innerHTML = '<p class="bad">Could not load the gradebook: ' + h(e.message || e) + '</p>'; });
})();
