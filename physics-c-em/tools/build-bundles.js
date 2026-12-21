#!/usr/bin/env node
/* Builds the two pages the gradebook's Apps Script serves, into dist/:
     dist/app.html     the student problem set (the script adds who is signed in where <!--BOOT--> is)
     dist/review.html  the teacher's review page, shown in a dialog inside the Sheet
   Run after changing anything in js/ or css/, then push to GitHub:   node tools/build-bundles.js
   KaTeX comes from cdnjs and the fonts from Google Fonts, which Apps Script pages can load. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const esc = t => t.replace(/<\/script/gi, '<\\/script');
const css = rd('css/styles.css').replace(/@font-face\s*\{[^}]*\}\s*/g, '').replace(/"Plex Sans"/g, '"IBM Plex Sans"').replace(/"Plex Serif"/g, '"IBM Plex Serif"');
const head = title => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Serif:ital,wght@0,400;0,600;1,400&display=swap">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.11/katex.min.css">
<style>${css}</style>`;
const katex = `<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.11/katex.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.11/contrib/auto-render.min.js"></script>`;
const js = files => '<script>' + files.map(f => esc(rd(f))).join('\n;\n') + '</script>';
const stamp = `<!-- built ${new Date().toISOString()} by tools/build-bundles.js -->`;

const app = `${head('Physics C problem set')}</head><body>${stamp}
<div id="app"><p class="loading">Loading the problem set\u2026</p></div>
<!--BOOT-->
${katex}
${js(['vendor/qrcode/qrcode.js', 'js/config.js', 'js/engine.js', 'js/problems.js', 'js/figures.js', 'js/app.js'])}
</body></html>
`;
const review = `${head('Review student work')}<style>${rd('css/review.css')}</style></head><body>${stamp}
<div id="review"></div>
${katex}
${js(['js/config.js', 'js/engine.js', 'js/problems.js', 'js/figures.js', 'js/review.js'])}
</body></html>
`;
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/app.html'), app);
fs.writeFileSync(path.join(root, 'dist/review.html'), review);
console.log('dist/app.html', (app.length / 1024).toFixed(0) + ' KB;', 'dist/review.html', (review.length / 1024).toFixed(0) + ' KB');
