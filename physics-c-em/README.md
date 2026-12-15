# Physics C E&M problem sets

Randomized, auto-graded AP Physics C: Electricity and Magnetism problem sets. Every student gets their own numbers, their own figures, a 2% tolerance, hints for the common mistakes, and a worked solution built from their numbers. Attempts go to a Google Sheet you own.

- **Front end:** a static site (plain HTML/JS, no build step) for GitHub Pages.
- **Gradebook:** a Google Sheet with a small Apps Script web app behind it.
- **Included:** Unit 8 problem set, 7 problems, 33 parts (point charges, a non-uniform rod, a non-uniform charged sphere, a coaxial cable, flux through a disk, a sphere inside a conducting shell, a charged arc).
- **Answer types:** numbers with units, symbolic expressions ("in terms of Q, a, r and ε₀"), rankings ("B > A = C > D"), and multiple choice with a written reason for each wrong option.

## Try it on your computer (1 minute)

```
cd physics-c-em
python3 -m http.server 8765
```

Open <http://localhost:8765>. With `sheetsUrl` empty in `js/config.js` the site runs in **demo mode**: everything works and nothing is recorded. In demo mode, **Constants → Show answer key** reveals the answers so you can try the grader.

Preview as a student, without writing to the Sheet and with the key showing: `http://localhost:8765/?teacher=1&as=student@school.org`

## Folder map

| Path | What it is |
| --- | --- |
| `index.html` | The page |
| `js/config.js` | **The file you edit**: titles, Sheet URL, tries, tolerance, due date |
| `js/problems.js` | The problems: generators, statements, parts, solutions |
| `js/figures.js` | SVG figures, drawn from each student's numbers |
| `js/engine.js` | Seeded random numbers, number parsing, grading, hints |
| `js/app.js`, `css/styles.css` | The interface |
| `apps-script/Code.gs` | The Google Sheets backend |
| `tools/make-manifest.js` | Refreshes the problem list inside `Code.gs` |
| `tests/` | Checks on the physics, grader, backend, and full page flow |
| `vendor/`, `fonts/` | KaTeX and IBM Plex, hosted with the site so school filters can't block a CDN |

## Put it online with GitHub Pages

1. Create a new repository (for example `physics-c-em`) and upload the contents of this folder.
2. Repository **Settings → Pages → Build and deployment**: Source **Deploy from a branch**, branch **main**, folder **/ (root)**.
3. After a minute the site is at `https://<your-username>.github.io/physics-c-em/`.

GitHub's free plan serves Pages only from a **public** repository. See *Known limits* below before you put real assignments in one.

## Connect the Google Sheet (about 10 minutes)

1. Create a new Google Sheet (for example "Physics C gradebook"). Use an account your district allows.
2. **Extensions → Apps Script.** Delete the sample code and paste in `apps-script/Code.gs`. Save.
3. Pick `setup` in the function menu and click **Run**. Approve the permissions. It creates the tabs: Attempts, Events, Roster, Gradebook, Item analysis.
4. On the **Roster** tab, enter each student's **Name** and **Email** (one per row). This is the class list. Only these emails can sign in, and the roster never goes in the GitHub repo.
5. Optional: **Project Settings → Script properties → Add** `TOKEN` with any string, and put the same string in `token` in `config.js`. It deters casual spam. It is not strong security, because `config.js` is public.
6. **Deploy → New deployment → Web app.** Execute as **Me**. Who has access: **Anyone**. Copy the web app URL.
7. Paste that URL into `sheetsUrl` in `js/config.js` and push the change.
8. Sign in as a student on the live site, answer a part, and watch it appear in **Attempts**.

### What the Sheet shows

All report tabs are live formulas over the raw logs, so they update as students work. Editing the **Roster** tab rebuilds them by itself; the **Physics C tools** menu has **Rebuild all reports** too.

| Tab | One row per | What's in it |
| --- | --- | --- |
| **Students** | student | Score (parts correct) and percent, parts attempted, total tries, tries per correct part, solutions viewed, late attempts, approximate minutes on task, first and last activity |
| **Gradebook** | student | One column per part: 1 if correct. Class average per part along the bottom |
| **Tries** | student | One column per part: number of graded tries. Green means they got it; red means they tried but haven't got it yet |
| **Item analysis** | part | Students who attempted it, students who got it, percent correct, total attempts, attempts per student |
| **Attempts** | graded try | Raw log: time, student, problem, part, try number, exactly what they typed, how it was read, the expected answer, right or wrong, late or not, seconds on the problem, and the student's own numbers |
| **Events** | event | Each time a student opens a worked solution |
| **Roster** | student | Your class list: name and school email. Only these emails can sign in |

Entries that don't count as a try (a typo, a missing bracket, an unknown symbol) are not logged. "Minutes on task" adds up, for each problem, how long it had been open before the student's last try, so it is an estimate.

If your district restricts "Anyone" for Apps Script web apps, ask your IT office to allow it for this account, or tell me and we will look at a different route.

If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → New version** so the same URL keeps working.

## Daily use

- **Re-roll everyone's numbers** (a new year, a retake): change `seedSalt` in `config.js`.
- **Due date:** set `dueDate` (ISO format, with offset). Late attempts are still accepted and flagged in the Attempts tab.
- **Tolerance:** `tolerance` is a fraction (0.02 is 2%). One part can override it with `tol` (or `absTol`) in `problems.js`.
- **Solutions:** `showSolution` is `'afterDone'` (once every part is right or out of tries), `'always'`, or `'never'`.
- **A student is locked out or on a new device:** nothing to do. Signing in with the same email restores their progress from the Sheet. A student whose email isn't recognized needs a row in **Roster**.
- **Don't change a problem's `generate()` after students have started.** Their numbers are derived from it, so edits would change what they already worked on. Change the wording or solution freely. For new numbers, change `seedSalt` or add a new problem.

## Short-answer part types

Every part is graded instantly in the browser. A part's `type` decides how:

| Type | Student enters | How it is graded | Tries |
| --- | --- | --- | --- |
| `numeric` (default) | a number in the unit shown | within `tolerance` | `maxAttempts` |
| `expr` | an expression, such as `Q r/(4 pi eps0 a^3)` or `k Q r/a^3` | evaluated at 8 random sets of values; any equivalent form counts | `maxAttempts` |
| `rank` | `B > A = C > D`, greatest first | exact order and ties | 3 |
| `choice` | one option (order shuffled per student) | exact | 2 (1 if only three options) |

Set `tries` on any part to override its default.

**Symbolic answers.** A live preview under the box shows how the entry was read, so a student can see that `Q/4 pi eps0 r^2` means (Q/4)·π·ε₀·r². Students can type ε₀ as `eps0`, `epsilon_0` or `ε₀`, use `k` in place of 1/(4πε₀), write `pi` or `π`, and use `sqrt( )`, `^` and `**`. Some entries are flagged without costing a try: unknown symbols, `r2` meant as r², numbers used in place of k or ε₀, a missing denominator bracket, or no symbols at all. Wrong answers get a diagnosis:

- a sign error
- an extra constant factor, with the factor named when it is 2, 3, 4, π, 2π or 4π
- which variable has the wrong power ("the power of r is off by one")
- a variable that should or shouldn't appear
- any problem-specific mistakes you list in `traps`

**Free-written explanations** (a sentence of reasoning) are not autograded. Keyword matching is unreliable for physics reasoning. The realistic route is grading through an AI model called from Apps Script, which needs an API key, has a per-use cost, and sends student writing to a third party, so it needs district approval first.

## Adding or editing problems

Each problem in `js/problems.js` has:

- `generate(rng)`: picks the random givens (use `rng.step`, `rng.int`, `rng.pick`, `rng.sign`)
- `calc(p)`: derived quantities from the givens
- `statement(p)`, and `parts[]`. A numeric part has `prompt`, `unit`, `scale` and `answer(p)`, plus optional `traps(p)` mapping likely wrong values to hints.
- An `expr` part has `vars` (such as `['Q', 'a', 'r', 'eps0']`) and an `answer(p)` that returns an expression string such as `'Q*r/(4*pi*eps0*a^3)'`. Its `traps(p)` returns `{ expr, msg }` pairs.
- A `rank` part has `items` and `values(p)`. A `choice` part has `options(p)`, a list of `{ id, text, why }`, and an `answer(p)` that returns the right `id`. See `u8-shell` and `u8-arc` for examples of each.
- `solution(p)`: the worked solution in TeX

Figures go in `js/figures.js` under the same problem id. After adding or removing problems or parts:

```
node tools/make-manifest.js     # updates the list inside apps-script/Code.gs; paste Code.gs into Apps Script again
node tests/verify-physics.js    # closed form vs brute-force numerics, over many random students
node tests/verify-grader.js     # grading, tolerance, hints, reproducibility
node tests/verify-gas.js        # the Sheets backend, against an in-memory stand-in
```

TeX inside `\( … \)` must write "less than" as `\lt`, because a bare `<` is read as the start of an HTML tag.

## What was tested

- Physics: 9,750 numerical cross-checks (200 students × 7 problems) of every answer against direct integration, field sums, and charge tallies. This includes every symbolic key evaluated at the student's real values.
- Grader: 43,348 checks. Students using the AP formula-sheet constants stay within 0.14% of the exact answer. Equivalent expressions are accepted in 19 hand-written forms. Each diagnosis, ranking edge case and multiple-choice option is checked.
- Backend: the Apps Script code ran unmodified against an in-memory model of Sheets. The Students, Gradebook, Tries and Item analysis formulas were recalculated in LibreOffice and matched an independent tally of the raw logs.
- Full page flow in a real browser against that backend: roster check, restore on a new device, offline queue and later upload, duplicate protection, and teacher preview. Expressions, rankings and choices reach the Sheet as readable text and are restored on a new device.

**Not tested:** a live deployment on Google's servers. The first real run is step 8 above, so do it yourself with one test student before class.

## Known limits (read these)

- **Answers ship to the browser.** Grading runs in the student's browser so it is instant and needs no server, which means a determined student can find the answers in the page source. That's fine for homework practice with diagnostic hints. It isn't fine for graded assessment. The fix, if you want one, is to grade in Apps Script instead: `engine.js` is plain JavaScript with no browser dependencies, so it can move there.
- **Identity is an email.** Anyone who knows a classmate's email can sign in as them. For homework this is usually acceptable. The upgrade is Google sign-in, which the district's Google accounts make straightforward.
- **Public repo, public code.** Never put names, emails, grades, or the roster in the repository. The only student data lives in your Sheet, behind your Google account.
- **Privacy rules.** Student records are education records, so check your district's policy on third-party web apps and on storing grades in a personal Google account before using this with real students.
