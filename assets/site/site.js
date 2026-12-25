/* Deutsche Woche XXVIII. Tanpa pustaka luar. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---- Navigasi ---- */
  const bar = $('.bar'), burger = $('.burger');
  const menu = open => {
    root.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  };
  burger.addEventListener('click', () => menu(!root.classList.contains('open')));
  $$('.bar nav a').forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => e.key === 'Escape' && menu(false));
  matchMedia('(min-width:900px)').addEventListener('change', () => menu(false));

  const links = $$('.bar nav a[href^="#"]');
  if (links.length) {
    const spy = new IntersectionObserver(es => es.forEach(e => {
      const a = links.find(l => l.hash === '#' + e.target.id);
      if (a) a.classList.toggle('here', e.isIntersecting);
    }), { rootMargin: '-45% 0px -54% 0px' });
    links.forEach(l => { const s = $(l.hash); s && spy.observe(s); });
  }

  /* ---- Muncul saat terlihat, dan jeda animasi saat di luar layar ---- */
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('[data-in]').forEach(el => seen.observe(el));

  const live = new Set();
  const near = new IntersectionObserver(es => es.forEach(e => {
    e.target.classList.toggle('off', !e.isIntersecting);
    live[e.isIntersecting ? 'add' : 'delete'](e.target);
    if (e.isIntersecting) queue();
  }), { rootMargin: '80px 0px' });
  $$('[data-live]').forEach(el => near.observe(el));

  /* ---- Teks yang menyala per kata ---- */
  $$('.lit').forEach(p => {
    const wrap = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.data.split(/(\s+)/).forEach(t => {
          if (!t.trim()) return f.append(t);
          const s = document.createElement('span');
          s.className = 'w ' + (node === p ? '' : node.className);
          s.textContent = t; f.append(s);
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1) wrap(n);
    });
    wrap(p);
    p._w = $$('.w', p);
    if (calm) p._w.forEach(w => w.classList.add('lit-on'));
  });

  /* ---- Satu putaran gulir untuk semua efek ---- */
  const cards = $$('.card');
  const track = $('.track'), ball = $('.ball'), stops = $$('.stop');
  let ticking = false, lastY = scrollY;
  function queue() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function frame() {
    ticking = false;
    const vh = innerHeight, y = scrollY;
    if (Math.abs(y - lastY) > 6) {
      bar.classList.toggle('up', y > lastY && y > 500);
      lastY = y;
    }
    if (calm) return;
    // baca dulu, tulis belakangan
    const out = [];
    live.forEach(sec => (sec._fx ||= $$('[data-fx]', sec).concat(sec.dataset.fx !== undefined ? sec : [])).forEach(el => {
      const r = el.getBoundingClientRect();
      if (el.dataset.fx === 'lit') {
        const n = clamp((vh * .86 - r.top) / (r.height + vh * .34)) * el._w.length;
        out.push(() => el._w.forEach((w, i) => w.classList.toggle('lit-on', i < n)));
      } else if (el.dataset.fx === 'enter') {
        // 0 saat baru masuk layar, 1 saat sudah duduk
        const raw = clamp((vh - (el._top ?? r).top) / (Math.min(r.height, vh) * .8));
        out.push(() => el.style.setProperty('--q', (1 - (1 - raw) ** 3).toFixed(4)));
      } else {
        out.push(() => el.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height)).toFixed(4)));
      }
    }));
    if (cards.length) {
      const rs = cards.map(c => c.getBoundingClientRect());
      cards.forEach((c, i) => {
        if (!rs[i + 1] || rs[i].top > vh || rs[i].bottom < 0) return;
        const v = clamp((rs[i].bottom - rs[i + 1].top) / rs[i].height).toFixed(4);
        out.push(() => c.firstElementChild.style.setProperty('--cov', v));
      });
    }
    if (track && live.has(track.closest('[data-live]'))) {
      const r = track.getBoundingClientRect(), d = ball.offsetWidth;
      const col = getComputedStyle(track).gridTemplateColumns.split(' ').length === 1;
      const pts = stops.map(s => col ? s.offsetTop : s.offsetLeft);
      const end = pts[pts.length - 1] + (col ? 0 : d * .4);
      const p = col ? clamp((vh * .62 - r.top) / r.height) : clamp((vh * .82 - r.top) / (vh * .55));
      const pos = p * end;
      out.push(() => {
        ball.style.setProperty(col ? '--y' : '--x', pos.toFixed(1));
        ball.style.setProperty(col ? '--x' : '--y', 0);
        ball.style.setProperty('--rot', (pos / (Math.PI * d) * 360).toFixed(1));
        stops.forEach((s, i) => s.classList.toggle('on', pos + d * .5 >= pts[i]));
      });
    }
    out.forEach(f => f());
  }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  if (calm) stops.forEach(s => s.classList.add('on'));
  queue();

  /* ---- Huruf judul melebar di dekat kursor, dan bergelombang sendiri ---- */
  const stretch = $('[data-stretch]');
  if (stretch && !calm) {
    const lines = $$('.line', stretch).map(l => $$('.l', l).map(el => ({ el, base: +el.style.getPropertyValue('--w'), now: 0 })));
    lines.flat().forEach(o => o.now = o.base);
    let mx = null, my = 0, wave = -1, raf = 0;
    const loop = () => {
      raf = 0;
      let moving = false;
      if (wave >= 0) { wave += .016; if (wave > 1.5) wave = -1; }
      lines.forEach((ln, li) => {
        const boxes = ln.map(o => o.el.getBoundingClientRect());
        const dy = mx === null ? 1 : Math.abs(my - (boxes[0].top + boxes[0].height / 2)) / boxes[0].height;
        const g = ln.map((o, i) => {
          if (mx !== null) {
            const dx = (mx - (boxes[i].left + boxes[i].width / 2)) / (boxes[i].height * .8);
            return Math.exp(-dx * dx * 1.6) * clamp(1.3 - dy);
          }
          if (wave >= 0) { const d = (i / ln.length + li * .12) - wave + .12; return Math.exp(-d * d * 40); }
          return 0;
        });
        // panjang baris dijaga tetap: yang satu melebar, yang lain menyempit
        const sum = g.reduce((a, b) => a + b, 0), mean = sum / ln.length;
        ln.forEach((o, i) => {
          const target = clamp(o.base + (g[i] - mean) * 78, 50, 150);
          const next = o.now + (target - o.now) * .16;
          if (Math.abs(target - o.now) > .3) { moving = true; o.now = next; o.el.style.setProperty('--w', next.toFixed(1)); }
        });
      });
      if ((moving || wave >= 0) && !raf) raf = requestAnimationFrame(loop);
    };
    const go = () => { raf ||= requestAnimationFrame(loop); };
    if (matchMedia('(hover:hover)').matches) {
      stretch.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; go(); });
      stretch.addEventListener('pointerleave', () => { mx = null; go(); });
    }
    const sec = stretch.closest('[data-live]');
    setInterval(() => { if (mx === null && !document.hidden && live.has(sec)) { wave = 0; go(); } }, 6500);
  }

  /* ---- Mata yang mengikuti kursor ---- */
  const eyes = $$('.eyes');
  if (eyes.length && !calm && matchMedia('(hover:hover)').matches) {
    let ev = null;
    addEventListener('pointermove', e => {
      if (!ev) requestAnimationFrame(() => {
        eyes.forEach(g => {
          if (g.closest('.off')) return;
          const r = g.getBoundingClientRect();
          const dx = ev.clientX - r.left - r.width / 2, dy = ev.clientY - r.top - r.height / 2;
          const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
          g.style.setProperty('--ex', (dx / d * k * 1.1).toFixed(2) + 'px');
          g.style.setProperty('--ey', (dy / d * k * .9).toFixed(2) + 'px');
        });
        ev = null;
      });
      ev = e;
    }, { passive: true });
  }

  /* ---- Pelafalan bahasa Jerman lewat suara bawaan perangkat ---- */
  const synth = window.speechSynthesis;
  if (!synth) root.classList.add('no-voice');
  const speak = (text, btn) => {
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE'; u.rate = .88;
    const v = synth.getVoices().find(v => /^de/i.test(v.lang));
    if (v) u.voice = v;
    if (btn) {
      btn.classList.add('on');
      const stop = () => btn.classList.remove('on');
      u.onend = u.onerror = stop; setTimeout(stop, 4000);
    }
    synth.speak(u);
  };
  $$('[data-say]').forEach(b => b.addEventListener('click', () => speak(b.dataset.say, b)));

  /* ---- Sapaan di papan ---- */
  const talk = $('.talk b');
  if (talk) {
    const words = ['Hallo!', 'Moin!', 'Servus!', 'Na?', 'Grüß dich!', 'Tach!'];
    let i = 0;
    const next = () => {
      talk.textContent = words[i = (i + 1) % words.length];
      talk.classList.remove('sw'); void talk.offsetWidth; talk.classList.add('sw');
      return words[i];
    };
    let timer = calm ? 0 : setInterval(() => document.hidden || next(), 2600);
    $$('.board button').forEach(b => b.addEventListener('click', () => {
      clearInterval(timer);
      speak(next());
      const body = b.firstElementChild;
      body.classList.remove('hop'); void body.getBoundingClientRect(); body.classList.add('hop');
      if (!calm) timer = setInterval(() => document.hidden || next(), 2600);
    }));
  }

  /* ---- Galeri ---- */
  const box = $('.box');
  if (box) {
    const all = $$('.ph'), img = $('img', box), cap = $('.cap', box);
    let at = 0;
    const show = i => {
      at = (i + all.length) % all.length;
      const a = all[at];
      img.src = a.dataset.full; img.alt = $('img', a).alt; cap.textContent = $('img', a).alt;
    };
    const morph = (el, fn) => {
      if (!document.startViewTransition || calm) return fn();
      el.style.viewTransitionName = 'foto';
      const t = document.startViewTransition(() => { el.style.viewTransitionName = ''; fn(); img.style.viewTransitionName = 'foto'; });
      t.finished.finally(() => { img.style.viewTransitionName = ''; });
    };
    all.forEach((a, i) => a.addEventListener('click', () => {
      show(i);
      const open = () => morph($('img', a), () => box.showModal());
      img.decode ? img.decode().then(open, open) : open();
    }));
    if (all.length < 2) $$('[data-go]', box).forEach(b => b.hidden = true);
    $$('[data-go]', box).forEach(b => b.addEventListener('click', () => show(at + +b.dataset.go)));
    $('[data-x]', box).addEventListener('click', () => box.close());
    box.addEventListener('click', e => { if (e.target.tagName === 'FIGURE') box.close(); });
    box.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') show(at + 1);
      if (e.key === 'ArrowLeft') show(at - 1);
    });
  }

  /* ---- Video dan peta baru dimuat saat diminta ---- */
  $('.play')?.addEventListener('click', e => {
    const f = e.currentTarget.parentElement, v = document.createElement('video');
    Object.assign(v, { src: f.dataset.src, controls: true, playsInline: true, autoplay: true });
    f.replaceChildren(v); v.focus();
  });
  $('.map button')?.addEventListener('click', e => {
    const m = e.currentTarget.parentElement, f = document.createElement('iframe');
    f.src = m.dataset.src; f.title = 'Peta Gedung T2 FBS UNESA'; f.allowFullscreen = true;
    m.replaceChildren(f);
  });

  /* ---- Formulir ---- */
  $('form.msg')?.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, note = $('.note', f), b = $('button', f);
    b.disabled = true; note.textContent = 'Mengirim…';
    try {
      const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
      if (!r.ok) throw 0;
      f.reset(); note.textContent = 'Danke! Pesanmu sudah terkirim.';
    } catch {
      note.textContent = 'Pesan belum terkirim. Coba lagi, atau hubungi panitia lewat WhatsApp.';
    }
    b.disabled = false;
  });

  /* ---- Dialog pendaftaran ---- */
  const done = $('.done');
  $$('[data-daftar]').forEach(b => b.addEventListener('click', () => done.showModal()));
  done?.addEventListener('click', e => { if (e.target === done || e.target.closest('[data-x]')) done.close(); });

  /* ---- Saring lomba ---- */
  const tabs = $$('.tabs button'), tiles = $$('.tile');
  tabs.forEach(t => t.addEventListener('click', () => {
    const run = () => {
      tabs.forEach(x => x.setAttribute('aria-pressed', x === t));
      let n = 0;
      tiles.forEach(c => { c.hidden = t.dataset.f !== 'semua' && c.dataset.k !== t.dataset.f; n += !c.hidden; });
      $('#jumlah').textContent = `Menampilkan ${n} lomba`;
    };
    if (!document.startViewTransition || calm) return run();
    tiles.forEach((c, i) => c.style.viewTransitionName = 'kartu-' + i);
    document.startViewTransition(run).finished.finally(() => tiles.forEach(c => c.style.viewTransitionName = ''));
  }));

  /* ---- Ilustrasi ikut terbang ke halaman lomba ---- */
  $$('a[href^="lomba"]').forEach(a => a.addEventListener('click', () => {
    const art = $('.art', a.closest('.card, .tile, .next') || a);
    if (!art) return;
    $$('.art').forEach(x => x.style.viewTransitionName = 'none');
    art.style.viewTransitionName = 'illu';
  }));
  addEventListener('pageshow', e => e.persisted && $$('.art').forEach(x => x.style.viewTransitionName = ''));
})();
