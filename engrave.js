// 商品ごとの名入れシミュレーター
window.engrave = (() => {
  const { plank, make, HOKKAIDO } = window.wood;
  const $ = id => document.getElementById(id);
  const still = window.knStill;
  const S = 720, TAU = Math.PI * 2;
  const K = 0.84, OX = 90, OY = 18; // 表示の縮尺と位置

  const FONTS = {
    mincho: { name: '明朝', css: '"Shippori Mincho B1"', weight: 800 },
    gothic: { name: 'ゴシック', css: '"Zen Kaku Gothic New"', weight: 700 },
    maru: { name: '丸ゴシック', css: '"Zen Maru Gothic"', weight: 700 },
    fude: { name: '筆文字', css: '"Yuji Syuku"', weight: 400 },
    tegaki: { name: '手書き', css: '"Klee One"', weight: 600 },
    script: { name: '欧文の筆記体', css: '"Caveat"', weight: 700 }
  };
  const fontOf = t => `${FONTS[t.font].weight} ${t.size}px ${FONTS[t.font].css}, serif`;

  // 形ごとの外形(path)と、穴(holes)
  const rr = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
  const circle = (x, y, r) => c => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
  const all = (...fs) => c => fs.forEach(f => f(c));
  // 形のサンプル。上に付けた輪にひもを通す
  const heart = c => { c.moveTo(360, 660); c.bezierCurveTo(80, 470, 40, 300, 100, 200); c.bezierCurveTo(170, 90, 310, 100, 360, 210); c.bezierCurveTo(410, 100, 550, 90, 620, 200); c.bezierCurveTo(680, 300, 640, 470, 360, 660); c.closePath(); };
  const star = c => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, d = i % 2 ? 180 : 340; c.lineTo(360 + Math.cos(a) * d, 390 + Math.sin(a) * d); } c.closePath(); };
  const island = c => { HOKKAIDO.forEach(([lon, lat]) => c.lineTo(360 + (lon - 142.8) * 108, 370 - (lat - 43.45) * 148)); c.closePath(); };
  const cloud = all(circle(250, 400, 150), circle(400, 330, 180), circle(510, 430, 135), rr(150, 390, 460, 180, 90));
  const orderShapes = (hole, cm) => ({
    heart: { name: 'ハート', cm, path: hole ? all(heart, circle(360, 180, 50)) : heart, holes: hole && circle(360, 172, 20) },
    star: { name: '星', cm, path: hole ? all(star, circle(360, 70, 48)) : star, holes: hole && circle(360, 62, 20) },
    hokkaido: { name: '北海道', cm, path: hole ? all(island, circle(264, 58, 46)) : island, holes: hole && circle(264, 46, 19) },
    free: { name: 'その他の形（ご希望を入力）', cm, free: true, path: hole ? all(cloud, circle(380, 135, 48)) : cloud, holes: hole && circle(380, 128, 20) }
  });
  // cm は 横×縦 の目安（仮の値）
  const instagram = 'https://www.instagram.com/kitanihonlumber';
  const bone = c => {
    c.moveTo(205,265); c.lineTo(515,265);
    c.bezierCurveTo(610,126,752,288,641,367);
    c.bezierCurveTo(755,456,600,596,515,473);
    c.lineTo(205,473);
    c.bezierCurveTo(120,596,-35,456,79,367);
    c.bezierCurveTo(-32,288,110,126,205,265); c.closePath();
  };
  const fish = c => {
    c.moveTo(36,375); c.bezierCurveTo(145,190,420,180,546,326);
    c.lineTo(682,241); c.quadraticCurveTo(644,375,682,509);
    c.lineTo(546,424); c.bezierCurveTo(420,570,145,560,36,375); c.closePath();
  };
  const PRODUCTS = {
    coaster: { name: '名入れコースター', text: '北日本木材', size: 66, textY:360, motif:'草花のリース', shapes: {
      round: { name: '丸', cm: [9, 9], path: circle(360, 360, 310) },
      square: { name: '角', cm: [9, 9], path: rr(70, 70, 580, 580, 56) }
    } },
    tray: { name: 'カフェトレー', text: '', size: 42, motif:'右下のロゴ', shapes: {
      rectangle: { name:'長方形', cm:[30,22], path:rr(40,125,640,470,32) },
      grip: { name: '角・持ち手付き', cm: [30, 22], path: all(rr(60, 190, 600, 450, 36), rr(300, 60, 120, 170, 40)), holes: circle(360, 112, 22) },
      paddle: { name: '丸・持ち手付き', cm: [22, 26], path: all(circle(360, 410, 270), rr(310, 40, 100, 160, 40)), holes: circle(360, 90, 20) }
    } },
    menu: { name: 'メニューボード', text: 'MENU', size: 60, shapes: {
      tall: { name: '縦長', cm: [21, 30], path: rr(150, 40, 420, 640, 20) },
      wide: { name: '横長', cm: [30, 21], path: rr(40, 150, 640, 420, 20) }
    } },
    key: { name: '木札', text:'', size:48, motif:'中央のロゴ', shapes: {
      tag: { name: '角札', cm: [4.5, 9], path: rr(210, 60, 300, 600, 30), holes: circle(360, 125, 28) },
      round: { name: '丸', cm: [6, 6], path: circle(360, 360, 290), holes: circle(360, 130, 28) }
    } },
    ornament: { name:'木製オーナメント', text:'', size:48, motif:'雪の結晶', shapes:{
      star: { name:'星', path:star, holes:circle(360,134,18) },
      round: { name:'丸', path:circle(360,360,305), holes:circle(360,110,18) }
    } },
    pet: { name:'ペット用チャーム', text:'MUGI', size:80, shapes:{
      bone: { name:'犬用・骨形', path:bone, holes:circle(360,295,15) },
      fish: { name:'猫用・魚形', path:fish, holes:circle(320,265,15) }
    } },
    magnet: { name: 'マグネット', text: '', size: 60, motif:'キツネと森の絵柄', anyShape: true, shapes: {
      round: { name: '丸', cm: [6, 6], path: circle(360, 360, 290) },
      square: { name: '角', cm: [6, 6], path: rr(100, 100, 520, 520, 48) },
      wide: { name: '横長', cm: [7, 4], path: rr(50, 190, 620, 340, 36) },
      ...orderShapes(false, [6, 6])
    } },
    qr: { name: 'QRコードプレート', text: 'Instagram', size: 40, textY: 505, qr: true, shapes: {
      square: { name: '角（台座付き）', cm: [12, 12], path: rr(90, 40, 540, 540, 36), base: rr(150, 560, 420, 90, 14) },
      round: { name: '丸（台座付き）', cm: [12, 12], path: circle(360, 310, 275), base: rr(170, 560, 380, 90, 14) }
    } }
  };
  const WOODS = { nara: 'ナラ', tamo: 'タモ', kaba: 'シラカバ', cherry: 'チェリー', walnut: 'ウォールナット' };

  const cv = $('bench'), g = cv.getContext('2d'), form = $('benchForm');
  const states = {};
  let key = 'coaster', base = null, baseKey = '', raf, drag = null;
  const state = () => states[key] ??= {
    shape: Object.keys(PRODUCTS[key].shapes)[0],
    texts: [
      ...(PRODUCTS[key].qr ? [{ type: 'qr', value: instagram, size: 300, x: 360, y: 290 }] : []),
      { value: PRODUCTS[key].text, font: 'mincho', size: PRODUCTS[key].size, x: 360, y: PRODUCTS[key].textY || 380, vert: false }
    ],
    motif: !!PRODUCTS[key].motif, sel: 0
  };
  const shapeOf = () => PRODUCTS[key].shapes[state().shape];
  // 形の外枠（寸法線と、文字の大きさの cm 換算に使う）
  const bounds = new Map();
  function extent() {
    const id = key + state().shape;
    if (!bounds.has(id)) {
      const c = make(S, S).getContext('2d');
      c.beginPath(); shapeOf().path(c); c.fill();
      const d = c.getImageData(0, 0, S, S).data;
      let x0 = S, y0 = S, x1 = 0, y1 = 0;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (d[(y * S + x) * 4 + 3] > 127) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      bounds.set(id, { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
    }
    return bounds.get(id);
  }
  const customSize = k => k === 'pet' || k === 'ornament';
  const cmOf = px => (px * shapeOf().cm[1] / extent().h).toFixed(1);
  function dimensions() {
    if (key === 'pet' || key === 'ornament') return;
    const b = extent(), [w, h] = shapeOf().cm;
    const x0 = OX + b.x * K, x1 = OX + (b.x + b.w) * K, y0 = OY + b.y * K, y1 = OY + (b.y + b.h) * K;
    const lx = x0 - 26, by = Math.min(S - 46, OY + Math.max(b.y + b.h, shapeOf().base ? 655 : 0) * K + 24);
    g.save();
    g.strokeStyle = g.fillStyle = '#f2d3a2'; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0, by); g.lineTo(x1, by); g.moveTo(x0, by - 10); g.lineTo(x0, by + 10); g.moveTo(x1, by - 10); g.lineTo(x1, by + 10);
    g.moveTo(lx, y0); g.lineTo(lx, y1); g.moveTo(lx - 10, y0); g.lineTo(lx + 10, y0); g.moveTo(lx - 10, y1); g.lineTo(lx + 10, y1);
    g.stroke();
    g.font = '700 30px "Zen Kaku Gothic New", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`横 約${w}cm`, (x0 + x1) / 2, by + 26);
    g.translate(lx - 24, (y0 + y1) / 2); g.rotate(-Math.PI / 2); g.fillText(`縦 約${h}cm`, 0, 0);
    g.restore();
  }
  const current = () => state().texts[state().sel];

  function board() {
    const wood = new FormData(form).get('wood'), shape = shapeOf();
    const id = key + state().shape + wood;
    if (id === baseKey) return base;
    baseKey = id; base = make(S, S);
    const b = base.getContext('2d');
    b.save(); b.shadowColor = '#000a'; b.shadowBlur = 24; b.shadowOffsetY = 10;
    b.beginPath(); shape.path(b); b.fillStyle = '#7a5130'; b.fill(); b.restore();
    b.save(); b.beginPath(); shape.path(b); b.clip(); plank(b, S, S, wood, 12); b.restore();
    if (shape.holes) {
      b.globalCompositeOperation = 'destination-out';
      b.beginPath(); shape.holes(b); b.fill();
      b.globalCompositeOperation = 'source-over';
    }
    return base;
  }

  // 文字の大きさ（当たり判定とはみ出し確認に使う）
  function box(t) {
    if (t.type) return { x: t.x - t.size / 2, y: t.y - t.size / 2, w: t.size, h: t.size };
    g.font = fontOf(t);
    const chars = [...t.value];
    const w = t.vert ? t.size : g.measureText(t.value).width;
    const h = t.vert ? chars.length * t.size * 1.08 : t.size;
    return { x: t.x - w / 2, y: t.y - h / 2, w, h };
  }
  // QRコードは入力されたURLから作る
  const codes = new Map();
  function code(url) {
    if (!codes.has(url)) {
      let m = null;
      try { if (url.trim()) m = QRCore.create(url.trim(), { errorCorrectionLevel: 'M' }).modules; } catch {}
      codes.set(url, m);
    }
    return codes.get(url);
  }
  function write(c, t) {
    if (t.type) {
      const m = code(t.value);
      if (!m) return;
      const d = t.size / m.size, x0 = t.x - t.size / 2, y0 = t.y - t.size / 2;
      for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.get(y, x)) c.fillRect(x0 + x * d, y0 + y * d, d + 0.3, d + 0.3);
      return;
    }
    c.font = fontOf(t); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (!t.vert) return c.fillText(t.value, t.x, t.y);
    const chars = [...t.value], step = t.size * 1.08;
    chars.forEach((ch, i) => {
      const y = t.y + (i - (chars.length - 1) / 2) * step;
      c.save(); c.translate(t.x, y);
      if (/[ー\-―〜～()（）「」]/.test(ch)) c.rotate(Math.PI / 2);
      c.fillText(ch, 0, 0); c.restore();
    });
  }

  function outside(t) {
    const shape = shapeOf(), b = box(t), m = 2;
    const probe = make(S, S).getContext('2d');
    probe.beginPath(); shape.path(probe);
    const top = t.type ? 0 : 0.2;
    const corners = [[b.x + m, b.y + m + b.h * top], [b.x + b.w - m, b.y + m + b.h * top], [b.x + m, b.y - m + b.h * (1 - top)], [b.x + b.w - m, b.y - m + b.h * (1 - top)]];
    return corners.some(([x, y]) => !probe.isPointInPath(x, y));
  }

  // 写真と同じモチーフを簡略化した刻印の見本。文字とは別に表示を切り替える。
  const brand = new Image();
  brand.onload = refresh;
  brand.src = 'img/mark-tk.png';
  function motif(c) {
    c.save();
    c.shadowBlur = 0;
    c.strokeStyle = c.fillStyle; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round';
    if ((key === 'tray' || key === 'key') && brand.naturalWidth) {
      if (key === 'key') c.drawImage(brand,254,305,212,144);
      else {
        const [x,y] = { rectangle:[524,474], grip:[500,520], paddle:[406,506] }[state().shape];
        c.drawImage(brand,x,y,122,83);
      }
      c.globalCompositeOperation = 'source-in';
      c.fillRect(0,0,S,S);
    } else if (key === 'coaster') {
      c.translate(360,360);
      for (const dir of [-1,1]) {
        c.save(); c.scale(dir,1);
        c.beginPath(); c.arc(0,0,242,-1.36,1.66); c.stroke();
        for (let i=0; i<14; i++) {
          c.save(); c.rotate(1.5-i*.21); c.translate(242,0);
          c.beginPath(); c.ellipse(i%2 ? -17 : 17,-21,9,28,i%2 ? -.66 : .66,0,TAU); c.fill();
          if (i%3 === 0) { c.beginPath(); c.arc(-22,12,7,0,TAU); c.fill(); }
          c.restore();
        }
        c.restore();
      }
    } else if (key === 'ornament') {
      c.translate(360,392);
      for (let i=0;i<6;i++) {
        c.rotate(TAU/6); c.beginPath(); c.moveTo(0,0); c.lineTo(0,-154);
        for (const y of [-65,-105]) { c.moveTo(-30,y-28); c.lineTo(0,y); c.lineTo(30,y-28); }
        c.stroke();
      }
    } else if (key === 'magnet') {
      c.stroke(new Path2D('M207 405 Q215 288 345 322 Q411 257 475 329 L523 285 L503 405 Q463 482 345 467 Q211 475 207 405 Z M350 386 L328 282 L401 341 M353 399 Q412 445 480 392 M380 372 q13 15 28 0 M446 372 q13 15 28 0 M354 401 Q257 363 240 421 Q274 471 418 432'));
      c.beginPath(); c.arc(421,398,9,0,TAU); c.fill();
      for (const x of [235,288,472]) {
        const y = x === 288 ? 190 : 220;
        c.beginPath(); c.moveTo(x,y); c.lineTo(x,310);
        for(let j=1;j<=3;j++){ c.moveTo(x-11*j,y+j*30); c.lineTo(x,y+j*22-20); c.lineTo(x+11*j,y+j*30); }
        c.stroke();
      }
    }
    c.restore();
  }
  function draw(progress = 1, guides = true) {
    const st = state();
    g.clearRect(0, 0, S, S);
    if (!guides) { g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, S, S); }
    g.save(); g.translate(OX, OY); g.scale(K, K);
    g.drawImage(board(), 0, 0);
    const art = make(S, S), a = art.getContext('2d');
    // 色の濃いウォールナットは、縁を明るくして刻印を見せる
    const dark = new FormData(form).get('wood') === 'walnut';
    a.fillStyle = dark ? '#140701' : '#3b1b0a'; a.shadowColor = dark ? '#e2b485' : '#8a4a1c'; a.shadowBlur = dark ? 4 : 6;
    if (st.motif) motif(a);
    if (key === 'pet' && st.shape === 'fish') { a.beginPath(); a.arc(132,360,12,0,TAU); a.fill(); }
    st.texts.forEach(t => write(a, t));
    a.globalCompositeOperation = 'destination-in'; a.shadowBlur = 0; // 板の外は焼けない
    const mask = make(S, S), m = mask.getContext('2d');
    m.beginPath(); shapeOf().path(m); m.fill();
    a.drawImage(mask, 0, 0);
    const y = progress * S;
    if (y > 0) g.drawImage(art, 0, 0, S, y, 0, 0, S, y);
    if (progress < 1) {
      const x = (performance.now() * 1.7) % S;
      g.fillStyle = 'rgba(255,80,30,.35)'; g.fillRect(0, y - 2, S, 4);
      const glow = g.createRadialGradient(x, y, 0, x, y, 40);
      glow.addColorStop(0, '#fff'); glow.addColorStop(1, 'rgba(255,90,20,0)');
      g.fillStyle = glow; g.fillRect(x - 40, y - 40, 80, 80);
    } else if (guides && current().value) {
      const b = box(current());
      g.save(); g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = '#e5561f';
      g.strokeRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16); g.restore();
    }
    if (shapeOf().base) { // 台座
      g.save(); g.beginPath(); shapeOf().base(g); g.fillStyle = '#6d4526'; g.shadowColor = '#000a'; g.shadowBlur = 16; g.fill();
      g.clip(); g.globalAlpha = 0.45; g.drawImage(board(), 0, 0); g.restore();
      g.fillStyle = '#0006'; g.fillRect(150, 566, 420, 10);
    }
    g.restore();
    dimensions();
    const t = current();
    $('sizeLabel').textContent = customSize(key) ? '文字の大きさ' : t.type ? `大きさ（1辺 約${cmOf(t.size)}cm）` : `大きさ（文字の高さ 約${cmOf(t.size)}cm）`;
    const qr = st.texts.find(t => t.type);
    $('warn').textContent = st.texts.some(t => t.value && outside(t)) ? '板からはみ出しています。位置か大きさを調整してください。'
      : qr && !code(qr.value) ? 'QRコードにするURLを入力してください（長すぎる場合も作れません）。'
      : qr && dark ? 'ウォールナットは色が濃いため、QRコードが読み取りにくくなります。明るい樹種をおすすめします。' : '';
  }

  // 書体は使う文字の分だけ読み込まれるので、読み込めたら描き直す
  function refresh() {
    cancelAnimationFrame(raf);
    draw();
    Promise.all(state().texts.filter(t => !t.type).map(t => document.fonts.load(fontOf(t), t.value || 'あ'))).then(() => draw(), () => {});
  }

  function chip(label, on, click) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', on); b.onclick = click;
    return b;
  }
  function renderTexts() {
    const st = state();
    $('texts').replaceChildren(...st.texts.map((t, i) => chip(t.type ? 'QRコード' : t.value || '（空の文字）', i === st.sel, () => { st.sel = i; sync(); })));
    $('addText').disabled = st.texts.length >= 8;
    $('delText').disabled = st.texts.length <= 1 || !!current().type;
  }
  // 選んでいる商品と文字の内容を、操作欄に反映する
  function sync() {
    const t = current();
    $('shapes').replaceChildren(...Object.entries(PRODUCTS[key].shapes).map(([k, s]) =>
      chip(s.name, k === state().shape, () => { state().shape = k;
        if (key === 'pet' && !state().edited) state().texts[0].value = k === 'fish' ? 'SORA' : 'MUGI';
        sync(); })));
    $('motifRow').hidden = !PRODUCTS[key].motif;
    $('motifLabel').textContent = (PRODUCTS[key].motif || '') + 'の見本を表示';
    $('motif').checked = state().motif;
    const isQr = !!t.type;
    $('eTextLabel').textContent = isQr ? 'InstagramやホームページのURL' : '刻む文字';
    $('eText').maxLength = isQr ? 200 : 30;
    $('eText').value = t.value;
    $('fontRow').hidden = $('vertRow').hidden = isQr;
    Object.assign($('eSize'), isQr ? { min: 160, max: 440 } : { min: 16, max: 160 });
    $('eSize').value = t.size;
    if (!isQr) { $('eFont').value = t.font; $('eVert').checked = t.vert; }
    renderTexts();
    $('wishRow').hidden = !shapeOf().free;
    $('eWish').value = state().wish || '';
    $('shapeHint').hidden = !PRODUCTS[key].anyShape;
    refresh();
  }

  for (const [k, f] of Object.entries(FONTS)) $('eFont').add(new Option(f.name, k));

  $('motif').onchange = e => { state().motif = e.target.checked; refresh(); };
  $('eText').oninput = e => { state().edited = true; current().value = e.target.value; renderTexts(); refresh(); };
  $('eFont').onchange = e => { current().font = e.target.value; refresh(); };
  $('eSize').oninput = e => { current().size = +e.target.value; refresh(); };
  $('eVert').onchange = e => { current().vert = e.target.checked; refresh(); };
  $('eWish').oninput = e => state().wish = e.target.value;
  form.querySelectorAll('[name=wood]').forEach(r => r.onchange = refresh);
  $('addText').onclick = () => {
    const st = state();
    st.texts.push({ value: '文字', font: current().font || 'mincho', size: 40, x: 360, y: Math.min(620, 440 + st.texts.length * 30), vert: false });
    st.sel = st.texts.length - 1;
    sync();
    $('eText').select();
  };
  $('delText').onclick = () => { const st = state(); st.texts.splice(st.sel, 1); st.sel = 0; sync(); };

  // ドラッグと矢印キーで移動
  const point = e => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width * S - OX) / K, ((e.clientY - r.top) / r.height * S - OY) / K]; };
  const move = (t, x, y) => { t.x = Math.round(Math.max(0, Math.min(S, x))); t.y = Math.round(Math.max(0, Math.min(S, y))); };
  cv.addEventListener('pointerdown', e => {
    const [x, y] = point(e), st = state();
    const hit = st.texts.findLastIndex(t => { const b = box(t); return x > b.x - 20 && x < b.x + b.w + 20 && y > b.y - 20 && y < b.y + b.h + 20; });
    if (hit >= 0) st.sel = hit; else move(current(), x, y); // 何もない所を押すと、そこへ移動
    drag = [x - current().x, y - current().y];
    cv.setPointerCapture(e.pointerId);
    sync();
  });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = point(e); move(current(), x - drag[0], y - drag[1]); draw(); });
  for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => drag = null);
  cv.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = e.shiftKey ? 30 : 6, t = current();
    move(t, t.x + d[0] * n, t.y + d[1] * n);
    draw();
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    if (still) return draw();
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 2600);
      draw(k);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    step();
  });

  const image = () => { cancelAnimationFrame(raf); draw(1, false); const url = cv.toDataURL('image/png'); draw(); return url; };
  $('saveImg').onclick = () => {
    const a = document.createElement('a');
    a.href = image(); a.download = `meire-${key}.png`; a.click();
  };
  const place = t => `${t.y < 300 ? '上' : t.y > 420 ? '下' : '中ほど'}・${t.x < 300 ? '左' : t.x > 420 ? '右' : '中央'}`;
  // 注文として送る文章
  function spec() {
    const st = state();
    let count = 0;
    const lines = st.texts.filter(t => t.value).map(t => t.type
      ? `QRコードのURL：${t.value}（1辺 約${cmOf(t.size)}cm／${place(t)}）`
      : `文字${++count}：${t.value}（${FONTS[t.font].name}／${customSize(key) ? '' : '文字の高さ 約'+cmOf(t.size)+'cm／'}${place(t)}${t.vert ? '／縦書き' : ''}）`);
    return [`商品：${PRODUCTS[key].name}`, `形：${shapeOf().free ? `オーダー（${st.wish || '相談して決めたい'}）` : shapeOf().name}`,
      customSize(key) ? '大きさ：相談して決定' : `大きさの目安：横 約${shapeOf().cm[0]}cm × 縦 約${shapeOf().cm[1]}cm`, `樹種：${WOODS[new FormData(form).get('wood')]}`, ...lines,
      st.motif ? '図案の希望：' + PRODUCTS[key].motif + '（詳細は相談）' : '',
      $('eArt').checked ? 'ロゴ・写真・イラストの刻印も相談したいです。' : ''].filter(Boolean).join('\n');
  }

  sync();
  document.fonts.ready.then(refresh);

  // カートに並べる小さな画像
  function thumb() {
    const small = make(160, 160), c = small.getContext('2d');
    cancelAnimationFrame(raf); draw(1, false);
    c.drawImage(cv, 0, 0, 160, 160); draw();
    return small.toDataURL('image/jpeg', 0.8);
  }

  return {
    instagram, spec,
    thumb,
    name: () => PRODUCTS[key].name,
    info: k => Object.values(PRODUCTS[k].shapes).filter(s => !s.free).map(s => customSize(k) ? s.name+'：サイズはご相談ください' : `${s.name}：横 約${s.cm[0]}cm × 縦 約${s.cm[1]}cm`),
    open(k) {
      key = k; sync();
      $('laserTitle').textContent = `${PRODUCTS[k].name}の仕上がり`;
      $('laser').showModal();
      $('laser').scrollTop = 0;
    }
  };
})();
