// Главная: туман над нарисованным городом. Нить идёт по улице и расчищает его, палец или мышь — тоже; туман медленно
// возвращается. Рисуется в уменьшенном размере; когда города не видно, стоит. Без движения (настройка телефона) — один кадр.
(function () {
  var world = document.querySelector('.world'), canvas = world && world.querySelector('canvas'), town = world && world.querySelector('.town');
  if (!canvas) return;
  var ctx = canvas.getContext('2d'), mask = document.createElement('canvas'), m = mask.getContext('2d');
  var thread = world.querySelectorAll('.thread'), road = thread[0], spark = world.querySelector('.spark'), hero = world.querySelector('.hero');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, len = road.getTotalLength();
  var back = new Image(), W = 0, H = 0, K = 1, view, seen = true, frame = 0, last = 0, walked = 0, fade = 0, odd = false, puffs = [], puff = makePuff();
  var SIZE = 2048, UP = 0.72; // картинка города и её сдвиг по высоте — как object-position в style.css

  for (var i = 0; i < 22; i++) puffs.push({ x: (i * 0.381) % 1, y: (i * 0.617) % 1, r: 0.16 + (i * 0.27 % 0.2), v: 0.006 + (i % 5) * 0.002 });

  // клуб тумана: много мягких пятен
  function makePuff() {
    var c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = 256;
    for (var i = 0; i < 26; i++) {
      var a = i * 2.4, d = 74 * Math.sqrt(i / 26), r = 34 + (i * 37 % 30), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.62;
      var f = g.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, 'rgba(214,214,250,.13)'); f.addColorStop(1, 'rgba(214,214,250,0)');
      g.fillStyle = f; g.fillRect(0, 0, 256, 256);
    }
    return c;
  }
  function size() {
    var w = world.clientWidth, h = world.clientHeight;
    K = Math.min(0.5, 640 / w); W = Math.round(w * K); H = Math.round(h * K);
    canvas.width = mask.width = W; canvas.height = mask.height = H;
    var s = Math.max(w, h) / SIZE;
    view = { s: s, x: (w - SIZE * s) / 2, y: (h - SIZE * s) * UP };
    road.ownerSVGElement.setAttribute('viewBox', [-view.x / s, -view.y / s, w / s, h / s].join(' '));
  }
  function clear(x, y, r, a) { // x, y, r — точки экрана
    x *= K; y *= K; r *= K;
    var f = m.createRadialGradient(x, y, r * 0.2, x, y, r);
    f.addColorStop(0, 'rgba(0,0,0,' + a + ')'); f.addColorStop(0.6, 'rgba(0,0,0,' + a * 0.6 + ')'); f.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = f; m.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function at(d) { var p = road.getPointAtLength(d); return { x: p.x * view.s + view.x, y: p.y * view.s + view.y }; }
  function around() { // у фонаря героя чисто всегда
    var b = hero.getBoundingClientRect(), o = world.getBoundingClientRect();
    clear(b.left - o.left + b.width * 0.68, b.top - o.top + b.height * 0.48, Math.max(170, b.height * 0.55), still ? 1 : 0.12);
  }
  function draw(t) {
    ctx.globalCompositeOperation = 'copy';
    ctx.globalAlpha = 1;
    ctx.drawImage(back, view.x * K, view.y * K, SIZE * view.s * K, SIZE * view.s * K);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(132,130,206,.34)'; ctx.fillRect(0, 0, W, H);
    puffs.forEach(function (p) {
      var r = p.r * Math.max(W, H) * 1.5, x = ((p.x + t * p.v / 1000) % 1.4 - 0.2) * W;
      ctx.drawImage(puff, x - r / 2, p.y * H - r / 2 + Math.sin(t / 4000 + p.x * 9) * 5, r, r);
    });
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(mask, 0, 0);
  }
  function line(d) {
    thread.forEach(function (p) { p.style.strokeDashoffset = len - d; });
    var p = road.getPointAtLength(d);
    spark.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
  }
  function tick(now) {
    frame = 0;
    var dt = Math.min(50, now - last); last = now;
    fade += dt;
    if (fade > 270) { // туман возвращается шагами по 3 %: более мелкий шаг холст округляет до нуля
      m.globalCompositeOperation = 'destination-out'; m.fillStyle = 'rgba(0,0,0,' + fade / 9000 + ')'; m.fillRect(0, 0, W, H);
      m.globalCompositeOperation = 'source-over'; fade = 0;
    }
    walked += dt * len / 15000;
    if (walked > len * 1.35) walked = 0; // дошла — постояла — снова
    var d = Math.min(walked, len), p = at(d);
    clear(p.x, p.y, 125, 0.2);
    around(); line(d);
    if (odd = !odd) draw(now); // туман плывёт медленно: хватает каждого второго кадра
    go();
  }
  function go() { if (!still && seen && !document.hidden && !frame) frame = requestAnimationFrame(tick); }
  function start() {
    if (!world.clientWidth) return; // главная скрыта (просмотр одной страницей): начнём, когда её покажут
    size();
    walked = still ? len : len * 0.4; // не с пустого места: часть улицы уже пройдена
    for (var d = 0; d <= walked; d += 60) { var p = at(d); clear(p.x, p.y, 132, 0.65); }
    around(); line(walked); draw(0); go();
  }
  thread.forEach(function (p) { p.style.strokeDasharray = len; });
  back.onload = function () {
    world.classList.add('live');
    start();
    new ResizeObserver(function () { if (Math.abs(world.clientWidth * K - W) > 1 || Math.abs(world.clientHeight * K - H) > 1) start(); }).observe(world);
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; last = performance.now(); go(); }).observe(world);
    document.addEventListener('visibilitychange', function () { last = performance.now(); go(); });
    if (!still) world.addEventListener('pointermove', function (e) {
      var o = world.getBoundingClientRect();
      clear(e.clientX - o.left, e.clientY - o.top, 120, 0.35);
    });
  };
  back.src = town.dataset.fog;
})();
