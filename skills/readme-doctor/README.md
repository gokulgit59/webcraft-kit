# readme-doctor

A skill for repairing a README: it opens with what the project is, a picture and one real number, and every command in it has been run.

## When to use it
A README that is weak, out of date or generated-sounding, install steps that fail, or a repository about to go public.

## Install only this skill
Copy the folder:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
mkdir -p ~/.claude/skills
cp -r webcraft-kit/skills/readme-doctor ~/.claude/skills/
```

Or as a Claude Code plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install readme-doctor@webcraft-kit
```

## Example
A test word counter whose README said `npm start sample.txt`, `node index.js sample.txt` and linked `docs/usage.md`. In a fresh clone the first failed with `Missing script: "start"`, the second with `Cannot find module`, and the file did not exist. The repaired README has one command, `npm run count -- sample.txt`, which printed `3 words` in another fresh clone.

## Tested
The case above, run by the AI agent that packaged these skills. It had no picture step, being a command with one line of output.

## Limits
- A fresh clone on your own machine still has your installed tools and caches.
- It does not run commands that publish, deploy or delete.

## Credits
Written for this repository (MIT).
