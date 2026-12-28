#!/usr/bin/env node
// Audit one page from a terminal or a CI job, without an AI client.
import { writeFile, mkdir, rm, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { auditPage, compact } from './audit.mjs';
import { renderReport } from './report.mjs';
import { addressError } from './errors.mjs';

const HELP = `Usage: webcraft <url> [options]

  --out <file.html>      write a report with screenshots to open in a browser
  --json                 print the result as JSON instead of a summary
  --fail-on <level>      exit with code 1 if there is an issue of this level or worse:
                         high, medium or low
  --reduced-motion       load the page asking for less motion
  -h, --help             show this help

Exit codes: 0 done, 1 --fail-on matched, 2 the audit could not run.`;
const LEVELS = ['high', 'medium', 'low'];

// Text from the page may hold terminal control codes, so they are taken out.
const plain = s => String(s).replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ');

function summary(r, level, failed) {
  const lines = [plain(r.url), ''];
  if (!r.issues.length) lines.push('No issues found.');
  for (const i of r.issues) {
    lines.push(`${i.severity.padEnd(7)} ${i.issue}`);
    const first = i.elements[0];
    if (first) lines.push(`        ${plain([first.text, first.note, first.selector].filter(Boolean).join(' | ')).slice(0, 150)}`);
  }
  for (const c of r.couldNotTell) lines.push('', `Could not tell (${c.check}): ${c.count}`);
  if (r.report) lines.push('', `Report: ${r.report}`);
  else lines.push('', 'Add --out report.html for screenshots and how to repair each issue.');
  if (level) lines.push(failed ? `Failed: ${failed} kind(s) of issue at ${level} or worse.` : `Passed: nothing at ${level} or worse.`);
  return lines.join('\n');
}

async function main() {
  let args;
  try {
    args = parseArgs({ allowPositionals: true, options: { out: { type: 'string' }, json: { type: 'boolean' }, 'fail-on': { type: 'string' }, 'reduced-motion': { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
  } catch (e) { console.error(`${e.message}\n\n${HELP}`); return 2; }
  const { values, positionals } = args;
  if (values.help) { console.log(HELP); return 0; }
  const level = values['fail-on'];
  if (positionals.length !== 1 || (level !== undefined && !LEVELS.includes(level))) { console.error(HELP); return 2; }
  const url = positionals[0];
  const wrong = addressError(url);
  if (wrong) { console.error(wrong); return 2; }
  if (values.out && (await stat(values.out).catch(() => null))?.isDirectory()) { console.error(`--out needs a file name, and ${values.out} is a folder.`); return 2; }

  const result = await auditPage(url, { reducedMotion: values['reduced-motion'], pictures: !!values.out });
  if (result.error) { console.error(result.error); return 2; }
  // Only --json names the screenshots. Otherwise do not leave them behind.
  if (!values.json) await rm(dirname(result.viewports[0].screenshot), { recursive: true, force: true });
  if (values.out) {
    const file = resolve(values.out);
    try {
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, renderReport(result));
    } catch (e) { console.error(`Could not write the report: ${e.message}`); return 2; }
    result.report = file;
  }
  const failed = level ? result.issues.filter(i => LEVELS.indexOf(i.severity) <= LEVELS.indexOf(level)).length : 0;
  if (values.json) console.log(JSON.stringify(compact(result), null, 2));
  else console.log(summary(result, level, failed));
  return failed ? 1 : 0;
}

process.exitCode = await main();
