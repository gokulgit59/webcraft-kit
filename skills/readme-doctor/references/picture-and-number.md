# The picture and the number

## Picture
Show the thing doing its job: the screen of an app, the output of a command-line tool, a before and after. Not a logo, not a diagram of folders.

- For a web page, `npx playwright screenshot --viewport-size=1280,720 --wait-for-timeout=3000 http://127.0.0.1:8000 docs/screenshot.png` takes one (it needs the browser from `npx playwright install chromium`). Look at the file before using it.
- Take it from a real run on test data. No real people's data, no secrets, no local paths with your name.
- Keep it under about 300 KB, stored in the repository, linked with a relative path.
- Alt text says what the picture shows.

## Number
One number a reader cares about, measured in this run, with how.

| Kind of project | A number that means something |
|---|---|
| Test or check tool | what it found on the included example |
| Library | size, or time for a stated task on a stated machine |
| App or game | number of levels, screens or formats, counted from the source |
| Data or model | score on a stated test set of stated size |

Lines of code, file count and "no dependencies" say little about what the thing does; a number like that is filler. "47 tests pass" describes the tests, not the product; use it only if nothing better exists. Stars, downloads and coverage badges count only if they are real and current. If there is no number worth giving, leave it out and say so in your report.
