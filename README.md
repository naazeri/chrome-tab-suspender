[فارسی](README.fa.md)

# Tab Suspender

A Chrome extension that frees the memory of tabs you are not using. A suspended tab stays in the tab strip and reloads when you click it, so anything typed into the page is lost.

It uses Chrome's own `chrome.tabs.discard()`, the same mechanism as Memory Saver. It never reads page content, and nothing leaves the browser.

## Install

The steps are the same on Mac and Windows, except for unzipping. Needs Chrome 123 or later.

1. Download the `tab-suspender` zip from the [latest release](https://github.com/naazeri/chrome-tab-suspender/releases/latest).
2. Unzip it into a folder you will keep, because Chrome runs the extension from there.
   - **Mac:** double-click the zip.
   - **Windows:** right-click the zip and choose **Extract All**. Double-clicking only shows what is inside.
3. Open `chrome://extensions` in the Chrome profile you want.
4. Turn on **Developer mode**.
5. Click **Load unpacked** and pick the folder that contains `manifest.json`.
6. Pin the moon icon from Chrome's extensions menu.

**To update:** replace the files in that same folder with the new release, then press the reload button on the extension's card in `chrome://extensions`. Your settings are kept.

## Use

- **Icon:** suspend this tab, all other tabs, or any tab in the list.
- **Right-click** on a page or the icon: suspend this tab or all other tabs.
- **Shortcuts** (suggested):

  | Action | Windows | Mac |
  |---|---|---|
  | Suspend this tab | `Alt+Shift+S` | `Option+Shift+S` |
  | Suspend other tabs | `Alt+Shift+W` | `Option+Shift+W` |

  Chrome does not always assign these, for example when another extension already uses them. The extension's settings show the shortcuts that are active. If one says **Not set**, open `chrome://extensions/shortcuts`, click the pencil next to it and press the keys you want.

“Other tabs” leaves these alone, though you can still suspend any of them one by one:

- the visible tab of each window
- pinned tabs
- tabs playing sound
- sites you list in the settings

## Settings

Open them with the **Settings** button in the popup.

| Setting | Default |
|---|---|
| Manual, or also automatic after some time without use | Manual (30 minutes when automatic) |
| Leave tabs playing sound alone | On |
| Leave pinned tabs alone | On |
| Sites to never suspend | None |
| “Suspend other tabs” covers all windows or only the current one | All windows |
| Number of suspended tabs on the icon | On |
| Actions in the right-click menu | On |

The shortcuts can be changed from there too.

## How much memory did it free?

Chrome does not tell extensions how much memory a tab uses. To see it, open Chrome's own Task Manager. Tabs of the same site sometimes share memory, so suspending one of them may free less than you expect.

## Develop

Plain JavaScript, with no build step and nothing to install. `node --test` checks the rules in `lib/rules.js`.

`scripts/release.sh 1.1.0` sets the version, runs the tests and publishes the zip as a GitHub release. `scripts/release.sh --build` only makes the zip in `dist/`, from the last commit.

## License

[MIT](LICENSE)
