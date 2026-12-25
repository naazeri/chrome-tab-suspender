# Tab Suspender

Chrome extension, plain JavaScript, no build step. Remote: https://github.com/naazeri/chrome-tab-suspender

## Git: always the `naazeri` account

Every git and GitHub action of this project (commit, push, pull, tag, release, issues, PRs) is done as **naazeri**.

- Run anything that talks to GitHub through the wrapper, for example `scripts/as-naazeri.sh git push`. It switches `gh` to naazeri, runs the command and switches straight back to the account that was active, also when the command fails.
- Never leave `gh` switched to naazeri after the work is done. Check with `gh auth status`.
- Commits use this repo's local identity. In a fresh clone set it first:
  `git config user.name "Reza Nazeri"` and
  `git config user.email "10836577+naazeri@users.noreply.github.com"`.
  Never change the global git identity.

## Release

`scripts/release.sh 1.1.0` sets the version, tests, commits, tags, pushes and publishes the zip on GitHub. Release only when asked. New development-only files must be added to the exclude list in that script.

## Test

`node --test`

## Docs

`README.md` (English) and `README.fa.md` (Persian) say the same things. Change both together.
