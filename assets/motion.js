/* 湊音ヒロ公式サイト — 動きの追加レイヤー (motion.css とセット) */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* ① スクロールで順番に出る */
  function setupReveal() {
    if (reduce || !hasIO) return;
    var groups = [
      '.section .title',
      '.news article',
      '.featured-card',
      '.profile-grid > *',
      '.profile-qa',
      '.music-list > *',
      '.live-poster',
      '.live-card',
      '.cards > *'
    ];
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        io.unobserve(el);
        el.classList.add('rv-in');
        // 出終わったら演出用クラスを外し、ホバーなど本来の動きに干渉させない
        setTimeout(function () {
          el.classList.remove('rv', 'rv-in');
          el.style.removeProperty('--d');
        }, 1800);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    groups.forEach(function (sel) {
      var list = document.querySelectorAll(sel);
      list.forEach(function (el, i) {
        el.classList.add('rv');
        el.style.setProperty('--d', Math.min(i, 5) * 0.09 + 's'); // 最大5つ目まで順にずらす
        io.observe(el);
      });
    });
  }

  /* ② 見出しを1字ずつ下から出す(オープニングが閉じた後に開始) */
  function setupSplit() {
    var hero = document.querySelector('.hero');
    var h1 = hero && hero.querySelector('h1');
    if (!h1 || reduce) return;
    var label = h1.textContent.replace(/\s+/g, ' ').trim();
    h1.setAttribute('aria-label', label);
    var n = 0;
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.nodeValue.split('').forEach(function (ch) {
            if (ch === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span');
            s.className = 'sp';
            s.setAttribute('aria-hidden', 'true');
            s.style.setProperty('--i', n++);
            s.textContent = ch;
            frag.appendChild(s);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) {
          wrap(c);
        }
      });
    })(h1);
    hero.classList.add('sp-wait');

    var started = false;
    function go() {
      if (started) return;
      started = true;
      hero.classList.add('split-go');
    }
    var intro = document.getElementById('minatoOpening');
    var root = document.documentElement;
    if (!intro || !root.classList.contains('minato-intro-lock')) {
      go();
    } else {
      var mo = new MutationObserver(function () {
        if (!root.classList.contains('minato-intro-lock')) {
          mo.disconnect();
          setTimeout(go, 250);
        }
      });
      mo.observe(root, { attributes: true, attributeFilter: ['class'] });
      setTimeout(go, 5000); // 念のための保険
    }
  }

  /* ③ 読了バー */
  function setupReadBar() {
    if (reduce) return;
    var bar = document.createElement('div');
    bar.className = 'read-bar';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var ticking = false;
    function update() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      bar.style.transform = 'scaleX(' + p + ')';
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ⑦ 泡 */
  function setupBubbles() {
    var hero = document.querySelector('.hero');
    if (!hero || reduce) return;
    var box = document.createElement('div');
    box.className = 'bubbles';
    box.setAttribute('aria-hidden', 'true');
    var count = window.innerWidth < 600 ? 8 : 14;
    for (var i = 0; i < count; i++) {
      var b = document.createElement('i');
      var size = 6 + Math.random() * 20;
      b.style.width = b.style.height = size.toFixed(1) + 'px';
      b.style.left = (Math.random() * 100).toFixed(1) + '%';
      b.style.setProperty('--t', (16 + Math.random() * 14).toFixed(1) + 's');
      b.style.setProperty('--dl', (-Math.random() * 24).toFixed(1) + 's');
      b.style.setProperty('--sw', (8 + Math.random() * 22).toFixed(0) + 'px');
      box.appendChild(b);
    }
    hero.appendChild(box);
  }

  /* ⑧ 累計来訪者数をカウントアップ(数字が入ったら、フッターが見えたときに一度だけ) */
  function setupCountUp() {
    var box = document.querySelector('.site-visitors .counterapi');
    if (!box || reduce || !hasIO) return;
    var done = false;
    function tryStart() {
      if (done) return;
      var t = box.textContent.trim();
      if (!/^\d[\d,]*$/.test(t)) return;
      done = true;
      if (mo) mo.disconnect();
      var target = parseInt(t.replace(/,/g, ''), 10);
      if (!target || target > 1e9) return;
      var withComma = t.indexOf(',') >= 0;
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        var t0 = performance.now(), dur = 1400;
        (function step(now) {
          var k = Math.min(1, (now - t0) / dur);
          var v = Math.round(target * (1 - Math.pow(1 - k, 3)));
          box.textContent = withComma ? v.toLocaleString('en-US') : String(v);
          if (k < 1) requestAnimationFrame(step);
          else box.textContent = t; // 最後は元の表示にそろえる
        })(t0);
      }, { threshold: 0.6 });
      io.observe(box);
    }
    var mo = new MutationObserver(tryStart);
    mo.observe(box, { childList: true, characterData: true, subtree: true });
    tryStart();
  }

  function init() {
    setupSplit();
    setupBubbles();
    setupReadBar();
    setupReveal();
    setupCountUp();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
