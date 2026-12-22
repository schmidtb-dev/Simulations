/* config.js — the only file you normally need to edit.
 *
 * Nothing in here is secret: this file is served publicly with the site.
 * Do NOT put student names, emails, or rosters in this repository. The roster lives in the Google Sheet.
 */
window.CONFIG = {
  courseTitle: 'AP Physics C: Electricity and Magnetism',

  // One entry per problem set. Students reach one with ?a=<id> on the link (no ?a= opens the default).
  //   unit:     problems whose id starts with this prefix belong to the set (u8-..., u9-...)
  //   seedSalt: changing it gives every student new numbers for that set (e.g. next school year).
  //             Never change it once students have started.
  //   dueDate:  optional, ISO date-time in the school's time zone, e.g. '2027-01-15T23:59:00-05:00'.
  //             Attempts after it are still accepted but are flagged "late" in the Sheet.
  assignments: {
    'u8-ps1': { title: 'Unit 8 problem set', subtitle: 'Electric charges, fields, and Gauss’s law', unit: 'u8', seedSalt: 'u8-2026', dueDate: '' },
    'u9-ps1': { title: 'Unit 9 problem set', subtitle: 'Electric potential energy, electric potential, and conservation of energy', unit: 'u9', seedSalt: 'u9-2026', dueDate: '' },
    'u10-ps1': { title: 'Unit 10 problem set', subtitle: 'Conductors and capacitors', unit: 'u10', seedSalt: 'u10-2026', dueDate: '' },
    'u11-ps1': { title: 'Unit 11 problem set', subtitle: 'Electric circuits', unit: 'u11', seedSalt: 'u11-2026', dueDate: '' },
    'u12-ps1': { title: 'Unit 12 problem set', subtitle: 'Magnetic fields and electromagnetism', unit: 'u12', seedSalt: 'u12-2026', dueDate: '' },
    'u13-ps1': { title: 'Unit 13 problem set', subtitle: 'Electromagnetic induction', unit: 'u13', seedSalt: 'u13-2026', dueDate: '' }
  },
  defaultAssignment: 'u8-ps1',

  // Paste the Web app URL from Apps Script here (see README, step 3).
  // Leave empty to run in demo mode: everything works, but nothing is reported to a Sheet.
  sheetsUrl: '',
  // Optional shared secret. Must match TOKEN in the Apps Script project properties. It deters casual
  // spam; it is not strong security, because anyone can read this file.
  token: '',

  maxAttempts: 5,          // tries per part before it locks
  tolerance: 0.02,         // 2% relative tolerance on every answer (a part can override it in problems.js)
  showSolution: 'afterDone', // 'afterDone' = once every part is correct or out of tries | 'always' | 'never'

  // Photos of handwritten work, one or more per problem.
  //   'required': the problem counts (in the Sheet's "Score counted" column) and its worked solution unlocks once work is uploaded
  //   'optional': students can upload, nothing depends on it   |   'off': no upload panel
  work: 'required'
};

/* Picks the problem set. Fills in assignmentId, assignmentTitle, unitSubtitle, seedSalt, dueDate, unit and problems. */
(function (C) {
  C.use = function (id) {
    var a = C.assignments[id] ? id : C.defaultAssignment, A = C.assignments[a];
    C.assignmentId = a; C.assignmentTitle = A.title; C.unitSubtitle = A.subtitle;
    C.seedSalt = A.seedSalt; C.dueDate = A.dueDate || ''; C.unit = A.unit;
    C.problems = A.problems || null;          // optional explicit list of problem ids; otherwise every problem in the unit
    return a;
  };
  var want = '';
  try {
    var B = window.__BOOT__;
    if (B && B.params && B.params.a) want = String(B.params.a);
    else if (window.location && location.search) { var m = location.search.match(/[?&]a=([^&#]*)/); if (m) want = decodeURIComponent(m[1]); }
  } catch (e) { /* no query string */ }
  C.use(want);
})(window.CONFIG);
