#!/usr/bin/env python3
# Собирает site/ из текстов src/*.ru.html и src/*.en.html. Запуск: python3 src/build.py 2026-12-23
import html, pathlib, re, sys
from urllib.parse import quote
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = 'https://sivyankof.github.io/fog-city-site/'
MAIL = 'fogcity.game@icloud.com'
DATE = sys.argv[1]
y, m, d = map(int, DATE.split('-'))
RU = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split()
EN = 'January February March April May June July August September October November December'.split()
date = {'ru': f'{d} {RU[m-1]} {y}', 'en': f'{EN[m-1]} {d}, {y}'}

def mailto(subject, body): return html.escape(f'mailto:{MAIL}?subject={quote(subject)}&body={quote(body)}')
VARS = {
    'ru': {'mail': f'<a href="mailto:{MAIL}">{MAIL}</a>',
           'supportmail': mailto('Туман города: вопрос', '\n\nТелефон и версия системы: \nВерсия игры: '),
           'deletemail': mailto('Удаление профиля Fog City', 'Прошу удалить мой профиль и данные в игре «Туман города».\n\nВход через (Apple или Google): \nИмя в игре, если помню: ')},
    'en': {'mail': f'<a href="mailto:{MAIL}">{MAIL}</a>',
           'supportmail': mailto('Fog City: question', '\n\nPhone and system version: \nGame version: '),
           'deletemail': mailto('Delete Fog City profile', 'Please delete my Fog City profile and data.\n\nSigned in with (Apple or Google): \nGame name, if I remember it: ')},
}
PAGES = {
    'privacy': (('Политика приватности', 'Privacy policy'), 'What data the walking game Fog City uses, who sees it and how to delete it. Какие данные использует игра «Туман города».'),
    'support': (('Поддержка', 'Support'), 'Help with the walking game Fog City: contact and common questions. Помощь с игрой «Туман города».'),
    'delete': (('Удаление профиля и данных', 'Delete your profile and data'), 'How to delete your Fog City profile and data, in the game or by email. Как удалить профиль и данные игры «Туман города».'),
}
NAV = {'privacy': ('Приватность', 'Privacy'), 'support': ('Поддержка', 'Support'), 'delete': ('Удаление профиля', 'Delete profile')}

def two(ru, en, tag='span', cls=''):
    if cls: cls = f' class="{cls}"'
    return ''.join(f'<{tag}{cls} data-lang="{l}" lang="{l}">{s}</{tag}>' for l, s in (('ru', ru), ('en', en)))

def img(name, w): # маленькие значки ниже по странице грузятся, когда до них долистают
    lazy = ' loading="lazy"' if w < 100 else ''
    return f'<img src="img/{name}.webp" width="{w}" height="{w}" alt=""{lazy}>'

def shell(name, title, desc, body, cls, base=''):
    nav = ''.join(f'<a href="{base}{p}.html"{" aria-current=page" if p == name else ""}>{two(*NAV[p])}</a>' for p in NAV)
    canon = URL + ('' if name == 'index' else f'{name}.html')
    robots = '<meta name="robots" content="noindex">' if name == '404' else f'<link rel="canonical" href="{canon}">'
    fog, early = ('\n<script src="fog.js"></script>', '\n<link rel="preload" as="image" href="img/town-fog.webp">') if name == 'index' else ('', '')
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
{robots}
<meta name="theme-color" content="#12172f">
<link rel="icon" href="{base}img/icon-64.png">
<link rel="apple-touch-icon" href="{base}img/icon-192.png">
<link rel="stylesheet" href="{base}style.css">{early}
</head>
<body class="{cls}">
<header class="top">
<a class="brand" href="{base}index.html"><img src="{base}img/icon-64.png" width="36" height="36" alt="">{two('Туман города', 'Fog City')}</a>
<nav class="lang" aria-label="Language"><a href="?lang=ru" data-pick="ru" lang="ru">Русский</a><a href="?lang=en" data-pick="en" lang="en">English</a></nav>
</header>
{body}
<footer>
<nav>{nav}</nav>
<p>© 2026 Artsiom Siviankou<span class="dot"> · </span><a href="mailto:{MAIL}">{MAIL}</a></p>
</footer>
<script src="{base}lang.js"></script>{fog}
</body>
</html>
'''

def fill(name, lang):
    s = (ROOT / 'src' / f'{name}.{lang}.html').read_text()
    for k, v in VARS[lang].items(): s = s.replace('{' + k + '}', v)
    if name == 'privacy': s = sections(s, lang)
    return re.sub(r'(<summary>)?\{icon:([\w-]+)\}', lambda m: (m[1] or '') + img(m[2], 42 if m[1] else 52), s)

def sections(s, lang):
    """Политика: каждый раздел «N. …» — стеклянной панелью, сбоку оглавление."""
    head, *parts = re.split(r'(?=^<h2>\{icon)', s, flags=re.M)
    toc = out = ''
    for k, part in enumerate(parts, 1):
        icon, title = re.match(r'<h2>\{icon:([\w-]+)\}\d+\. (.*?)</h2>', part).groups()
        toc += f'<a href="#s{k}-{lang}">{img(icon, 28)}{title}</a>'
        out += f'<section class="glass part" id="s{k}-{lang}">{part}</section>'
    return f'<nav class="toc glass">{toc}</nav><div class="body">{head}{out}</div>'

ART = {'privacy': 'empty-map', 'support': 'empty-friends', 'delete': 'empty-door'}

for name, ((ru, en), desc) in PAGES.items():
    stamp = {'ru': f'<p class="date">Действует с {date["ru"]}</p>', 'en': f'<p class="date">Effective {date["en"]}</p>'} if name == 'privacy' else {'ru': '', 'en': ''}
    head = two(f'<h1>{ru}</h1>{stamp["ru"]}', f'<h1>{en}</h1>{stamp["en"]}', 'div')
    body = f'<div class="title"><div>{head}</div>{img(ART[name], 360)}</div>\n<main>\n' + ''.join(
        f'<article data-lang="{l}" lang="{l}">\n{fill(name, l)}</article>\n' for l in ('ru', 'en')) + '</main>'
    (ROOT / 'site' / f'{name}.html').write_text(shell(name, f'Fog City: {en} · «Туман города»: {ru[0].lower() + ru[1:]}', desc, body, f'doc {name}'))

def door(p, ru, en): return f'<a class="glass" href="{p}.html">{img(ART[p], 360)}<b>{two(*NAV[p])}</b>{two(ru, en)}</a>'
def step(pic, w, ru, en, ru2, en2, before=''): return f'<li>{before}{img(pic, w)}<div><b>{two(ru, en)}</b>{two(ru2, en2)}</div></li>'
WAVE = '<svg viewBox="0 0 900 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60C90 -10 210 -10 300 74S510 140 600 60S810 0 900 74"/></svg>'
ROAD = 'M560 1990C660 1930 760 1880 880 1800S1130 1660 1200 1540S1180 1370 1060 1270S850 1170 830 1070S900 940 960 880S1000 800 975 760'
home = f'''<div class="world">
<img class="town" src="img/town.webp" width="1680" height="1680" alt="" data-fog="img/town-fog.webp">
<canvas></canvas>
<svg viewBox="0 0 2048 2048" preserveAspectRatio="none" aria-hidden="true"><path class="thread" d="{ROAD}" stroke="#ffb640" stroke-opacity=".28" stroke-width="30"/><path class="thread" d="{ROAD}" stroke="#ffd67a" stroke-width="10"/>
<g class="spark"><circle r="46" fill="#ffd67a" fill-opacity=".28"/><circle r="17" fill="#fff6d8" stroke="#ffb640" stroke-width="6"/></g></svg>
<div class="stage"><img class="logo" src="img/logo.webp" width="620" height="554" alt="Fog City"><img class="hero" src="img/hero.webp" width="644" height="760" alt="">
{two('Каждая прогулка — игра. Туман над картой вашего города рассеивается там, где вы прошли.', 'Every walk is a game. The fog over a map of your city clears where you have walked.', 'p', 'glass')}</div>
</div>
<div class="night"><main><h1 class="hide">{two('Туман города', 'Fog City')}</h1>
<h2 class="big">{two('Как проходит прогулка', 'How a walk goes')}</h2>
<ol class="walk">
{step('go-lantern', 330, 'В путь', 'Let’s go', 'Нажмите кнопку и уберите телефон. Игра запишет ваш путь.', 'Tap the button and put the phone away. The game records your route.', WAVE)}
{step('chest-open', 192, 'Тайники', 'Caches', 'В тумане ждут тайники с искрами. Дойдите до них.', 'Caches full of sparks wait in the fog. Walk up to them.')}
{step('flag', 144, 'Кварталы', 'Blocks', 'Обойдите квартал со всех сторон, и он ваш.', 'Walk around every side of a block and it is yours.')}
{step('empty-globe', 360, 'Весь мир', 'The whole world', 'Отдаляйте карту: от своей улицы до земного шара.', 'Zoom out from your street to the whole globe.')}
</ol>
<div class="doors">
{door('support', 'Напишите нам или найдите ответ в частых вопросах.', 'Write to us or find an answer in the common questions.')}
{door('privacy', 'Какие данные нужны игре и кто их видит.', 'What data the game needs and who sees it.')}
{door('delete', 'Как стереть профиль и всё, что лежит на сервере.', 'How to erase your profile and everything on the server.')}
</div></main></div>'''
(ROOT / 'site/index.html').write_text(shell('index', 'Fog City · Туман города', 'Fog City, a walking game: the fog over a map of your real city clears where you have walked. «Туман города» — игра для прогулок.', home, 'home'))
lost = f'''<div class="title">{two('<h1>Такой страницы нет</h1>', '<h1>No such page</h1>', 'div')}</div>
<main><article class="glass part">{two('<p class="lead">Здесь всё ещё туман.</p><p><a class="btn" href="/fog-city-site/index.html">На главную</a></p>', '<p class="lead">Still foggy here.</p><p><a class="btn" href="/fog-city-site/index.html">Go to the main page</a></p>', 'div')}</article></main>'''
(ROOT / 'site/404.html').write_text(shell('404', 'Fog City', 'Fog City', lost, 'doc', '/fog-city-site/'))

# Просмотр одной страницей (для показа до публикации): те же страницы, переход — по #privacy, #support, #delete
if len(sys.argv) > 2:
    import shutil
    out = pathlib.Path(sys.argv[2]); shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    for d in ('img', 'fonts'): shutil.copytree(ROOT / 'site' / d, out / d)
    shutil.copy(ROOT / 'site/style.css', out); shutil.copy(ROOT / 'site/fog.js', out)
    parts = []
    for p in ('index', *PAGES):
        s = (ROOT / 'site' / f'{p}.html').read_text()
        cls = re.search(r'<body class="([\w ]+)">', s)[1]
        body = re.search(r'<body[^>]*>(.*?)<script', s, re.S)[1]
        body = re.sub(r'href="(\w+)\.html"', lambda m: f'href="#{"home" if m[1] == "index" else m[1]}"', body)
        parts.append(f'<div class="{cls}" data-view="{"home" if p == "index" else p}">{body}</div>')
    js = (ROOT / 'site/lang.js').read_text() + """
(function () {
  function view() {
    var name = location.hash.slice(1), spot = /^s\\d/.test(name) && document.getElementById(name);
    if (spot) name = spot.closest('[data-view]').dataset.view;
    var all = [].slice.call(document.querySelectorAll('[data-view]'));
    if (!all.some(function (v) { return v.dataset.view === name; })) name = 'home';
    all.forEach(function (v) { v.hidden = v.dataset.view !== name; });
    if (spot) spot.scrollIntoView(); else scrollTo({ top: 0, behavior: 'instant' });
  }
  addEventListener('hashchange', view); view();
})();"""
    (out / 'index.html').write_text('<!DOCTYPE html>\n<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fog City: страницы сайта, просмотр</title>'
        '<meta name="claude:search" content="Preview of the Fog City game website before it goes live: home, privacy policy, support and profile deletion pages in Russian and English. An illustrated night town with fog that clears along a glowing walking trail, and dark glass panels.">'
        '<link rel="stylesheet" href="style.css"><style>[data-view]{position:relative}</style></head><body>' + '\n'.join(parts) + '<script>' + js + '</script><script src="fog.js"></script></body></html>')
