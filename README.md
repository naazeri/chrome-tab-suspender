# Tab Suspender

A Chrome extension that frees the memory of tabs you are not using. A suspended tab stays in the tab strip and reloads when you click it, so anything typed into the page is lost.

It uses Chrome's own `chrome.tabs.discard()`, the same mechanism as Memory Saver. It never reads page content, and nothing leaves the browser.

## Install

1. Download the zip from the [latest release](https://github.com/naazeri/chrome-tab-suspender/releases/latest) and unzip it, or clone this repository.
2. Open `chrome://extensions` in the Chrome profile you want.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and pick the folder that contains `manifest.json`.

Chrome runs the extension from this folder, so do not move or delete it. After changing or updating the files, press the reload button on the extension's card. Needs Chrome 123 or later.

## Use

- **Icon:** suspend this tab, all other tabs, or any tab in the list.
- **Right-click** on a page or the icon: the same two actions.
- **Shortcuts:** `Alt+Shift+S` (this tab) and `Alt+Shift+O` (other tabs); Option+Shift on a Mac.
- **Settings:** automatic mode, exceptions, window scope, icon number and right-click menu.

The visible tab of each window, pinned tabs, tabs playing sound and listed sites are left alone unless you suspend them one by one. The first is fixed; the rest are settings.

Chrome does not tell extensions how much memory a tab uses. To see it, open Chrome's Task Manager.

## Develop

`node --test` checks the rules in `lib/rules.js`. There is no build step and nothing to install.

`scripts/release.sh 1.1.0` sets the version, runs the tests and publishes the zip as a GitHub release. `scripts/release.sh --build` only makes the zip in `dist/`.

## License

[MIT](LICENSE)
