# Checks by hand

- [ ] Addresses already given to people still work (printed, sent by mail, in a profile). List them in the project.
- [ ] Every download opens and is the current version.
- [ ] A wrong address shows your 404 page with status 404: `curl -sI https://your.site/nothing-here`.
- [ ] The share preview shows the right title and picture (paste the link into a chat to yourself).
- [ ] Links to other sites open. The script does not request them.
- [ ] Every form arrives where it should, with a test entry.
- [ ] Phone: first load on mobile data, not only on the fast line.
- [ ] Response headers on the live site: HTTPS only, `content-type` right for each file, long cache only on files with a hash in their name.
- [ ] You know the command or button that brings back the previous version.
