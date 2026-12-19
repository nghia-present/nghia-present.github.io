# Personal AI Productivity Ecosystem

An 18-slide HTML presentation about a personal AI productivity system built on Obsidian and Orchestrator, organized in three parts: Obsidian System, DeepSeek Delegate, and Workflow.

**Open it:** https://nghiachimngua.github.io/ai-productivity-ecosystem/

The password page is a simple curtain, not security. This repository and the page source are public.

## Controls

| Action | Keys and gestures |
|---|---|
| Next | Right, Down, Space, Page Down, swipe left |
| Back | Left, Up, Page Up, Shift + Space, swipe right |
| First, last | Home, End |
| Full screen | F |
| Interactive note map (Slide 5) | Drag the centre or any note with mouse or touch |

A refresh keeps the current slide. The page also works offline: open `site/index.html` in a browser.

## Edit

Everything is in `site/index.html`: text, styles, script, photography, product screenshots, interactive vault graph, QR codes, and the Geist font. Push to `main` and GitHub Actions publishes it.

## Test

```bash
pip install playwright opencv-python-headless && playwright install
PASSWORD=... python3 tests/check.py          # the local file
PASSWORD=... python3 tests/check.py https://nghiachimngua.github.io/ai-productivity-ecosystem/
```

## Credits & Licenses

- **Font:** Geist, under the [SIL Open Font License 1.1](site/OFL-Geist.txt).
- **Part 1 divider (Obsidian):** [Obsidian 9.jpg](https://commons.wikimedia.org/wiki/File:Obsidian_9.jpg) by James St. John, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- **Part 2 divider (DeepSeek Delegate):** [Humpback Whale-Megaptera novaeangliae](https://commons.wikimedia.org/wiki/File:Humpback_Whale-Megaptera_novaeangliae_(16634003419).jpg) by Sylke Rohrlach, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- **Part 3 divider (Workflow):** [Aerial shot of braided river channel](https://commons.wikimedia.org/wiki/File:Aerial_shot_of_braided_river_channel_(dde9849d-1dd8-b71c-07aa-06181427b213).jpg), National Park Service, Public Domain.
