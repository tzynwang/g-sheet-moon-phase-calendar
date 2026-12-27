---
name: write-changelog
description: Write the CHANGELOG.md entry for the next release from the commits since the last tag.
disable-model-invocation: true
---

1. Run `git pull --ff-only --tags`. If it fails, tell the user and stop.
2. List commits since the last release: `tag=$(git describe --tags --abbrev=0 --match "v-*") && git log --no-merges --format="%h %s" "$tag"..HEAD`
3. Bump the version by the highest match, as in `release.config.js`: any type with `!` (e.g. `[feat!]`) → major, `[feat]` → minor, `[fix]` or `[perf]` → patch. If nothing matches, say there is nothing to release and stop.
4. In `CHANGELOG.md`, add a `## <version>` entry on top, or update it if that version already has one:
   - Write what changed for the app's user, not how it was built; leave out docs, refactors, tooling and local development changes
   - One short `- ` line per change, starting with a lowercase imperative verb
   - Breaking changes first, marked `**Breaking:**`
5. Show the entry and version, then stop.
