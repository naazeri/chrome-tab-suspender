# Toolbelt

Chrome extension with a set of small tools, plain JavaScript, no build step. Until version 1 it was called Tab Suspender and had only that tool. Chrome derives the id of an unpacked extension from its folder path, so renaming the folder loses the settings. Remote: https://github.com/naazeri/toolbelt

## Git: always the `naazeri` account

Every git and GitHub action of this project (commit, push, pull, tag, release, issues, PRs) is done as **naazeri**.

- Run anything that talks to GitHub through the wrapper, for example `scripts/as-naazeri.sh git push`. It switches `gh` to naazeri, runs the command and switches straight back to the account that was active, also when the command fails.
- Never leave `gh` switched to naazeri after the work is done. Check with `gh auth status`.
- Commits use this repo's local identity. In a fresh clone set it first:
  `git config user.name "Reza Nazeri"` and
  `git config user.email "10836577+naazeri@users.noreply.github.com"`.
  Never change the global git identity.

## Tools

The popup, the settings page and `background.js` are a shell that knows nothing about a particular tool. Each tool is a folder in `tools/`:

| File | Needed | Contract |
|---|---|---|
| `panel.js` | always | `mount(root, signal)` draws the tool in the popup. Stop listeners when `signal` is aborted: the user switched tools |
| `panel.css` | always | Loaded with the panel. Start every selector with `.<id>`, because styles stay loaded |
| `options.js` | with settings | `mount(form, confirmSaved)` draws its part of the settings page and returns `{ reset }` |
| `background.js` | with a menu item, shortcut or background work | Default export `{ menu, actions }`; its own listeners at the top level |
| `settings.js` | with settings | `defineSettings('<id>', defaults)` from `lib/settings.js` |

To add a tool:

1. Make the folder and add the tool to `tools/index.js` (`hasOptions: true` if it has `options.js`). The folder name is the id.
2. If it has a `background.js`, import it in `tools/background.js`. A shortcut also goes in `commands` in the manifest, with the same name as its action.
3. Add only the permissions it needs to the manifest.
4. Put decisions in a file without `chrome.*` calls and test it in `tests/`.
5. Describe it in both READMEs.

## Release

`scripts/release.sh 1.1.0` sets the version, tests, commits, tags, pushes and publishes the zip on GitHub. Release only when asked. New development-only files must be added to the exclude list in that script.

## Test

`node --test`

## Docs

`README.md` (English) and `README.fa.md` (Persian) say the same things. Change both together.
