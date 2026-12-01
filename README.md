# Bobert Paulson

Very little to say. All day to say it.

A static, local-only comedy chatbot built with vanilla HTML, CSS and JavaScript. No API keys, accounts, AI models, subscriptions, external fonts or runtime dependencies. All replies are chosen in your browser.

## Run on your MacBook

Open Terminal and paste:

```sh
cd "/Users/tyran/Documents/Playground 2/bobert-paulson"
python3 -m http.server 8765 --bind 0.0.0.0
```

Keep that Terminal window open, then visit **http://localhost:8765** in Safari or Chrome. Stop the server with **Control-C**. If port 8765 is already in use, use 8766 in both the command and the URL. Python 3 must be installed; check with `python3 --version`.

Do not open `index.html` by double-clicking: service workers need a web server. No build or package installation is required.

## Open it on your iPhone

1. Connect your MacBook and iPhone to the same Wi-Fi network.
2. Start the server using the command above. Allow incoming connections if macOS asks.
3. In a second Terminal window, run `ipconfig getifaddr en0`. If this prints nothing, find your active connection's IP address under System Settings → Network → your connection → Details → TCP/IP.
4. On your iPhone, open Safari and visit `http://YOUR_MAC_IP:8765`, for example `http://192.168.1.25:8765`.
5. Keep your Mac awake and the server running. If it does not connect, check the firewall, disable a VPN temporarily, and make sure your Wi-Fi does not isolate devices (common on guest networks).

The chat, local history, appearance settings and follow-ups work over this local HTTP connection. **Service workers and offline installation require a secure context:** localhost on the Mac qualifies; an HTTP LAN IP on the iPhone does not. For full iPhone PWA support, use the HTTPS deployment below. History belongs to each browser and URL; it does not sync between devices or transfer from a local address to a deployed address.

## Free GitHub Pages hosting

Follow [DEPLOYMENT.md](DEPLOYMENT.md) for repository creation, upload, Pages settings, iPhone installation, updates and verification. Upload this project alone, not its parent workspace. The supplied `.nojekyll` file bypasses Jekyll.

## Static deployment and installation

Upload the contents of this folder to any static host that supplies HTTPS. Keep `index.html`, the scripts, stylesheet, manifest, service worker and `icons` directory together. No build command, environment variables, backend, database or routing rewrite is needed. Relative paths support deployment at the domain root or a subdirectory.

Open the HTTPS URL once while online and allow the service worker to finish installing. Then:

- **iPhone:** Safari → Share → Add to Home Screen → enable Open as Web App if shown → Add. Open the installed app once online before testing it offline.
- **Mac, Safari:** File → Add to Dock, where supported.
- **Mac, Chrome:** use the install icon in the address bar, or Settings in Bobert → Install Bobert when the browser offers installation.

Once its shell has been cached, Bobert works offline. Install prompts depend on browser support; the in-app button provides manual instructions when no prompt is available. To publish an update, change the `CACHE` version in `sw.js` (for example, `v4`) and upload the updated files. After opening online to install the update, close all Bobert tabs and app windows, then reopen.

## Using Bobert

- On first use, Bobert sends “Howzit mate” and “Sorry whos this mate”. Reply with your first name, or a phrase such as “I’m Tyran” or “My name is James”. There is no registration or account.
- Only the saved first names Tyran, Jack and Craig unlock little mate, The Ripper and Crazy Craig respectively (case-insensitive). Mentioning someone else in chat never changes your identity. Use **Change name → Save name** in settings to change it; queued old-name replies are cancelled immediately.
- Send with Enter or the arrow; Shift-Enter inserts a line break.
- The three-dot menu contains appearance, Change name, Clingy Mate Mode, annoyance level, typing indicators, statistics, installation, clear conversation and full reset.
- **Clingy Mate Mode** defaults on. Unanswered visible chats can get up to three unsolicited messages: after 30–60 seconds, another 30–90 seconds, then another 60–120 seconds, each followed by its typing delay. Responding resets the counter. Drafts, settings, hidden tabs and backgrounding pause/cancel these follow-ups. Returning starts a fresh delay without catch-up messages. The counter survives reloads. Disabling the mode cancels a follow-up even while it is typing. No push notifications or background messages.
- **Annoyance level** controls how frequently Bobert ignores your message for a mundane topic or sends a burst. Each burst contains at most three individually delayed messages.
- **Typing indicators** controls the dots and typing status, not reply delays. Ordinary messages take 0.8–3 seconds; occasional tiny answers take 5–8 seconds.
- Starters use device-local time, with occasional completely inappropriate topics. Keyword rules and weighted randomness keep Clist, sweet liek and unnecessary questions common.
- **View statistics** shows lifetime Clist/mate/sweet liek occurrences, questions, repeated questions, unsolicited messages, exit attempts and zero successful exits. Multiple “mate” occurrences in a message count separately. Only delivered messages count; reloads do not recount them.
- **Clear conversation** preserves your name, preferences and lifetime statistics, cancels outstanding replies and starts a fresh mundane conversation. **Reset Bobert completely** deletes Bobert's locally saved profile, messages, settings and statistics, then restarts onboarding with default settings. Other websites' data and static offline assets are not removed.
- Original-version history and preferences migrate automatically. Since that version did not store names, Bobert introduces himself without deleting old messages. Historical counters are reconstructed from retained messages where possible.
- The latest 500 messages, name, counters, preferences and pending replies live in localStorage. If storage is blocked or full, the app displays a notice and works for the current session. There is no device sync.
- A small local emergency keyword safeguard replaces comedy with a suggestion to contact local emergency services or a trusted nearby person, and pauses unsolicited messages until you send another message. This is not a comprehensive detector or an emergency service.

## Files

- `index.html`, `styles.css`: responsive interface, accessible dialogs, reduced-motion support.
- `engine.js`: vocabulary, keyword matching, weighted response selection and conversation state.
- `app.js`: UI, typing simulation, localStorage, follow-ups and install handling.
- `manifest.webmanifest`, `sw.js`: standalone install metadata and versioned offline shell.
- `icons/`: original SVG illustration plus PNG app icons (192px, 512px, maskable 512px and Apple touch 180px).
- `tests/`: logic and browser regression checks, plus screenshots from verification.

## Tests

The app itself needs no Node.js or packages. For optional development tests:

```sh
node tests/engine.test.cjs
```

Browser tests use the optional development-only `playwright` package and an installed Google Chrome. The browser test starts its own temporary local server:

```sh
npm install --no-save --package-lock=false playwright
node tests/browser.test.cjs
```

Browser checks cover all four name scenarios, nickname isolation, name changes during pending replies, onboarding, legacy migration, persistence, settings, safe text rendering, offline messaging, clear/reset, timer cancellation, hidden tabs, the three-follow-up cap and 320–1440px layouts. iPhone-sized layouts are tested in Chromium; real Safari installation and the iPhone software keyboard should also be checked on your device.

For the GitHub Pages root/subdirectory regression test (starts its own temporary server):

```sh
node tests/pages.test.cjs
```

This also checks manifest URL resolution, icon dimensions, cache isolation from other projects, offline entry URLs with query strings, and absence of external requests.
