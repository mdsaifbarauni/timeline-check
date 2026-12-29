'use strict';
const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const sample = JSON.stringify(JSON.parse(read('examples/demo.json'))).replaceAll('<', '\\u003c');
const page = read('src/page.html')
  .replace('/* ENGINE */', () => read('src/audit.js'))
  .replace('/* SAMPLE */', () => sample);
fs.writeFileSync('index.html', page);
