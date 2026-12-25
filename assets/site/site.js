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
  const pin = $('[data-pin]'), gal = $('.gal'), strip = $('.strip');
  const track = $('.track'), ball = $('.ball'), stops = $$('.stop');
  let ticking = false, lastY = scrollY;
  function queue() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function frame() {
    ticking = false;
    const vh = innerHeight, y = scrollY;
    if (Math.abs(y - lastY) > 6) {
      bar.classList.toggle('up', y > lastY && y > (pin?.classList.contains('pinned') ? pin.offsetHeight : 500));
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
    if (flood && live.has(hero)) {
      const top = scrollY - pin.offsetTop + geo.top;
      const h = clamp(top / (pin.offsetHeight - hero.offsetHeight) * 1.12);
      out.push(() => setFlood(h));
    }
    if (gal?.classList.contains('slide') && live.has(gal)) {
      const v = clamp(-gal.getBoundingClientRect().top / (gal.offsetHeight - vh)).toFixed(4);
      // foto yang sudah lewat tepi kanan dibuka di sini, supaya lompatan gulir tidak meninggalkan ubin kosong
      const due = $$('.ph:not(.in)', strip).filter(b => b.getBoundingClientRect().left < innerWidth * .94);
      out.push(() => { strip.style.setProperty('--p', v); due.forEach(b => b.classList.add('in')); });
      if (!strip._go || due.length) { strip._go = 1; queue(); }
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
  /* ---- Balon sapaan yang membesar jadi halaman berikutnya ---- */
  const hero = $('.hero'), talkBox = $('.talk'), flood = !calm && pin && $('.flood');
  const geo = { top: 0 };
  let flooded = false;
  const setFlood = h => {
    hero.style.setProperty('--h', h.toFixed(4));
    if (h > 0 !== flooded) {
      flooded = h > 0;
      flood.classList.toggle('run', flooded);
      talkBox.style.visibility = flooded ? 'hidden' : '';
      if (flooded) { geo.word.textContent = talkBox.textContent.trim(); geo.w = geo.word.offsetWidth; geo.ht = geo.word.offsetHeight; }
    }
    if (!flooded) return;
    // kata selalu di tengah bagian balon yang terlihat
    const k = 1 - h, g = geo.put, L = g.bl * k, R = geo.W - g.br * k, B = geo.H - g.bb * k, T = Math.max(g.bt * k, geo.see * h);
    const s = Math.min(1, innerWidth * .86 / geo.w, (R - L) * .7 / geo.w);
    const cx = (L + R) / 2, cy = (T + B) / 2 + geo.ht * s * .04;
    geo.word.style.transform = `translate(${(cx - geo.w * s / 2).toFixed(1)}px,${(cy - geo.ht * s / 2).toFixed(1)}px) scale(${s.toFixed(4)})`;
  };
  function layout() {
    if (flood) {
      pin.classList.add('pinned');
      const H = hero.offsetHeight, b = bar.offsetHeight, r = hero.getBoundingClientRect(), t = talkBox.getBoundingClientRect();
      const st = pin.style, top = Math.min(b, innerHeight - H);
      geo.top = top; geo.word = $('b', flood);
      st.setProperty('--hh', H); st.setProperty('--ht', top);
      const fz = parseFloat(getComputedStyle(talkBox).fontSize);
      const put = { bt: t.top - r.top, bl: t.left - r.left, br: r.right - t.right, bb: r.bottom - t.bottom, rd: fz };
      for (const k in put) flood.style.setProperty('--' + k, put[k].toFixed(1));
      Object.assign(geo, { put, W: r.width, H, see: Math.max(0, b - top) });
    }
    if (gal) {
      const wide = !calm && matchMedia('(min-width:900px) and (min-height:480px)').matches;
      gal.classList.toggle('slide', wide);
      if (wide) gal.style.setProperty('--len', strip.scrollWidth - innerWidth);
    }
    queue();
  }
  layout();
  document.fonts?.ready.then(layout);
  let lastW = innerWidth;
  addEventListener('resize', () => {
    // bilah alamat ponsel mengubah tinggi terus-menerus, jadi hanya lebar yang dihitung di sana
    if (innerWidth !== lastW || matchMedia('(hover:hover)').matches) { lastW = innerWidth; layout(); } else queue();
  });
  addEventListener('scroll', queue, { passive: true });
  // foto yang difokus lewat papan ketik ikut digulir ke tengah
  strip?.addEventListener('focusin', e => {
    if (!gal.classList.contains('slide') || !e.target.matches(':focus-visible')) return;
    const r = e.target.getBoundingClientRect(), len = strip.scrollWidth - innerWidth;
    const x = clamp((r.left + r.width / 2 - strip.getBoundingClientRect().left - innerWidth / 2) / len);
    scrollTo({ top: scrollY + gal.getBoundingClientRect().top + x * (gal.offsetHeight - innerHeight), behavior: 'instant' });
  });
  if (calm) stops.forEach(s => s.classList.add('on'));
  queue();

  /* ---- Huruf judul melebar di dekat kursor ---- */
  const stretch = $('[data-stretch]');
  if (stretch && !calm) {
    const lines = $$('.line', stretch).map(l => $$('.l', l).map(el => ({ el, base: +el.style.getPropertyValue('--w'), now: 0 })));
    lines.flat().forEach(o => o.now = o.base);
    let mx = null, my = 0, raf = 0;
    const loop = () => {
      raf = 0;
      let moving = false;
      lines.forEach(ln => {
        const boxes = ln.map(o => o.el.getBoundingClientRect());
        const dy = mx === null ? 1 : Math.abs(my - (boxes[0].top + boxes[0].height / 2)) / boxes[0].height;
        const g = ln.map((o, i) => {
          if (mx !== null) {
            const dx = (mx - (boxes[i].left + boxes[i].width / 2)) / (boxes[i].height * .8);
            return Math.exp(-dx * dx * 1.6) * clamp(1.3 - dy);
          }
          return 0;
        });
        // panjang baris dijaga tetap: yang satu melebar, yang lain menyempit
        const sum = g.reduce((a, b) => a + b, 0), mean = sum / ln.length;
        ln.forEach((o, i) => {
          const target = clamp(o.base + (g[i] - mean) * 40, 50, 150);
          const next = o.now + (target - o.now) * .16;
          if (Math.abs(target - o.now) > .3) { moving = true; o.now = next; o.el.style.setProperty('--w', next.toFixed(1)); }
        });
      });
      if (moving && !raf) raf = requestAnimationFrame(loop);
    };
    const go = () => { raf ||= requestAnimationFrame(loop); };
    if (matchMedia('(hover:hover)').matches) {
      stretch.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; go(); });
      stretch.addEventListener('pointerleave', () => { mx = null; go(); });
    }
  }

  /* ---- Mata yang mengikuti kursor ---- */
  const eyes = $$('.eyes');
  if (eyes.length && !calm && matchMedia('(hover:hover)').matches) {
    let ev = null;
    addEventListener('pointermove', e => {
      if (!ev) requestAnimationFrame(() => {
        if (hero) {
          hero.style.setProperty('--mx', (ev.clientX / innerWidth * 2 - 1).toFixed(3));
          hero.style.setProperty('--my', (ev.clientY / innerHeight * 2 - 1).toFixed(3));
        }
        eyes.forEach(g => {
          if (g.closest('.off')) return;
          const r = g.getBoundingClientRect();
          const dx = ev.clientX - r.left - r.width / 2, dy = ev.clientY - r.top - r.height / 2;
          const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * (+g.dataset.k || 1);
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
    let timer = calm ? 0 : setInterval(() => document.hidden || flooded || next(), 2600);
    $$('.board button').forEach(b => b.addEventListener('click', () => {
      clearInterval(timer);
      speak(next());
      const body = b.firstElementChild;
      body.classList.remove('hop'); void body.getBoundingClientRect(); body.classList.add('hop');
      if (!calm) timer = setInterval(() => document.hidden || flooded || next(), 2600);
    }));
  }

  /* ---- Wie geht's dir? ---- */
  const mood = $('.mood');
  if (mood) {
    // tiap wajah: mata rx ry, alis x1 y1 x2 y2, mulut 8 titik
    const F = {
      'fröhlich': [9, 13, 48, 56, 78, 50, 55, 112, 100, 118, 145, 112, 100, 188],
      'verliebt': [9, 13, 44, 50, 74, 44, 66, 124, 100, 142, 134, 124, 100, 166],
      'überrascht': [15, 20, 42, 42, 76, 34, 82, 146, 100, 104, 118, 146, 100, 192],
      'wütend': [10, 9, 42, 50, 84, 68, 60, 150, 100, 108, 140, 150, 100, 128],
      'müde': [14, 2.6, 46, 68, 78, 64, 84, 136, 100, 114, 116, 136, 100, 166]
    };
    const word = $('.mood-w', mood), wipe = $('.wipe', mood), guy = $('.guy', mood), btns = $$('.tabs button', mood);
    const ell = $$('ellipse', mood), bl = $('.bl', mood), br = $('.br', mood), mo = $('.mo', mood), status = $('[role=status]', mood);
    let cur = 'fröhlich', at = F[cur].slice(), vel = at.map(() => 0), run = 0, auto = 0;
    const paint = () => {
      const [rx, ry, x1, y1, x2, y2, ...m] = at.map(v => +v.toFixed(2));
      ell.forEach(e => { e.setAttribute('rx', Math.max(1, rx)); e.setAttribute('ry', Math.max(1, ry)); });
      bl.setAttribute('d', `M${x1} ${y1}L${x2} ${y2}`); br.setAttribute('d', `M${200 - x1} ${y1}L${200 - x2} ${y2}`);
      mo.setAttribute('d', `M${m[0]} ${m[1]}Q${m[2]} ${m[3]} ${m[4]} ${m[5]}Q${m[6]} ${m[7]} ${m[0]} ${m[1]}Z`);
    };
    const spring = () => {
      let move = false;
      at = at.map((v, i) => {
        vel[i] = (vel[i] + (F[cur][i] - v) * .11) * .76;
        if (Math.abs(vel[i]) > .02 || Math.abs(F[cur][i] - v) > .05) move = true;
        return v + vel[i];
      });
      paint(); run = move ? requestAnimationFrame(spring) : 0;
    };
    const write = () => {
      // kata pendek dibuat lebih lebar supaya barisnya selalu penuh
      const cs = getComputedStyle(word), box = word.clientWidth - parseFloat(cs.paddingLeft) * 2, n = cur.length;
      const max = innerWidth < 900 ? innerHeight * .24 : innerHeight * .33;
      const w = Math.min(150, Math.max(78, box / (n * max * .0068))), fs = Math.min(max, box / (n * w * .0068));
      word.style.setProperty('--fs', fs.toFixed(0));
      const fill = w => word.innerHTML = [...cur].map((c, i) => `<span class="l" style="--i:${i};--w:${w.toFixed(0)}">${c}</span>`).join('');
      const long = () => [...word.children].reduce((a, l) => a + l.getBoundingClientRect().width, 0);
      word.classList.add('still');
      fill(w);
      const w2 = Math.min(150, Math.max(70, w * box / long()));
      fill(w2);
      word.style.setProperty('--fs', Math.floor(fs * Math.min(1, box / long())));
      word.classList.remove('still');
    };
    const set = (b, say) => {
      if (b.dataset.m !== cur) {
        wipe.style.setProperty('--old', getComputedStyle(mood).backgroundColor);
        cur = b.dataset.m;
        mood.dataset.now = cur;
        btns.forEach(x => x.setAttribute('aria-pressed', x === b));
        $('[data-de]', mood).textContent = cur; $('[data-idn]', mood).textContent = b.dataset.id;
        write();
        if (calm) { at = F[cur].slice(); paint(); } else {
          wipe.classList.remove('run'); guy.classList.remove('hop'); void mood.offsetWidth;
          wipe.classList.add('run'); guy.classList.add('hop');
          run ||= requestAnimationFrame(spring);
        }
      }
      if (say) { status.textContent = `Ich bin ${cur}. Aku ${b.dataset.id}.`; speak(`Ich bin ${cur}.`); }
    };
    const stop = () => { clearInterval(auto); auto = -1; };
    btns.forEach(b => b.addEventListener('click', () => { stop(); set(b, true); }));
    guy.addEventListener('click', () => { stop(); set(btns.find(b => b.dataset.m === cur), true); });
    write(); document.fonts?.ready.then(write);
    addEventListener('resize', () => innerWidth !== +word.dataset.w && (word.dataset.w = innerWidth, write()));
    // berganti sendiri sampai pengunjung memilih
    if (!calm) new IntersectionObserver(([e]) => {
      if (auto === -1) return;
      clearInterval(auto);
      auto = e.isIntersecting ? setInterval(() => document.hidden || set(btns[(btns.findIndex(b => b.dataset.m === cur) + 1) % btns.length]), 3200) : 0;
    }, { threshold: .45 }).observe(mood);
  }

  /* ---- Cuplikan video tanpa suara, dimuat hanya saat terlihat ---- */
  if (!calm && !navigator.connection?.saveData) {
    const reel = new IntersectionObserver(es => es.forEach(e => {
      const el = e.target;
      if (e.isIntersecting && !el._v) {
        const v = el._v = document.createElement('video');
        Object.assign(v, { muted: true, loop: true, playsInline: true, src: el.dataset.loop, tabIndex: -1 });
        v.setAttribute('aria-hidden', 'true');
        v.addEventListener('playing', () => v.classList.add('run'), { once: true });
        $('img', el)?.after(v);
      }
      if (el._v?.isConnected) e.isIntersecting ? el._v.play().catch(() => {}) : el._v.pause();
    }), { threshold: .2 });
    const start = () => $$('[data-loop]').forEach(el => reel.observe(el));
    document.readyState === 'complete' ? start() : addEventListener('load', start);
  }

  /* ---- Layar sentuh: foto lomba terbuka saat kartunya di tengah ---- */
  if (matchMedia('(hover:none)').matches) {
    const mid = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('mid', e.isIntersecting)), { rootMargin: '-42% 0px -42% 0px' });
    $$('.tile').forEach(t => mid.observe(t));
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
