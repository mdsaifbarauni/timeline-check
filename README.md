# Timeline Check

Check an Android Google Maps Timeline export for suspicious trip distances before importing it into another app or calculating travel totals. Run it locally in a browser or use the Node.js command line. No external packages, map service or Google account required.

A reported 500 m walk cannot connect two accurate endpoints 1.11 km apart. Either the distance or the endpoints could be wrong. Timeline Check points to the original record so you can review it without changing the export.

## Try it in a browser

1. Download the project, extract it and open **index.html** in a modern browser. The page also works on its own.
2. Select **Try sample data**. The invented example has eight activities, seven comparable pairs and three activities to review.
3. Select **Open JSON file** to inspect an Android export on your device. The first item in the source array has index 0.
4. Use **Save summary** for a JSON report with years and counts. The detailed findings stay in the page. Select **Clear** or close the tab when finished.

Keep original exports outside the repository. Never attach location histories to public issues. Years and activity counts can still reveal personal information, so review the summary before sharing.

## Command line

From the project directory, using Node.js 22 or 24, run

```sh
node cli.js examples/demo.json
node cli.js "../Timeline.json" > timeline-summary.json
```

Use a single dash for standard input. Exit code 0 means the audit completed, including when findings exist. Exit code 2 means the input could not be processed. The CLI outputs aggregate JSON only. In your own Node program, call `require('./src/audit').audit(data)` to receive both `summary` and local `findings`. Keep the findings private.

## Interpretation

The input must be an object with a `semanticSegments` array. Each activity may contain `start.latLng` and `end.latLng` as decimal latitude/longitude strings with optional degree symbols, a numeric `distanceMeters`, and `topCandidate.probability`. See [the sample](examples/demo.json). This version excludes visits and path points. It does not support legacy Takeout or iPhone array exports. The entire file must fit in memory.

| Field | Meaning |
| --- | --- |
| activities | Segments containing an activity field, including malformed activities |
| checked | Activities with two valid endpoints and a finite nonnegative numeric distance |
| short | Direct distance exceeds reported distance by more than the larger of 50 m and 2% of direct distance |
| long | Reported distance exceeds 1,000 km, even if endpoints are missing |
| incomplete | Activity cannot be compared because an endpoint or distance is invalid or missing |
| flagged | Distinct activities with at least one of the three flags |
| zeroProbability | Numeric zero in the top candidate probability, counted independently without interpreting its meaning |
| skipped | Unrecognized segments, excluding recognized visits and paths |

The year comes from the written start timestamp, without timezone conversion. Missing or unreadable dates are grouped under Unknown. Direct distances use the haversine formula with a spherical Earth radius of 6,371,008.8 m. The thresholds are review heuristics. A long flight or circular journey may be entirely valid. The tool cannot identify the original cause of a mismatch, infer the route, or fix the source.

## Background

[An export inconsistency reported in Dawarich issue 4115](https://github.com/Freika/dawarich/issues/4115) motivated these checks. This is an independent diagnostic utility. It makes no changes to Dawarich and has no affiliation with Dawarich or Google.

## Development

Edit the source in `src/` and the synthetic example in `examples/`. Rebuild and run the tests from the repository root.

```sh
node build.js
node --test
```

Commit the generated index.html alongside its source. Tests include command-line checks and simulated page events. For real browser checks, follow [CONTRIBUTING.md](CONTRIBUTING.md).

The initial implementation and test fixtures were created with OpenAI Codex assistance. Released under the [MIT license](LICENSE).
