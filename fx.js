// 無垢材の背景と演出
(() => {
  const still = window.knStill;
  const { rng, make } = window.wood;
  const root = document.documentElement;
  const TAU = Math.PI * 2;

  // ---- 本物の板目に近い木肌を作る（丸太を平らに挽いた断面を計算） ----
  function timber(light, dark, seed, boards = 4) {
    const W = 1200, H = 800, r = rng(seed), cv = make(W, H), g = cv.getContext('2d');
    const img = g.createImageData(W, H), d = img.data, bh = H / boards;
    const grid = Array.from({ length: 4096 }, () => r());
    const noise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
      const at = (a, b) => grid[((a & 63) << 6) | (b & 63)];
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
      const bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
      return top + (bot - top) * sy;
    };
    const cuts = Array.from({ length: boards }, () => ({
      cy: bh * (0.2 + r() * 0.6), depth: 20 + r() * 90, slope: (r() - 0.5) * 0.22,
      gap: 9 + r() * 9, shade: (r() - 0.5) * 22, shift: r() * 60,
      knot: r() > 0.55 ? [r() * W, bh * (0.25 + r() * 0.5), 6 + r() * 11] : null
    }));
    for (let y = 0; y < H; y++) {
      const n = Math.floor(y / bh), c = cuts[n], ly = y - n * bh;
      for (let x = 0; x < W; x++) {
        const wob = noise(x / 90 + c.shift, ly / 34) * 16 + noise(x / 24, ly / 9) * 3;
        const depth = c.depth + (x - W / 2) * c.slope;
        let rad = Math.hypot(ly - c.cy + wob, depth), knot = 0;
        if (c.knot) {
          const kd = Math.hypot((x - c.knot[0]) / 1.8, ly - c.knot[1]);
          rad += Math.exp(-kd / (c.knot[2] * 1.6)) * 42;
          knot = Math.max(0, 1 - kd / c.knot[2]);
        }
        const ring = (rad / c.gap) % 1;
        let t = Math.pow(ring, 3) * 0.8 + noise(x / 3.5, y / 1.2) * 0.22 + knot * 1.4;
        t = Math.min(1, t);
        const seam = ly < 2 ? -48 : ly < 4 ? 14 : 0;
        const fig = (noise(x / 160, y / 26) - 0.5) * 24 + c.shade + seam;
        const o = (y * W + x) * 4;
        for (let k = 0; k < 3; k++) d[o + k] = light[k] + (dark[k] - light[k]) * t + fig;
        d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // 左右を反転してつなぎ、繰り返しても継ぎ目が出ないようにする
    const wide = make(W * 2, H), w = wide.getContext('2d');
    w.drawImage(cv, 0, 0);
    w.translate(W * 2, 0); w.scale(-1, 1); w.drawImage(cv, 0, 0);
    return wide;
  }
  const skin = (name, cv) => cv.toBlob(b => root.style.setProperty(name, `url(${URL.createObjectURL(b)})`), 'image/jpeg', 0.86);
  skin('--walnut', timber([96, 60, 38], [40, 22, 12], 41));
  skin('--oak', timber([222, 178, 120], [150, 98, 52], 8));
  skin('--ash', timber([243, 230, 207], [205, 178, 140], 23, 5));

  // ---- 見出しを一文字ずつ焼き付ける ----
  if (!still) {
    let n = 0;
    for (const line of document.querySelectorAll('.hero h1 span')) {
      const chars = [...line.textContent];
      line.setAttribute('aria-label', line.textContent);
      line.textContent = '';
      for (const c of chars) {
        const s = document.createElement('span');
        s.className = 'ch'; s.textContent = c; s.ariaHidden = 'true';
        s.style.animationDelay = `${0.25 + n++ * 0.09}s`;
        line.append(s);
      }
    }
  }

  // ---- ヒーロー：大雪の山並みと針葉樹の森（奥行きを付けて動かす） ----
  const hero = document.querySelector('.hero');
  const scene = document.createElement('div');
  scene.className = 'scene'; scene.ariaHidden = 'true';
  const layer = (seed, fill, base, kind) => {
    const r = rng(seed);
    let d = `M0 400 L0 ${base}`;
    if (kind === 'ridge') {
      for (let x = 0; x <= 1600; x += 80) d += ` L${x} ${base - r() * 120 - Math.sin(x / 260) * 30}`;
    } else {
      for (let x = 0; x <= 1600;) {
        const w = 18 + r() * 30, h = 34 + r() * 90;
        d += ` L${x} ${base} L${x + w * 0.3} ${base - h * 0.45} L${x + w * 0.18} ${base - h * 0.42} L${x + w / 2} ${base - h} L${x + w * 0.82} ${base - h * 0.42} L${x + w * 0.7} ${base - h * 0.45} L${x + w} ${base}`;
        x += w * 0.8;
      }
    }
    return `<svg viewBox="0 0 1600 400" preserveAspectRatio="none"><path d="${d} L1600 ${base} L1600 400Z" fill="${fill}"/></svg>`;
  };
  scene.innerHTML = layer(3, '#2c4a5c', 250, 'ridge') + layer(5, '#17332c', 320, 'trees') + layer(9, '#0b1a15', 375, 'trees');
  hero.prepend(scene);

  // ---- 流れる焼印の帯 ----
  const band = words => {
    const el = document.createElement('div');
    el.className = 'band'; el.ariaHidden = 'true';
    const text = words.map(w => `<b>${w}</b><i></i>`).join('');
    el.innerHTML = `<div>${text.repeat(4)}</div>`;
    return el;
  };
  const bands = [
    [document.getElementById('story'), band(['北海道', '旭川', '無垢の木', '広葉樹'])],
    [document.getElementById('shop'), band(['薪', 'レーザー刻印', '名入れ', 'おかわり'])]
  ];
  bands.forEach(([before, el]) => before.before(el));

  // ---- 含水率のカウントアップ ----
  const moist = document.getElementById('moist');
  if (!still) {
    moist.textContent = '0';
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const to = +moist.dataset.to, t0 = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / 1600);
        moist.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      step();
    }, { threshold: 0.6 });
    io.observe(moist);
  }

  // ---- スクロールに反応する森と帯 ----
  let queued = false;
  const onScroll = () => {
    queued = false;
    if (scrollY < innerHeight * 1.4) [...scene.children].forEach((s, i) => s.style.transform = `translateY(${scrollY * (0.22 - i * 0.09)}px)`);
    bands.forEach(([, el], i) => {
      const top = el.getBoundingClientRect().top;
      el.firstChild.style.transform = `translateX(${-600 + (i ? -1 : 1) * top * 0.45}px)`;
    });
  };
  if (!still) addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

})();
