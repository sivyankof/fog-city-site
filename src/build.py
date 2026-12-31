#!/usr/bin/env python3
# Собирает страницы политики, поддержки, удаления и 404 в site/ из текстов src/*.ru.html и src/*.en.html,
# а страницы программы Tiny Earth («Живая Земля») — в site/tiny-earth/ из src/tiny-earth/.
# Главная (site/index.html и site/home/) правится руками. Запуск: python3 src/build.py 2026-12-31
# (дата действия политики Fog City; у Tiny Earth своя — EARTH_DATE).
import html, pathlib, re, sys
from urllib.parse import quote
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = 'https://sivyankof.github.io/fog-city-site/'
MAIL = 'fogcity.game@icloud.com'
EARTH_DATE = '2026-12-31'
RU = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split()
EN = 'January February March April May June July August September October November December'.split()
def spell(date):
    y, m, d = map(int, date.split('-'))
    return {'ru': f'{d} {RU[m-1]} {y}', 'en': f'{EN[m-1]} {d}, {y}'}
date = spell(sys.argv[1])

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
FOG = {'name': ('Туман города', 'Fog City'), 'home': 'index.html', 'color': '#12172f', 'style': '', 'nav': {'privacy': ('Приватность', 'Privacy'), 'support': ('Поддержка', 'Support'), 'delete': ('Удаление профиля', 'Delete profile')}}
EARTH = {'name': ('Живая Земля', 'Tiny Earth'), 'home': 'support.html', 'color': '#0d0b22', 'style': '\n<link rel="stylesheet" href="earth.css">',
         'nav': {'privacy': ('Приватность', 'Privacy'), 'support': ('Поддержка', 'Support')}}

def two(ru, en, tag='span', cls=''):
    if cls: cls = f' class="{cls}"'
    return ''.join(f'<{tag}{cls} data-lang="{l}" lang="{l}">{s}</{tag}>' for l, s in (('ru', ru), ('en', en)))

def img(name, w): # маленькие значки ниже по странице грузятся, когда до них долистают
    lazy = ' loading="lazy"' if w < 100 else ''
    return f'<img src="img/{name}.webp" width="{w}" height="{w}" alt=""{lazy}>'

def shell(name, title, desc, body, cls, base='', app=FOG, path='', up=''):
    """path — папка страницы на сайте, up — путь из неё к общим style.css и lang.js."""
    nav = ''.join(f'<a href="{base}{p}.html"{" aria-current=page" if p == name else ""}>{two(*app["nav"][p])}</a>' for p in app['nav'])
    robots = '<meta name="robots" content="noindex">' if name == '404' else f'<link rel="canonical" href="{URL}{path}{name}.html">'
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
{robots}
<meta name="theme-color" content="{app["color"]}">
<link rel="icon" href="{base}img/icon-64.png">
<link rel="apple-touch-icon" href="{base}img/icon-192.png">
<link rel="stylesheet" href="{base}{up}style.css">{app["style"]}
</head>
<body class="{cls}">
<header class="top">
<a class="brand" href="{base}{app["home"]}"><img src="{base}img/icon-64.png" width="36" height="36" alt="">{two(*app["name"])}</a>
<nav class="lang" aria-label="Language"><a href="?lang=ru" data-pick="ru" lang="ru">Русский</a><a href="?lang=en" data-pick="en" lang="en">English</a></nav>
</header>
{body}
<footer>
<nav>{nav}</nav>
<p>© 2026 Artsiom Siviankou<span class="dot"> · </span><a href="mailto:{MAIL}">{MAIL}</a></p>
</footer>
<script src="{base}{up}lang.js"></script>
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

def page(lang_body, head, art):
    return f'<div class="title"><div>{head}</div>{art}</div>\n<main>\n' + ''.join(
        f'<article data-lang="{l}" lang="{l}">\n{lang_body(l)}</article>\n' for l in ('ru', 'en')) + '</main>'

def stamped(ru, en, date=None):
    stamp = {'ru': f'<p class="date">Действует с {date["ru"]}</p>', 'en': f'<p class="date">Effective {date["en"]}</p>'} if date else {'ru': '', 'en': ''}
    return two(f'<h1>{ru}</h1>{stamp["ru"]}', f'<h1>{en}</h1>{stamp["en"]}', 'div')

ART = {'privacy': 'empty-map', 'support': 'empty-friends', 'delete': 'empty-door'}

for name, ((ru, en), desc) in PAGES.items():
    head = stamped(ru, en, date if name == 'privacy' else None)
    body = page(lambda l: fill(name, l), head, img(ART[name], 360))
    (ROOT / 'site' / f'{name}.html').write_text(shell(name, f'Fog City: {en} · «Туман города»: {ru[0].lower() + ru[1:]}', desc, body, f'doc {name}'))

lost = f'''<div class="title">{two('<h1>Такой страницы нет</h1>', '<h1>No such page</h1>', 'div')}</div>
<main><article class="glass part">{two('<p class="lead">Здесь всё ещё туман.</p><p><a class="btn" href="/fog-city-site/index.html">На главную</a></p>', '<p class="lead">Still foggy here.</p><p><a class="btn" href="/fog-city-site/index.html">Go to the main page</a></p>', 'div')}</article></main>'''
(ROOT / 'site/404.html').write_text(shell('404', 'Fog City', 'Fog City', lost, 'doc', '/fog-city-site/'))

EARTH_PAGES = {
    'privacy': (('Политика приватности', 'Privacy policy'), 'Tiny Earth, a live wallpaper for Mac, collects no personal data. «Живая Земля» для Mac не собирает личные данные.'),
    'support': (('Поддержка', 'Support'), 'Help with Tiny Earth, a live wallpaper for Mac: contact and common questions. Помощь с программой «Живая Земля» для Mac.'),
}
EARTH_MAIL = {'ru': mailto('Живая Земля: вопрос', '\n\nВерсия macOS: '), 'en': mailto('Tiny Earth: question', '\n\nmacOS version: ')}

def earth(name, lang):
    s = (ROOT / 'src/tiny-earth' / f'{name}.{lang}.html').read_text()
    return s.replace('{mail}', VARS[lang]['mail']).replace('{supportmail}', EARTH_MAIL[lang])

for name, ((ru, en), desc) in EARTH_PAGES.items():
    head = stamped(ru, en, spell(EARTH_DATE) if name == 'privacy' else None)
    body = page(lambda l: earth(name, l), head, '<img src="img/icon.webp" width="360" height="360" alt="">')
    (ROOT / 'site/tiny-earth' / f'{name}.html').write_text(
        shell(name, f'Tiny Earth: {en} · «Живая Земля»: {ru[0].lower() + ru[1:]}', desc, body, 'doc', app=EARTH, path='tiny-earth/', up='../'))
