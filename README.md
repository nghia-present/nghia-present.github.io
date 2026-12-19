# Personal AI Productivity Ecosystem

A 14-slide HTML presentation about a personal AI system built on Obsidian and Orchestrator.

**Open it:** https://nghiachimngua.github.io/ai-productivity-ecosystem/

The password page is a simple curtain, not security. This repository and the page source are public.

## Controls

| Action | Keys and gestures |
|---|---|
| Next | Right, Down, Space, Page Down, swipe left |
| Back | Left, Up, Page Up, Shift + Space, swipe right |
| First, last | Home, End |
| Full screen | F |

A refresh keeps the current slide. The page also works offline: open `site/index.html` in a browser.

## Edit

Everything is in `site/index.html`: text, styles, script, QR codes and the font. Push to `main` and GitHub Actions publishes it.

## Test

```bash
pip install playwright opencv-python-headless && playwright install
PASSWORD=... python3 tests/check.py          # the local file
PASSWORD=... python3 tests/check.py https://nghiachimngua.github.io/ai-productivity-ecosystem/
```

## Font

Geist, under the [SIL Open Font License 1.1](site/OFL-Geist.txt).
