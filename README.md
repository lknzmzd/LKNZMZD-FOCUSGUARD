# LKNZMZD FocusGuard 1.1.0

A Chrome extension with active-time reports, scheduled blocking and focus sessions, plus a companion website built for Cloudflare. No account or application backend is needed.

[Connect the existing repository in Cloudflare](https://dash.cloudflare.com/?to=/:account/workers-and-pages) · [Deployment guide](CLOUDFLARE.md) · [Privacy](PRIVACY.md)

## Website and deployment

The website includes a standalone timer, Chrome ZIP, installation instructions, interactive demo and five shortcuts. When the installed extension recognizes the site, a real button click opens a fixed dashboard view. When the extension is missing, the page offers installation or the equivalent sample screen. Browsing data never passes to the page.

Use **Workers & Pages → Create application → Import a repository** to link this repository to Cloudflare. Select `main`, keep the repository root, use `npm run build` and deploy with `npm run deploy`. The app serves only `dist/site`. The optional custom domain is `focusguard.lknzmzd.com`.

Set the build variable `FOCUSGUARD_ORIGIN` to your exact public HTTPS origin when using a different hostname. Rebuild, download the Chrome ZIP from that deployment, install it, then reload the page. A changed hostname needs a new extension package. The unbuilt extension folder is configured only for the proposed custom domain.

To create a separate copy of the project in another GitHub account, use [Deploy a copy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/lknzmzd/LKNZMZD-FOCUSGUARD). For continuous deployment from this repository use the connection above.

## Install on desktop Chrome

1. Extract the Chrome ZIP. Keep the extracted folder in a stable location. To retain local history when upgrading an unpacked installation, replace files in the original folder, then use Reload. Do not remove the extension first.
2. Open `chrome://extensions` in Chrome 120 or later. Turn on **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`.
3. Pin FocusGuard from the extensions menu. Click the shield for the timer or select **Open dashboard** for the full view.
4. Review **Blocklist** before you start. The initial examples are Instagram, Reddit, TikTok, X and YouTube. Edit or remove them at any time.

The installed app starts with empty reports, tracking enabled, a 25-minute timer ready to start and automatic work hours switched off. The separate HTML demo uses synthetic activity and temporary settings. Open it in a browser to try the controls without granting permissions. It cannot track or block other tabs. Reloading resets it.

## First session

- Select the duration next to **Start focus**. Choose a preset or enter 1–180 minutes. Closing the dashboard or toolbar popup leaves the timer running.
- Start the session. A toolbar badge shows minutes remaining. Pause to freeze the timer. End early to retain elapsed focus time without recording a completed session.
- For automatic protection, open **Schedule**, enable the switch, choose the days, enter local start and end times and click **Save schedule**. An overnight shift belongs to its starting day. For example, Monday 22:00 to 06:00 ends Tuesday morning.
- A running session or an active work period turns on the same blocklist. Pausing one leaves the other in effect. Use **Blocklist → Check a website** to test a rule offline.
- **Save open work before blocking.** FocusGuard can replace the active tab when a protected period begins or you activate a blocked tab. Background tabs remain in place. New top-level visits are blocked by a Chrome session rule. Some requests can show Chrome’s own denial screen.

## Interpret your reports

| Metric | What counts |
| --- | --- |
| Active time | The focused HTTP or HTTPS tab while the computer is active. Browser pages, background tabs, incognito windows and time in other apps are excluded. The idle threshold is one minute. |
| Focus time | Elapsed timer time, including time away from Chrome. Paused time is excluded. On reopening Chrome, FocusGuard reconciles any remaining session against the clock. |
| Blocked visits | Active tabs redirected to the local block screen. Background network denials and Chrome error pages alone do not add to this count. |
| Productivity | Active time on productive websites divided by all active time. A dash means no activity yet. |

The initial productive list includes GitHub, Figma, Google Docs, Notion and Stack Overflow. Unclassified sites are neutral. Change a category in **Website activity**. Choosing Distracting adds the domain to your blocklist. All reports use the current categories, including previous days. Domain rules cover subdomains. A block takes priority, then the most specific productive or neutral label wins.

Overview values and top websites cover today. Small line charts summarize the last 14 days. The chart selector only changes the chart. **Reports** and **Website activity** support today, the last seven days and the last 30 days. **Export CSV** includes daily summaries and site rows in seconds. Use the “All sites” rows for daily totals or the individual domain rows for site analysis to avoid double counting.

The 30-second heartbeat supplements browser events. Chrome can delay alarms, especially after sleep. Gaps over 90 seconds between observations are excluded from active time. Very short visits and the last interval on abrupt shutdown may be missed. HTTP(S) domains, subdomains, IPv4 and localhost are supported. A pasted URL becomes a domain rule. IPv6 literals, single-label intranet names other than localhost, and path-specific rules are unsupported. Each category holds up to 250 domains. After 50 distinct domains within a clock hour, new domains share the neutral “(other)” bucket. FocusGuard is a voluntary productivity aid.

## Data controls

Use the tracking button to pause website timing. The timer, schedule and block counts continue. **Settings → Clear history** deletes saved report data and keeps preferences and the current timer. Exported CSVs are separate files. See [PRIVACY.md](PRIVACY.md) for permissions and retention.

## Source and verification

The installed extension is plain Manifest V3 JavaScript. The source extension can run directly. The website build generates its own downloadable ZIP. The extension folder includes all icons, the Inter variable font and its SIL Open Font License. The timer landscape is drawn locally at the display resolution.

| Location | Responsibility |
| --- | --- |
| `extension/core.mjs` | Domain validation, timing, work windows, categories, reports and CSV |
| `extension/worker.mjs` | Browser events, rule updates, alarms, badge and serialized local writes |
| `extension/app.mjs` and `visuals.mjs` | Dashboard, popup, block screen, interactions and charts |
| `tools/example.mjs` | Synthetic demo data, excluded from the Chrome ZIP |
| `tests` | Unit tests, simulated Chrome events, browser UI tests and a native extension test |

To build and test from source, use Node 20 or later, npm and Python 3.9 or later. Run these commands from the source directory.

```sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:ui
npm run test:web
npm run test:extension
```

The UI suite exercises the self-contained demo and serves the production pages over a loopback connection with stubbed extension messaging. The separate extension test requires full extension-capable Playwright Chromium. It creates a temporary profile, loads the unpacked extension, and checks a loopback website before, during and after a block. A headless shell without extension support cannot run this final test. Set the CHROMIUM environment variable to use an alternate compatible executable. The web suite exercises the real HTML against local files. The native test checks the five website shortcuts with the extension loaded. Successful GitHub Actions runs retain the tested packages for 30 days.

The build creates an interactive sample, the deployable site and ZIP files in `dist`. The packaging script verifies the ZIP archives against their original files. After changing the installed extension, use **Reload** in Chrome’s extension manager and reopen its dashboard.
