---
name: ship-check
description: The last check before a static site goes live or after it has - broken internal links and files, missing title, description, share picture, icon and 404 page, secrets and environment files in the build, source maps, large files, then the live address, its headers and its old links. Use before deploying, publishing or handing over a website, or when a release broke links or previews. Not a review of looks or accessibility, which webcraft does.
---

# Ship check

`webcraft` judges one running page. This checks the whole thing that is about to be uploaded.

## Steps
1. **Build the way the host builds** (a clean install and the production build command). A failed or warning build stops here.
2. **Check the folder**: `python scripts/check_build.py dist` (`--spa` when scripts draw the pages). It reads files only.
3. **Fix every FAIL at its source**, rebuild, run again. For each WARN, say why it is fine or fix it.
4. **A secret in a build is already leaked** if that build was ever published. Tell the owner to replace the key; removing the file is not enough.
5. **Run the site** (the build's preview server) and audit the main pages with `audit_page`.
6. **Do the hand checks** (`references/by-hand.md`): old addresses, share preview, resume or download files, forms.
7. **Deploy only when asked.** Then repeat the hand checks on the live address.
8. **Report** what passed, what failed, what was not checked, and how to go back to the last version.
