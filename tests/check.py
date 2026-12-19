"""Browser checks for the deck.

  pip install playwright opencv-python-headless && playwright install
  PASSWORD=... python3 tests/check.py [url] [group ...]

Groups: gate nav touch layout qr engines. Default: all, against site/index.html.
"""
import os, pathlib, sys
from playwright.sync_api import sync_playwright

args = sys.argv[1:]
URL = args.pop(0) if args and "://" in args[0] else (pathlib.Path(__file__).parent.parent / "site/index.html").resolve().as_uri()
PW = os.environ["PASSWORD"]
LINKS = [
    "https://github.com/OrchestratorInc/agent-orchestrator",
    "https://striped-thief-c4a.notion.site/The-Claude-Obsidian-Second-Brain-3ba73bd1b02b81e18b22f077fcc81830",
    "https://github.com/NghiaChimNgua/deepseek-delegate",
    "https://obsidian.md/download", "https://tailscale.com/download", "https://claude.ai/", "https://www.deepseek.com/",
]
N, bad, total = 14, [], 0

def ok(name, cond, info=""):
    global total
    total += 1
    if not cond:
        bad.append(name); print("FAIL", name, info)

def page(browser, w=1920, h=1080, unlock=True, **kw):
    p = browser.new_context(viewport={"width": w, "height": h}, **kw).new_page()
    p.problems = []
    p.on("pageerror", lambda e: p.problems.append(str(e)))
    p.on("console", lambda m: m.type == "error" and p.problems.append(m.text))
    p.on("request", lambda r: None if r.url.startswith((URL.split("#")[0], "data:")) else p.problems.append("outside request " + r.url))
    p.goto(URL)
    if unlock:
        p.fill("#pw", PW); p.press("#pw", "Enter")
    return p

at = lambda p: p.evaluate("now + 1")
count = lambda p: p.inner_text("#count")

def gate(b):
    p = page(b, unlock=False)
    ok("locked at start", p.evaluate("document.body.classList.contains('locked')") and not p.is_visible("#s1 h1") and p.is_visible("#pw"))
    ok("password field has focus", p.evaluate("document.activeElement.id") == "pw")
    p.keyboard.press("ArrowRight"); ok("arrow does nothing while locked", at(p) == 0)
    for wrong in ("", PW[:-1], PW + "7", "mật khẩu", PW[::-1]):
        p.fill("#pw", wrong); p.press("#pw", "Enter")
        ok(f"wrong password {wrong!r} refused", p.evaluate("locked()") and "Wrong password" in p.inner_text("#err"))
    p.fill("#pw", PW); p.click("#gate button"); p.wait_for_timeout(900)
    ok("right password opens deck", p.is_visible("#s1 h1") and not p.is_visible("#pw"))
    p.keyboard.press("End"); p.reload(); p.wait_for_timeout(300)
    ok("reload keeps slide and stays open", at(p) == N and not p.evaluate("locked()"))
    ok("new visitor must enter password", page(b, unlock=False).evaluate("locked()"))
    ok("gate: no errors, no outside requests", not p.problems, p.problems)

def nav(b):
    p = page(b, 1280, 720)
    for key, want in [("ArrowRight", 2), ("ArrowDown", 3), ("Space", 4), ("PageDown", 5), ("ArrowLeft", 4), ("ArrowUp", 3), ("PageUp", 2), ("Shift+Space", 1), ("ArrowLeft", 1), ("End", N), ("ArrowRight", N), ("Home", 1)]:
        p.keyboard.press(key); ok(f"key {key} goes to {want}", at(p) == want, at(p))
    for n in range(2, N + 1):
        p.click("#next"); p.wait_for_timeout(60)
        ok(f"next button {n}", at(p) == n and count(p) == f"{n} / {N}" and p.evaluate("document.querySelectorAll('.slide.on').length") == 1)
    ok("next disabled at end", p.is_disabled("#next"))
    p.click("#prev"); ok("previous button", at(p) == N - 1)
    p.keyboard.press("Space"); ok("space on a focused button presses that button only", at(p) == N - 2, at(p))
    p.click("#dots button:nth-child(9)"); ok("dot jumps", at(p) == 9 and p.evaluate("document.querySelectorAll('#dots [aria-current]').length") == 1)
    p.wait_for_timeout(1400); first = p.inner_text(".deckf .top .tab"); ok("environments start with School", first == "School"); p.wait_for_timeout(2900)
    ok("environments switch by themselves", p.inner_text(".deckf .top .tab") != first)
    p.click(".deckf .folder:nth-child(4) .tab"); p.wait_for_timeout(3000); ok("click picks an environment and stops the tour", p.inner_text(".deckf .top .tab") == "Personal")
    p.keyboard.press("f"); p.wait_for_timeout(300); ok("F opens full screen", p.evaluate("!!document.fullscreenElement"))
    p.click("#full"); p.wait_for_timeout(300); ok("button closes full screen", not p.evaluate("!!document.fullscreenElement"))
    for _ in range(40): p.keyboard.press("ArrowRight")
    for _ in range(5): p.keyboard.press("ArrowLeft")
    p.wait_for_timeout(900); ok("fast presses settle on one slide", at(p) == N - 5 and p.evaluate("[...document.querySelectorAll('.slide')].filter(s=>getComputedStyle(s).visibility=='visible').length") == 1)
    ok("nav: no errors, no outside requests", not p.problems, p.problems)

def touch(b):
    p = page(b, 390, 844, has_touch=True, is_mobile=True); c = p.context.new_cdp_session(p)
    def swipe(x0, y0, x1, y1):
        c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0}]})
        for k in (1, 2, 3): c.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * k / 3, "y": y0 + (y1 - y0) * k / 3}]})
        c.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); p.wait_for_timeout(120)
    p.wait_for_timeout(600)
    swipe(320, 400, 80, 410); ok("swipe left goes on", at(p) == 2, at(p))
    swipe(80, 400, 320, 410); ok("swipe right goes back", at(p) == 1, at(p))
    swipe(200, 600, 190, 200); ok("vertical swipe stays", at(p) == 1, at(p))
    p.tap("#next"); ok("tap next", at(p) == 2)
    size = p.evaluate("(()=>{const r=document.querySelector('#next').getBoundingClientRect();return Math.min(r.width,r.height)})()"); ok("touch target at least 44 px", size >= 44, size)
    r = page(b, 1280, 720, reduced_motion="reduce"); r.keyboard.press("ArrowRight"); r.wait_for_timeout(150)
    ok("reduced motion shows everything at once", r.evaluate("[...document.querySelectorAll('.on .in')].every(e=>getComputedStyle(e).opacity=='1')"))

LAYOUT = """() => {
  const s = document.querySelector('.slide.on'), W = innerWidth, H = innerHeight, port = H >= W, out = [], bar = document.querySelector('#dots').getBoundingClientRect();
  const seen = e => { for (let x = e; x && x !== s; x = x.parentElement) if (getComputedStyle(x).opacity < .05 || getComputedStyle(x).display === 'none') return false; return true; };
  const texts = [];
  const walk = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const t = walk.currentNode, e = t.parentElement; if (!t.data.trim() || !seen(e)) continue;
    const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(); if (!b.width) continue;
    texts.push([t.data.trim(), b, parseFloat(getComputedStyle(e).fontSize), e]); }
  for (const [t, b] of texts) if (b.left < -1 || b.right > W + 1 || (!port && (b.top < 0 || b.bottom > bar.top + 2))) out.push('outside: ' + t);
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i][1], b = texts[j][1];
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > a.height * .25) out.push('overlap: ' + texts[i][0] + ' / ' + texts[j][0]); }
  for (const e of s.querySelectorAll('.card,.folder,.model,.node,.chat,.chart,.outs>div,.agent')) if (seen(e) && !e.closest('.deckf') && !e.matches('.sheet') && (e.scrollWidth > e.clientWidth + 2 || (e.scrollHeight > e.clientHeight + 2 && !e.matches('.model,.folder')))) out.push('cut off: ' + e.className + ' ' + e.textContent.trim().slice(0, 30));
  if (s.scrollWidth > s.clientWidth + 1) out.push('scrolls sideways');
  if (port) { s.scrollTop = 1e5; const last = Math.max(...texts.map(x => { const r = document.createRange(); r.selectNodeContents(x[3]); return r.getBoundingClientRect().bottom; })); if (last > bar.top + 2) out.push('end hidden behind the bar'); s.scrollTop = 0; }
  return { out, min: Math.min(...texts.map(t => t[2])) };
}"""
SIZES = [(1920, 1080), (1440, 900), (1280, 720), (1024, 768), (3440, 1440), (844, 390), (390, 844), (375, 667), (360, 740), (820, 1180)]

def layout(b, sizes=SIZES):
    for w, h in sizes:
        p = page(b, w, h, reduced_motion="reduce")
        for n in range(1, N + 1):
            p.evaluate(f"go({n - 1})"); p.wait_for_timeout(90); r = p.evaluate(LAYOUT)
            ok(f"layout {w}x{h} slide {n}", not r["out"], r["out"])
            if (w, h) == (1920, 1080): ok(f"text at least 26 px on slide {n}", r["min"] >= 26, r["min"])
            if h > w: ok(f"text at least 11 px on phone slide {n} {w}x{h}", r["min"] >= 11, r["min"])
        p.context.close()

def qr(b):
    import cv2, numpy
    for w, h in [(1920, 1080), (1024, 768), (390, 844)]:
        p = page(b, w, h, reduced_motion="reduce", device_scale_factor=1 if w > 400 else 3); got = []
        for n in (13, 14):
            p.evaluate(f"go({n - 1})"); p.wait_for_timeout(200)
            for a in p.query_selector_all(".slide.on .qr"):
                a.scroll_into_view_if_needed()
                img = cv2.imdecode(numpy.frombuffer(a.query_selector("svg").screenshot(), numpy.uint8), 1)
                text = cv2.QRCodeDetector().detectAndDecode(img)[0]; got.append(text)
                ok(f"QR at {w}px matches its link {a.get_attribute('href')[:40]}", text == a.get_attribute("href"), text)
                ok("link opens in a new tab", a.get_attribute("target") == "_blank")
        ok(f"seven links, exact addresses at {w}px", got == LINKS, got)

def engines(pw):
    for name in ("webkit", "firefox"):
        try: b = getattr(pw, name).launch(); b.new_page().close()
        except Exception as e: print("SKIPPED", name, "does not start here:", str(e).splitlines()[0]); continue
        p = page(b, 1440, 900); p.wait_for_timeout(700)
        for n in range(1, N + 1): ok(f"{name} slide {n}", at(p) == n); p.keyboard.press("ArrowRight")
        ok(f"{name}: no errors", not p.problems, p.problems); layout(b, [(1440, 900), (390, 844)]); b.close(); print(name, "checked")

with sync_playwright() as pw:
    groups = args or ["gate", "nav", "touch", "layout", "qr", "engines"]
    b = pw.chromium.launch()
    for g in groups: engines(pw) if g == "engines" else globals()[g](b)
    b.close()
print(f"{' '.join(groups)}: {total - len(bad)} of {total} passed")
sys.exit(bool(bad))
