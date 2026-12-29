# Contributing

Reproduce a problem using invented coordinates, dates and distances. Include the expected result, actual result and browser or Node version in your issue. Keep personal exports, place names, exact travel dates and screenshots of real trips private.

For a change, add a regression test, edit the source, run `node build.js` followed by `node --test`, and review the generated page diff. Keep new features offline. Explain any change to the thresholds or summary schema.

## Browser checks before a release

- Open index.html offline on a desktop and a narrow phone. Check keyboard controls, table scrolling and the file picker.
- Try the sample. Confirm eight activities and three findings. Filter to too short and check that index 0 reports 500 m versus 1,112 m.
- Load examples/demo.json, save the summary, and compare it with the output of `node cli.js examples/demo.json`.
- Open malformed JSON. Check that previous results disappear and no file contents appear in the error message.
- Clear the results, reopen the same file, and confirm that the page works again.

## Useful next contributions

- Test a synthetic example with an Android file picker and record the browser and OS version.
- Add a separate parser for iPhone exports after documenting invented examples of the relevant fields.
- Benchmark larger synthetic input files and move parsing to a local worker if it blocks the interface.
