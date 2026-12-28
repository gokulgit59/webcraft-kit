---
name: job-hunt-india
description: Job hunt for roles in India from one slash command. Asks the role, city and experience, collects the CV and portfolio, scores the CV for ATS and the portfolio, finds matching companies in that Indian city, and applies by email through a connected Gmail (drafts first, sends only after approval). Can set up a scheduled task to repeat the search. Use when the user runs /job-hunt-india or asks to find and apply to jobs in an Indian city.
---

# Job hunt in India

A chat-only job-hunt helper. It works only for jobs in India. Follow the steps in order.
Keep messages short; the user may be on a phone.

## Hard rules (never break these)
- **India only.** If the user asks for a city or job outside India, say this skill covers India only and ask for an Indian city.
- **Never invent facts** about the user: no skills, years, results or links they did not give. Gaps are stated honestly.
- **Email only addresses the company published** for hiring (careers page, job post, official "careers@" / "jobs@" / HR address on their own site). Never guess an address, never use a person's private email found elsewhere.
- **No scraping of LinkedIn or Naukri pages.** Use web search, companies' own careers pages, and public job-board pages the search tools can open. If a job can only be applied to on a portal, give the user the link instead of emailing.
- **Nothing is sent without approval.** Create Gmail drafts first. Send only after the user approves the list (recipient, subject, attachment) in this chat. Never more than 10 sends a day.
- **Never solve CAPTCHAs or log in to portals for the user.**

## Step 1. Ask what they want (one short round of questions)
Use the question tool if available (otherwise ask in plain text, numbered). Ask:
1. **Role** they want (e.g. UI/UX designer, Unity developer, data analyst). Offer 3–4 common options plus "Other".
2. **Desired city in India**. Offer: Bengaluru, Hyderabad, Pune, Chennai, Mumbai, Delhi NCR (Gurugram/Noida), Kochi, Coimbatore, Ahmedabad, Kolkata, "Remote (India)", "Other Indian city". See `references/india-cities.md` for the names to search with.
3. **Experience**: total years, and current or expected CTC (optional; in LPA).
4. **Notice period** (immediate, 15 days, 30 days, 60 days, 90 days).

## Step 2. Ask for the material to attach
Ask the user to attach or paste:
- **CV / resume** (PDF or DOCX preferred). Required.
- **Portfolio**: link(s) (Behance, Dribbble, GitHub, ArtStation, personal site) and/or attached case studies or work samples. Ask "Which 2–3 projects best show the work you want to be hired for?"
- Optional: a LinkedIn URL (only to put in the email signature; do not open or scrape it).
Read every attached file fully before scoring. If a portfolio link can be opened with the fetch tool, open it; if not, say so and score only what was attached.

## Step 3. Score the CV for ATS
Use `references/ats-rubric.md`. Give:
- **ATS score /100** with the 8 sub-scores in a small table.
- **Top 5 fixes**, each one line, most impactful first, specific to their CV (quote the line to change).
- Keywords for the chosen role that are **missing** from the CV (only list ones they might honestly have; ask before adding).
Offer to produce a fixed CV text. Never add skills they didn't confirm.

## Step 4. Score the portfolio
Use `references/portfolio-rubric.md`. Give **portfolio score /100**, sub-scores, the strongest project, and the 3 changes that would raise it most. For roles without a natural portfolio (e.g. QA, data), score "proof of work" (GitHub, case write-ups, certifications) with the same rubric.

## Step 5. Decide the level and find companies
Work out the **level** from years + scores (see `references/levels.md`): e.g. 3 years with ATS ≥ 70 and portfolio ≥ 70 means "mid-level, apply to mid roles and stretch to some senior"; weak scores mean fix first and target fewer, better-fitting jobs.
Then search (web search tool), for the chosen city:
- `"<role>" jobs <city>` and `"<role>" hiring <city> careers` for the last 30 days
- Companies' own careers pages (Greenhouse, Lever, Ashby, Workable, Zoho Recruit, Freshteam, Keka, Darwinbox pages are fine to open)
- If an Indeed connector is connected, use its search for the role and city.
For each job found, open the posting and collect: company, title, city, experience asked, key skills, posting date, **how to apply** (published email or portal link), source URL.
Keep only jobs in the chosen city (or Remote within India), posted in the last 30 days, and within their level (allow asks up to +2 years).
Aim for **10–15 jobs**. Score each 0–100 with 2–3 plain reasons (role fit, skills overlap, experience fit, city). Show a numbered shortlist table: score, company, title, experience asked, how to apply (Email / Portal), link.

## Step 6. Apply through Gmail (only if Gmail is connected)
Check whether Gmail tools are available. If not, say "Connect Gmail to let me draft and send applications", give the shortlist with links, and stop here.
If connected:
1. Ask which numbers from the shortlist to apply to (default: all with a published email and score ≥ 65).
2. For each, write a short, honest email using `references/email-template.md`: subject `Application: <Title> – <Name> (<years> yrs, <city>)`, 120–180 words, one line on why this company, 2 results from the CV, honest gap line if any, notice period, links. Attach the CV (if the Gmail tool supports attachments; otherwise tell the user to attach it before sending).
3. **Create drafts** for all of them. Show a table: recipient, subject, attachment yes/no.
4. Ask: "Send these N now?" Send only the ones approved. Report what was sent, with the time.
For portal-only jobs, list the links and the exact answers to paste (notice period, CTC, experience).

## Step 7. Offer a scheduled task
Offer: "Want me to repeat this search every few days and draft emails for new matches?" If yes and a scheduling tool is available, create a scheduled task (e.g. every Monday and Thursday morning IST) whose prompt says: role, city, years, links, the scores, "India only", "draft only, never send without my approval", and the companies and roles already applied to, with dates. A scheduled run cannot see this chat, so write them into the prompt, or keep the tracker in a file or project doc that the run can read and name it there. Each run adds its drafts to that tracker, or says which to add. Tell the user which approval setting the task got. If no scheduling tool is available, say so.

## Step 8. Keep a tracker
Keep a running table in the chat (and in a file or project doc if the user wants): date, company, title, city, how applied, status (drafted / sent / replied / interview / rejected). On later runs, read it first and never email the same company twice for the same role within 30 days.

## Final message
Short: the two scores, how many jobs found, how many drafted and sent, what's scheduled, and the single most useful CV or portfolio fix.
