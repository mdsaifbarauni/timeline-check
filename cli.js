'use strict';
const fs = require('node:fs');
const {audit} = require('./src/audit');
const args = process.argv.slice(2);
if (args.length !== 1 || args[0] === '--help') {
  console.error('Usage: node cli.js <Timeline.json>   (use - for stdin)');
  process.exitCode = args[0] === '--help' ? 0 : 2;
} else {
  let stage = 'Cannot read the input file.';
  try {
    const raw = fs.readFileSync(args[0] === '-' ? 0 : args[0], 'utf8');
    stage = 'Invalid JSON. Choose an uncompressed JSON file.';
    const data = JSON.parse(raw.replace(/^\uFEFF/, ''));
    stage = null;
    console.log(JSON.stringify(audit(data).summary, null, 2));
  } catch (error) {
    console.error(stage || error.message);
    process.exitCode = 2;
  }
}
