# simmer 🍳 — a tiny kitchen for your agent

A tiny kitchen that cooks while your AI agent works, available inside IntelliJ IDEA or as a Chrome side-panel extension.

- **One surprise dish per prompt.** You don't choose. All 20 dishes come up once before any repeats.
- **It really cooks.** Each dish has its own steps: lentils go in, turmeric is shaken over, the pot bubbles, the chick stirs, the tadka is poured on top. Steps repeat until your agent is done.
- **Tokens stay simple.** The running count sits under the dish.
- **A ding when it's done.** The lid lifts off and the finished dish is revealed.
- **A pause when your agent needs you.** Cooking stops and the chick hops with a "!" until you answer.
- **A shelf of recent dishes,** with the tokens each one took.

## What's new (December 2026)

**Real agent, real tokens**

- Simmer now follows Claude Code. The first version only had a simulated agent; that remains as Demo mode.
- `bridge.mjs` is a local server and hook installer that reports progress and token counts, protected by a pairing key.
- Simmer also runs inside IntelliJ IDEA as a docked tool window, scoped to the open project.
- Automated tests cover the bridge and the panel, in both Chrome and IDE modes.

**One surprise dish per prompt**

- Each prompt cooks one random dish, replacing the restaurant picker and the multi-course meals.
- All 20 dishes have their own animated cooking steps, which repeat until the agent finishes.
- A token count under the dish and a "Recently served" shelf replace the bill, receipt, recipe cards and cookbook.
- Settings moved behind the pill button at the top right.

## Use inside IntelliJ IDEA

The IntelliJ plugin adds **Simmer** as a docked tool window on the right. It uses the IDE's embedded browser; Chrome does not need to be open. This build targets IntelliJ IDEA **2025.3.2** (build 253.30387.90 and later 253 builds).

1. Build the plugin using your installed IDE's compiler and SDK:

   ```sh
   python3 intellij-plugin/build.py
   ```

   If IntelliJ is installed elsewhere, pass `--ide "/path/to/IntelliJ IDEA.app"` (or its installation directory on Linux). No Gradle or dependency download is needed.

2. In IntelliJ, open **Settings → Plugins → gear menu → Install Plugin from Disk…** and select `intellij-plugin/dist/simmer-intellij-0.2.0.zip`. Restart if prompted.
3. Open **View → Tool Windows → Simmer**, or click its icon on the right tool-window bar.
4. In a terminal in this repository, run `node bridge.mjs serve`. Restart an already-running bridge to load the new IDE support. Click **Reconnect** in Simmer if it was opened before the bridge started.
5. Paste the bridge's pairing key into Simmer and click **Connect**.
6. Run Claude Code in your IntelliJ terminal, in a project with the hooks installed (instructions below), and send a new prompt.

The kitchen is scoped to the project open in that IntelliJ window, including Claude sessions started in its subdirectories. Multiple projects have separate shelves and saved state. IDE state is separate from the Chrome extension's state; pair once in the IDE as well. Run Claude in the local IDE terminal; remote development hosts are not supported by this local bridge.

If Simmer reports that the embedded browser is unavailable, use IntelliJ's bundled JetBrains Runtime. A custom JVM without JCEF cannot render the kitchen. Close the project to dispose of the embedded browser; closing Chrome has no effect on it.

The plugin uses JetBrains' [tool-window API](https://plugins.jetbrains.com/docs/intellij/tool-windows.html) and [embedded browser support](https://plugins.jetbrains.com/docs/intellij/embedded-browser-jcef.html). See [installing plugins from disk](https://www.jetbrains.com/help/idea/managing-plugins.html#install_plugin_from_disk) for the IDE's installation flow.

## Try the Chrome extension

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder.
3. Click the simmer icon in the toolbar to open the side panel.
4. Click **Cook a demo dish** to simulate a prompt.

## Connect Claude Code

Both the IntelliJ plugin and Chrome extension use the same bridge. Requires Node.js 20+ and a current Claude Code installation. No npm install, API key, or separate model call is needed. Claude Code keeps using its existing login.

From this extension's folder, install hooks for the project where you run Claude:

```sh
node bridge.mjs install
```

This configures the current directory. To connect a different project instead:

```sh
node bridge.mjs install "/absolute/path/to/your/project"
```

The installer merges hooks into that project's `.claude/settings.local.json`, preserves other settings and hooks, and backs up an existing file before changing it. Running it twice does not duplicate hooks. It records absolute paths to Node and this adapter; rerun it if you move the extension or Node executable, and remove the old adapter entries.

1. Start the bridge from the extension folder and leave its terminal open:

   ```sh
   node bridge.mjs serve
   ```

2. Open IntelliJ's **Simmer** tool window. For Chrome, reload the extension at `chrome://extensions`, then close and reopen its side panel.
3. Click the **Demo** pill at the top right, choose **Claude Code**, paste the **Pairing key** printed by the bridge, and click **Connect**.
4. Restart Claude Code in the configured project. Send a new prompt, such as `Explain what this project does.` The kitchen starts automatically.

The bridge listens only on `127.0.0.1:43127`. Its pairing key is saved in the git-ignored `.simmer/bridge.json`; each interface remembers it locally. Stop the server with Ctrl+C. On future runs, only `node bridge.mjs serve` is needed.

### What is tracked

- Each submitted prompt starts a meal. Tool completions show as steps, permission requests pause cooking, and the end of the response serves the dish. Errors and interruptions are marked as stopped early.
- Counts come from assistant usage records in the main conversation's local JSONL transcript. Input, output, cache reads, and cache writes are summed; repeated records for the same message are counted once. Existing records are excluded when a new prompt begins.
- Token updates arrive as Claude writes usage records, not continuously for each streamed token. There is a two-second settling period after Stop to allow the final record to be written.
- Simmer does **not** estimate dollars or subscription credits. Cache reads are included in the token total and also shown separately when the dish is done.
- Subagent transcripts are not included. The transcript format is not a stable public API, so token reporting may need adapter updates after Claude upgrades. Missing/unflushed records cannot be counted.
- With concurrent sessions, the panel follows the most recently submitted prompt (within the current project in IntelliJ, or across projects in Chrome). Keep the bridge running and the panel open for meal collection. Reopening the panel resumes its saved active meal; bridge restarts require a new prompt. The bridge does not archive every turn that happens while the panel is closed.
- Only project names, tool names, counts and state reach the panel. Prompts, tool arguments and response text are not sent to it. Hooks observe activity; they do not approve tools, block Claude or use API tokens.

### Troubleshooting

- **Bridge offline:** start `node bridge.mjs serve`. If port 43127 is in use, check for another running bridge.
- **Pairing key rejected:** copy the key from the running bridge, paste it again and click Connect.
- **Connected, but no meal:** run the installer for the directory where Claude was started, restart Claude, inspect `/hooks`, and submit a new prompt. A prompt started before the bridge was running is not recovered.
- **No token updates:** check that Claude is writing its transcript and has produced an assistant response. Cooking activity may appear before usage does.
- **Disable the integration:** select Demo in the settings pill. To stop sending events, remove only the hook entries whose command ends in `bridge.mjs' hook` from the project's `.claude/settings.local.json`. Keep unrelated hooks and settings.

Hook lifecycle and configuration are documented in [Claude Code's hooks reference](https://code.claude.com/docs/en/hooks). The extension's localhost permission follows [Chrome's cross-origin networking requirements](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests).

## Known limitations

- The ding plays only when a dish is finished. When your agent needs you, the alert is visual, so the panel has to be in view.
- The bridge must be started by hand and keeps runs in memory only.
- The token total includes cache reads, so it can look large even for a small task.
- The tests use synthetic events. Interrupting Claude, denying a permission and running tools in parallel still need checking in live sessions.
- The IntelliJ plugin supports 2025.3 builds only.

## Files

| File | What it does |
|---|---|
| `manifest.json` | MV3 manifest, side panel + storage |
| `background.js` | Opens the side panel on toolbar click |
| `panel.html` / `panel.css` | Layout, hand-drawn styling, animations |
| `art.js` | All the illustrations (dishes, cookware, kitchen, chick) as SVG, plus every dish's cooking steps (`RECIPES`) |
| `panel.js` | Dish dealing, demo/live modes, connection, shelf |
| `bridge.mjs` | Local server, Claude hook adapter, usage reader, hook installer |
| `intellij-plugin/` | IntelliJ tool window source, local SDK build, installable plugin ZIP |
| `tests/bridge.test.mjs` | Usage, lifecycle, installation and localhost transport tests |
| `tests/panel-smoke.mjs` | Real Chrome panel test, with simulated bridge responses |

## Development

```sh
node --test tests/bridge.test.mjs
node tests/panel-smoke.mjs
node tests/panel-smoke.mjs --ide
python3 intellij-plugin/build.py
```

The browser test uses an isolated temporary Chrome profile. `--ide` loads the actual HTTP UI and authenticated bridge rather than mocking fetch. On platforms other than macOS, set `CHROME` to your Chromium executable. Tests use synthetic events and usage records; they do not call a model or access your real Chrome profile. The plugin build compiles against the selected IDE's actual APIs; validating its docked UI still requires loading it in IntelliJ.

To add a dish, draw it in `art`, list it in `dishes` and give it steps in `RECIPES` (all in `art.js`). A recipe step is one `do` action, such as `add`, `stir`, `boil`, `temper` or `pour`, plus the caption shown while it runs.
