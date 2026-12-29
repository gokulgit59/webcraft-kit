# case-study

A skill for writing a portfolio project page from true facts only: what it is, my part, what was hard, result, links.

## When to use it
Writing or fixing a project page, above all for team work, private work or work without numbers.

## Install only this skill
Copy the folder:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
mkdir -p ~/.claude/skills
cp -r webcraft-kit/skills/case-study ~/.claude/skills/
```

Or as a Claude Code plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install case-study@webcraft-kit
```

## Example
Made-up notes: "a small puzzle game where you open doors in the right order; team of four; I did the door logic and sound triggers; we massively boosted performance; built for a client whose name is private". The page that came out:

```text
A small puzzle game where the player opens doors in the right order.

My part
We were a team of four. I wrote the door logic and set up the sound triggers.

Links
Private: client work.
```

The speed claim was left out and asked about (before, after, how measured), and so was what was hard, which the notes did not say.

## Tested
One made-up case, followed by the AI agent that packaged these skills. It is a writing task, so this shows the steps were usable, not that every page will be good.

## Limits
- It cannot tell whether what you told it is true.
- Not tried with a second person following it.

## Credits
Written for this repository (MIT).
