# simmer 🍳 — a tiny kitchen for your agent

A Chrome side-panel extension that cooks a little meal while your AI agent works.

- **Pick a restaurant:** Sunny Side Diner, Nonna's Trattoria, Hanami Bento or Masala House.
- **Courses come out as tokens are used:** starter → small plate → main → dessert → drink. A quick fix gets a starter; a huge refactor gets the whole menu.
- **A ding when it's done,** then a printed **receipt** — the bill is the run's credit usage, with cached tokens shown as "reheated leftovers".
- **Recipe cards** for every course go into your **cookbook** (20 to collect), alongside your past bills.

## Try it

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder.
3. Click the bloom icon in the toolbar to open the side panel.
4. Pick a restaurant, then use the **mock agent** buttons to simulate a run.

## Files

| File | What it does |
|---|---|
| `manifest.json` | MV3 manifest, side panel + storage |
| `background.js` | Opens the side panel on toolbar click |
| `panel.html` / `panel.css` | Layout, hand-drawn styling, animations |
| `art.js` | All the illustrations (dishes, storefronts, cooking stages) as SVG |
| `panel.js` | Course logic, mock agent, ding, receipt, cards, cookbook |

## This is a mock

The agent is simulated. The run's token count is the only thing the kitchen needs, so connecting a real agent means replacing the mock `tick()` with real events:

- **Claude Code:** hooks fire on tool use and when the agent stops, and session cost/token data is available to status-line scripts. A small hook script could post `{tokens, cachedTokens, done}` to the extension (e.g. via a tiny local server or native messaging).
- **API tools:** every response includes token usage.
- **Web chat UIs:** usually no token counts, so you'd estimate from text length.

Pricing in `panel.js` (`PRICE_FRESH`, `PRICE_CACHED`) is placeholder — swap in your model's real per-token rates. Course thresholds live in `STARTS` / `ENDS`.
