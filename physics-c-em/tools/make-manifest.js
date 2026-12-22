#!/usr/bin/env node
// Regenerates the MANIFEST block in apps-script/Code.gs from js/problems.js and the problem sets in js/config.js.
// Run after adding or removing problems or problem sets:   node tools/make-manifest.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const Problems = require('../js/problems.js');
const box = { window: { location: { search: '' } } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'config.js'), 'utf8'), box);
const CFG = box.window.CONFIG;
const assignments = [], manifest = [];
Object.keys(CFG.assignments).forEach(id => {
  CFG.use(id);
  const probs = Problems.forAssignment(CFG);
  if (!probs.length) return;
  assignments.push({ id, title: CFG.assignmentTitle });
  probs.forEach(p => manifest.push({ id: p.id, assignment: id, title: p.title, parts: p.parts.map(x => x.id) }));
});
const ids = manifest.map(p => p.id);
if (new Set(ids).size !== ids.length) throw new Error('A problem belongs to more than one problem set: problem ids must be unique across sets.');
const lit = v => JSON.stringify(v, null, 2).replace(/"(\w+)":/g, '$1:').replace(/'/g, '\u2019').replace(/"/g, "'");
const block = '/* MANIFEST:BEGIN */\nvar ASSIGNMENTS = ' + lit(assignments) + ';\nvar MANIFEST = ' + lit(manifest) + ';\n/* MANIFEST:END */';
const file = path.join(__dirname, '..', 'apps-script', 'Code.gs');
const src = fs.readFileSync(file, 'utf8');
fs.writeFileSync(file, src.replace(/\/\* MANIFEST:BEGIN \*\/[\s\S]*?\/\* MANIFEST:END \*\//, () => block));
console.log('Updated MANIFEST: ' + assignments.map(a => a.id + ' (' + manifest.filter(p => p.assignment === a.id).length + ' problems, ' +
  manifest.filter(p => p.assignment === a.id).reduce((n, p) => n + p.parts.length, 0) + ' parts)').join(', '));
