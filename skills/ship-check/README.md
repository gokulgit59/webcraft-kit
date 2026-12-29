# ship-check

A skill for the last check before a static site goes live: a script that reads the built folder for broken links and files, missing title, description, icon or 404 page, secrets, environment files, source maps and large files, then a short list of checks on the running and live site.

## When to use it
Before a deploy or a handover, and after a release that broke links or previews. For how a page looks and works, use `webcraft`.

## Install only this skill
Copy the folder:

```bash
git clone https://github.com/gokulgit59/webcraft-kit.git
mkdir -p ~/.claude/skills
cp -r webcraft-kit/skills/ship-check ~/.claude/skills/
```

Or as a Claude Code plugin:

```bash
claude plugin marketplace add gokulgit59/webcraft-kit
claude plugin install ship-check@webcraft-kit
```

The script needs Python 3.8 or newer and nothing else.

## Example
On a two-file test build with planted faults it printed, among others:

```text
FAIL  env-file  .env  an environment file is in the build
FAIL  secret  app.js  looks like a secret API key
FAIL  broken-link  index.html  hero.png is not in the build
FAIL  anchor  index.html  #prices has no target on the page
WARN  localhost  app.js  holds a localhost address
```

## Tested
By the AI agent that packaged the skill: a broken folder with ten faults that fail and several that warn, all reported; a sound folder, which passed; and the build of my portfolio, which passed with seven large-file warnings (its script and videos).

## Limits
- It does not request anything: links to other sites and the live headers are checked by hand.
- It knows a handful of key shapes. A pass does not mean there is no secret.
- Links made by scripts at run time are not seen.

## Credits
Written for this repository (MIT).
