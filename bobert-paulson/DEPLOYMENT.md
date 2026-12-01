# Deploy Bobert to GitHub Pages for free

Use a **public** repository with GitHub Free. You do not need a paid plan, custom domain, API key, Actions secret, build tool, or backend.

## 1. Create a repository

1. Sign in at https://github.com and select **New repository**.
2. Name it `bobert-paulson`, choose **Public**, and create it. You can initialize it with a README so the `main` branch exists.
3. Upload only the contents of the local `bobert-paulson` folder, not its parent `Playground 2` folder. The parent contains a different project and is outside this deployment's audit.

## 2. Upload the website

In the repository choose **Add file → Upload files**. Drag these files and the entire `icons` directory into the uploader, then commit to `main`:

```text
index.html
styles.css
engine.js
app.js
sw.js
manifest.webmanifest
icons/
README.md
DEPLOYMENT.md
```

`index.html` must appear at the repository root, not inside another `bobert-paulson` folder. The provided `bobert-paulson-pages.zip` contains just the publishable files; unzip it first and upload its contents, not the ZIP itself.

Include the empty `.nojekyll` file to bypass Jekyll. Finder hides dotfiles; use **Command-Shift-.** to show them. Alternatively, use GitHub's **Add file → Create new file**, name it `.nojekyll`, and commit it (a comment such as `Static site; no Jekyll build required.` is fine). The supplied `.gitignore` is optional for web uploads but useful if you use Git locally. Tests and screenshots are optional and are not needed to run the site.

## 3. Enable Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source → Deploy from a branch**.
3. Select **main** and **/(root)**, then click **Save**.
4. Wait for the deployment to finish. Check the repository's **Actions** tab if it fails.
5. Visit the URL shown in Settings → Pages, normally:
   `https://YOUR_USERNAME.github.io/bobert-paulson/`
6. Keep **Enforce HTTPS** enabled where shown. Use the HTTPS URL, including the repository path, for sharing and installation.

GitHub Pages handles publishing; you do not need to create a workflow file. A different repository name works too: every app resource, manifest URL and service worker URL is relative.

## 4. Install on an iPhone

1. Open the live **HTTPS** Pages URL in **Safari** while online.
2. Tap **Share** (depending on your Safari layout, open **More** first).
3. Select **Add to Home Screen**. If missing, use **Edit Actions** to add it.
4. Leave **Open as Web App** enabled if that option is shown.
5. Name it **Bobert** and tap **Add**.
6. Launch Bobert from the new icon while online. Send a message and wait for a reply so the first load and offline setup have time to finish.
7. Turn on Airplane Mode, ensure Wi-Fi is off, and reopen Bobert from its icon. The interface and replies should work offline. Restore connectivity afterwards.

Safari does not provide Chrome's programmatic installation prompt; use Safari's Share menu. The app includes a 180px Apple touch icon, standalone manifest, safe-area layout, and Apple web-app metadata. Browser and installed-app storage may be separate; do not expect existing chat history to transfer or sync. The operating system can evict website storage, so offline caching is not a backup.

## 5. Check the published site

- Confirm the avatar, icons and styles load at `/bobert-paulson/`.
- Introduce yourself when prompted, then send `I have to go. Bye!` and verify Bobert asks another question.
- Reload and check that the conversation persists.
- Switch dark/light mode and clear the chat from the three-dot menu.
- Check the installed app opens without the usual browser chrome and works offline.
- On desktop, browser developer tools → Application → Manifest / Service Workers should show a worker scoped to `/bobert-paulson/` and no missing icons.

## Updating

Upload changed files to the same branch. **For every release that changes cached files, bump the version in `sw.js`**, for example change `v3` to `v4` in the `CACHE` constant. After GitHub finishes deploying, open Bobert online to download the new worker, close all Bobert tabs and app windows, then reopen. New workers wait until existing pages close so one session does not mix old and new code. Cache names include the site's scope, so Bobert's updates do not purge another Pages project's caches.

If the published site returns 404, check repository visibility, Pages settings, deployment status, and that `index.html` is at the selected publishing root. Do not use `localhost` or the Mac's LAN IP for iPhone offline installation.

## Dependency and secret audit

The deployable files contain no third-party runtime scripts, CDNs, external fonts, analytics, AI/API calls, paid dependencies, credentials, private keys, or API keys. All conversation logic runs in the browser. Service-worker requests fetch only this site's static assets. GitHub will serve the static files; messages are not transmitted by this app.

The optional browser tests use the free, open-source Playwright package and Google Chrome. These are development tools and are excluded from the deployment ZIP. `.gitignore` excludes common local secrets and dependencies; it does not replace checking future files before upload.

Verified locally under both `/` and a GitHub Pages-style `/bobert-paulson/` path. Live GitHub hosting and physical iPhone Safari installation require the final post-deployment checks above.

## Official instructions

- GitHub: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- Apple: https://support.apple.com/guide/iphone/iphea86e5236/ios
