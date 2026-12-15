#!/usr/bin/env node
// Regenerates the MANIFEST block in apps-script/Code.gs from js/problems.js.
// Run after adding or removing problems:   node tools/make-manifest.js
const fs = require('fs'), path = require('path');
const Problems = require('../js/problems.js');
const file = path.join(__dirname, '..', 'apps-script', 'Code.gs');
const manifest = Problems.list.map(p => ({ id: p.id, title: p.title, parts: p.parts.map(x => x.id) }));
const block = '/* MANIFEST:BEGIN */\nvar MANIFEST = ' + JSON.stringify(manifest, null, 2).replace(/"(\w+)":/g, '$1:').replace(/"/g, "'") + ';\n/* MANIFEST:END */';
const src = fs.readFileSync(file, 'utf8');
const out = src.replace(/\/\* MANIFEST:BEGIN \*\/[\s\S]*?\/\* MANIFEST:END \*\//, () => block);
fs.writeFileSync(file, out);
console.log('Updated MANIFEST with ' + manifest.length + ' problems, ' + manifest.reduce((n, p) => n + p.parts.length, 0) + ' parts.');
