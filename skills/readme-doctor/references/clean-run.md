# A fresh copy

Your own folder has installed packages, environment variables and build output that a stranger does not have.

```bash
repo=$(git rev-parse --show-toplevel)
sub=$(git rev-parse --show-prefix)   # empty unless the README is in a subfolder
dir=$(mktemp -d)
git clone --depth 1 "file://$repo" "$dir/copy"
cd "$dir/copy/$sub"
# now type the README's commands, one at a time, as written
```

A clone holds only committed files. To test uncommitted changes, commit them on a work branch first, or copy the changed README over (and remember that the commands then run against committed code).

This does not hide tools already installed on the machine, environment variables or caches in your home folder. For a stricter check use a container or a new user account, and write down the versions the commands needed.

A command that keeps running (a server) goes in the background: note its process id, request a page from it, then stop that process and no other.
