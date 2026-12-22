#!/usr/bin/env node
/* Builds a single-file preview (demo mode) for pasting into a page host that serves one HTML file.
   Usage: node tools/build-preview.js out.html
   KaTeX JS and the IBM Plex fonts come from public CDNs, so this file is for previews, not for school use. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const out = process.argv[2] || 'preview.html';

let katexCss = rd('vendor/katex/katex.min.css').replace(/url\(\s*['"]?(?:\.\/)?fonts\/([^)'"]+\.woff2)['"]?\s*\)/g,
  (_, f) => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'vendor/katex/fonts', f)).toString('base64') + ')');
katexCss = katexCss.replace(/,\s*url\([^)]*\.(?:woff|ttf)[^)]*\)\s*format\([^)]*\)/g, '');

let css = rd('css/styles.css').replace(/@font-face\s*\{[^}]*\}\s*/g, '')
  .replace(/"Plex Sans"/g, '"IBM Plex Sans"').replace(/"Plex Serif"/g, '"IBM Plex Serif"');
const js = ['vendor/qrcode/qrcode.js', 'js/config.js', 'js/engine.js', 'js/problems.js', 'js/figures.js', 'js/app.js'].map(f => rd(f).replace(/<\/script/gi, '<\\/script')).join('\n;\n');

const html = `<title>Physics C problem sets</title>
<meta charset="utf-8">
<meta name="claude:search" content="Randomized AP Physics C electricity and magnetism problem sets: per-student numbers, computed field-line figures, tolerance grading, hints for common mistakes, worked solutions.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Serif:ital,wght@0,400;0,600;1,400&display=swap">
<style>${katexCss}</style>
<style>${css}</style>
<div id="app"><noscript>This problem set needs JavaScript.</noscript></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.11/katex.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.11/contrib/auto-render.min.js"></script>
<script>${js}</script>
`;
fs.writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + ' KB');
