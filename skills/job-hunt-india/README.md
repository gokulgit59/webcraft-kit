# job-hunt-india

A chat skill for job hunting in India: it asks role, city and experience, scores the CV and portfolio, searches for openings and drafts application emails in Gmail. Nothing is sent without your approval.

## When to use it
Looking for a job in an Indian city. It does not cover other countries.

## Install only this skill
Copy the folder:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
mkdir -p ~/.claude/skills
cp -r webcraft-kit/skills/job-hunt-india ~/.claude/skills/
```

Or as a Claude Code plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install job-hunt-india@webcraft-kit
```

## Example
A made-up CV with a two-column table, the heading "My journey", no phone or city, no numbers and "I did" bullets was scored with `references/ats-rubric.md` at 38 of 100 ("fix before applying"), with each of those faults among the deductions.

## Tested
Only the CV scoring step was followed, by the AI agent that packaged these skills, on a made-up CV. The portfolio score, the company search, the Gmail drafts and the scheduled task were not run.

## Limits
- A score from a rubric is a judgement, and will vary between runs. It is not what any employer system computes.
- Needs web search; drafting needs a connected Gmail.
- Check every company and address before approving a send.

## Credits
Written for this repository (MIT).
