/**
 * Physics C E&M problem sets: Google Sheets backend and host.
 *
 * What it does
 *   - Serves the problem set to students (Deploy > Web app). The page itself is loaded from GitHub,
 *     so a change pushed to the repository shows up here without touching this file.
 *   - Signs students in with their school Google account and checks them against the "Roster" tab.
 *   - Records every attempt in "Attempts", and each photo of handwritten work in a Drive folder
 *     you own, with a row in "Work". Students can upload from the page or from a phone via a QR code.
 *   - Builds live-formula report tabs:
 *       Students       one row per student, a block of columns per problem set: score, score counted with work, tries, time, flags
 *       Gradebook      one column per part: 1 = correct
 *       Tries          one column per part: how many graded tries (green = got it, red = tried but not yet right)
 *       Item analysis  one row per part: how many students got it, and how many tries it took
 *   - Physics C tools > Review student work: each photo beside that student's own numbers and answers.
 *
 * Setup is in the README. In short: paste this file into Extensions > Apps Script of the gradebook
 * Sheet, run setup(), fill in the Roster, then Deploy > New deployment > Web app (Execute as: Me).
 */

var SHEET_ATTEMPTS = 'Attempts';
var SHEET_EVENTS = 'Events';
var SHEET_ROSTER = 'Roster';
var SHEET_GRADEBOOK = 'Gradebook';
var SHEET_ITEMS = 'Item analysis';
var SHEET_TRIES = 'Tries';
var SHEET_STUDENTS = 'Students';
var SHEET_WORK = 'Work';

// Where the student page and the review page are loaded from. Override with the script property SITE_BASE.
var SITE_BASE_DEFAULT = 'https://raw.githubusercontent.com/schmidtb-dev/Simulations/main/physics-c-em/dist/';
var MAX_PHOTOS_PER_PROBLEM = 6;
var MAX_PHOTO_CHARS = 4500000;            // a data URL of about 3.3 MB; the page sends about 0.3 MB

var ATTEMPT_HEADERS = ['Timestamp', 'Email', 'Name', 'Assignment', 'Problem', 'Part', 'Attempt', 'Entered', 'Parsed value',
  'Expected', 'Correct', 'Result', 'Late', 'Seconds on problem', 'Params', 'Client', 'Flags'];
var EVENT_HEADERS = ['Timestamp', 'Email', 'Name', 'Assignment', 'Problem', 'Event', 'Detail'];
var WORK_HEADERS = ['Timestamp', 'Email', 'Name', 'Assignment', 'Problem', 'Photo', 'File ID', 'Size (KB)', 'Source', 'Review', 'Teacher note'];

/* Problems and parts, used to lay out the Gradebook. Regenerate with:  node tools/make-manifest.js  */
/* MANIFEST:BEGIN */
var ASSIGNMENTS = [
  {
    id: 'u8-ps1',
    title: 'Unit 8 problem set'
  },
  {
    id: 'u9-ps1',
    title: 'Unit 9 problem set'
  },
  {
    id: 'u10-ps1',
    title: 'Unit 10 problem set'
  },
  {
    id: 'u11-ps1',
    title: 'Unit 11 problem set'
  },
  {
    id: 'u12-ps1',
    title: 'Unit 12 problem set'
  },
  {
    id: 'u13-ps1',
    title: 'Unit 13 problem set'
  }
];
var MANIFEST = [
  {
    id: 'u8-zero-field',
    assignment: 'u8-ps1',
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
    assignment: 'u8-ps1',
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
    assignment: 'u8-ps1',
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
    assignment: 'u8-ps1',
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
    assignment: 'u8-ps1',
    title: 'Flux through a disk that is not a closed surface',
    parts: [
      'a',
      'b',
      'c'
    ]
  },
  {
    id: 'u8-shell',
    assignment: 'u8-ps1',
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
    assignment: 'u8-ps1',
    title: 'The field at the center of a charged arc',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u9-assemble',
    assignment: 'u9-ps1',
    title: 'Three charges on a right triangle',
    parts: [
      'a',
      'b',
      'c',
      'd'
    ]
  },
  {
    id: 'u9-ring-axis',
    assignment: 'u9-ps1',
    title: 'A charged ring and two particles',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u9-rod-potential',
    assignment: 'u9-ps1',
    title: 'Potential beyond the thin end of a rod',
    parts: [
      'a',
      'b',
      'c',
      'd'
    ]
  },
  {
    id: 'u9-v-graph',
    assignment: 'u9-ps1',
    title: 'Reading a graph of the potential',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u9-two-spheres',
    assignment: 'u9-ps1',
    title: 'Two charged spheres fly apart',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u9-sphere-probe',
    assignment: 'u9-ps1',
    title: 'A proton fired at a charged sphere',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u10-two-spheres',
    assignment: 'u10-ps1',
    title: 'Two conducting spheres joined by a wire',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u10-sphere-shell',
    assignment: 'u10-ps1',
    title: 'A metal sphere inside a metal shell',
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
    id: 'u10-slab',
    assignment: 'u10-ps1',
    title: 'A dielectric slab in a charged capacitor',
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
    id: 'u10-coax',
    assignment: 'u10-ps1',
    title: 'A coaxial cable with a dielectric layer',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u10-battery-slab',
    assignment: 'u10-ps1',
    title: 'Sliding a dielectric in with the battery connected',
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
    id: 'u10-graded',
    assignment: 'u10-ps1',
    title: 'A capacitor with a graded dielectric',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u11-tapered',
    assignment: 'u11-ps1',
    title: 'A resistor shaped like a cone',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u11-network',
    assignment: 'u11-ps1',
    title: 'A real battery driving a resistor network',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u11-kirchhoff',
    assignment: 'u11-ps1',
    title: 'Two batteries, three branches',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u11-rc-charge',
    assignment: 'u11-ps1',
    title: 'Charging a capacitor through a resistor',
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
    id: 'u11-rc-network',
    assignment: 'u11-ps1',
    title: 'A capacitor in parallel with a resistor',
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
    id: 'u11-power',
    assignment: 'u11-ps1',
    title: 'Getting the most power out of a battery',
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
    id: 'u12-mass-spec',
    assignment: 'u12-ps1',
    title: 'Separating isotopes with a magnetic field',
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
    id: 'u12-helix',
    assignment: 'u12-ps1',
    title: 'A charged particle spirals along a field',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u12-sector',
    assignment: 'u12-ps1',
    title: 'The field at the center of a sector-shaped loop',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u12-two-wires',
    assignment: 'u12-ps1',
    title: 'Two long parallel wires',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u12-coax',
    assignment: 'u12-ps1',
    title: 'Ampère’s law in a coaxial cable',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u12-toroid',
    assignment: 'u12-ps1',
    title: 'The field inside a toroid',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e'
    ]
  },
  {
    id: 'u13-loop-wire',
    assignment: 'u13-ps1',
    title: 'A loop pulled away from a long wire',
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
    id: 'u13-rail',
    assignment: 'u13-ps1',
    title: 'Magnetic braking of a sliding bar',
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
    id: 'u13-generator',
    assignment: 'u13-ps1',
    title: 'A coil turning in a magnetic field',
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
    id: 'u13-solenoid',
    assignment: 'u13-ps1',
    title: 'The electric field around a changing solenoid',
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
    id: 'u13-lr',
    assignment: 'u13-ps1',
    title: 'An inductor in parallel with a resistor',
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
    id: 'u13-lc',
    assignment: 'u13-ps1',
    title: 'Energy sloshing in an LC circuit',
    parts: [
      'a',
      'b',
      'c',
      'd',
      'e',
      'f'
    ]
  }
];
/* MANIFEST:END */

/* ---------------------------------------------------------------- web app entry points */

function doPost(e) {
  try {
    return json_(handle_(JSON.parse(e.postData.contents), ''));
  } catch (err) {
    return json_({ ok: false, error: 'server: ' + err.message });
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.action) return json_(handle_(p, ''));          // older pages: ?action=login&email=...
    if (p.upload) return phonePage_(p.upload);
    return sitePage_(p);
  } catch (err) {
    if (p.action) return json_({ ok: false, error: 'server: ' + err.message });
    return HtmlService.createHtmlOutput('<p style="font:16px sans-serif;padding:24px">The problem set could not load (' + escHtml_(err.message) + '). Tell your teacher.</p>');
  }
}

/** Called by the page with google.script.run when the page is served from here. */
function api(req) {
  try { return handle_(req || {}, activeEmail_()); }
  catch (err) { return { ok: false, error: 'server: ' + err.message }; }
}

/** Every request goes through here. `verified` is the Google account the request came from, or ''. */
function handle_(data, verified) {
  var action = data.action;
  if (action === 'ping') return { ok: true, roster: getRoster_().count };
  if (!verified && !tokenOk_(data.token)) return { ok: false, error: 'token' };
  var email = verified || String(data.email || '').trim().toLowerCase();
  if (!onRoster_(email)) return { ok: false, error: 'roster', email: verified || undefined };
  if (action === 'login') return { ok: true, name: getRoster_().byEmail[email], email: email, attempts: attemptsFor_(email), work: workFor_(email) };
  if (action === 'workStatus') return { ok: true, work: workFor_(email) };
  if (action === 'uploadToken') return uploadToken_(email, data);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (action === 'attempt') return recordAttempt_(data, email);
    if (action === 'event') return recordEvent_(data, email);
    if (action === 'work') return recordWork_(data, email, data.source || 'page');
    return { ok: false, error: 'unknown action' };
  } finally {
    lock.releaseLock();
  }
}

function activeEmail_() { try { return String(Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (e) { return ''; } }
function ownerEmail_() { try { return String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase(); } catch (e) { return ''; } }
/** Teacher-only functions check this: google.script.run can call any public function from a student's page. */
function teacherOnly_() {
  var me = activeEmail_(), owner = ownerEmail_();
  if (!me || me !== owner) throw new Error('Only the teacher can do that.');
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
    d.correct === true, d.status || '', d.late === true, Number(d.seconds) || 0, String(d.params || ''), d.v || '',
    String(d.flags || '').replace(/[^a-z,]/g, '').slice(0, 60)
  ]);
  return { ok: true };
}

function recordEvent_(d, email) {
  var roster = getRoster_();
  sheet_(SHEET_EVENTS).appendRow([new Date(), email, roster.byEmail[email] || d.name || '', d.assignment || '', d.problem || '',
    String(d.type || '').slice(0, 40), String(d.detail || '').slice(0, 80)]);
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

/* ---------------------------------------------------------------- photos of work */

function knownProblem_(id) { return MANIFEST.some(function (p) { return p.id === id; }); }

/** Saves one photo to Drive and logs it in the Work tab. d.image is a data URL from the page. */
function recordWork_(d, email, source) {
  var problem = String(d.problem || ''), assignment = String(d.assignment || '');
  if (!knownProblem_(problem)) return { ok: false, error: 'unknown problem' };
  var m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+\/=]+)$/.exec(String(d.image || ''));
  if (!m) return { ok: false, error: 'not an image' };
  if (d.image.length > MAX_PHOTO_CHARS) return { ok: false, error: 'too large' };
  var have = workFor_(email).filter(function (w) { return w.problem === problem && w.assignment === assignment; });
  if (have.length && have[0].count >= MAX_PHOTOS_PER_PROBLEM) return { ok: false, error: 'too many photos' };
  var name = getRoster_().byEmail[email] || email;
  var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH.mm.ss');
  var ext = m[2] === 'jpeg' ? 'jpg' : m[2];
  var bytes = Utilities.base64Decode(m[3]);
  var file = workFolder_(assignment).createFile(Utilities.newBlob(bytes, m[1], problem + ' - ' + name + ' - ' + stamp + '.' + ext));
  file.setDescription(email + ' | ' + assignment + ' | ' + problem);
  var src = String(source || 'page').replace(/[^a-z]/g, '').slice(0, 12);
  sheet_(SHEET_WORK).appendRow([new Date(), email, name, assignment, problem,
    '=HYPERLINK("' + file.getUrl() + '","Open photo")', file.getId(), Math.round(bytes.length / 1024), src, '', '']);
  var mine = workFor_(email).filter(function (w) { return w.problem === problem && w.assignment === assignment; })[0];
  return { ok: true, count: mine ? mine.count : 1 };
}

/** One folder per assignment inside "Physics C E&M student work" in your Drive. Private to you. */
function workFolder_(assignment) {
  var props = PropertiesService.getScriptProperties(), root = null, id = props.getProperty('WORK_FOLDER_ID');
  if (id) { try { root = DriveApp.getFolderById(id); } catch (e) { root = null; } }
  if (!root) { root = DriveApp.createFolder('Physics C E&M student work'); props.setProperty('WORK_FOLDER_ID', root.getId()); }
  var name = assignment || 'unassigned', it = root.getFoldersByName(name);
  return it.hasNext() ? it.next() : root.createFolder(name);
}

/** [{assignment, problem, count, last}] for one student. */
function workFor_(email) {
  var sh = sheet_(SHEET_WORK, true), last = sh.getLastRow(), by = {}, out = [];
  if (last < 2) return out;
  var rows = sh.getRange(2, 1, last - 1, 5).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][1]).toLowerCase() !== email) continue;
    var k = rows[i][3] + '|' + rows[i][4];
    if (!by[k]) { by[k] = { assignment: String(rows[i][3]), problem: String(rows[i][4]), count: 0, last: '' }; out.push(by[k]); }
    by[k].count++;
    var t = rows[i][0] instanceof Object && rows[i][0].toISOString ? rows[i][0].toISOString() : String(rows[i][0]);
    if (t > by[k].last) by[k].last = t;
  }
  return out;
}

/** A short-lived link for uploading from a phone: the QR code on the page. */
function uploadToken_(email, d) {
  if (!knownProblem_(String(d.problem || ''))) return { ok: false, error: 'unknown problem' };
  var token = Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('up:' + token, JSON.stringify({ email: email, assignment: String(d.assignment || ''), problem: String(d.problem) }), 1800);
  return { ok: true, token: token, url: ScriptApp.getService().getUrl() + '?upload=' + token };
}

/** Called by the phone page. The token says whose work it is. */
function uploadByToken(token, image) {
  try {
    var hit = CacheService.getScriptCache().get('up:' + String(token || '').replace(/[^a-f0-9]/g, ''));
    if (!hit) return { ok: false, error: 'expired' };
    var info = JSON.parse(hit);
    if (!onRoster_(info.email)) return { ok: false, error: 'roster' };
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try { return recordWork_({ assignment: info.assignment, problem: info.problem, image: image }, info.email, 'phone'); }
    finally { lock.releaseLock(); }
  } catch (err) {
    return { ok: false, error: 'server: ' + err.message };
  }
}

function phonePage_(token) {
  var hit = CacheService.getScriptCache().get('up:' + String(token).replace(/[^a-f0-9]/g, ''));
  var info = hit ? JSON.parse(hit) : null, title = '';
  if (info) MANIFEST.forEach(function (p) { if (p.id === info.problem) title = p.title; });
  var html = PHONE_PAGE_
    .replace('%%STATE%%', info ? 'ready' : 'expired')
    .replace('%%TITLE%%', escHtml_(title))
    .replace('%%NAME%%', escHtml_(info ? (getRoster_().byEmail[info.email] || '') : ''))
    .replace('%%TOKEN%%', info ? String(token).replace(/[^a-f0-9]/g, '') : '');
  return HtmlService.createHtmlOutput(html).setTitle('Upload your work').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

var PHONE_PAGE_ = [
  '<!doctype html><html><head><meta charset="utf-8"><style>',
  ':root{--ink:#1c2541;--paper:#fbfaf7;--rule:#d8d4ca;--ok:#1f7a4d;--bad:#b3261e;color-scheme:light dark}',
  '@media (prefers-color-scheme:dark){:root{--ink:#e6e8ef;--paper:#15171d;--rule:#3a3e4a;--ok:#5fc48f;--bad:#ff8a80}}',
  'body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.45 system-ui,sans-serif}',
  'main{max-width:460px;margin:0 auto;padding:24px 16px}h1{font-size:22px;margin:0 0 4px}p{margin:8px 0}',
  '.btn{display:block;width:100%;box-sizing:border-box;margin:14px 0 0;padding:15px;border-radius:10px;border:1.5px solid var(--ink);background:var(--ink);color:var(--paper);font:600 18px system-ui,sans-serif;text-align:center}',
  '.btn.secondary{background:transparent;color:var(--ink)}.msg{min-height:1.5em;font-weight:600}.ok{color:var(--ok)}.bad{color:var(--bad)}',
  'img{display:block;max-width:100%;margin:14px 0 0;border:1px solid var(--rule);border-radius:8px}input{display:none}',
  '</style></head><body><main id="m"></main><script>',
  'var STATE="%%STATE%%",TOKEN="%%TOKEN%%",TITLE="%%TITLE%%",NAME="%%NAME%%";',
  'var m=document.getElementById("m");',
  'if(STATE!=="ready"){m.innerHTML="<h1>This link has expired</h1><p>Upload links last 30 minutes. On your Chromebook, choose <b>Use my phone</b> again to get a new QR code.</p>";}',
  'else{m.innerHTML="<h1>Upload your work</h1><p>"+TITLE+(NAME?"<br><span style=\\"opacity:.7\\">for "+NAME+"</span>":"")+"</p>"+',
  '"<p>Lay your paper flat in good light, with every line of your work and your numbers in the frame.</p>"+',
  '"<label class=\\"btn\\" for=\\"f\\">Take a photo</label><input id=\\"f\\" type=\\"file\\" accept=\\"image/*\\" capture=\\"environment\\">"+',
  '"<label class=\\"btn secondary\\" for=\\"g\\">Choose from photos</label><input id=\\"g\\" type=\\"file\\" accept=\\"image/*\\">"+',
  '"<p class=\\"msg\\" id=\\"s\\" role=\\"status\\"></p><img id=\\"pv\\" alt=\\"\\" hidden>";',
  'document.getElementById("f").onchange=pick;document.getElementById("g").onchange=pick;}',
  'function say(t,c){var s=document.getElementById("s");s.textContent=t;s.className="msg "+(c||"");}',
  'function pick(e){var f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;say("Getting the photo ready\\u2026");',
  'var img=new Image(),url=URL.createObjectURL(f);img.onload=function(){var k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement("canvas");',
  'c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);',
  'var q=0.72,d=c.toDataURL("image/jpeg",q);while(d.length>1200000&&q>0.4){q-=0.1;d=c.toDataURL("image/jpeg",q);}URL.revokeObjectURL(url);',
  'var pv=document.getElementById("pv");pv.src=d;pv.hidden=false;say("Uploading\\u2026");',
  'google.script.run.withSuccessHandler(function(r){if(r&&r.ok)say("Uploaded. Photo "+r.count+" for this problem is saved. Add another page, or go back to your Chromebook.","ok");',
  'else say(r&&r.error==="expired"?"This link expired. Make a new QR code on your Chromebook.":"That did not upload ("+((r&&r.error)||"unknown")+"). Try again.","bad");})',
  '.withFailureHandler(function(){say("That did not upload. Check your connection and try again.","bad");}).uploadByToken(TOKEN,d);};',
  'img.onerror=function(){say("That file could not be read as a photo.","bad");};img.src=url;}',
  '</script></body></html>'
].join('\n');

/* ---------------------------------------------------------------- serving the pages */

/** The student page, loaded from GitHub, with who is signed in added at the top. */
function sitePage_(p) {
  var email = activeEmail_(), roster = getRoster_();
  var boot = {
    mode: 'gas', email: email, name: roster.byEmail[email] || '', onRoster: !!roster.byEmail[email],
    teacher: !!email && email === ownerEmail_(), params: { teacher: p.teacher || '', as: p.as || '', a: p.a || '' },
    url: ScriptApp.getService().getUrl()
  };
  var html = siteFile_('app.html').replace('<!--BOOT-->', '<script>window.__BOOT__=' + JSON.stringify(boot).replace(/</g, '\\u003c') + ';</script>');
  return HtmlService.createHtmlOutput(html).setTitle('Physics C problem set')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

/** Fetches a page from GitHub and keeps it for 10 minutes (Physics C tools > Refresh site clears it). */
function siteFile_(name) {
  var cache = CacheService.getScriptCache(), key = 'site:' + name, n = cache.get(key + ':n');
  if (n) {
    var parts = [];
    for (var i = 0; i < Number(n); i++) { var c = cache.get(key + ':' + i); if (c === null) { parts = null; break; } parts.push(c); }
    if (parts) return parts.join('');
  }
  var base = PropertiesService.getScriptProperties().getProperty('SITE_BASE') || SITE_BASE_DEFAULT;
  var res = UrlFetchApp.fetch(base + name, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('could not load ' + name + ' from GitHub (HTTP ' + res.getResponseCode() + ')');
  var text = res.getContentText('UTF-8'), size = 40000, count = Math.ceil(text.length / size);
  try {
    for (var j = 0; j < count; j++) cache.put(key + ':' + j, text.slice(j * size, (j + 1) * size), 600);
    cache.put(key + ':n', String(count), 600);
  } catch (e) { /* caching is optional */ }
  return text;
}

/* ---------------------------------------------------------------- teacher tools in the Sheet */

/** Physics C tools > Review student work */
function reviewWork() {
  teacherOnly_();
  var html = HtmlService.createHtmlOutput(siteFile_('review.html')).setWidth(1280).setHeight(820);
  SpreadsheetApp.getUi().showModalDialog(html, 'Review student work');
}

/** Everything the review page needs, in one call. */
function reviewData() {
  teacherOnly_();
  var at = sheet_(SHEET_ATTEMPTS), ev = sheet_(SHEET_EVENTS), wk = sheet_(SHEET_WORK, true);
  var attempts = [], events = [], work = [];
  if (at.getLastRow() > 1) at.getRange(2, 1, at.getLastRow() - 1, 17).getValues().forEach(function (r) {
    attempts.push([String(r[1]).toLowerCase(), r[3], r[4], r[5], Number(r[6]), String(r[7]), r[10] === true, Number(r[13]) || 0, String(r[16] || ''), r[12] === true]);
  });
  if (ev.getLastRow() > 1) ev.getRange(2, 1, ev.getLastRow() - 1, 7).getValues().forEach(function (r) {
    events.push([String(r[1]).toLowerCase(), r[3], r[4], String(r[5]), String(r[6] || '')]);
  });
  if (wk.getLastRow() > 1) wk.getRange(2, 1, wk.getLastRow() - 1, 11).getValues().forEach(function (r, i) {
    work.push({ row: i + 2, time: r[0] && r[0].toISOString ? r[0].toISOString() : String(r[0]), email: String(r[1]).toLowerCase(), assignment: r[3], problem: r[4],
      fileId: String(r[6]), kb: Number(r[7]) || 0, source: String(r[8]), review: String(r[9] || ''), note: String(r[10] || '') });
  });
  return { roster: rosterList_(), attempts: attempts, events: events, work: work };
}

/** The photo itself, as a data URL, for the review page. */
function reviewPhoto(fileId) {
  teacherOnly_();
  var id = String(fileId || ''), wk = sheet_(SHEET_WORK, true), ok = false;
  if (wk.getLastRow() > 1) ok = wk.getRange(2, 7, wk.getLastRow() - 1, 1).getValues().some(function (r) { return String(r[0]) === id; });
  if (!ok) throw new Error('That photo is not in the Work tab.');
  var blob = DriveApp.getFileById(id).getBlob();
  return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
}

/** Saves "Looks good" / "Follow up" and a note on a Work row. */
function reviewMark(row, status, note) {
  teacherOnly_();
  var wk = sheet_(SHEET_WORK), r = Number(row);
  if (!(r >= 2 && r <= wk.getLastRow())) throw new Error('No such row.');
  var s = { ok: 'Looks good', follow: 'Follow up', '': '' }[status];
  if (s === undefined) throw new Error('Unknown status.');
  wk.getRange(r, 10, 1, 2).setValues([[s, String(note || '').slice(0, 500)]]);
  return { ok: true };
}

/** Physics C tools > Get the student link */
function showStudentLink() {
  teacherOnly_();
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { url = ''; }
  var links = ASSIGNMENTS.map(function (a) {
    var u = url + '?a=' + encodeURIComponent(a.id);
    return '<p style="font:15px sans-serif;margin:12px 0 2px"><b>' + escHtml_(a.title) + '</b></p><p style="font:14px monospace;word-break:break-all;margin:0"><a href="' + escHtml_(u) + '" target="_blank">' + escHtml_(u) + '</a></p>';
  }).join('');
  var body = url
    ? '<p style="font:15px sans-serif">Give students the link for each problem set. They also work for you, with your answer-key preview at the end.</p>' + links +
      '<p style="font:15px sans-serif;margin-top:14px">Teacher preview of a student: add <code>&amp;teacher=1&amp;as=their.email@school</code> to the end of a link.</p>'
    : '<p style="font:15px sans-serif">Not deployed yet. In Apps Script choose Deploy &gt; New deployment &gt; Web app, then run this again.</p>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(body).setWidth(600).setHeight(140 + 64 * ASSIGNMENTS.length), 'Student links');
}

/** Physics C tools > Refresh site from GitHub */
function refreshSite() {
  teacherOnly_();
  var cache = CacheService.getScriptCache();
  ['app.html', 'review.html'].forEach(function (n) {
    var c = Number(cache.get('site:' + n + ':n') || 0);
    cache.remove('site:' + n + ':n');
    for (var i = 0; i < c; i++) cache.remove('site:' + n + ':' + i);
  });
  SpreadsheetApp.getActive().toast('The next page load will fetch the latest version from GitHub.', 'Physics C tools', 6);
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
  teacherOnly_();
  var att = sheet_(SHEET_ATTEMPTS, true);
  if (att.getLastRow() === 0) att.appendRow(ATTEMPT_HEADERS);
  else att.getRange(1, 1, 1, ATTEMPT_HEADERS.length).setValues([ATTEMPT_HEADERS]);   // adds columns new in this version
  att.setFrozenRows(1);
  att.getRange('H:H').setNumberFormat('@');            // keep "1/2" or "3e-6" as typed text, never a date or number
  att.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
  att.getRange(1, 1, 1, ATTEMPT_HEADERS.length).setFontWeight('bold');
  var ev = sheet_(SHEET_EVENTS, true);
  if (ev.getLastRow() === 0) ev.appendRow(EVENT_HEADERS);
  else ev.getRange(1, 1, 1, EVENT_HEADERS.length).setValues([EVENT_HEADERS]);
  var wk = sheet_(SHEET_WORK, true);
  if (wk.getLastRow() === 0) wk.appendRow(WORK_HEADERS);
  wk.setFrozenRows(1);
  wk.getRange(1, 1, 1, WORK_HEADERS.length).setFontWeight('bold');
  wk.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm');
  workFolder_('');                                       // makes the Drive folder now, so the permission prompt comes at setup
  ev.setFrozenRows(1);
  ev.getRange(1, 1, 1, EVENT_HEADERS.length).setFontWeight('bold');
  var ro = sheet_(SHEET_ROSTER, true);
  if (ro.getLastRow() === 0) { ro.appendRow(['Name', 'Email']); ro.appendRow(['Example Student', 'example.student@yourschool.org']); }
  ro.setFrozenRows(1);
  ro.getRange(1, 1, 1, 2).setFontWeight('bold');
  ro.setColumnWidth(1, 200); ro.setColumnWidth(2, 280);
  buildReports_(true);
  try {                                                  // a new Sheet starts with an empty "Sheet1"; remove it if nothing was put there
    var blank = SpreadsheetApp.getActive().getSheetByName('Sheet1');
    if (blank && blank.getLastRow() === 0 && blank.getLastColumn() === 0) SpreadsheetApp.getActive().deleteSheet(blank);
  } catch (e) { /* cosmetic */ }
  try { UrlFetchApp.fetch(SITE_BASE_DEFAULT + 'app.html', { muteHttpExceptions: true }); } catch (e) { /* asks for permission now, not on a student's first visit */ }
  SpreadsheetApp.getActive().toast('Setup done. Add your students to the Roster tab, then deploy as a web app.', 'Physics C tools', 8);
}

/** Rebuilds every report tab. Runs by itself when you edit the Roster tab. */
function buildReports() { teacherOnly_(); buildReports_(true); }
/** order=true also puts the tabs in order and shows Students; editing the Roster rebuilds quietly, without jumping tabs. */
function buildReports_(order) {
  buildGradebook_();
  buildTries_();
  buildStudents_();
  buildItemAnalysis_();
  if (!order) return;
  try {                                                  // put the reports in a sensible order
    var ss = SpreadsheetApp.getActive();
    [SHEET_STUDENTS, SHEET_GRADEBOOK, SHEET_TRIES, SHEET_ITEMS, SHEET_WORK, SHEET_ATTEMPTS, SHEET_EVENTS, SHEET_ROSTER].forEach(function (n, i) {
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
    buildReports_();
  } catch (err) { /* never block an edit */ }
}

/** Rebuilds the Gradebook from the Roster. Run again after you change the roster or add problems. */
function buildGradebook_() {
  var gb = sheet_(SHEET_GRADEBOOK, true);
  gb.clear(); gb.clearFormats();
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
    gb.getRange(3, 3, n, 1).setNumberFormat('0');
    if (cols.length) gb.getRange(3, firstPart, n, cols.length).setNumberFormat('0');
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
function buildTries_() {
  var tr = sheet_(SHEET_TRIES, true);
  tr.clear(); tr.clearFormats();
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
    tr.getRange(3, 3, n, 3 + cols.length).setFormulas(formulas).setNumberFormat('0');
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

/** One row per student, with a block of columns for each problem set: the at-a-glance report. */
var STUDENT_COLS = ['Score (parts correct)', 'Out of', 'Percent', 'Problems with work uploaded', 'Score counted (problems with work)', 'Percent counted',
  'Parts attempted', 'Total tries', 'Solutions viewed', 'Pastes into answer boxes', 'Flagged tries', 'Work marked follow up', 'Late attempts',
  'Minutes on task (approx.)', 'Last activity'];
function buildStudents_() {
  var st = sheet_(SHEET_STUDENTS, true);
  st.clear(); st.clearFormats();
  var roster = rosterList_(), A = SHEET_ATTEMPTS, E = SHEET_EVENTS, W = SHEET_WORK, GB = SHEET_GRADEBOOK, TR = SHEET_TRIES, n = roster.length, w = STUDENT_COLS.length;
  // where each problem's parts sit in the Gradebook and Tries tabs (both start at column F)
  var at = {}, col = 6;
  MANIFEST.forEach(function (pr) { at[pr.id] = { from: col, to: col + pr.parts.length - 1 }; col += pr.parts.length; });
  var sets = ASSIGNMENTS.map(function (a) {
    var probs = MANIFEST.filter(function (pr) { return pr.assignment === a.id; });
    var parts = probs.reduce(function (k, pr) { return k + pr.parts.length; }, 0);
    return { id: a.id, title: a.title, probs: probs, parts: parts };
  }).filter(function (x) { return x.probs.length; });
  var head1 = ['', ''], head2 = ['Name', 'Email'];
  sets.forEach(function (x) { STUDENT_COLS.forEach(function (h, k) { head1.push(k ? '' : x.title); head2.push(h); }); });
  st.getRange(1, 1, 2, head2.length).setValues([head1, head2]).setFontWeight('bold');
  if (n) {
    var names = [], formulas = [];
    for (var i = 0; i < n; i++) {
      var r = i + 3, me = A + '!$B:$B,$B' + r, row = [];
      names.push([roster[i].name, roster[i].email]);
      sets.forEach(function (x, b) {
        var c0 = 3 + b * w, L = function (k) { return a1_(r, c0 + k); };      // k = index into STUDENT_COLS
        var inSet = A + '!$D:$D,"' + x.id + '"', none = 'COUNTIFS(' + me + ',' + inSet + ')=0';
        var first = at[x.probs[0].id].from, last = at[x.probs[x.probs.length - 1].id].to;
        var gbSpan = GB + '!' + a1_(r, first) + ':' + a1_(r, last), trSpan = TR + '!' + a1_(r, first) + ':' + a1_(r, last);
        var hasWork = [], counted = [], mins = [];
        x.probs.forEach(function (pr) {
          var wk = 'COUNTIFS(' + W + '!$B:$B,$B' + r + ',' + W + '!$E:$E,"' + pr.id + '")>0';
          hasWork.push('(' + wk + ')');
          counted.push('IF(' + wk + ',SUM(' + GB + '!' + a1_(r, at[pr.id].from) + ':' + a1_(r, at[pr.id].to) + '),0)');
          mins.push('MAXIFS(' + A + '!$N:$N,' + me + ',' + A + '!$E:$E,"' + pr.id + '")');
        });
        row.push(
          '=SUM(' + gbSpan + ')', x.parts, '=IF(' + L(1) + '=0,"",' + L(0) + '/' + L(1) + ')',
          '=' + hasWork.join('+'), '=' + counted.join('+'), '=IF(' + L(1) + '=0,"",' + L(4) + '/' + L(1) + ')',
          '=COUNTIF(' + trSpan + ',">0")', '=SUM(' + trSpan + ')',
          '=COUNTIFS(' + E + '!$B:$B,$B' + r + ',' + E + '!$D:$D,"' + x.id + '",' + E + '!$F:$F,"solution_view")',
          '=COUNTIFS(' + E + '!$B:$B,$B' + r + ',' + E + '!$D:$D,"' + x.id + '",' + E + '!$F:$F,"paste")',
          '=COUNTIFS(' + me + ',' + inSet + ',' + A + '!$Q:$Q,"?*")',
          '=COUNTIFS(' + W + '!$B:$B,$B' + r + ',' + W + '!$D:$D,"' + x.id + '",' + W + '!$J:$J,"Follow up")',
          '=COUNTIFS(' + me + ',' + inSet + ',' + A + '!$M:$M,TRUE)',
          '=IF(' + none + ',"",ROUND((' + mins.join('+') + ')/60,0))',
          '=IF(' + none + ',"",MAXIFS(' + A + '!$A:$A,' + me + ',' + inSet + '))'
        );
      });
      formulas.push(row);
    }
    st.getRange(3, 1, n, 2).setValues(names);
    if (sets.length) st.getRange(3, 3, n, sets.length * w).setFormulas(formulas).setNumberFormat('0');
    var sr = n + 4, rules = [];
    st.getRange(sr, 1).setValue('Class average');
    sets.forEach(function (x, b) {
      var c0 = 3 + b * w;
      [2, 5].forEach(function (k) { st.getRange(3, c0 + k, n, 1).setNumberFormat('0%'); });
      st.getRange(3, c0 + 14, n, 1).setNumberFormat('yyyy-mm-dd hh:mm');
      for (var k = 0; k < 14; k++) {
        if (k === 1) continue;
        st.getRange(sr, c0 + k).setFormula('=IFERROR(AVERAGE(' + a1_(3, c0 + k) + ':' + a1_(n + 2, c0 + k) + '),"")').setNumberFormat(k === 2 || k === 5 ? '0%' : '0.0');
      }
      st.getRange(1, c0, 2, 1).setBackground('#eef2f7');
      rules.push(SpreadsheetApp.newConditionalFormatRule().whenNumberEqualTo(0).setFontColor('#b0b7c3').setRanges([st.getRange(3, c0 + 6, n, 1)]).build());
    });
    st.getRange(sr, 1, 1, head2.length).setFontWeight('bold');
    st.setConditionalFormatRules(rules);
  }
  st.setFrozenRows(2); st.setFrozenColumns(2);
  st.setColumnWidth(1, 190); st.setColumnWidth(2, 250);
}

/** One row per problem part: who attempted it, who got it, how many tries it took. */
function buildItemAnalysis_() {
  var it = sheet_(SHEET_ITEMS, true);
  it.clear(); it.clearFormats();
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
    .addItem('Review student work', 'reviewWork')
    .addItem('Get the student link', 'showStudentLink')
    .addSeparator()
    .addItem('Rebuild all reports', 'buildReports')
    .addItem('Refresh site from GitHub', 'refreshSite')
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
function escHtml_(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
