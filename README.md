# DSA Tracker

Notes, daily tasks, revision and progress for [Striver's A2Z sheet](https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet), linked to your own LeetCode and takeUforward accounts.

It runs on your own computer. Everyone who uses it has their own copy, their own accounts and their own data; there is no shared server.

## Get started
You need [Node.js](https://nodejs.org) 20 or newer, and Chrome or Edge for the takeUforward link.

1. Clone this repository, or use **Code > Download ZIP** and unpack it.
2. Start it. On Windows, double-click `Start DSA Tracker.cmd`. On macOS or Linux, run `npm start` in the folder. There is nothing to install first.
3. http://localhost:4747 opens and asks you to **link your account**. The tracker opens once at least one is linked:
   - **LeetCode:** enter your public username. No password.
   - **takeUforward:** add the browser extension from this repository (steps below), then open the A2Z sheet while signed in.

Keep the tracker window open while you use it.

**Start at sign-in (Windows, optional):** press Win+R, enter `shell:startup`, and put a shortcut to `Start DSA Tracker.cmd` there. In the shortcut's Properties, add ` quiet` at the end of Target so it starts without opening the browser. To turn it off, delete the shortcut. If you move this folder, make the shortcut again.

## What syncs by itself
| Source | What | When |
|---|---|---|
| takeUforward | New, renamed and removed problems, and their links | Every 12 hours while running |
| LeetCode | Your latest accepted solutions tick off matching problems | Every 5 minutes while running, and when you return to the tab |
| takeUforward ticks | Ticks and un-ticks, both ways | Within seconds, while the A2Z sheet is open in any tab of a browser with the extension |

- LeetCode needs only your public username. It shares just the last 20 accepted solutions, so open the tracker at least that often.
- Problems without a LeetCode link are picked up only from your takeUforward ticks. Otherwise tick them here.
- If you un-tick a problem, it stays un-ticked until you solve it again.

## The takeUforward extension
1. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge) and turn on Developer mode.
2. Choose **Load unpacked** and pick this project's `extension` folder.
3. Refresh the tracker page.
4. With the tracker running, sign in to takeUforward in that browser and open the A2Z sheet. If nothing is ticked there yet, tick one problem: a sheet without ticks cannot be told apart from being signed out.

The extension talks to port 4747 only, so leave `PORT` unset if you use it.

After updating the `extension` folder, press the reload arrow on its card in `chrome://extensions`, then refresh both the tracker and the sheet once.

It reads which problem ids are ticked, exchanges them with the tracker on this computer, and changes the sheet by clicking its own checkboxes. It does not read or store your sign-in.

- The sheet can be in a background tab. If it is closed, changes wait until you next open it.
- takeUforward counts a tick as activity on the day it is sent, so its own streak may differ from the tracker's.
- Ticks from the first import, or after more than 36 hours without a sync, have no known date. They count as done but not towards your streak or activity.
- If more than 10 ticks vanish there at once (for example, another account), syncing pauses and Settings explains how to continue.

## Getting around
- **Ctrl K** searches problems and notes and runs commands such as planning today's problems or switching theme.
- **1** to **6** switch page, **J** and **K** move through problems, **X** ticks one, **P** plans it for today, and **F** or **R** grades a revision. Press **?** for the full list.
- A problem opens beside the list, which stays usable: pick another one or step through them with the arrows. **Esc** or Back closes it.
- **Progress** shows the whole sheet as squares, one for each problem. Click one to open it.

## Complexity
Press **Analyse complexity** on a problem to get the time and space of the code blocks in its note, or paste any code on the **Complexity** page. It reads Java, C++, C, Python and JavaScript, shows which lines cause the result, and updates as you edit.

It works out the answer in the browser by reading the code: nothing is run or sent anywhere. That makes it an estimate. It knows the usual patterns (two pointers, binary search, heaps, monotonic stacks, memoised recursion, tree and graph traversal, backtracking), says so when it had to guess, and can still be wrong on unusual code. `test/solutions.js` lists the solutions it is tested on.

## Your data
Everything is in `data/` (not committed to git). `data/backups/` has one copy for each of the last 30 days you used it. To restore, stop the tracker and copy a backup over `data/state.json`. To move computers, copy the whole `data` folder.

## Code
| Path | Role |
|---|---|
| `server.js` | Local server, saving, sync schedule |
| `lib/sheet.js`, `lib/leetcode.js` | Read the sheet page and LeetCode |
| `extension/` | Browser extension that syncs takeUforward ticks |
| `public/rules.js` | Every change to your data, shared by browser and server |
| `public/complexity.js` | Works out time and space, with `code-parser.js` and `growth.js` |
| `public/fluid.js`, `public/keys.js` | Shared animations and controls, keyboard shortcuts |
| `public/*.js` | Screens. No build step: edit and reload |
| `public/vendor/` | Bundled React, BlockNote editor, icons, fonts. Rebuild from `vendor-src/` with `npm install && npm run build` |

Run the tests with `npm test`.

## Licence and credits
The tracker's own code is under the [MIT licence](LICENSE).

Not affiliated with takeUforward or LeetCode. The sheet belongs to takeUforward and is not included here: each copy downloads the public page for its own user. Bundled libraries keep their own licences, listed in `public/vendor/THIRD-PARTY-NOTICES.txt`.
