---
name: readme-doctor
description: Fix a README so it opens with what the project is, a picture and one real number, and so that every command in it has been run. Use when a README is weak, outdated or generated-sounding, when install steps fail for a new user, or before making a repository public.
---

# README doctor

A stranger should see what this is without scrolling, and get it running by copying the commands.

## Steps
1. **Read the README and the project**: package files, scripts, CI configuration, licence.
2. **Run every command in a fresh copy** (`references/clean-run.md`). Read each one first. Do not run commands that publish, deploy, push, delete outside the copy, send anything, need `sudo` or pipe a download into a shell: ask, or list them as not run.
3. **Record** for each command: ran and worked, ran and failed (with the error), or not run (with the reason).
4. **Fix the opening** (`references/picture-and-number.md`), in this order: name; one sentence on what it does; a picture of it working; one number that was measured here; the shortest way to try it.
5. **Fix the rest** with `references/checklist.md`. Cut before adding.
6. **Run the new commands again** in another fresh copy, exactly as written.
7. **Report** what changed and the table from step 3.

## Rules
- Never write output you did not see. Paste real output, shortened with a note that it was shortened.
- Never invent a feature, a number, a badge or a user. No picture to show: make one from a real run, or say one is missing.
- A failing command is a finding. Fix the README, or report that the code is broken; do not hide the step.
- Say what the project does not do, if a reader could expect it to.
