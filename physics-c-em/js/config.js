/* config.js — the only file you normally need to edit.
 *
 * Nothing in here is secret: this file is served publicly with the site.
 * Do NOT put student names, emails, or rosters in this repository. The roster lives in the Google Sheet.
 */
window.CONFIG = {
  courseTitle: 'AP Physics C: Electricity and Magnetism',
  assignmentId: 'u8-ps1',                               // appears in the Sheet, so keep it short and stable
  assignmentTitle: 'Unit 8 problem set',
  unitSubtitle: 'Electric charges, fields, and Gauss’s law',

  // Paste the Web app URL from Apps Script here (see README, step 3).
  // Leave empty to run in demo mode: everything works, but nothing is reported to a Sheet.
  sheetsUrl: '',
  // Optional shared secret. Must match TOKEN in the Apps Script project properties. It deters casual
  // spam; it is not strong security, because anyone can read this file.
  token: '',

  // Changing the salt gives every student a new set of numbers (e.g. next school year).
  seedSalt: 'u8-2026',

  maxAttempts: 5,          // tries per part before it locks
  tolerance: 0.02,         // 2% relative tolerance on every answer (a part can override it in problems.js)
  showSolution: 'afterDone', // 'afterDone' = once every part is correct or out of tries | 'always' | 'never'

  // Photos of handwritten work, one or more per problem.
  //   'required': the problem counts (in the Sheet's "Score counted" column) and its worked solution unlocks once work is uploaded
  //   'optional': students can upload, nothing depends on it   |   'off': no upload panel
  work: 'required',

  // Optional. ISO date-time in the school's time zone, e.g. '2027-01-15T23:59:00-05:00'.
  // Attempts after this are still accepted but are flagged "late" in the Sheet.
  dueDate: '',

  // Which problems appear, and in what order. Leave null to show all of them.
  problems: null
};
