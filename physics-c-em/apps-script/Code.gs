/**
 * Physics C E&M problem sets: Google Sheets backend.
 *
 * What it does
 *   - Receives every attempt from the student web page and appends it to the "Attempts" tab.
 *   - Checks each student against the "Roster" tab, so only your class can write to the Sheet.
 *   - Lets a student sign in on a new device and get their progress back.
 *   - Builds live-formula report tabs:
 *       Students       one row per student: score, percent, tries, solutions viewed, late work, time, first and last activity
 *       Gradebook      one column per part: 1 = correct
 *       Tries          one column per part: how many graded tries (green = got it, red = tried but not yet right)
 *       Item analysis  one row per part: how many students got it, and how many tries it took
 *
 * Setup is in the README (about ten minutes). In short: paste this file into Extensions > Apps Script
 * of a new Google Sheet, run setup() once, add your roster, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone), and paste the web app URL into js/config.js.
 */

var SHEET_ATTEMPTS = 'Attempts';
var SHEET_EVENTS = 'Events';
var SHEET_ROSTER = 'Roster';
var SHEET_GRADEBOOK = 'Gradebook';
var SHEET_ITEMS = 'Item analysis';
var SHEET_TRIES = 'Tries';
var SHEET_STUDENTS = 'Students';

var ATTEMPT_HEADERS = ['Timestamp', 'Email', 'Name', 'Assignment', 'Problem', 'Part', 'Attempt', 'Entered', 'Parsed value',
  'Expected', 'Correct', 'Result', 'Late', 'Seconds on problem', 'Params', 'Client'];
var EVENT_HEADERS = ['Timestamp', 'Email', 'Name', 'Assignment', 'Problem', 'Event'];

/* Problems and parts, used to lay out the Gradebook. Regenerate with:  node tools/make-manifest.js  */
/* MANIFEST:BEGIN */
var MANIFEST = [
  {
    id: 'u8-zero-field',
    title: 'Where the field vanishes',
    parts: [
      'a',
      'b',
      'c',
      'd'
    ]
  },
  {
    id: 'u8-rod',
    title: 'A rod that is charged more at one end',
    parts: [
      'a',
      'b',
      'c',
      'd'
    ]
  },
  {
    id: 'u8-sphere',
    title: 'A sphere that thins out toward the surface',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u8-coax',
    title: 'A charged cylinder inside a conducting shell',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e',
      'f'
    ]
  },
  {
    id: 'u8-flux-disk',
    title: 'Flux through a disk that is not a closed surface',
    parts: [
      'a',
      'b',
      'c'
    ]
  },
  {
    id: 'u8-shell',
    title: 'A charged sphere inside a conducting shell',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e',
      'f'
    ]
  },
  {
    id: 'u8-arc',
    title: 'The field at the center of a charged arc',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  }
];
/* MANIFEST:END */

/* ---------------------------------------------------------------- web app entry points */

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    var data = JSON.parse(e.postData.contents);
    if (!tokenOk_(data.token)) return json_({ ok: false, error: 'token' });
    var email = String(data.email || '').trim().toLowerCase();
    if (!onRoster_(email)) return json_({ ok: false, error: 'roster' });
    lock.waitLock(20000);
    locked = true;
    if (data.action === 'attempt') return json_(recordAttempt_(data, email));
    if (data.action === 'event') return json_(recordEvent_(data, email));
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: 'server: ' + err.message });
  } finally {
    if (locked) lock.releaseLock();
  }
}

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    if (p.action === 'ping') return json_({ ok: true, roster: getRoster_().count });
    if (!tokenOk_(p.token)) return json_({ ok: false, error: 'token' });
    var email = String(p.email || '').trim().toLowerCase();
    if (p.action === 'login') {
      var roster = getRoster_();
      if (!roster.byEmail[email]) return json_({ ok: false, error: 'roster' });
      return json_({ ok: true, name: roster.byEmail[email], attempts: attemptsFor_(email) });
    }
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: 'server: ' + err.message });
  }
}

/* ---------------------------------------------------------------- recording */

function recordAttempt_(d, email) {
  var sh = sheet_(SHEET_ATTEMPTS);
  // The page retries until it hears back, so a lost reply could resend a row. Drop exact repeats.
  var last = sh.getLastRow();
  if (last > 1) {
    var from = Math.max(2, last - 299);
    var recent = sh.getRange(from, 1, last - from + 1, 7).getValues();
    for (var i = 0; i < recent.length; i++) {
      var r = recent[i];
      if (String(r[1]).toLowerCase() === email && r[3] === d.assignment && r[4] === d.problem && r[5] === d.part && Number(r[6]) === Number(d.attempt)) {
        return { ok: false, error: 'duplicate' };
      }
    }
  }
  var roster = getRoster_();
  sh.appendRow([
    new Date(), email, roster.byEmail[email] || d.name || '', d.assignment || '', d.problem || '', d.part || '', Number(d.attempt) || 0,
    String(d.raw === undefined ? '' : d.raw), valOrBlank_(d.value), valOrBlank_(d.expected),
    d.correct === true, d.status || '', d.late === true, Number(d.seconds) || 0, String(d.params || ''), d.v || ''
  ]);
  return { ok: true };
}

function recordEvent_(d, email) {
  var roster = getRoster_();
  sheet_(SHEET_EVENTS).appendRow([new Date(), email, roster.byEmail[email] || d.name || '', d.assignment || '', d.problem || '', d.type || '']);
  return { ok: true };
}

function attemptsFor_(email) {
  var sh = sheet_(SHEET_ATTEMPTS), last = sh.getLastRow(), out = [];
  if (last < 2) return out;
  var rows = sh.getRange(2, 1, last - 1, 12).getValues();
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (String(r[1]).toLowerCase() !== email) continue;
    out.push({ assignment: r[3], problem: r[4], part: r[5], attempt: Number(r[6]), raw: String(r[7]), correct: r[10] === true });
  }
  return out;
}

/* ---------------------------------------------------------------- roster */

/** Roster tab: column A = name, column B = school email. Cached for 60 seconds. */
function getRoster_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('roster');
  if (hit) return JSON.parse(hit);
  var sh = sheet_(SHEET_ROSTER), last = sh.getLastRow(), byEmail = {}, count = 0;
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      var em = String(rows[i][1]).trim().toLowerCase();
      if (em) { byEmail[em] = String(rows[i][0]).trim(); count++; }
    }
  }
  var roster = { byEmail: byEmail, count: count };
  cache.put('roster', JSON.stringify(roster), 60);
  return roster;
}
function onRoster_(email) { return !!email && getRoster_().byEmail.hasOwnProperty(email); }

/* ---------------------------------------------------------------- setup and reports */

/** Run this once. Safe to run again: it never deletes your data. */
function setup() {
  var att = sheet_(SHEET_ATTEMPTS, true);
  if (att.getLastRow() === 0) att.appendRow(ATTEMPT_HEADERS);
  att.setFrozenRows(1);
  att.getRange('H:H').setNumberFormat('@');            // keep "1/2" or "3e-6" as typed text, never a date or number
  att.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
  att.getRange(1, 1, 1, ATTEMPT_HEADERS.length).setFontWeight('bold');
  var ev = sheet_(SHEET_EVENTS, true);
  if (ev.getLastRow() === 0) ev.appendRow(EVENT_HEADERS);
  ev.setFrozenRows(1);
  ev.getRange(1, 1, 1, EVENT_HEADERS.length).setFontWeight('bold');
  var ro = sheet_(SHEET_ROSTER, true);
  if (ro.getLastRow() === 0) { ro.appendRow(['Name', 'Email']); ro.appendRow(['Example Student', 'example.student@yourschool.org']); }
  ro.setFrozenRows(1);
  ro.getRange(1, 1, 1, 2).setFontWeight('bold');
  ro.setColumnWidth(1, 200); ro.setColumnWidth(2, 280);
  buildReports();
  try {                                                  // a new Sheet starts with an empty "Sheet1"; remove it if nothing was put there
    var blank = SpreadsheetApp.getActive().getSheetByName('Sheet1');
    if (blank && blank.getLastRow() === 0 && blank.getLastColumn() === 0) SpreadsheetApp.getActive().deleteSheet(blank);
  } catch (e) { /* cosmetic */ }
  SpreadsheetApp.getActive().toast('Setup done. Add your students to the Roster tab, then deploy as a web app.', 'Physics C tools', 8);
}

/** Rebuilds every report tab. Runs by itself when you edit the Roster tab. */
function buildReports() {
  buildGradebook();
  buildTries();
  buildStudents();
  buildItemAnalysis();
  try {                                                  // put the reports in a sensible order
    var ss = SpreadsheetApp.getActive();
    [SHEET_STUDENTS, SHEET_GRADEBOOK, SHEET_TRIES, SHEET_ITEMS, SHEET_ATTEMPTS, SHEET_EVENTS, SHEET_ROSTER].forEach(function (n, i) {
      var sh = ss.getSheetByName(n); if (sh) { ss.setActiveSheet(sh); ss.moveActiveSheet(i + 1); }
    });
    ss.setActiveSheet(ss.getSheetByName(SHEET_STUDENTS));
  } catch (e) { /* ordering is cosmetic */ }
}

/** Simple trigger: when you edit the Roster tab, the report tabs rebuild to match it. */
function onEdit(e) {
  try {
    if (!e || !e.range || e.range.getSheet().getName() !== SHEET_ROSTER) return;
    try { CacheService.getScriptCache().remove('roster'); } catch (err) { /* cache is optional */ }
    buildReports();
  } catch (err) { /* never block an edit */ }
}

/** Rebuilds the Gradebook from the Roster. Run again after you change the roster or add problems. */
function buildGradebook() {
  var gb = sheet_(SHEET_GRADEBOOK, true);
  gb.clear();
  var cols = partColumns_();
  var roster = rosterList_();
  var firstPart = 6;                                    // columns A-E are fixed: name, email, parts correct, percent, last activity
  var lastCol = firstPart + cols.length - 1;
  gb.getRange(1, 1, 2, 5).setValues([['', '', '', '', ''], ['Name', 'Email', 'Parts correct', 'Percent', 'Last activity']]);
  gb.getRange(1, 1).setValue('Problem');
  for (var c = 0; c < cols.length; c++) {
    gb.getRange(1, firstPart + c).setValue(cols[c].problem);
    gb.getRange(2, firstPart + c).setValue(cols[c].part);
  }
  var n = roster.length;
  if (n) {
    var names = [], formulas = [];
    for (var i = 0; i < n; i++) {
      var r = i + 3;
      names.push([roster[i].name, roster[i].email]);
      var row = [
        cols.length ? '=SUM(' + a1_(r, firstPart) + ':' + a1_(r, lastCol) + ')' : 0,
        cols.length ? '=' + a1_(r, 3) + '/' + cols.length : 0,
        '=IF(COUNTIF(' + SHEET_ATTEMPTS + '!$B:$B,$B' + r + ')=0,"",MAXIFS(' + SHEET_ATTEMPTS + '!$A:$A,' + SHEET_ATTEMPTS + '!$B:$B,$B' + r + '))'
      ];
      for (var k = 0; k < cols.length; k++) {
        row.push('=IF(COUNTIFS(' + SHEET_ATTEMPTS + '!$B:$B,$B' + r + ',' + SHEET_ATTEMPTS + '!$E:$E,' + a1_(1, firstPart + k, true) + ',' +
          SHEET_ATTEMPTS + '!$F:$F,' + a1_(2, firstPart + k, true) + ',' + SHEET_ATTEMPTS + '!$K:$K,TRUE)>0,1,0)');
      }
      formulas.push(row);
    }
    gb.getRange(3, 1, n, 2).setValues(names);
    gb.getRange(3, 3, n, 3 + cols.length).setFormulas(formulas);
    gb.getRange(3, 4, n, 1).setNumberFormat('0%');
    gb.getRange(3, 5, n, 1).setNumberFormat('yyyy-mm-dd hh:mm');
    // class summary row under the table
    var sr = n + 4;
    gb.getRange(sr, 1).setValue('Class average');
    gb.getRange(sr, 3).setFormula('=AVERAGE(' + a1_(3, 3) + ':' + a1_(n + 2, 3) + ')');
    gb.getRange(sr, 4).setFormula('=AVERAGE(' + a1_(3, 4) + ':' + a1_(n + 2, 4) + ')').setNumberFormat('0%');
    for (var q = 0; q < cols.length; q++) {
      gb.getRange(sr, firstPart + q).setFormula('=AVERAGE(' + a1_(3, firstPart + q) + ':' + a1_(n + 2, firstPart + q) + ')').setNumberFormat('0%');
    }
    gb.getRange(sr, 1, 1, lastCol).setFontWeight('bold');
  }
  gb.setFrozenRows(2); gb.setFrozenColumns(2);
  gb.getRange(1, 1, 2, lastCol).setFontWeight('bold');
  gb.getRange(1, firstPart, 1, Math.max(cols.length, 1)).setFontColor('#6b7280').setFontSize(8);
  gb.setColumnWidth(1, 190); gb.setColumnWidth(2, 250);
  if (n && cols.length) {
    var rule = SpreadsheetApp.newConditionalFormatRule().whenNumberEqualTo(1).setBackground('#d9f2e6')
      .setRanges([gb.getRange(3, firstPart, n, cols.length)]).build();
    var rule0 = SpreadsheetApp.newConditionalFormatRule().whenNumberEqualTo(0).setFontColor('#b0b7c3')
      .setRanges([gb.getRange(3, firstPart, n, cols.length)]).build();
    gb.setConditionalFormatRules([rule, rule0]);
  }
}

/** Same shape as the Gradebook, but each cell counts graded tries on that part. */
function buildTries() {
  var tr = sheet_(SHEET_TRIES, true);
  tr.clear();
  var cols = partColumns_(), roster = rosterList_(), firstPart = 6, lastCol = firstPart + cols.length - 1, A = SHEET_ATTEMPTS;
  tr.getRange(1, 1, 2, 5).setValues([['Problem', '', '', '', ''], ['Name', 'Email', 'Total tries', 'Parts attempted', 'Most tries on one part']]);
  for (var c = 0; c < cols.length; c++) {
    tr.getRange(1, firstPart + c).setValue(cols[c].problem);
    tr.getRange(2, firstPart + c).setValue(cols[c].part);
  }
  var n = roster.length;
  if (n && cols.length) {
    var names = [], formulas = [];
    for (var i = 0; i < n; i++) {
      var r = i + 3, span = a1_(r, firstPart) + ':' + a1_(r, lastCol);
      names.push([roster[i].name, roster[i].email]);
      var row = ['=SUM(' + span + ')', '=COUNTIF(' + span + ',">0")', '=MAX(' + span + ')'];
      for (var k = 0; k < cols.length; k++) {
        row.push('=COUNTIFS(' + A + '!$B:$B,$B' + r + ',' + A + '!$E:$E,' + a1_(1, firstPart + k, true) + ',' + A + '!$F:$F,' + a1_(2, firstPart + k, true) + ')');
      }
      formulas.push(row);
    }
    tr.getRange(3, 1, n, 2).setValues(names);
    tr.getRange(3, 3, n, 3 + cols.length).setFormulas(formulas);
    var sr = n + 4;
    tr.getRange(sr, 1).setValue('Class average');
    for (var q = 3; q <= lastCol; q++) if (q !== 5) tr.getRange(sr, q).setFormula('=AVERAGE(' + a1_(3, q) + ':' + a1_(n + 2, q) + ')').setNumberFormat('0.0');
    tr.getRange(sr, 1, 1, lastCol).setFontWeight('bold');
    var cells = tr.getRange(3, firstPart, n, cols.length);
    var same = 'INDIRECT("' + SHEET_GRADEBOOK + '!R"&ROW()&"C"&COLUMN(),FALSE)';
    tr.setConditionalFormatRules([
      SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=' + same + '=1').setBackground('#d9f2e6').setRanges([cells]).build(),
      SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND(' + a1_(3, firstPart) + '>0,' + same + '=0)').setBackground('#fbe3e0').setRanges([cells]).build(),
      SpreadsheetApp.newConditionalFormatRule().whenNumberEqualTo(0).setFontColor('#b0b7c3').setRanges([cells]).build()
    ]);
  }
  tr.setFrozenRows(2); tr.setFrozenColumns(2);
  tr.getRange(1, 1, 2, Math.max(lastCol, 5)).setFontWeight('bold');
  tr.getRange(1, firstPart, 1, Math.max(cols.length, 1)).setFontColor('#6b7280').setFontSize(8);
  tr.setColumnWidth(1, 190); tr.setColumnWidth(2, 250);
}

/** One row per student: the at-a-glance report. */
function buildStudents() {
  var st = sheet_(SHEET_STUDENTS, true);
  st.clear();
  var cols = partColumns_(), roster = rosterList_(), A = SHEET_ATTEMPTS, n = roster.length;
  var head = ['Name', 'Email', 'Score (parts correct)', 'Out of', 'Percent', 'Parts attempted', 'Total tries', 'Tries per correct part',
    'Solutions viewed', 'Late attempts', 'Minutes on task (approx.)', 'First activity', 'Last activity'];
  st.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  if (n) {
    var names = [], formulas = [];
    for (var i = 0; i < n; i++) {
      var r = i + 2, g = i + 3, me = A + '!$B:$B,$B' + r, any = 'COUNTIF(' + A + '!$B:$B,$B' + r + ')=0';
      // time: the longest a problem was open before a try, summed over problems
      var mins = MANIFEST.map(function (pr) { return 'MAXIFS(' + A + '!$N:$N,' + me + ',' + A + '!$E:$E,"' + pr.id + '")'; }).join('+');
      names.push([roster[i].name, roster[i].email]);
      formulas.push([
        '=' + SHEET_GRADEBOOK + '!C' + g, cols.length, '=IF(D' + r + '=0,"",C' + r + '/D' + r + ')',
        '=' + SHEET_TRIES + '!D' + g, '=' + SHEET_TRIES + '!C' + g, '=IF(C' + r + '=0,"",G' + r + '/C' + r + ')',
        '=COUNTIFS(' + SHEET_EVENTS + '!$B:$B,$B' + r + ',' + SHEET_EVENTS + '!$F:$F,"solution_view")',
        '=COUNTIFS(' + me + ',' + A + '!$M:$M,TRUE)',
        '=IF(' + any + ',"",ROUND((' + (mins || '0') + ')/60,0))',
        '=IF(' + any + ',"",MINIFS(' + A + '!$A:$A,' + me + '))',
        '=IF(' + any + ',"",MAXIFS(' + A + '!$A:$A,' + me + '))'
      ]);
    }
    st.getRange(2, 1, n, 2).setValues(names);
    st.getRange(2, 3, n, 11).setFormulas(formulas);
    st.getRange(2, 5, n, 1).setNumberFormat('0%');
    st.getRange(2, 8, n, 1).setNumberFormat('0.0');
    st.getRange(2, 12, n, 2).setNumberFormat('yyyy-mm-dd hh:mm');
    var sr = n + 3;
    st.getRange(sr, 1).setValue('Class average');
    [3, 5, 6, 7, 8, 9, 10, 11].forEach(function (c) {
      st.getRange(sr, c).setFormula('=IFERROR(AVERAGE(' + a1_(2, c) + ':' + a1_(n + 1, c) + '),"")').setNumberFormat(c === 5 ? '0%' : '0.0');
    });
    st.getRange(sr, 1, 1, head.length).setFontWeight('bold');
    st.setConditionalFormatRules([
      SpreadsheetApp.newConditionalFormatRule().whenNumberEqualTo(0).setFontColor('#b0b7c3').setRanges([st.getRange(2, 6, n, 1)]).build()
    ]);
  }
  st.setFrozenRows(1); st.setFrozenColumns(2);
  st.setColumnWidth(1, 190); st.setColumnWidth(2, 250);
}

/** One row per problem part: who attempted it, who got it, how many tries it took. */
function buildItemAnalysis() {
  var it = sheet_(SHEET_ITEMS, true);
  it.clear();
  var cols = partColumns_();
  it.getRange(1, 1, 1, 8).setValues([['Problem', 'Part', 'Students attempted', 'Students correct', 'Percent correct', 'Total attempts', 'Attempts per student', 'Roster size']]);
  it.getRange(1, 1, 1, 8).setFontWeight('bold');
  var A = SHEET_ATTEMPTS;
  var rows = [];
  for (var i = 0; i < cols.length; i++) {
    var r = i + 2;
    rows.push([
      cols[i].problem, cols[i].part,
      // students (from the Gradebook's cleaned email list) with at least one attempt on this part
      '=SUMPRODUCT((COUNTIFS(' + A + '!$B:$B,' + SHEET_GRADEBOOK + '!$B$3:$B$300,' + A + '!$E:$E,A' + r + ',' + A + '!$F:$F,B' + r + ')>0)*(' + SHEET_GRADEBOOK + '!$B$3:$B$300<>""))',
      '=COUNTIFS(' + A + '!$E:$E,A' + r + ',' + A + '!$F:$F,B' + r + ',' + A + '!$K:$K,TRUE)',
      '=IF(H' + r + '=0,"",D' + r + '/H' + r + ')',
      '=COUNTIFS(' + A + '!$E:$E,A' + r + ',' + A + '!$F:$F,B' + r + ')',
      '=IF(C' + r + '=0,"",F' + r + '/C' + r + ')',
      '=COUNTA(' + SHEET_GRADEBOOK + '!$B$3:$B$300)'
    ]);
  }
  if (rows.length) {
    it.getRange(2, 1, rows.length, 8).setFormulas(rows);
    it.getRange(2, 5, rows.length, 1).setNumberFormat('0%');
    it.getRange(2, 7, rows.length, 1).setNumberFormat('0.0');
  }
  it.setFrozenRows(1);
  it.setColumnWidth(1, 160);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Physics C tools')
    .addItem('Set up tabs', 'setup')
    .addItem('Rebuild all reports', 'buildReports')
    .addToUi();
}

/* ---------------------------------------------------------------- helpers */

function sheet_(name, create) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(name);
  if (!sh && create) sh = ss.insertSheet(name);
  if (!sh) throw new Error('Missing tab "' + name + '". Run setup() first.');
  return sh;
}
function rosterList_() {
  var sh = sheet_(SHEET_ROSTER, true), last = sh.getLastRow(), out = [];
  if (last < 2) return out;
  var rows = sh.getRange(2, 1, last - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) {
    var em = String(rows[i][1]).trim().toLowerCase();
    if (em) out.push({ name: String(rows[i][0]).trim(), email: em });
  }
  return out;
}
function partColumns_() {
  var out = [];
  for (var i = 0; i < MANIFEST.length; i++) for (var j = 0; j < MANIFEST[i].parts.length; j++) out.push({ problem: MANIFEST[i].id, part: MANIFEST[i].parts[j] });
  return out;
}
function tokenOk_(t) {
  var want = PropertiesService.getScriptProperties().getProperty('TOKEN');
  return !want || want === t;
}
function numOrBlank_(v) { return (typeof v === 'number' && isFinite(v)) ? v : ''; }
/** Numbers stay numbers; expressions, choices and rankings are stored as short text. */
function valOrBlank_(v) { return typeof v === 'string' ? v.slice(0, 300) : numOrBlank_(v); }
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function colLetter_(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function a1_(row, col, absRow) { return colLetter_(col) + (absRow ? '$' : '') + row; }
