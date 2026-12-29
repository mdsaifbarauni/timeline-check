'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {audit, coordinate, meters} = require('../src/audit');
const sample = require('../examples/demo.json');
const point = latLng => ({latLng});
const make = (distanceMeters, start='0,0', end='0,1') =>
  ({activity:{distanceMeters,start:point(start),end:point(end)}});
const run = (...semanticSegments) => audit({semanticSegments});
const cli = input => spawnSync(process.execPath,['cli.js','-'],{input, encoding:'utf8'});

test('sample has three unique findings', () => {
  const result = audit(sample);
  assert.deepEqual(result.summary.totals,
    {activities:8,checked:7,short:1,long:1,incomplete:1,zeroProbability:1,flagged:3});
  assert.deepEqual(result.findings.map(x=>x.index),[0,1,3]);
});
test('a half-kilometre report contradicts endpoints one hundredth of a degree apart', () => {
  const [item] = run(make(500,'10, 20','10.01, 20')).findings;
  assert.ok(Math.abs(item.direct - 1111.95) < 0.1);
  assert.deepEqual(item.flags,['short']);
});
test('signed numbers, degree signs, spaces and boundary coordinates', () => {
  assert.deepEqual(coordinate(point(' -90.0° , +180° ')),[-90,180]);
  assert.deepEqual(coordinate(point('0,0')),[0,0]);
});
test('malformed and out-of-range values are never treated as zero', () => {
  for (const s of ['','11,','0,,1','34, -181','1e4, 0','91,100','foo,0',null,0]) {
    assert.equal(coordinate(point(s)),null);
  }
});
test('antimeridian uses short arc', () => {
  assert.ok(Math.abs(meters([0,179.99],[0,-179.99]) - 2223.9) < 0.2);
});
test('antipodal distance is finite', () => {
  assert.ok(Math.abs(meters([0,0],[0,180])-20015114.44) < 1);
});
test('50 metre allowance handles small endpoint drift', () => {
  assert.equal(run(make(0,'0,0','0,0.0004')).findings.length,0);
  assert.equal(run(make(0,'0,0','0,0.0005')).findings.length,1);
});
test('2 percent tolerance takes priority on longer trips', () => {
  const d = meters([0,0],[0,1]);
  assert.equal(run(make(d*.981),make(d*.979)).summary.totals.short,1);
});
test('identical endpoints can represent a real loop', () => {
  assert.equal(run(make(5000,'0,0','0,0')).findings.length,0);
});
test('long threshold is strict, categories can overlap', () => {
  const result = run(make(1000000),make(1000001,'0,0','0,90'),make(11000000,'bad'));
  assert.deepEqual(result.findings.map(x=>x.flags),[['short','long'],['incomplete','long']]);
  assert.equal(result.summary.totals.flagged,2);
});
test('negative, missing, nonfinite and text distances are incomplete', () => {
  for (const d of [-1,undefined,null,NaN,Infinity,'2',false]) {
    assert.deepEqual(run(make(d)).findings[0].flags,['incomplete']);
  }
});
test('year uses written date and safely groups missing times', () => {
  const result=run({...make(1),startTime:'2025-01-01T00:05:00+05:30'},make(1));
  assert.equal(result.summary.years['2025'].activities,1);
  assert.equal(result.summary.years.Unknown.activities,1);
});
test('unsupported roots and empty inputs produce useful errors', () => {
  for (const root of [null,[],{}, {timelineObjects:[]}]) assert.throws(()=>audit(root),/semanticSegments/);
  assert.throws(()=>run({visit:{}},{timelinePath:[]}),/No activity/);
});
test('non-activities excluded and original array index retained', () => {
  const result=run(null,{visit:{}},{timelinePath:[]},{activity:null});
  assert.equal(result.summary.skipped,1);
  assert.equal(result.findings[0].index,3);
});
test('zero probability is descriptive only', () => {
  const item=make(125000);
  item.activity.topCandidate={probability:0};
  const result=run(item);
  assert.equal(result.summary.totals.zeroProbability,1);
  assert.equal(result.findings.length,0);
});
test('report contains no source strings, coordinates or per-trip measurements', () => {
  const item={...make(473,'1.232322,9','2,9'),startTime:'2025-03-15T08:23:22Z',name:'Private Street'};
  const before = JSON.stringify(item);
  const report=JSON.stringify(run(item).summary);
  assert.doesNotMatch(report,/Private Street|232322|473|03-15|08:23|latLng|findings/);
  assert.equal(JSON.stringify(item),before);
});
test('CLI accepts UTF-8 BOM and prints summary alone', () => {
  const out=cli('\ufeff'+JSON.stringify(sample));
  assert.equal(out.status,0);
  assert.deepEqual(JSON.parse(out.stdout),audit(sample).summary);
});
test('CLI parse failures keep input private', () => {
  const out=cli('SENSITIVE');
  assert.equal(out.status,2);
  assert.equal(out.stdout,'');
  assert.doesNotMatch(out.stderr,/SENSITIVE/);
});
