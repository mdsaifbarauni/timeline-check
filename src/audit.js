'use strict';

function coordinate(location) {
  if (typeof location?.latLng !== 'string') return null;
  const pair = location.latLng.split(',');
  if (pair.length !== 2) return null;
  const values = pair.map(value => {
    const part = value.trim().replace(/°$/, '').trim();
    return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(part) ? Number(part) : NaN;
  });
  return Math.abs(values[0]) <= 90 && Math.abs(values[1]) <= 180 ? values : null;
}

function meters(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin((b[0] - a[0]) * rad / 2) ** 2 +
    Math.cos(a[0] * rad) * Math.cos(b[0] * rad) *
    Math.sin((b[1] - a[1]) * rad / 2) ** 2;
  return 12742017.6 * Math.asin(Math.sqrt(Math.min(1, h)));
}

function yearOf(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)
      || !Number.isFinite(Date.parse(value))) return 'Unknown';
  return value.slice(0, 4);
}

function count() {
  return {activities: 0, checked: 0, short: 0, long: 0, incomplete: 0,
    zeroProbability: 0, flagged: 0};
}

// Keep the private detail index separate from the shareable summary.
function audit(data) {
  if (!Array.isArray(data?.semanticSegments)) {
    throw Error('Choose an Android Timeline JSON export with a semanticSegments array.');
  }
  const totals = count();
  const years = {};
  const findings = [];
  let skipped = 0;
  data.semanticSegments.forEach((segment, index) => {
    if (!segment || typeof segment !== 'object' || Array.isArray(segment)) {
      skipped++;
      return;
    }
    if (!Object.hasOwn(segment, 'activity')) {
      if (!segment.visit && !Array.isArray(segment.timelinePath)) skipped++;
      return;
    }
    const activity = segment.activity;
    const year = yearOf(segment.startTime);
    const row = years[year] ??= count();
    const a = coordinate(activity?.start);
    const b = coordinate(activity?.end);
    const d = activity?.distanceMeters;
    const distance = Number.isFinite(d) && d >= 0 ? d : null;
    const direct = a && b ? meters(a, b) : null;
    const checked = distance !== null && direct !== null;
    const flags = [];
    if (!checked) flags.push('incomplete');
    if (checked && direct - distance > Math.max(50, direct * 0.02)) flags.push('short');
    if (distance !== null && distance > 1000000) flags.push('long');
    for (const stats of [totals, row]) {
      stats.activities++;
      if (checked) stats.checked++;
      if (activity?.topCandidate?.probability === 0) stats.zeroProbability++;
      if (flags.length) stats.flagged++;
      for (const name of flags) stats[name]++;
    }
    if (flags.length) findings.push({index, year, distance, direct, flags});
  });
  if (!totals.activities) throw Error('No activity records found. Visits and path points alone cannot be compared.');
  return {summary: {schema: 1, totals, years, skipped}, findings};
}

if (typeof module !== 'undefined') module.exports = {audit, coordinate, meters};
