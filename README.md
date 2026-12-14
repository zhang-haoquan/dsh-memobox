# MemoBox

English | [中文](README.zh-CN.md)

[![test](https://github.com/zhang-haoquan/dsh-memobox/actions/workflows/test.yml/badge.svg)](https://github.com/zhang-haoquan/dsh-memobox/actions/workflows/test.yml)

**A personal memo box for [DeepSeek Harness](#requirements) (DSH).** The habit of
sending links, screenshots and half-formed thoughts to your own chat window —
except that here they land in a local store, get organized with tags, and can be
handed to an AI on your terms.

MemoBox is a plugin, not a separate app: it adds a first-class view in the left
sidebar, two slash commands in every composer, and a `memobox` tool the agent can
use. Everything is stored as plain files on your machine.

## Features

- **Capture from anywhere.** `/note <text | link>` in any composer, with images
  or files pasted alongside. Links are detected automatically, and `#words` in
  the body become tags. `/notes` shows the latest 15 entries.
- **A real view, not a settings page.** The MemoBox entry in the left sidebar
  browses, searches, filters, multi-selects, expands, edits (text / link / tags /
  attachments), deletes, and starts AI analysis.
- **Tags are the structure.** Inline `#tag` pills while typing, keyboard-navigable
  suggestions (`↑↓` / `Tab` / `Enter`), one stable color per tag persisted across
  sessions, and alias folding. A dedicated left tag sidebar (newest created first,
  auto-collapsing into a drawer on narrow panels) filters on left-click and excludes
  via hover button or right-click/Alt-click.
- **AI analysis with an explicit range.** Weekly review, find connections, idea
  card, tag cleanup, or your own instruction — every batch action first asks
  which public entries to send; private entries are always excluded. Results
  stream into a conversation tab in the right sidebar; conclusions can be
  annotated back onto entries.
- **Privacy is enforced in code, not in the prompt.** Private entries are masked
  by the Host half before the agent ever sees them (see [Privacy](#privacy-model)).
- **Plain files, zero lock-in.** `notes.json` plus an `images/` and `files/`
  folder; back it up with a file copy, grep it, sync it, or delete it.

## Requirements

| | |
|---|---|
| DSH | `>=0.2.2-rc.5 <=0.3.0-rc.1`, with the **Plugins** page (Desktop app or `dsh web`) |
| pnpm | on `PATH` — DSH uses it to install the plugin |
| Node.js | ≥ 20, only for running the regression test and dev scripts |

## Install

MemoBox is a bundle: installing it means telling DSH to load this package and
enable the `memobox` row.

### Option A — from the source folder (recommended)

1. Get the code and put it somewhere permanent (moving it later breaks the link):

   ```bash
   git clone https://github.com/zhang-haoquan/dsh-memobox.git
   ```

2. In DSH, open **Plugins** in the left sidebar → **Add plugin** → select the
   `dsh-memobox` folder. DSH records it as a `link:` dependency and enables the
   bundle.
3. Reload the page. A **MemoBox** entry appears in the left sidebar. (If you
   changed Host code rather than loading it fresh, restart DSH.)

You can also ask your DSH agent to install the bundle at an absolute path — it
uses the same Plugin Manager operation.

### Option B — from a packaged tarball

Download `dsh-memobox-4.3.0.tgz` from
[Releases](https://github.com/zhang-haoquan/dsh-memobox/releases) and point
**Add plugin** at it. Or build it yourself:

```bash
npm pack                 # → dsh-memobox-4.3.0.tgz
```

Installation needs no build step: the package ships `index.js`, `client.js`, the
patch, locales and the icon as-is.

### Zero configuration to start

After installation MemoBox works immediately. The store is created on first
write at `<DSH_HOME>/notes` (`~/.dsh/notes`, i.e.
`C:\Users\<you>\.dsh\notes` on Windows). The path is also shown in the view
header.

## Configure

Configuration lives on the plugin row in the profile patch
(`~/.dsh/profiles/<profile>/cordis.patch.yml`; the profile is usually `desktop`
or `web`):

```yaml
- insert:
    - id: memobox
      name: 'dsh-memobox'
      config:
        dataDir: 'D:\notes\memobox'   # optional
        fence: true                   # optional, default true
```

| Key | Default | Meaning |
|---|---|---|
| `dataDir` | `<DSH_HOME>/notes` | Where entries, attachments and `meta.json` live. |
| `fence` | `true` | Keep the tool-path fence that denies agent tool calls naming the store. Set `false` only while debugging by hand: it removes a real (if soft) privacy layer. |

Reload the plugin (or restart DSH) after changing Host-side configuration; UI-only
changes just need a page refresh.

## Use

### Commands

| Command | What it does |
|---|---|
| `/note <text or link>` | Capture an entry. Attach images/files by pasting them with the command. `#tag` in the body becomes a tag. |
| `/note ? <text>` | Same, but marks the entry **private** (leading `? `). Only the UI can un-private it. |
| `/notes` | Latest 15 entries, private rows shown as `🔒 (hidden)`. |

### The view

The capture card and the AI-analysis card are two tabs of one card, so a draft
survives switching to analysis and back. The lock pill next to **Private**
latches on (and persists): capturing a run of private entries does not require
toggling it every time.
Inside an expanded card, the body and the AI margin notes are **readable,
selectable text**: dragging or double-clicking never folds the card, so you can
copy a line and it stays put. Fold a card by clicking its info strip (the
id/time row) or pressing `Esc`.

### Agent tool

The agent can work with the store through one tool, `memobox`:

| Action | Purpose |
|---|---|
| `add` | Create an entry (`text`, `url`, `tags`, `paths`, `private`). |
| `update` | Edit an entry; never echoes a private body back. |
| `list` / `search` | Page through or search; private entries come back as masked rows. |
| `get` | Read one entry; refused for private entries. |
| `annotate` | Append an AI observation (shown as a margin note). |
| `delete` | Remove an entry. |
| `stats` | Totals, `tagCloud` (tag + count + last used + color), `untagged`. |

A useful prompt: *"List the last month of memobox entries, find themes and things
worth following up, then annotate the conclusions onto the matching entries."*
For recurring reviews, pair it with a DSH scheduled task.

## Privacy model

Private entries are filtered by **server-side code**, not by a prompt convention:

- `list` / `search` return masked rows; private bodies never participate in
  matching, and a filtered query never reveals a masked row.
- `get` refuses to return a private body; `update` returns only a confirmation
  object (id / flags / timestamps), never text or tags; `stats` exposes only a
  count.
- Tags of private entries are withheld too — repeated `#contract`-style tags are
  themselves a trace.
- Un-private is UI-only: `private: false` over the tool channel is ignored.
- A **path fence** — a monotonic `ctx.tools.guard()` — denies any tool call whose
  arguments name the store directory, so the agent cannot simply `cat
  notes.json`. It can be disabled per row with `fence: false`.
- **Private entries are never sent to AI (no opt-in bypass).** Batch analysis
  always asks for a range first (selected / current filter / last 7 days) and
  unconditionally excludes private entries; expanded private cards hide the
  "Ask AI" input completely. To analyze a private entry, explicitly unlock it
  to public in the UI first.

**Honest boundaries** (documented, not hidden):

- Private content is still stored **in plaintext** in the data directory until v5
  encryption lands ([plan](docs/memobox-v5-encryption.md), in Chinese). The fence
  stops casual reads, not a local process determined to read the files.
- The fence is a policy barrier, not a kernel boundary: a deliberately obfuscated
  shell string may still get through.
- Content you approve for analysis stays in that analysis session's log; the
  view's **Reset analysis session** clears it.

## Data

```
~/.dsh/notes/
├── notes.json      # entries: { id, createdAt, updatedAt?, text, url, tags,
│                   #   attachments, annotations, source, private? }
├── images/         # copies of pasted images
├── files/          # other attachments
└── meta.json       # analysis session id, UI prefs (e.g. prefs.privMode)
```

Writes are atomic. A corrupt `notes.json` is backed up as
`notes.json.broken-*` and the store restarts empty with a banner in the view.

Disabling or uninstalling the plugin never deletes your data. Back it up by
copying the folder.

## Development

```bash
node --check index.js && node --check client.js   # syntax (CSS is a template literal)
npm test                                          # = node selftest.mjs
npm run check:pack                                # assert the published file list
```

`selftest.mjs` drives the real Host module through a fake Cordis context in a
temporary directory: masking and un-private on both channels, the `update` echo
ban, fence deny/allow cases, inline `#tag` parsing, tag filtering, color
stability, and Host/Client regex parity. It must end with `FAILURES: 0`.

UI regression uses a fake host with fake data — it never touches your store:

```bash
npm i -D playwright && npx playwright install chromium
DSH_CHECKOUT=/path/to/dsh-checkout node dev/build-react.mjs   # React from the host
node dev/harness/fixture.mjs                                  # http://127.0.0.1:11098/
node dev/harness/tabs.mjs                                     # assertions + shots/
```

Set `MEMBOX_PLAYWRIGHT` / `MEMBOX_CHROME` to reuse an existing Playwright install
or browser binary. Screenshots land in `dev/harness/shots/` and are gitignored;
the two images in this README are copies from that harness.

Layout:

```
index.js            Host half: commands, tool, RPC, fence
client.js           Web half: the view (registered as a client module)
cordis.patch.yml    Loader patch that inserts the `memobox` row
locale/{en,zh}.json Plugin Manager title/description
selftest.mjs        Host regression suite (shipped, not used at runtime)
dev/                fake host + browser harness (not shipped)
docs/               design log and the v5 encryption plan (Chinese)
```

The design record, including every decision and its trade-off, is in
[docs/memobox-design-v2.md](docs/memobox-design-v2.md) (Chinese).

## License

[MIT](LICENSE)
