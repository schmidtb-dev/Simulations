# Physics C E&M problem sets

Randomized, auto-graded AP Physics C: Electricity and Magnetism problem sets. Every student gets their own numbers, their own figures, a 2% tolerance, hints for the common mistakes, and a worked solution built from their numbers. Students photograph their handwritten work for each problem. Attempts, photos and reports go to a Google Sheet and Drive folder you own.

There are two ways the same pages run:

- **The real class version** is served by the gradebook Sheet's Apps Script. Students open one link, are signed in with their school Google account (no typing an email, no signing in as a classmate), and everything they do lands in your Sheet. The pages themselves load from this GitHub repository (`dist/`), so pushing a change updates the class version.
- **The demo** is the GitHub Pages copy (`index.html`). With `sheetsUrl` empty it records nothing, which makes it safe to share for a look around.
- **Included:**
  - **Unit 8 problem set** (`?a=u8-ps1`, the default): 7 problems, 33 parts. Point charges, a non-uniform rod, a non-uniform charged sphere, a coaxial cable, flux through a disk, a sphere inside a conducting shell, a charged arc.
  - **Unit 9 problem set** (`?a=u9-ps1`): 6 problems, 28 parts. Assembling three charges on a right triangle, a charged ring and two particles, the potential beyond the thin end of a non-uniform rod, reading a graph of V(x), two charged spheres flying apart (energy and momentum), and a proton fired at a uniformly charged sphere with a tunnel through it.
  - **Unit 10 problem set** (`?a=u10-ps1`): 6 problems, 33 parts. Two distant conducting spheres joined by a wire, a metal sphere inside a thick metal shell (induced charge, potentials, spherical capacitance), a dielectric slab entering an isolated capacitor, a coaxial cable with a dielectric layer (where breakdown starts), sliding a dielectric in with the battery connected (energy bookkeeping), and a capacitor with a graded dielectric.
  - **Unit 11 problem set** (`?a=u11-ps1`): 6 problems, 33 parts. A cone-shaped resistor (resistivity by integration, field and drift speed), a real battery driving a resistor network, two batteries in three branches (Kirchhoff's rules, a battery being charged), charging a capacitor through a resistor, a capacitor in parallel with a resistor (charging and discharging time constants), and maximum power transfer.
  - **Unit 12 problem set** (`?a=u12-ps1`): 6 problems, 31 parts. A mass spectrometer with a velocity selector separating two isotopes, a charged particle spiralling along a field (radius and pitch), the field at the center of a current loop shaped like an annular sector (Biot–Savart) and its magnetic moment, two long parallel wires (field components, force per length, where the field is zero), a coaxial cable with non-uniform current density (Ampère's law), and a toroid with a rectangular cross-section (field and flux).
  - **Unit 13 problem set** (`?a=u13-ps1`): 6 problems, 36 parts. A loop pulled away from a long wire (flux by integration, emf, induced current and its direction, the force needed), a sliding bar slowed by magnetic braking (time constant, speed, stopping distance, heat), a coil turning in a magnetic field (emf, average power, maximum torque), the induced electric field inside and outside a changing solenoid and its mutual inductance with an outer coil, an inductor in parallel with a resistor (switch closed, then opened), and energy sloshing in an LC circuit.
- **One link per problem set.** Each set is the same page with `?a=` on the end, and the page lists the other sets in its sidebar. Progress, numbers, photo folders and report columns are kept apart per set.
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
| `js/config.js` | **The file you edit**: problem sets (titles, salts, due dates), Sheet URL, tries, tolerance |
| `js/problems.js` | The problems: generators, statements, parts, solutions |
| `js/figures.js` | SVG figures, drawn from each student's numbers |
| `js/engine.js` | Seeded random numbers, number parsing, grading, hints |
| `js/app.js`, `css/styles.css` | The student page |
| `js/review.js`, `css/review.css` | The teacher's review page (opened from the Sheet) |
| `dist/app.html`, `dist/review.html` | Single-file builds of those two pages, which Apps Script serves. Rebuild with `node tools/build-bundles.js` and push |
| `apps-script/Code.gs` | The Google Sheets backend and host. The only file you paste into Apps Script |
| `tools/make-manifest.js` | Refreshes the problem list inside `Code.gs` |
| `tests/` | Checks on the physics, grader, backend, and full page flow |
| `vendor/`, `fonts/` | KaTeX, IBM Plex and the QR-code generator, hosted with the demo site so school filters can't block a CDN |

## Put it online with GitHub Pages

1. Create a new repository (for example `physics-c-em`) and upload the contents of this folder.
2. Repository **Settings → Pages → Build and deployment**: Source **Deploy from a branch**, branch **main**, folder **/ (root)**.
3. After a minute the site is at `https://<your-username>.github.io/physics-c-em/`.

GitHub's free plan serves Pages only from a **public** repository. See *Known limits* below before you put real assignments in one.

## Set up the real class version (about 15 minutes)

1. Open your gradebook Sheet ("Physics C E&M gradebook" in your Drive, or any new Sheet).
2. **Extensions → Apps Script.** Delete the sample code, paste in all of [`apps-script/Code.gs`](https://raw.githubusercontent.com/schmidtb-dev/Simulations/main/physics-c-em/apps-script/Code.gs), and save.
3. In the function menu at the top choose **setup**, then **Run**. Approve the permissions. If Google warns that the app isn't verified, choose **Advanced → Go to … (unsafe)**: it's your own script. It asks for:
   - your Sheets, to write the tabs
   - your Drive, for the "Physics C E&M student work" folder that holds the photos
   - external requests, to load the pages from GitHub
   - dialogs, for the review page
4. On the **Roster** tab, put each student's name in column A and school email in column B. Delete the example row. Add your own school email too while you test.
5. **Deploy → New deployment**, gear icon → **Web app**. Execute as: **Me**. Who has access: **Anyone within Newton Public Schools** (your district's name appears there). Deploy and copy the **Web app URL**.
6. Open that URL yourself. You should land straight in the problem set, signed in. Answer a part, upload a photo, and check the **Attempts** and **Work** tabs and the Drive folder.
7. Reload the Sheet so the **Physics C tools** menu appears, and try **Review student work**.
8. Post the links for students. **Physics C tools → Get the student link** lists one per problem set (the web app URL with `?a=u8-ps1`, `?a=u9-ps1` and so on). Then remove yourself from the Roster, or leave yourself there and ignore your row.

If you later replace `Code.gs`, use **Deploy → Manage deployments → Edit → Version: New version** so the link stays the same.

**Why not "Anyone"?** "Anyone within Newton Public Schools" makes Google sign students in, and tells the script exactly who they are. "Anyone" would let people in without signing in, so the page would fall back to asking for an email. The GitHub-hosted page can only talk to a deployment set to "Anyone", which is why the class version is served from the Sheet.

**Phones.** The phone upload page is part of the same deployment, so a student's phone browser must be signed in to their school Google account. Google will ask if it isn't. A student who can't do that can still use **Choose a photo** or **Take a photo** on the Chromebook.

### What the Sheet shows

All report tabs are live formulas over the raw logs, so they update as students work. Editing the **Roster** tab rebuilds them by itself; the **Physics C tools** menu has **Rebuild all reports** too.

| Tab | One row per | What's in it |
| --- | --- | --- |
| **Students** | student | A block of columns for each problem set, titled in row 1: score (parts correct), out of, percent, problems with work uploaded, **score counted** (parts correct only on problems with a photo) and its percent, parts attempted, total tries, solutions viewed, pastes into answer boxes, flagged tries, photos you marked "Follow up", late attempts, approximate minutes on task, and last activity |
| **Gradebook** | student | One column per part, every problem set side by side (problem ids start with the unit, `u8-` or `u9-`): 1 if correct. Class average per part along the bottom |
| **Tries** | student | One column per part: number of graded tries. Green means they got it; red means they tried but haven't got it yet |
| **Item analysis** | part | Students who attempted it, students who got it, percent correct, total attempts, attempts per student |
| **Attempts** | graded try | Raw log: time, student, problem, part, try number, exactly what they typed, how it was read, the expected answer, right or wrong, late or not, seconds on the problem, the student's own numbers, and **flags** |
| **Work** | photo | Time, student, problem, a link to the photo in Drive, size, how it was taken (camera, file, phone), and your review mark and note |
| **Events** | event | Each time a student opens a worked solution or pastes into an answer box |
| **Roster** | student | Your class list: name and school email. Only these emails can sign in |

Entries that don't count as a try (a typo, a missing bracket, an unknown symbol) are not logged. "Minutes on task" adds up, for each problem, how long it had been open before the student's last try, so it is an estimate.

### Photos of work, flags and the review page

Every problem has a **Your work** panel. Students can take a photo with the Chromebook camera, choose a photo file, or choose **Use my phone**. That shows a QR code which opens an upload page on their phone, good for 30 minutes, and the Chromebook page updates when the photo arrives. Photos are shrunk to about 0.3 MB and saved in **Physics C E&M student work / u8-ps1** (or `u9-ps1`, one folder per problem set) in your Drive. Only you can see them. A problem can have up to six photos.

With `work: 'required'` in `config.js`, a problem's worked solution unlocks only after its work is uploaded. The Students tab's **Score counted** column then gives credit only on problems with a photo. Use `'optional'` to collect photos without either rule, or `'off'` to hide the panel.

Tries are flagged in the Attempts tab, and students never see the flags:

- `paste`: they pasted into the answer box
- `digits`: the entry had seven or more significant digits, more than anyone writes by hand
- `fast`: a numeric or symbolic part right on the first try within 15 seconds of their previous answer

**Physics C tools → Review student work** opens a grid of students and problems, with a button per problem set at the top. Blue cells have a photo you haven't reviewed, green ones you marked "Looks good", orange ones "Follow up", and dashed red ones were started with no photo. A red dot means flagged. Choose a cell to see the photo beside:

- that student's own problem statement and figure
- what they typed for each part, with the key for their numbers
- anything worth a look: pastes, long decimals, fast answers, every part right on the first try, late work

**Looks good** moves on to the next student. **Follow up** and the note are saved in the Work tab.

A photo shows that work exists, not who did it. The strongest check is still a two-minute conversation ("walk me through part (c)"), and the photo makes those quick to set up.

## Daily use

- **Re-roll everyone's numbers** (a new year, a retake): change that problem set's `seedSalt` in `config.js`.
- **Adding a problem set:** add an entry to `assignments` in `config.js` with a new `unit` prefix, write its problems with ids that start with that prefix, run `node tools/make-manifest.js`, rebuild, push, and paste the new `Code.gs` into Apps Script (then **Deploy → Manage deployments → Edit → New version**).
- **Changing anything in `js/` or `css/`:** run `node tools/build-bundles.js`, push to GitHub, then **Physics C tools → Refresh site from GitHub** (otherwise the class version picks it up within 10 minutes).
- **Due date:** set a problem set's `dueDate` (ISO format, with offset). Late attempts are still accepted and flagged in the Attempts tab.
- **Tolerance:** `tolerance` is a fraction (0.02 is 2%). One part can override it with `tol` (or `absTol`) in `problems.js`.
- **Solutions:** `showSolution` is `'afterDone'` (once every part is right or out of tries), `'always'`, or `'never'`.
- **A student is on a new device:** nothing to do. Their progress and photo counts come back from the Sheet. A student who sees "not on this class list" needs a row in **Roster**, or is signed in to a personal Google account instead of their school one.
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

**Symbolic answers.** A live preview under the box shows how the entry was read, so a student can see that `Q/4 pi eps0 r^2` means (Q/4)·π·ε₀·r². Students can type ε₀ as `eps0`, `epsilon_0` or `ε₀`, κ as `kappa` or `κ` (and κ₁ as `kappa1` or `κ_1`), use `k` in place of 1/(4πε₀) (except in parts that use κ, where a bare `k` is refused so it can't be misread), write `pi` or `π`, and use `sqrt( )`, `^` and `**`. Some entries are flagged without costing a try: unknown symbols, `r2` meant as r², numbers used in place of k or ε₀, a missing denominator bracket, or no symbols at all. Wrong answers get a diagnosis:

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

- Physics: about 380,000 numerical cross-checks (500 students × 37 problems) of every answer against direct integration, field sums, and charge tallies. This includes every symbolic key evaluated at the student's real values. For Unit 9 the checks are independent of the formulas: the ring's potential summed from 3,000 point charges, V at M from a line integral of E out to infinity, the electron's speed through the ring and the proton's speed across the V(x) graph from step-by-step integration of F = qE, the two spheres' final speeds from a simulation of both equations of motion, and the sphere's turning point found by bisection on V(r) built from Gauss's law. For Unit 10: the shared charge found by bisection on equal potentials, the energy lost from integrating the field's energy density, the shell's potentials from integrating Gauss's-law fields in from infinity, and each capacitance from adding up E·dx (or E·dr) layer by layer. For Unit 11: circuits solved independently as linear systems (node voltages, mesh currents), capacitor charging and discharging integrated step by step, the heat in the resistor from integrating i²R, and the maximum-power load found by scanning. For Unit 12: each ion's and particle's path integrated step by step from F = qv × B (landing spot, time, helix pitch and radius), the sector loop's field summed by Biot–Savart around the actual loop and its moment from the enclosed area, the two wires' field summed along long straight wires, the zero-field point found by bisection, the coax field from integrating the current density, and the toroid's flux by integration. For Unit 13: the loop's flux summed strip by strip and differentiated numerically, the force on it summed as I dl × B around the loop and checked against the power balance, the bar's motion, distance and heat integrated step by step, the generator's emf, power and torque found by sampling a full turn, the solenoid's induced field from Faraday's law with the flux integrated over the disk, and the LR and LC circuits integrated through time (time constants, the decay after opening, the quarter period and the moment of equal energy). A mistake whose number lands within 5% of the right answer for a student's numbers gives no hint, so a student near the answer is never told they made it.
- Grader: 274,489 checks. Students using the AP formula-sheet constants stay within 0.14% of the exact answer. Equivalent expressions are accepted in 19 hand-written forms. Each diagnosis, ranking edge case and multiple-choice option is checked.
- Backend: the Apps Script code ran unmodified against an in-memory model of Sheets. The Students, Gradebook, Tries and Item analysis formulas were recalculated in LibreOffice and matched an independent tally of the raw logs.
- Full page flow in a real browser against that backend: roster check, restore on a new device, offline queue and later upload, duplicate protection, and teacher preview. Expressions, rankings and choices reach the Sheet as readable text and are restored on a new device.
- The class version as Apps Script serves it, in a real browser with a stand-in for `google.script.run`:
  - signed in by Google account, and a typed email is ignored
  - not-on-roster accounts are turned away
  - photos by file, by camera (Chromium's test camera) and by phone through the QR link
  - the solution stays locked until work is uploaded
  - paste flags
  - teacher preview only for the Sheet's owner
  - the review page, including that a student can't call the teacher functions from their own page
  - Unit 9 through `?a=u9-ps1`: its own problems, numbers, Attempts and Work rows, the link back to Unit 8, separate progress, and the review page's set buttons

**Not tested:** a live deployment on Google's servers, a real phone, or a real Chromebook camera. Step 6 of the setup is the first real run, so do it yourself before class.

## Known limits (read these)

- **Answers ship to the browser.** Grading runs in the student's browser so it is instant and needs no server, which means a determined student can find the answers in the page source. That's fine for homework practice with diagnostic hints. It isn't fine for graded assessment. The fix, if you want one, is to grade in Apps Script instead: `engine.js` is plain JavaScript with no browser dependencies, so it can move there.
- **Identity.** In the class version, Google signs students in, so they can't pose as each other. The GitHub demo (and any deployment set to "Anyone") falls back to a typed email, which can be spoofed.
- **Public repo, public code.** Never put names, emails, grades, or the roster in the repository. The only student data lives in your Sheet, behind your Google account.
- **Privacy rules.** Student records, including photos of their work, are education records. They stay in your school Google account (Sheet and Drive). Check your district's policy before using this with real students.
- **Camera inside Apps Script.** Apps Script shows pages inside a frame, and some setups block the camera there. If **Take a photo** says the camera isn't available, students can use **Choose a photo** (with the Chromebook camera app) or their phone.
