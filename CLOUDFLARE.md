# Deploy FocusGuard from GitHub

## Recommended setup with Workers Builds

1. Open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) in the Cloudflare dashboard. Select **Create application → Import a repository** and authorize the GitHub app for **lknzmzd/LKNZMZD-FOCUSGUARD**. If the Worker already exists, use **Settings → Builds → Connect** on that Worker.
2. Select the production branch and commands below, then choose **Save and deploy**.
3. Copy the production origin from the Worker overview. Set the build variable `FOCUSGUARD_ORIGIN` to that exact HTTPS origin without a path. Run another production build. If you only use the configured custom domain, no additional origin is needed.
4. Download the ZIP from the deployment, load it in Chrome and refresh the homepage. Test the five buttons. Confirm the new commit appears under Cloudflare deployments after the next push.

| Setting | Value |
|---|---|
| Worker | `lknzmzd-focusguard` |
| Git source | `lknzmzd/LKNZMZD-FOCUSGUARD` |
| Production branch | `main` |
| Root | Repository root |
| Build command | `npm run build` |
| Deploy command | `npm run deploy` |
| Assets in wrangler.jsonc | `./dist/site` |
| Toolchain | Node 22+, npm, Python 3.9+ |
| Runtime secrets | None |

No user API tokens belong in the repository. The native integration performs deployment with your connected account. The separate Deploy a copy button in the README creates another repository.

## Domains and shortcut access

In the Worker dashboard, choose **Settings → Domains & Routes → Add → Custom Domain**. If you control the zone and the hostname is available, add `focusguard.lknzmzd.com`. Wait for HTTPS, then connect a link on the LKNZMZD homepage. Existing records should be reviewed before making changes.

The default extension allows only that proposed custom domain. The build optionally adds a single exact HTTPS hostname, for example the actual workers.dev address assigned by Cloudflare. Do not set wildcard hosts or assume a preview URL is permanent. Rebuild and reload the extension when changing a hostname. The web timer and demo work on any host.

## Build from a checkout

```sh
npm ci
npm test
npm run build
npx wrangler@4.176.0 deploy --dry-run
npm run deploy
```

For manual production deployments, authenticate with Cloudflare first. The deploy command runs the pinned Wrangler version. The website, guide, demo, privacy page and Chrome download are all in `dist/site`. Never deploy the repository root or the entire dist folder.

## Cloudflare Pages alternative

Use **Pages → Connect to Git**, choose this repository, framework **None**, branch `main`, root directory unchanged, build command `npm run build`, output directory `dist/site`. For a permanent pages.dev address, set the exact public origin as described above. For Pages Git deployments, build the assets only. Do not run the Workers deploy command.

To upload manually, choose a Pages Direct Upload project and upload the Cloudflare ZIP. Its root contains index.html. This path does not connect deployments to Git. Cloudflare requires a new Git-integrated Pages project if you later change from Direct Upload.

## Checks and recovery

- Verify the production homepage, `/demo/`, `/guide/`, `/privacy/` and the ZIP download. Confirm an unknown path returns 404.
- Verify that the ZIP manifest lists the production origin in its content script matches. Pin the extension and refresh the site in the same Chrome profile.
- If the connection is unavailable, confirm extension site access, check the exact HTTPS hostname and reload the extension. The toolbar dashboard still works without the website.
- If a deployment fails, restore a working version in the Cloudflare dashboard, then revert the offending commit on GitHub so the next build stays consistent.
- For a temporary Worker, complete the private claim flow before its deadline. The claim link is sensitive and should never appear in a public commit. After claiming, connect the original GitHub repository under the existing Worker's build settings.

## Official references

[Workers GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/) · [Static assets](https://developers.cloudflare.com/workers/static-assets/get-started/) · [Claiming a temporary deployment](https://developers.cloudflare.com/workers/platform/claim-deployments/) · [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
