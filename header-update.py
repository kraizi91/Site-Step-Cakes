#!/usr/bin/env python3
"""Update the shared public Step Cakes header; run --check before --apply."""
import argparse
import os
import re
import shutil
import stat
import subprocess
import tempfile
from pathlib import Path

HEADER = "<header class=\"sc-header\">\n  <div class=\"sc-header-inner\">\n    <a class=\"sc-brand\" href=\"/\" aria-label=\"Step Cakes — главная\">\n      <span class=\"sc-brand-mark\" aria-hidden=\"true\">s.</span>\n      <span class=\"sc-brand-name\">step cakes<small>кондитерская с душой</small></span>\n    </a>\n    <nav class=\"sc-header-nav\" id=\"sc-navigation\" aria-label=\"Основная навигация\">\n      <a href=\"/#catalog\">Каталог</a>\n      <a href=\"/#seasonal\">Праздники</a>\n      <a class=\"sc-set-link\" href=\"/свой-набор\">Свой набор</a>\n      <a href=\"/#about\">О нас</a>\n      <a href=\"/#order\">Как заказать</a>\n      <a class=\"sc-mobile-contact\" href=\"https://vk.ru/step.cakes.nekrasovka\" target=\"_blank\" rel=\"noopener noreferrer\">Написать во ВКонтакте <span aria-hidden=\"true\">↗</span></a>\n    </nav>\n    <div class=\"sc-header-actions\">\n      <a class=\"sc-cart\" href=\"/корзина\" aria-label=\"Корзина\">\n        <span class=\"sc-bag-icon\" aria-hidden=\"true\"></span><span>Корзина</span><span class=\"sc-cart-count\" aria-hidden=\"true\" hidden></span>\n      </a>\n      <a class=\"sc-contact\" href=\"https://vk.ru/step.cakes.nekrasovka\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Написать во ВКонтакте\" title=\"Написать во ВКонтакте\">\n        <svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3.2 7.1c.2 5.9 3.1 9.5 8.1 9.5h.3v-3.4c1.8.2 3.2 1.6 3.8 3.4h3.1c-.3-2.1-1.9-3.8-3.6-4.5 1.5-.8 2.8-2.4 3.2-5h-2.9c-.5 2-1.8 3.7-3.6 3.9V7.1H8.7v6.8c-1.8-.5-3.2-2.5-3.3-6.8H3.2z\"/></svg>\n        <span class=\"sc-contact-label\">Написать</span>\n      </a>\n      <button class=\"sc-menu-toggle\" type=\"button\" aria-label=\"Открыть меню\" aria-controls=\"sc-navigation\" aria-expanded=\"false\"><span aria-hidden=\"true\"></span></button>\n    </div>\n  </div>\n</header>"
CSS = "/* Step Cakes | consistent customer navigation */\nhtml { scroll-padding-top: 98px; }\nbody .sc-header, .sc-header * { box-sizing: border-box; }\nbody .sc-header {\n  position: sticky; top: 0; z-index: 60;\n  display: block; width: 100%; height: auto; min-height: 80px; margin: 0; padding: 0;\n  color: #302824; background: rgba(250,247,243,.98);\n  border-bottom: 1px solid #e9ded7;\n  box-shadow: 0 3px 16px rgba(60,35,29,.035);\n  backdrop-filter: blur(12px);\n  font: 600 15px/1.35 Manrope, Arial, sans-serif;\n}\n.sc-header .sc-header-inner {\n  position: relative; display: flex; align-items: center; justify-content: space-between;\n  gap: clamp(16px, 2vw, 28px); width: 100%; min-height: 80px;\n  max-width: 1480px; margin: 0 auto; padding: 0 clamp(20px,3.8vw,60px);\n}\n.sc-header a { text-decoration: none; color: inherit; }\n.sc-header .sc-brand {\n  display: flex; align-items: center; flex: 0 0 auto; gap: 11px; color: #302824;\n  padding: 8px 0; line-height: 1.15; white-space: nowrap;\n}\n.sc-header .sc-brand-mark { color: #a15d6d; font: italic 500 39px/1 'Playfair Display',Georgia,serif; }\n.sc-header .sc-brand-name { font: 800 21px/1.15 Manrope,Arial,sans-serif; letter-spacing: -.45px; }\n.sc-header .sc-brand-name small {\n  display: block; margin-top: 5px; color: #806e65;\n  font: 600 10px/1.2 Manrope,Arial,sans-serif; letter-spacing: .7px; text-transform: uppercase;\n}\n.sc-header .sc-header-nav {\n  display: flex; flex: 1 1 auto; min-width: 0; align-items: center; justify-content: center;\n  position: static; width: auto; padding: 0; margin: 0; gap: clamp(4px, .9vw, 14px);\n  background: transparent; border: 0; box-shadow: none;\n}\n.sc-header .sc-header-nav a {\n  display: inline-flex; align-items: center; justify-content: center;\n  min-height: 44px; padding: 10px 9px; border: 0; border-radius: 8px;\n  color: #594b45; font: 700 15px/1.35 Manrope,Arial,sans-serif;\n  text-decoration: none; white-space: nowrap; letter-spacing: 0;\n  transition: color .15s, background .15s;\n}\n.sc-header .sc-header-nav a:hover, .sc-header .sc-header-nav a[aria-current] { color: #894658; background: #f5e8e7; }\n.sc-header .sc-header-nav .sc-set-link { background: #f1dfe1; color: #78434e; padding-inline: 13px; }\n.sc-header .sc-header-nav .sc-set-link:hover, .sc-header .sc-header-nav .sc-set-link[aria-current] { background: #eacdd2; color: #6e3546; }\n.sc-header .sc-header-nav .sc-mobile-contact { display: none; }\n.sc-header .sc-header-actions { display:flex; align-items:center; gap:10px; flex:0 0 auto; }\n.sc-header .sc-cart {\n  display: inline-flex; align-items: center; justify-content: center; gap: 8px;\n  min-height: 46px; padding: 10px 14px; color: #604b43; white-space: nowrap;\n  border: 1px solid #d6c4ba; border-radius: 10px; background: #fffaf7;\n  font: 800 14px/1.35 Manrope,Arial,sans-serif;\n  transition: background .15s, border-color .15s;\n}\n.sc-header .sc-cart:hover, .sc-header .sc-cart[aria-current] { background: #f1dfe1; border-color: #b77f8b; color: #78434e; }\n.sc-header .sc-bag-icon {\n  display: block; position: relative; width: 15px; height: 14px; margin-top: 3px;\n  border: 1.6px solid currentColor; border-radius: 2.5px; flex: 0 0 15px;\n}\n.sc-header .sc-bag-icon::before {\n  content: \"\"; position: absolute; left: 3.2px; top: -6px; width: 5px; height: 7px;\n  border: 1.5px solid currentColor; border-bottom: 0; border-radius: 6px 6px 0 0;\n}\n.sc-header .sc-cart-count {\n  display: inline-flex; align-items: center; justify-content:center;\n  min-width: 21px; height: 21px; padding: 0 5px; border-radius: 12px;\n  background: #995765; color: #fff; font-size: 11px; font-weight: 800;\n}\n.sc-header .sc-cart-count[hidden] { display: none !important; }\n.sc-header .sc-contact {\n  display: inline-flex; align-items: center; justify-content: center; gap: 7px;\n  min-height: 46px; padding: 10px 14px; border: 1px solid #985766; border-radius: 10px;\n  background: #985766; color: #fff; font: 800 14px/1.35 Manrope,Arial,sans-serif; white-space: nowrap;\n  transition: background .15s, border-color .15s;\n}\n.sc-header .sc-contact:hover { background: #814555; border-color: #814555; }\n.sc-header .sc-contact svg { display: block; width: 23px; height: 23px; fill: currentColor; flex: 0 0 23px; }\n.sc-header .sc-menu-toggle {\n  display: none; width: 44px; height: 44px; flex: 0 0 44px;\n  padding: 0; border: 1px solid #d6c4ba; border-radius: 10px;\n  background: #fffaf7; color: #604b43; cursor: pointer;\n}\n.sc-header .sc-menu-toggle span {\n  display: block; position: relative; width: 19px; height: 2px; border-radius: 2px; background: currentColor;\n}\n.sc-header .sc-menu-toggle span::before, .sc-header .sc-menu-toggle span::after {\n  content: \"\"; position: absolute; left: 0; width: 19px; height: 2px;\n  background: currentColor; border-radius: 2px; transition: transform .15s;\n}\n.sc-header .sc-menu-toggle span::before { top: -6px; }\n.sc-header .sc-menu-toggle span::after { top: 6px; }\n.sc-header.sc-menu-open .sc-menu-toggle span { background: transparent; }\n.sc-header.sc-menu-open .sc-menu-toggle span::before { transform: translateY(6px) rotate(45deg); }\n.sc-header.sc-menu-open .sc-menu-toggle span::after { transform: translateY(-6px) rotate(-45deg); }\n.sc-header a:focus-visible, .sc-header button:focus-visible {\n  outline: 2px solid #995765; outline-offset: 3px;\n}\n@media(max-width: 1240px) {\n  .sc-header .sc-contact-label { display:none; }\n  .sc-header .sc-contact { width:46px; padding:0; }\n  .sc-header .sc-header-inner { gap:16px; padding-inline: clamp(16px, 2.5vw, 30px); }\n  .sc-header .sc-header-nav { gap:3px; }\n  .sc-header .sc-header-nav a { font-size:14px; padding-inline:8px; }\n}\n@media(max-width: 1080px) {\n  body .sc-header { min-height:72px; }\n  html { scroll-padding-top:88px; }\n  .sc-header .sc-header-inner { flex-wrap:wrap; min-height:72px; padding: 8px 20px; gap:0 12px; }\n  .sc-header .sc-header-actions { margin-left:auto; }\n  /* If JS fails, links remain visible in a wrapped second row. */\n  .sc-header .sc-header-nav {\n    order:3; flex:1 0 100%; flex-direction:row; flex-wrap:wrap; justify-content:flex-start; padding-top:6px;\n  }\n  .sc-header.sc-ready .sc-menu-toggle { display:grid; place-items:center; }\n  .sc-header.sc-ready .sc-header-nav {\n    display:none; position:absolute; inset:100% 0 auto; flex-direction:column;\n    align-items:stretch; gap:5px; width:100%; padding:14px 20px 20px;\n    background:#faf7f3; border-top:1px solid #eee3dc; border-bottom:1px solid #e5d7cf;\n    box-shadow:0 15px 28px rgba(60,35,29,.10); max-height:calc(100vh - 75px); overflow:auto;\n  }\n  .sc-header.sc-ready.sc-menu-open .sc-header-nav { display:flex; }\n  .sc-header .sc-header-nav a {\n    justify-content:flex-start; width:100%; min-height:46px; padding:12px 14px; font-size:16px;\n  }\n  .sc-header .sc-header-nav .sc-mobile-contact { display:flex; gap:10px; color:#894658; }\n}\n@media(max-width: 540px) {\n  body .sc-header { min-height:68px; }\n  html { scroll-padding-top:84px; }\n  .sc-header .sc-header-inner { min-height:68px; padding: 8px 12px; gap:0 8px; }\n  .sc-header .sc-brand { gap:7px; }\n  .sc-header .sc-brand-mark { font-size:32px; }\n  .sc-header .sc-brand-name { font-size:17px; }\n  .sc-header .sc-brand-name small { font-size:8px; letter-spacing:.3px; margin-top:3px; }\n  .sc-header .sc-header-actions { gap:7px; }\n  .sc-header .sc-contact { display:none; }\n  .sc-header .sc-cart { font-size:13px; min-height:44px; gap:5px; padding:8px 9px; }\n  .sc-header .sc-cart-count { height:18px; min-width:18px; font-size:10px; padding:0 4px; }\n  .sc-header.sc-ready .sc-header-nav { padding:10px 12px 16px; }\n}\n@media(max-width: 365px) {\n  .sc-header .sc-brand-mark { font-size:29px; }\n  .sc-header .sc-brand-name { font-size:16px; }\n  .sc-header .sc-brand-name small { display:none; }\n  .sc-header .sc-header-inner { padding-inline:10px; }\n  .sc-header .sc-cart { padding-inline:7px; }\n}\n@media(prefers-reduced-motion: reduce) { .sc-header * { transition:none !important; } }\n\n/* Avoid overflow-created scroll containers that prevent sticky navigation. */\n@supports (overflow: clip) {\n  html, body, body.config-page { overflow-x: clip; overflow-y: visible; }\n}\n"
JS = "(() => {\n  'use strict';\n  const header = document.querySelector('.sc-header');\n  if (!header) return;\n  const menu = header.querySelector('.sc-menu-toggle');\n  const nav = header.querySelector('.sc-header-nav');\n  const cart = header.querySelector('.sc-cart');\n  const count = header.querySelector('.sc-cart-count');\n  const mobile = window.matchMedia('(max-width: 1080px)');\n  header.classList.add('sc-ready');\n\n  function setMenu(open, focus = false) {\n    header.classList.toggle('sc-menu-open', open);\n    menu.setAttribute('aria-expanded', String(open));\n    menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');\n    if (focus) menu.focus();\n  }\n  menu.addEventListener('click', () => setMenu(!header.classList.contains('sc-menu-open')));\n  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });\n  document.addEventListener('click', e => { if (!header.contains(e.target)) setMenu(false); });\n  document.addEventListener('keydown', e => {\n    if (e.key === 'Escape' && header.classList.contains('sc-menu-open')) setMenu(false, true);\n  });\n  if (mobile.addEventListener) mobile.addEventListener('change', () => setMenu(false));\n  else mobile.addListener(() => setMenu(false));\n\n  function pathName(u) { try { return decodeURIComponent(u.pathname).replace(/\\/$/, '') || '/'; } catch (_) { return u.pathname; } }\n  function markCurrent() {\n    const here = new URL(location.href);\n    header.querySelectorAll('.sc-header-nav a, .sc-cart').forEach(link => {\n      const url = new URL(link.href);\n      if (url.origin === here.origin && pathName(url) === pathName(here) &&\n          (!url.hash || url.hash === here.hash)) link.setAttribute('aria-current', url.hash ? 'location' : 'page');\n      else link.removeAttribute('aria-current');\n    });\n  }\n  function refreshCart() {\n    let number = 0;\n    try {\n      const items = JSON.parse(localStorage.getItem('stepcakes_cart') || '[]');\n      if (Array.isArray(items)) number = items.length;\n    } catch (_) {}\n    count.textContent = number > 99 ? '99+' : String(number);\n    count.hidden = number === 0;\n    cart.setAttribute('aria-label', number ? 'Корзина, позиций: ' + number : 'Корзина');\n  }\n  markCurrent();\n  refreshCart();\n  window.addEventListener('hashchange', markCurrent);\n  window.addEventListener('storage', e => { if (!e.key || e.key === 'stepcakes_cart') refreshCart(); });\n  window.addEventListener('pageshow', refreshCart);\n  // These controls already update the existing order/cart UI. Observe the\n  // changes rather than patching the order code or intercepting its requests.\n  ['form-status', 'set-status', 'cart-items', 'cart-status'].forEach(id => {\n    const target = document.getElementById(id);\n    if (target) new MutationObserver(refreshCart).observe(target, {childList:true, subtree:true, characterData:true});\n  });\n  // Wait for the homepage loader to finish before aligning inbound anchors.\n  // A campaign may be temporarily hidden while its API response is loading.\n  const seasonal = document.querySelector('.seasonal-feature');\n  if (seasonal) {\n    const loader = document.getElementById('site-preloader');\n    let ready = !loader || loader.classList.contains('is-hidden');\n    const anchors = new Set(['#catalog','#seasonal','#about','#order','#set-promo']);\n    function alignAnchor() {\n      const hash = location.hash;\n      if (!anchors.has(hash)) return;\n      if (hash === '#seasonal' && (seasonal.hidden || getComputedStyle(seasonal).display === 'none')) {\n        location.replace('#catalog');\n        return;\n      }\n      const target = document.getElementById(hash.slice(1));\n      if (target) target.scrollIntoView({block:'start', behavior:'auto'});\n    }\n    function finish() {\n      ready = true;\n      requestAnimationFrame(() => requestAnimationFrame(alignAnchor));\n    }\n    if (ready) window.addEventListener('load', finish, {once:true});\n    else {\n      const observer = new MutationObserver(() => {\n        if (loader.classList.contains('is-hidden')) {\n          observer.disconnect();\n          finish();\n        }\n      });\n      observer.observe(loader, {attributes:true, attributeFilter:['class']});\n    }\n    window.addEventListener('hashchange', () => {\n      if (ready && location.hash === '#seasonal' &&\n          (seasonal.hidden || getComputedStyle(seasonal).display === 'none')) {\n        location.replace('#catalog');\n      }\n    });\n  }\n})();"
PREVIEW = "<!doctype html><html lang=\"ru\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex,nofollow\"><title>Temporary responsive header check</title><style>body{font:14px Arial,sans-serif;margin:12px;background:#eee9e5}main{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap}label{display:block;margin-bottom:6px}iframe{display:block;background:#fff;border:1px solid #c4b9b1;border-radius:6px;height:780px}</style></head><body><main><div><label>320 px · Home</label><iframe id=\"mobile320\" title=\"320 px\" width=\"320\" src=\"/\"></iframe></div><div><label>390 px · Cart</label><iframe id=\"mobile390\" title=\"390 px\" width=\"390\" src=\"/корзина\"></iframe></div><div><label>480 px · Set builder</label><iframe id=\"mobile480\" title=\"480 px\" width=\"480\" src=\"/свой-набор\"></iframe></div></main></body></html>"
PAGES = ('index.html', 'configurator.html', 'set-builder.html', 'cart.html', 'privacy.html')
LINK = '<link rel="stylesheet" href="/shared-header.css?v=2">'
SCRIPT = '<script defer src="/shared-header.js?v=2"></script>'
HEADER_RE = re.compile(r'<header\b[^>]*>.*?</header\s*>', re.I | re.S)
SEASONAL_RE = re.compile(r'<section\b[^>]*\bclass=["\'][^"\']*\bseasonal-feature\b[^"\']*["\'][^>]*>', re.I)

def page_transform(page, text):
    headers = list(HEADER_RE.finditer(text))
    if len(headers) != 1:
        raise ValueError(f'{page}: expected exactly one existing header, found {len(headers)}')
    if text.lower().count('</head>') != 1:
        raise ValueError(f'{page}: invalid head anchor')
    if page == 'privacy.html':
        text = HEADER_RE.sub('', text, count=1)
        text, n = re.subn(r'<body\b[^>]*>', lambda m: m.group() + HEADER, text, count=1, flags=re.I)
        if n != 1:
            raise ValueError('privacy: no body tag')
    else:
        text = HEADER_RE.sub(lambda m: HEADER, text, count=1)
    if page == 'index.html':
        m = SEASONAL_RE.search(text)
        if not m:
            raise ValueError('index: seasonal section not found')
        tag = m.group()
        if not re.search(r'\bid\s*=\s*["\']seasonal["\']', tag):
            if re.search(r'\bid\s*=', tag):
                raise ValueError('index: seasonal section already has a different id')
            new = tag[:-1] + ' id="seasonal">'
            text = text[:m.start()] + new + text[m.end():]
        for anchor in ('catalog', 'about', 'order', 'seasonal'):
            if not re.search(r'\bid\s*=\s*["\']' + anchor + r'["\']', text):
                raise ValueError(f'index: missing navigation anchor {anchor}')
    text = text.replace('<link rel="stylesheet" href="/shared-header.css?v=1">', LINK)
    text = text.replace('<script defer src="/shared-header.js?v=1"></script>', SCRIPT)
    if LINK not in text:
        text = re.sub(r'</head>', lambda m: LINK + '\n' + SCRIPT + '\n' + m.group(), text, count=1, flags=re.I)
    elif SCRIPT not in text:
        raise ValueError(f'{page}: incomplete header assets')
    if text.count('class="sc-header"') != 1 or text.count(LINK) != 1 or text.count(SCRIPT) != 1:
        raise ValueError(f'{page}: header/link/script validation failed')
    return text

def atomic_write(path, content):
    mode = stat.S_IMODE(path.stat().st_mode) if path.exists() else 0o644
    fd, tmp = tempfile.mkstemp(prefix='.' + path.name + '.', dir=path.parent)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as fp:
            fp.write(content)
        os.chmod(tmp, mode)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)

def main():
    p = argparse.ArgumentParser()
    p.add_argument('directory', type=Path)
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--apply', action='store_true')
    p.add_argument('--backup', type=Path)
    p.add_argument('--preview', action='store_true')
    a = p.parse_args()
    root = a.directory.resolve()
    changes = {root / name: page_transform(name, (root / name).read_text(encoding='utf-8')) for name in PAGES}
    changes[root / 'shared-header.css'] = CSS
    changes[root / 'shared-header.js'] = JS
    if a.preview:
        preview = root / 'header-check-20261223.html'
        if preview.exists():
            raise ValueError('temporary preview file already exists')
        changes[preview] = PREVIEW
    with tempfile.TemporaryDirectory() as d:
        f = Path(d) / 'shared-header.js'
        f.write_text(JS, encoding='utf-8')
        subprocess.run(['node', '--check', str(f)], check=True)
    print('PRECHECK OK:', *[p.name for p in changes], sep='\n')
    # Test idempotency for all public pages, without touching the live directory.
    for name in PAGES:
        result = changes[root / name]
        if page_transform(name, result) != result:
            raise ValueError(f'{name}: idempotency failure')
    if a.check:
        print('CHECK ONLY. No website files changed.')
        return
    if not a.backup:
        raise ValueError('--backup is required with --apply')
    backup = a.backup.resolve()
    if backup == root or root in backup.parents:
        raise ValueError('backup must be outside web root')
    backup.mkdir(parents=True, exist_ok=False)
    existing = {}
    for path in changes:
        existing[path] = path.exists()
        if path.exists():
            shutil.copy2(path, backup / path.name)
    written = []
    try:
        # Publish resources first so a page never references missing assets.
        for path in sorted(changes, key=lambda f: f.suffix == '.html'):
            atomic_write(path, changes[path])
            written.append(path)
        for path, content in changes.items():
            if path.read_text(encoding='utf-8') != content:
                raise RuntimeError(f'write verification failed: {path.name}')
    except Exception:
        for path in reversed(written):
            if existing[path]:
                shutil.copy2(backup / path.name, path)
            else:
                path.unlink(missing_ok=True)
        raise
    print('SUCCESS: shared header installed. Backup:', backup)

if __name__ == '__main__':
    main()
