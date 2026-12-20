# FocusGuard privacy and permissions

Version 1.1.0 · LKNZMZD

FocusGuard operates in the current Chrome profile. It has no account system, remote backend, analytics service, external font requests or synchronization. No website receives your activity from FocusGuard. A website you visit yourself will still receive the usual browser requests.

## Local data

The extension reads the current tab URL to identify its hostname. It discards the path, query, fragment and port. It does not inspect page contents, record keystrokes or read form values. Incognito mode is disabled.

- Local extension storage holds hourly domain totals, daily focus time, completed session counts and block-screen counts. It keeps today plus the previous 29 local calendar days. Older dates are removed when the worker next runs.
- The current focus timer, preferences, categories, blocked domains and work schedule remain in local storage until changed or the extension is removed.
- Temporary session storage holds the most recent eligible hostname and sample time so Chrome can suspend the worker. Pausing website timing clears the sampled hostname.
- A local block page can include the domain in its address fragment. The original path and search terms are omitted. Chrome’s own history and the extension’s reports are separate.
- Reports leave the extension only if you choose to export a CSV. These files contain domain names. Keep them private and delete them separately when no longer needed.

The standalone demo uses example domains, memory-only data and simulated rule checks. It has no access to browsing activity.

## Permissions

| Chrome permission | Use |
| --- | --- |
| tabs | Read the active URL, open the dashboard and navigate a blocked active tab to a local page. |
| storage | Keep settings and report data on this device. |
| idle | Pause website timing while the machine is idle or locked. |
| alarms | Checkpoint activity, finish timers and change work schedules while the interface is closed. |
| declarativeNetRequest | Temporarily deny top-level requests for blocked domains and their subdomains. |

The packaged website script runs only in the top frame of the exact HTTPS hosts named under content_scripts in the manifest. The source targets focusguard.lknzmzd.com. The ZIP can include one additional deployment host. Chrome may show a site-access prompt when you install or update. The script recognizes the FocusGuard page, marks the shortcut connection ready, and listens for trusted clicks on its buttons. A website request can only open a fixed extension screen. Reports, settings and private URLs never go back to the website.

The app requests no general host access, browsing-history API, external messaging access, analytics services or download manager permissions. The website timer uses per-tab session storage. The hosting provider processes normal requests for the site and downloads, including IP addresses. The site's privacy page explains these separate roles.

## Controls

Pause website timing with **Tracking on**. Timer and blocking features continue independently. Use **Settings → Clear history** to erase report data. To stop all blocking, end the focus session and turn off and save the work schedule. Removing the extension removes its local extension storage. The standalone preview resets on reload.
