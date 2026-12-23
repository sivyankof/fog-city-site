// Язык страницы: ?lang=ru или en в адресе, иначе язык браузера, иначе английский. Ничего не запоминает и не отправляет.
// Без этого файла видны оба языка подряд.
(function () {
  var asked = new URLSearchParams(location.search).get('lang');
  function show(lang) {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-lang]').forEach(function (e) { e.hidden = e.dataset.lang !== lang; });
    document.querySelectorAll('[data-pick]').forEach(function (a) {
      if (a.dataset.pick === lang) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('a[href*=".html"]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (!/^[a-z]+:/i.test(href)) a.setAttribute('href', href.split('?')[0] + '?lang=' + lang);
    });
  }
  document.querySelectorAll('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      show(a.dataset.pick);
      try { history.replaceState(null, '', '?lang=' + a.dataset.pick); } catch (_) { /* адрес менять нельзя: язык всё равно сменился */ }
    });
  });
  var own = (navigator.language || '').slice(0, 2).toLowerCase();
  show(asked === 'ru' || asked === 'en' ? asked : own === 'ru' ? 'ru' : 'en');
})();
