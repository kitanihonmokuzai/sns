// 「一本の木の行き先」：一本の丸太が、板 → 乾燥材 → 端材 → 薪の焚き火 / レーザー加工の木製品へ分かれていく物語。
// Canvas 2D の簡易3D。すべての姿勢は「進行度 p（0〜6）」だけで決まる関数なので、スクロールを戻しても、速く動かしても、破綻した中間状態になりません。
//   p = 0 丸太 / 1 製材 / 2 乾燥・保管 / 3 端材 / 4 薪（焚き火） / 5 レーザー加工 / 6 完成
(() => {
  'use strict';
  const { make, rng, plank, logSlice } = window.wood;
  const cv = document.getElementById('rings'), story = document.getElementById('story');
  if (!cv || !story) return;
  const g = cv.getContext('2d');
  const still = window.knStill, lite = window.knLite;
  const S = 900, TAU = Math.PI * 2, MAXP = 6;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---- イージング（動きの種類ごとに使い分ける） ----
  const EASE = {
    lin: t => t,
    inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), // 板材・カメラ
    out3: t => 1 - Math.pow(1 - t, 3),                                       // 滑って止まる
    out2: t => 1 - (1 - t) * (1 - t),
    sine: t => -(Math.cos(Math.PI * t) - 1) / 2,                              // 光
    fall: t => (t < 0.6 ? (t / 0.6) * (t / 0.6) : 1 - 0.09 * Math.sin(Math.PI * (t - 0.6) / 0.4)),             // 落下 → 軽く跳ねて止まる
  };

  // ---- 形：ゆらぎのある丸太を板・割り材に切り分ける ----
  const R = 150, L = 540, GY = 200, CY = GY - R, STRIPS = 6, H = (2 * R) / STRIPS;
  const bump = a => 1 + 0.035 * Math.sin(3 * a + 1.2) + 0.022 * Math.sin(5 * a + 0.4) + 0.014 * Math.sin(9 * a + 2.1);
  const NSEG = lite ? 40 : 60;
  const circle = Array.from({ length: NSEG }, (_, i) => { const a = (i / NSEG) * TAU, r = R * bump(a); return [Math.cos(a) * r, Math.sin(a) * r]; });
  const clip = (poly, axis, limit, sign) => {
    const out = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const da = (limit - a[axis]) * sign, db = (limit - b[axis]) * sign;
      if (da >= 0) out.push(a);
      if (da * db < 0) out.push([a[0] + (b[0] - a[0]) * da / (da - db), a[1] + (b[1] - a[1]) * da / (da - db)]);
    });
    return out;
  };
  const yb = s => -R + s * H;

  // ---- 表面の模様（最初に一度だけ作る。毎フレームは作り直さない） ----
  const end = make(512, 512); logSlice(end.getContext('2d'), 512, 7, 1, false);
  { // 木口に、ひびと節を足して表情を出す
    const x = end.getContext('2d'), r = rng(5);
    x.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      let a = r() * TAU, d = 20 + r() * 40, px = 256 + Math.cos(a) * d, py = 256 + Math.sin(a) * d;
      x.strokeStyle = `rgba(52,26,10,${0.45 + r() * 0.25})`; x.lineWidth = 1.2 + r() * 1.6;
      x.beginPath(); x.moveTo(px, py);
      for (let j = 0; j < 7; j++) { a += (r() - 0.5) * 0.5; d += 20 + r() * 18; x.lineTo(256 + Math.cos(a) * d, 256 + Math.sin(a) * d); }
      x.stroke();
    }
    const kx = 330, ky = 190;
    for (let k = 4; k > 0; k--) { x.fillStyle = k % 2 ? 'rgba(80,40,16,.55)' : 'rgba(150,92,48,.6)'; x.beginPath(); x.ellipse(kx, ky, 5 + k * 4, 4 + k * 3, 0.5, 0, TAU); x.fill(); }
  }
  const bark = make(512, 128);
  {
    const b = bark.getContext('2d'), r = rng(31);
    b.fillStyle = '#4b3324'; b.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 46; i++) { // 縦に走る樹皮の割れ目と、盛り上がり
      const y = r() * 128, amp = 2 + r() * 5, ph = r() * TAU;
      b.strokeStyle = i % 3 ? `rgba(18,9,4,${0.35 + r() * 0.4})` : `rgba(165,124,90,${0.18 + r() * 0.25})`;
      b.lineWidth = 1 + r() * 3.2;
      b.beginPath();
      for (let x = 0; x <= 512; x += 16) b.lineTo(x, y + Math.sin(x / 90 + ph) * amp);
      b.stroke();
    }
    for (let i = 0; i < 18; i++) { b.fillStyle = `rgba(92,104,54,${0.1 + r() * 0.14})`; b.beginPath(); b.ellipse(r() * 512, r() * 128, 10 + r() * 26, 4 + r() * 8, 0, 0, TAU); b.fill(); }
  }
  const side = make(512, 128); plank(side.getContext('2d'), 512, 128, 'nara', 21);
  const cutTex = make(512, 128); plank(cutTex.getContext('2d'), 512, 128, 'nara', 44);
  const stickTex = make(512, 64); plank(stickTex.getContext('2d'), 512, 64, 'tamo', 12);
  const metal = make(64, 64);
  { const m = metal.getContext('2d'); const gr = m.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#7d858b'); gr.addColorStop(1, '#3d4348'); m.fillStyle = gr; m.fillRect(0, 0, 64, 64); }
  const dark = make(64, 64);
  { const m = dark.getContext('2d'); m.fillStyle = '#2b2622'; m.fillRect(0, 0, 64, 64); }

  // 柱状の部品。断面 sec は [z, y]、長さ方向は x。切り口（cut）以外は樹皮として貼る
  function prism(sec, len, origin, o = {}) {
    const zc = sec.reduce((s, p) => s + p[0], 0) / sec.length, yc = sec.reduce((s, p) => s + p[1], 0) / sec.length;
    const n = sec.length, v = [], faces = [];
    for (const x of [-len / 2, len / 2]) for (const [z, y] of sec) v.push([x, y - yc, z - zc]);
    const uvEnd = o.endTex && o.endTex.width === 64 ? sec.map(([z,y]) => [32 + z*.18,32 + y*.6]) : sec.map(([z, y]) => [256 + (z / R) * 225, 256 + (y / R) * 225]);
    faces.push({ i: sec.map((_, k) => k), uv: uvEnd, tex: o.endTex || end });
    faces.push({ i: sec.map((_, k) => 2 * n - 1 - k), uv: [...uvEnd].reverse(), tex: o.endTex || end });
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, a = sec[k], b = sec[m];
      const isCut = o.cutTest ? o.cutTest(a, b) : false;
      const u = Math.min(o.sideTex?.width || 512, (len / L) * 512), h = Math.max(6, Math.min(o.th || 128, Math.hypot(b[0] - a[0], b[1] - a[1])));
      const v0 = ((k * 23) + (o.vOff || 0)) % Math.max(1, (o.th || 128) - h + 1);
      faces.push({ i: [k, n + k, n + m, m], uv: [[0, v0], [u, v0], [u, v0 + h], [0, v0 + h]], tex: o.sideTex || (isCut ? o.cutTex || side : bark) });
    }
    return { v, faces, home: [origin, yc, zc], sec, len, zc, yc };
  }
  const rectSec = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

  // ---- 場面の部品と、7つの状態ごとの姿勢 ----
  // 姿勢 = [x, y, z, 回転x, 回転y, 回転z, 拡大]。回転xは部品の長さ方向を軸にした回転（転がり）
  const P = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => [x, y, z, rx, ry, rz, s];
  const pieces = [], rnd = rng(2025);

  const STACK = { x: -120, z: 30, s: 0.8 }, STACK_BACK = { x: -255, z: 180 };
  const BT = 50 * STACK.s, STK = 18;
  const order = [4, 3, 2, 1]; // 下から積む順番。上の2枚（0と5）が端材になり、次の板（1）が加工用になる
  const layerOf = s => order.indexOf(s);
  const stackY = l => GY - STK - BT / 2 - l * (BT + STK);
  const spreadY = s => -20 + (s - 2.5) * 66;
  const T = { x: 0, z: 0 }; // 焚き火の中心
  const TABLE = { x: 400, top: GY - 70 };

  const cutTestStrip = (s, halves) => (a, b) => {
    const near = (p, q) => Math.abs(p - q) < 0.02;
    for (const yv of [yb(s), yb(s + 1)]) if ((s > 0 || yv !== yb(0)) && (s < STRIPS - 1 || yv !== yb(STRIPS)) && near(a[1], yv) && near(b[1], yv)) return true;
    return halves && near(a[0], 0) && near(b[0], 0);
  };
  const stripSec = s => {
    let sec = circle;
    if (s > 0) sec = clip(sec, 1, yb(s), -1);
    if (s < STRIPS - 1) sec = clip(sec, 1, yb(s + 1), 1);
    return sec;
  };

  const board = {}, offcuts = [];
  let craft = null;
  for (let s = 0; s < STRIPS; s++) {
    const sec = stripSec(s), mid = -R + (s + 0.5) * H, ly = layerOf(s);
    if (s === 0 || s === STRIPS - 1) {
      // 外側の2枚は、後で端材になる4つの割り材に分けてある（最初は隙間なく並んで1枚の板に見える）
      for (const half of [1, -1]) for (const xs of [-1, 1]) {
        const pc = prism(clip(sec, 0, 0, half), L / 2, xs * L / 4, { cutTest: cutTestStrip(s, true) });
        const [hx, hy, hz] = pc.home, dy = hy - mid;
        const k = offcuts.length, col = k % 2, row = Math.floor(k / 2);
        // 平らな切断面を下に。乾燥中は脇にまとめ、次の場面で広げる。
        const rx = s === 0 ? 0 : Math.PI;
        const bottom = Math.max(...pc.v.map(v => v[1] * Math.cos(rx)));
        const rest = P(142 + col * 182, GY - bottom * .56, (row - 1.5) * 98, rx, (rnd() - .5) * .32, 0, .56);
        pc.name = 'offcut'; pc.idx = k;
        const aside = P(170 + col * 132, GY - (3-row)*26 - bottom*.45, 0, rx, 0, 0, .45);
        pc.kf = [P(hx, CY + hy, hz), P(hx * 1.08, spreadY(s) + dy, hz * 1.32), aside, rest, null, null, null];
        pc.rest = rest;
        offcuts.push(pc); pieces.push(pc);
      }
    } else {
      const pc = prism(sec, L, 0, { cutTest: cutTestStrip(s, false) });
      const [hx, hy, hz] = pc.home, dy = hy - mid;
      const sx = STACK.x + hx * STACK.s, sz = STACK.z + hz * STACK.s, sy = stackY(ly) + dy * STACK.s;
      pc.name = 'board'; pc.strip = s;
      const back = P(STACK_BACK.x, sy, STACK_BACK.z + hz * STACK.s, 0, 0, 0, STACK.s);
      pc.kf = [P(hx, CY + hy, hz), P(hx, spreadY(s) + dy, hz), P(sx, sy, sz, 0, 0, 0, STACK.s), P(sx, sy, sz, 0, 0, 0, STACK.s), back, back, back];
      if (s === 1) craft = pc;
      board[s] = pc; pieces.push(pc);
    }
  }
  // 加工用の板：移動先は加工台の上
  const BS = 0.41, CRAFT_X = TABLE.x - 49, CRAFT_Y = TABLE.top - (H * BS) / 2 - 1;
  {
    const k = craft.kf;
    k[5] = P(CRAFT_X, CRAFT_Y + (craft.yc - (-R + 1.5 * H)) * BS, 0, 0, 0, 0, BS); k[6] = k[5];
    
  }

  // 桟木（板と板の間に挟む）
  const sticks = [];
  for (let l = -1; l < 3; l++) for (const sx of [-0.4, -0.13, 0.13, 0.4]) {
    const pc = prism(rectSec(STK, STK), 2 * R * STACK.s + 40, 0, { sideTex: stickTex, th: 64, endTex: stickTex });
    const y = l < 0 ? GY - STK / 2 : stackY(l) - BT / 2 - STK / 2, x = STACK.x + sx * L * STACK.s;
    pc.name = 'stick'; pc.layer = l;
    pc.kf = [null, null, P(x, y, STACK.z, 0, Math.PI / 2), P(x, y, STACK.z, 0, Math.PI / 2),
      P(x + STACK_BACK.x - STACK.x, y, STACK_BACK.z, 0, Math.PI / 2)];
    pc.kf[5] = pc.kf[6] = pc.kf[4];
    sticks.push(pc); pieces.push(pc);
  }

  // 最初の工程は丸太の山。主役の1本（板・端材の部品でできた丸太）の後ろ・上に積み、
  // 板に挽く工程へ進む間に山の丸太が奥へ退いて消え、1本だけが残る。
  const pileLogs = [
    // [x, y, z, 拡大, 転がり, 長さ比]
    [-24, CY - 18, 218, 0.86, 0.7, 0.97],
    [30, CY - 30, 432, 0.8, 2.1, 0.93],
    [-12, CY - 214, 110, 0.84, 1.4, 0.95],
    [38, CY - 226, 324, 0.78, 3.0, 0.9],
    [4, CY - 404, 216, 0.8, 2.6, 0.92],
  ];
  pileLogs.forEach(([x, y, z, s, rx, len], idx) => {
    const pc = prism(circle, L * len, 0, {});
    pc.name = 'pile'; pc.idx = idx;
    const home = P(x, y, z, rx, 0, 0, s);
    const away = P(x - 46, y + 30, z + 120, rx + 0.9, 0, 0, s * 0.8);
    pc.kf = [home, away, away, away, away, away, away];
    pieces.push(pc);
  });

  // 主役の1本は板・端材の部品でできているため、そのままだと最初の工程から
  // カットする線が見えてしまう。線のない普通の丸太を同じ形で重ねて隠し、
  // 板に挽く工程で刃が通る頃に薄くして、下のカット線が現れるようにする。
  const heroLog = prism(circle, L, 0, {});
  heroLog.name = 'heroLog';
  heroLog.kf = Array(7).fill(P(0, CY, 0));
  pieces.push(heroLog);

  // 端材 → 薪：円錐形（ティピー）に組んで、中心で焚き火
  // 細く割った薪を放射状に並べる。断面の幅方向は円の接線に合わせる。
  offcuts.forEach((pc, n) => {
    const a = ([5,6,4,7,3,0,2,1][n] + .5) * TAU / 8;
    pc.angle = a;
    pc.kf[4] = P(89 * Math.cos(a), 91, 89 * Math.sin(a), 0, 0, 0, .92);
    pc.kf[5] = pc.kf[6] = pc.kf[4];
  });

  // レーザー加工台と、加工する品物
  const mk = (sec, len, tex, cutT) => prism(sec, len, 0, { sideTex: tex, endTex: tex, th: 64, cutTest: () => false });
  const TABLE_PL = GY - TABLE.top - 14;
  const table = mk(rectSec(238, 14), 340, dark), plinth = mk(rectSec(150, TABLE_PL), 280, dark);
  table.name = plinth.name = 'machine';
  const fixed = pose => Array(7).fill(pose);
  table.kf = fixed(P(TABLE.x, TABLE.top + 7, 0));
  plinth.kf = fixed(P(TABLE.x, TABLE.top + 14 + TABLE_PL / 2, 0));
  pieces.push(table, plinth);

  // 刻印用の面：板の上面（540×300）、コースター2枚（512×512）
  const W = 540, HC = 300;
  const boardBase = make(W, HC); plank(boardBase.getContext('2d'), W, HC, 'tamo', 9);
  const boardTop = make(W, HC);
  const hk = (window.wood.HOKKAIDO || []), hx = hk.map(a => a[0]), hy = hk.map(a => a[1]);
  const hx0 = Math.min(...hx), hx1 = Math.max(...hx), hy0 = Math.min(...hy), hy1 = Math.max(...hy);
  const hk2 = 274 / Math.max(hx1 - hx0, (hy1 - hy0) * 1.35);
  const path = hk.map(([lo, la]) => [W / 2 + (lo - (hx0 + hx1) / 2) * hk2 * .86, HC / 2 - (la - (hy0 + hy1) / 2) * hk2 * 1.35]);
  const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const pathLen = cum[cum.length - 1] || 1;
  const pathAt = d => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const k = clamp((d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1)); return [lerp(path[i - 1][0], path[i][0], k), lerp(path[i - 1][1], path[i][1], k), i]; };
  let boardDrawn = -1;
  const burnBoard = f => { // f: 0〜1。毎フレームではなく、進んだ時だけ描き直す
    const q = Math.round(f * 220); if (q === boardDrawn) return; boardDrawn = q;
    const c = boardTop.getContext('2d'); c.clearRect(0, 0, W, HC); c.drawImage(boardBase, 0, 0);
    if (!q || !path.length) return;
    const d = (q / 220) * pathLen, [px, py, last] = pathAt(d);
    c.lineCap = c.lineJoin = 'round';
    for (const [lw, col] of [[15, 'rgba(120,58,16,.32)'], [lite ? 9 : 7, '#351507']]) {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < last; i++) c.lineTo(path[i][0], path[i][1]);
      c.lineTo(px, py); c.stroke();
    }
  };
  // 板の上面に、刻印用の面を割り当てる
  const topFace = craft.faces.findIndex((f, i) => i > 1 && Math.abs(craft.sec[i - 2][1] - yb(1)) < 0.02 && Math.abs(craft.sec[(i - 1) % craft.sec.length][1] - yb(1)) < 0.02);
  let topSign = 1;
  if (topFace > 1) {
    const k = topFace - 2, m = (k + 1) % craft.sec.length;
    topSign = craft.sec[k][0] < craft.sec[m][0] ? 1 : -1;
    const v0 = topSign > 0 ? HC : 0, v1 = HC - v0;
    craft.faces[topFace].tex = boardTop; craft.faces[topFace].uv = [[0, v0], [W, v0], [W, v1], [0, v1]];
  }
  const boardLocal = (u, v) => { // 刻印面の(u,v) → 板の中心を原点にした座標
    const k = topFace - 2, m = (k + 1) % craft.sec.length, a = craft.sec[k], b = craft.sec[m];
    const t = topSign > 0 ? 1 - v / HC : v / HC;
    return [(u / W - 0.5) * L, craft.sec[k][1] - craft.yc, lerp(a[0], b[0], t) - craft.zc];
  };

  const coins = [];
  const coinFace = (kind) => {
    const c = make(512, 512), x = c.getContext('2d'); plank(x, 512, 512, 'tamo', kind ? 5 : 15);
    const art = make(512, 512), a = art.getContext('2d');
    a.strokeStyle = a.fillStyle = '#3b1b0a'; a.lineCap = 'round'; a.lineJoin = 'round';
    a.translate(256,256); a.rotate(Math.PI/2); a.scale(1/.86,1); a.translate(-256,-256);
    a.lineWidth = 13;
    if (!kind) {
      a.beginPath();
      for (const [u,v] of path) a.lineTo(256 + (u - W/2) * .82, 256 + (v - HC/2) * .82);
      a.closePath(); a.stroke();
    } else {
      for (let j = -1; j <= 1; j++) {
        a.beginPath();
        for (let t = -100; t <= 100; t += 4) a.lineTo(256 + t, 256 + j * 48 + Math.sin(t / 22) * 14);
        a.stroke();
      }
    }
    return { base: c, art, tex: make(512, 512), drawn: -1 };
  };
  const coinRedraw = (cn, f) => {
    const q = Math.round(f * 60); if (q === cn.drawn) return; cn.drawn = q;
    const x = cn.tex.getContext('2d'); x.clearRect(0, 0, 512, 512); x.drawImage(cn.base, 0, 0);
    if (q) { x.save(); x.beginPath(); x.rect(0, 132, 512, 248 * (q / 60)); x.clip(); x.drawImage(cn.art, 0, 0); x.restore(); }
  };
  const coinSec = Array.from({length: lite ? 24 : 36}, (_,i) => {
    const angle = TAU * i / (lite ? 24 : 36);
    return [93 * Math.cos(angle), 93 * Math.sin(angle)];
  });
  [0, 1].forEach(kind => {
    const cn = coinFace(kind), pc = prism(coinSec, 26, 0, { sideTex: side, endTex: cn.tex, th: 128 });
    pc.name = 'coin'; pc.cn = cn; 
    const cs = 0.42, py = TABLE.top - (26 * cs) / 2 - 1, cx = TABLE.x + 110, cz = kind ? 52 : -50;
    pc.kf = fixed(P(cx, py, cz, 0, 0, -Math.PI / 2, cs));
    coins.push(pc); pieces.push(pc);
    cn.kind = kind; coinRedraw(cn, 0);
  });

  // 加工機の可動部（橋・支柱・ヘッド）。位置は毎フレーム計算する
  const bridge = mk(rectSec(12, 12), 250, metal), postA = mk(rectSec(10, 10), 92, metal), postB = mk(rectSec(10, 10), 92, metal), head = mk(rectSec(24, 34), 24, metal);
  const rail = pz => {
    const r = mk(rectSec(8, 8), 330, metal);
    r.name = 'machine'; r.kf = fixed(P(TABLE.x, TABLE.top - 4, pz)); pieces.push(r);
  };
  rail(-112); rail(112);
  [bridge, postA, postB, head].forEach(pc => { pc.name = 'gantry';  pieces.push(pc); });

  const park = TABLE.x + 159;
  const CAM = [
    { x: 0, y: 45, z: 0, yaw: -.62, pitch: .32, zoom: 1.24 },
    { x: 0, y: -20, z: 0, yaw: -.51, pitch: .29, zoom: 1.12 },
    { x: -8, y: 78, z: 12, yaw: -.33, pitch: .42, zoom: 1.06 },
    { x: 30, y: 103, z: 0, yaw: -.19, pitch: .61, zoom: .98 },
    { x: 0, y: 48, z: 0, yaw: -.05, pitch: .31, zoom: 1.89 },
    { x: TABLE.x, y: 118, z: 0, yaw: -.06, pitch: 1.13, zoom: 2.15 },
    { x: 195, y: 79, z: 0, yaw: -.11, pitch: .76, zoom: 1.07 },
  ];
  const tseg = t => clamp((t - .1) / .8);
  const ramp = (p,a,b) => EASE.sine(clamp((p-a)/(b-a)));
  const mixPose = (a,b,t) => a.map((v,k) => lerp(v,b[k],t));
  const slideAt = p => 130 * (1 - ramp(p,4.12,4.62));
  function poseOf(pc,p) {
    const k = pc.kf;
    if (pc.name === 'machine' || pc.name === 'coin') {
      if (p <= 4.12) return null;
      const pose = k[5].slice();
      pose[0] += slideAt(p);
      return pose;
    }
    if (pc.name === 'pile') {
      if (p >= 0.55) return null;
      return mixPose(k[0], k[1], ramp(p, 0.05 + pc.idx * 0.025, 0.4 + pc.idx * 0.025));
    }
    if (pc.name === 'heroLog') return p < 0.6 ? k[0].slice() : null;
    if (p <= 1) return pc.name === 'stick' ? null : mixPose(k[0],k[1],ramp(p,.48,.94));
    if (pc.name === 'offcut') {
      if (p < 2) {
        const t = ramp(p,1.04,1.88);
        const pose = mixPose(k[1],k[2],t);
        pose[1] = lerp(k[1][1],k[2][1],ramp(t,.45,1));
        pose[3] *= ramp(t,.5,1);
        return pose;
      }
      if (p < 3) {
        const t = clamp((p-2.05-(7-pc.idx)*.045)/.59);
        pc._tp = t;
        const pose = mixPose(k[2],k[3],ramp(t,0,.6));
        pose[1] = lerp(k[2][1],k[3][1],EASE.fall(t)) - 32*Math.sin(Math.PI*clamp(t/.6))**2;
        return pose;
      }
      const t = ramp(p,3.02 + pc.idx*.021,3.78 + pc.idx*.021);
      const pose = mixPose(k[3],k[4],t);
      pose[1] -= (46 + pc.idx*7) * Math.sin(Math.PI*t);
      pc.lean = t;
      return pose;
    }
    if (p < 2) {
      const layer = pc.name === 'stick' ? pc.layer + 1 : layerOf(pc.strip);
      if (pc.name === 'stick') {
        const pose = k[2].slice();
        pose[6] = ramp(p,1.21 + .14*layer,1.4 + .14*layer);
        return pose;
      }
      const pose = mixPose(k[1],k[2],ramp(p,1.03,1.43));
      pose[1] = lerp(k[1][1],k[2][1],ramp(p,1.28+.14*layer,1.55+.14*layer));
      return pose;
    }
    if (pc === craft && p >= 4) {
      const pose = mixPose(k[4],k[5],ramp(p,4.04,4.76));
      pose[1] -= 85 * Math.sin(Math.PI*ramp(p,4.04,4.76));
      return pose;
    }
    return mixPose(k[3],k[4],ramp(p,3.23,3.8));
  }

  function camOf(p) {
    const i = Math.min(5, Math.floor(p)), t = EASE.sine(tseg(p - i)), a = CAM[i], b = CAM[i + 1];
    const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t);
    // 搬送の途中だけ広く取り、加工台に着いてから寄る。
    if (i === 3) {
      o.zoom = lerp(a.zoom,b.zoom,ramp(p,3.32,3.92));
      o.x += 92 * Math.sin(Math.PI*ramp(p,3.21,3.84));
    }
    if (i === 4) {
      o.x = lerp(a.x,b.x,ramp(p,4.11,4.71));
      o.zoom = lerp(a.zoom,.77,ramp(p,4.03,4.31)) + (b.zoom-.77)*ramp(p,4.4,4.91);
    }
    if (i === 5) {
      o.x = lerp(a.x,b.x,ramp(p,5.1,5.47));
      o.zoom = lerp(a.zoom,b.zoom,ramp(p,5.04,5.44));
    }
    return o;
  }

  // ---- 描画の土台（平行投影・光・影） ----
  const rot = ([x, y, z], rx, ry, rz) => {
    let c = Math.cos(rx), s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(ry); s = Math.sin(ry); [x, z] = [x * c + z * s, z * c - x * s];
    c = Math.cos(rz); s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c];
    return [x, y, z];
  };
  let cam = CAM[0], camYaw = 0;
  const toView = w => {
    let [x, y, z] = rot([w[0] - cam.x, w[1] - cam.y, w[2] - cam.z], 0, camYaw, 0);
    [y, z] = [y * Math.cos(cam.pitch) - z * Math.sin(cam.pitch), y * Math.sin(cam.pitch) + z * Math.cos(cam.pitch)];
    return [x, y, z];
  };
  const proj = v => { const f = cam.zoom * fit; return [S / 2 + v[0] * f, S / 2 + v[1] * f, v[2]]; };
  let fit = 1;
  const LIGHT = (() => { const l = [-0.45, -0.72, -0.52], n = Math.hypot(...l); return l.map(v => v / n); })(); // 画面の左上手前から

  function worldVerts(pc, pose) {
    const [px, py, pz, rx, ry, rz, sc] = pose;
    if (pc.name === 'offcut' && pShown >= 3) {
      const t = pc.lean, a = pc.angle, c = Math.cos(a), s = Math.sin(a);
      const tilt = -1.05 * t, yaw = lerp(ry, Math.atan2(s,-c), t);
      // 先端に向けて細くし、外周に脚を開く。
      const parts = pc.v.map(([x,y,z]) => {
        const taper = 1 - t * (.68 + .19 * x / 135);
        const q = rot([x, y*(1-.26*t), z*taper], rx + Math.PI*t, 0, tilt);
        return rot(q,0,yaw,0).map(v => v*sc);
      });
      const floor = GY - Math.max(...parts.map(v=>v[1]));
      return parts.map(([x,y,z])=>[px+x,lerp(py,floor,t)+y,pz+z]);
    }
    return pc.v.map(v => { const q = rot([v[0] * sc, v[1] * sc, v[2] * sc], rx, ry, rz); return [q[0] + px, q[1] + py, q[2] + pz]; });
  }
  const paintFace = (pts, uv, tex, shade) => {
    g.save();
    g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.clip();
    const n = pts.length, a = 0, b = Math.floor(n / 3), c = Math.floor((n * 2) / 3);
    const [u0, v0] = uv[a], [u1, v1] = uv[b], [u2, v2] = uv[c];
    const det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
    if (Math.abs(det) > 1e-3) {
      const m = k => {
        const d1 = pts[b][k] - pts[a][k], d2 = pts[c][k] - pts[a][k];
        const mu = (d1 * (v2 - v0) - d2 * (v1 - v0)) / det, mv = (d2 * (u1 - u0) - d1 * (u2 - u0)) / det;
        return [mu, mv, pts[a][k] - mu * u0 - mv * v0];
      };
      const X = m(0), Y = m(1);
      g.transform(X[0], Y[0], X[1], Y[1], X[2], Y[2]);
      g.drawImage(tex, 0, 0);
    }
    g.restore();
    g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.closePath();
    if (shade > 0) { g.fillStyle = `rgba(255,214,150,${shade})`; g.fill(); } else if (shade < 0) { g.fillStyle = `rgba(22,9,0,${-shade})`; g.fill(); }
    g.lineJoin = 'round'; g.lineWidth = 1.65; g.strokeStyle = 'rgba(44,21,8,.8)'; g.stroke();
  };

  // 乱数（粒子用）：毎フレーム作り直さず、固定の表から読む
  const PR = Array.from({ length: 96 }, (_, i) => { const r = rng(900 + i); return [r(), r(), r(), r()]; });

  // ---- 状態 ----
  let pShown = 0, pTarget = 0, intro = still ? 1 : 0, introT = 0, engrT = 0;
  let visible = false, running = false, rafId = 0, last = 0, playFrom = null, ctxLost = false;
  const E_TOTAL = 3.8;
  const arts = [...story.querySelectorAll('[data-step]')];
  let activeStep = -1;
  function highlight(p) {
    const step = Math.round(p);
    if (step === activeStep) return;
    activeStep = step;
    arts.forEach((art,i) => art.classList.toggle('on',i === step));
  }
  const DPR_MAX = lite ? 1.5 : 2;


  function sizeCanvas() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX), px = Math.max(240, Math.round(r.width * dpr));
    if (cv.width !== px) { cv.width = cv.height = px; }


  }

  const stepsBox = document.getElementById('storySteps');
  function readScroll() {
    if (playFrom) return;
    // 横スクロールの位置で進行度を決める（カードの中心が箱の左寄りに来た工程を現在地とする）
    let p = 0;
    if (stepsBox && arts.length > 1) {
      const box = stepsBox.getBoundingClientRect();
      const mid = box.left + Math.min(190, box.width * 0.4);
      const centers = arts.map(s => { const b = s.getBoundingClientRect(); return b.left + b.width / 2; });
      for (let i = 0; i < centers.length - 1; i++) if (mid > centers[i]) p = i + clamp((mid - centers[i]) / (centers[i + 1] - centers[i]));
    }
    if (stepsBox && stepsBox.scrollLeft >= stepsBox.scrollWidth - stepsBox.clientWidth - 4) p = MAXP;
    pTarget = still ? MAXP : clamp(p, 0, MAXP);
    highlight(p);
  }

  function particles(p, t) {
    if (still) return;

    // 製材のおが粉（丸太の山が退いた後、刃が通る位置から）
    if (p < 1.02) {
      const q = clamp((tseg(p) - 0.34) / 0.66);
      for (let c = 0; c < 5; c++) {
        const w0 = 0.04 + c * 0.095;
        for (let j = 0; j < (lite ? 4 : 8); j++) {
          const rr = PR[(c * 8 + j) % PR.length], sp = w0 + rr[0] * 0.08, age = (q - sp) / 0.14;
          if (age < 0 || age > 1) continue;
          const wy = CY + yb(c + 1), z = 170 - ((sp - w0) / 0.09) * 340, x = (rr[1] - 0.5) * 240;
          const pos = toView([x + (rr[2] - 0.5) * 50 * age, wy - EASE.out2(age) * 26 + age * age * 70, z]);
          const sp2 = proj(pos); g.globalAlpha = (1 - age) * 0.9; g.fillStyle = rr[3] > 0.5 ? '#e9c98f' : '#c99a64'; g.fillRect(sp2[0], sp2[1], 2.4 + rr[3] * 2, 2.4 + rr[3] * 2);
        }
      }
      g.globalAlpha = 1;
    }
    // 端材が落ちて当たった時の木屑
    if (p > 2 && p < 3) {
      offcuts.forEach(pc => {
        const age = (pc._tp - 0.58) / 0.3; if (age < 0 || age > 1) return;
        const w = pc.cur; if (!w) return;
        for (let j = 0; j < (lite ? 3 : 5); j++) {
          const rr = PR[(pc.idx * 5 + j) % PR.length];
          const pos = toView([w[0] + (rr[0] - 0.5) * 120 * age, GY - 6 - EASE.out2(age) * (14 + rr[1] * 20) + age * age * 24, w[2] + (rr[2] - 0.5) * 60 * age]);
          const sp2 = proj(pos); g.globalAlpha = (1 - age) * 0.8; g.fillStyle = '#dbb27a'; g.fillRect(sp2[0], sp2[1], 2.4, 2.4);
        }
      });
      g.globalAlpha = 1;
    }
  }

  // 炎：しなる舌を何本も重ね、根もとは明るく、先は赤く細く。ゆらぎは時間で決まる（静止時は固定の形）
  function tongue(x, y, w, h, bend, lean, col0, col1, col2) {
    const tipX = x + lean + bend, tipY = y - h;
    const gr = g.createLinearGradient(x, y, tipX, tipY);
    gr.addColorStop(0, col0); gr.addColorStop(0.8, col1); gr.addColorStop(1, col2);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x - w, y);
    g.bezierCurveTo(x - w * 1.25, y - h * 0.32, x - w * 0.35 + lean * 0.5, y - h * 0.62, tipX, tipY);
    g.bezierCurveTo(x + w * 0.5 + lean * 0.55, y - h * 0.55, x + w * 1.3, y - h * 0.3, x + w, y);
    g.quadraticCurveTo(x, y + w * 0.5, x - w, y);
    g.closePath(); g.fill();
  }
  const smoke = make(64,64);
  {
    const ctx = smoke.getContext('2d'), haze = ctx.createRadialGradient(32,32,0,32,32,32);
    haze.addColorStop(0,'#e6ded0'); haze.addColorStop(1,'#e6ded000');
    ctx.fillStyle = haze; ctx.fillRect(0,0,64,64);
  }
  const FL = [[-0.9, 0.5, 0.0], [-0.55, 0.78, 1.3], [-0.2, 0.95, 2.6], [0.12, 1.0, 3.9], [0.48, 0.82, 5.1], [0.85, 0.52, 6.2]];
  function drawFlame(fc, sc, k, t) {
    if (k <= 0.02) return;
    const T0 = t / 1000;
    // 周りを照らす明かり（やわらかく、広く）
    g.save(); g.globalCompositeOperation = 'lighter';
    const flick = 0.92 + 0.08 * Math.sin(T0 * 11) * Math.sin(T0 * 7.3);
    const rad = 186 * sc * k * flick, glow = g.createRadialGradient(fc[0], fc[1] - 60 * sc, 0, fc[0], fc[1] - 60 * sc, rad);
    glow.addColorStop(0, 'rgba(255,170,70,.55)'); glow.addColorStop(0.5, 'rgba(255,110,30,.2)'); glow.addColorStop(1, 'rgba(255,80,20,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(fc[0], fc[1] - 60 * sc, rad, 0, TAU); g.fill();
    g.restore();
    // 炎の本体：外（赤）→ 中（橙）→ 内（黄）→ 芯（白っぽい）
    const layers = [[1, 1, 'rgba(255,120,30,.95)', 'rgba(235,70,20,.9)', 'rgba(150,25,8,0)'], [0.78, 0.8, 'rgba(255,190,60,1)', 'rgba(255,140,35,.95)', 'rgba(240,90,25,0)'], [0.52, 0.62, 'rgba(255,245,190,1)', 'rgba(255,215,90,.95)', 'rgba(255,160,50,0)'], [0.26, 0.4, 'rgba(255,255,240,.95)', 'rgba(255,240,170,.8)', 'rgba(255,220,110,0)']];
    g.save();
    for (const [ls, ws, c0, c1, c2] of layers) {
      for (const [off, hf, ph] of FL) {
        const sw = still ? 0 : Math.sin(T0 * (2.6 + hf) + ph) , sw2 = still ? 0 : Math.sin(T0 * 5.3 + ph * 1.7);
        const h = 286 * sc * hf * k * ls * (1 + 0.1 * sw2 * (still ? 0 : 1)), w = 32 * sc * (0.55 + 0.5 * hf) * ws * (0.5 + 0.5 * k);
        const x = fc[0] + off * 52 * sc * (1.1 - 0.25 * ls), y = fc[1] + (6 - 11*Math.abs(off)) * sc;
        tongue(x, y, w, h, sw * 28 * sc * hf, -off * 14 * sc * ls + sw2 * 6 * sc, c0, c1, c2);
      }
    }
    // ちぎれて上る小さな炎
    if (!still) for (let j = 0; j < 4; j++) {
      const q = (T0 * 0.7 + j / 4) % 1, x = fc[0] + Math.sin(j * 5.1 + T0 * 2.2) * 38 * sc, y = fc[1] - (120 + q * 190) * sc * k;
      g.globalAlpha = Math.sin(Math.PI * q) * k * 0.9;
      tongue(x, y, 7 * sc * (1 - q * 0.6), 34 * sc * (1 - q * 0.5), Math.sin(T0 * 6 + j) * 5 * sc, 0, 'rgba(255,210,90,1)', 'rgba(255,150,40,.9)', 'rgba(255,90,20,0)');
    }
    g.globalAlpha = k;
    // 火の粉と、うすい煙
    if (!still) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let j = 0; j < (lite ? 7 : 14); j++) {
        const q = (T0 / 2.6 + j / 14 + (j % 3) * 0.07) % 1, x = fc[0] + Math.sin(j * 7.3 + T0 * 0.9 + q * 3) * (30 + q * 60) * sc, y = fc[1] - (90 + q * 300) * sc * k;
        g.globalAlpha = Math.sin(Math.PI * q) * k; g.fillStyle = j % 3 ? '#ffc65a' : '#ff8a3a';
        g.beginPath(); g.arc(x, y, (1.4 + (j % 3) * 0.8) * sc * (1 - q * 0.5), 0, TAU); g.fill();
      }
      g.restore();
      for (let j = 0; j < (lite ? 3 : 5); j++) {
        const q = (T0 / 4 + j / 5) % 1, x = fc[0] + Math.sin(j * 3 + T0 * 0.6) * (16 + q * 40) * sc, y = fc[1] - (225 + q * 118) * sc * k;
        g.globalAlpha = Math.sin(Math.PI*q)*.15*k;
        const r = (16+q*38)*sc;
        g.drawImage(smoke,x-r,y-r,2*r,2*r);
      }
      g.globalAlpha = 1;
    }
    g.restore();
  }

  function drawFire(t, fire) {
    const fc = proj(toView([T.x, GY - 10, T.z])), ffs = cam.zoom * fit;
    // 熾火（おきび）：根もとの赤い光だまり
    const cb = proj(toView([T.x, GY - 4, T.z])), cr = 95 * ffs * fire, fl = still ? 1 : 0.85 + 0.15 * Math.sin(t / 90) * Math.sin(t / 53);
    g.save(); g.translate(cb[0], cb[1]); g.scale(1, 0.42);
    const eg = g.createRadialGradient(0, 0, 0, 0, 0, cr); eg.addColorStop(0, `rgba(255,200,90,${0.95 * fl})`); eg.addColorStop(0.5, `rgba(235,80,20,${0.75 * fl})`); eg.addColorStop(1, 'rgba(120,20,0,0)');
    g.fillStyle = eg; g.beginPath(); g.arc(0, 0, cr, 0, TAU); g.fill(); g.restore();
    drawFlame(fc, ffs, fire, still ? 0 : t);
  }

  function frame(t) {
    cam = camOf(pShown);
    camYaw = cam.yaw;
    const p = pShown;
    const fire = ramp(p,3.79,3.99) * (1-ramp(p,4.29,4.45)+.72*ramp(p,5.39,5.67));
    const fuelAlpha = 1-ramp(p,4.32,4.48)+ramp(p,5.39,5.63);
    const stackAlpha = 1-ramp(p,3.12,3.39);
    const machineAlpha = ramp(p,4.3,4.44);
    const toolAlpha = machineAlpha * (1-ramp(p,5.08,5.4));
    const sc = cv.width / S;
    g.setTransform(sc, 0, 0, sc, 0, 0);
    g.clearRect(0, 0, S, S);
    g.globalAlpha = EASE.sine(intro);

    // 焼き付けの進み具合（時間で進む。戻したらやり直し）
    const e = still ? 1 : Math.min(engrT/E_TOTAL,ramp(p,4.81,4.98));
    burnBoard(clamp((e-.05)/.5));
    coinRedraw(coins[0].cn, clamp((e-.63)/.13));
    coinRedraw(coins[1].cn, clamp((e-.81)/.13));
    const point = f => {
      const [u,v] = pathAt(f*pathLen), [x,y,z] = boardLocal(u,v);
      return [CRAFT_X+x*BS,TABLE.top-H*BS-1,z*BS];
    };
    const scan = (i,f) => [coins[i].kf[5][0]+(f-.5)*69,TABLE.top-12,coins[i].kf[5][2]];
    const idle = [park,TABLE.top,0];
    const target = e < .05 ? mixPose(idle,point(0),ramp(e,0,.05))
      : e < .55 ? point((e-.05)/.5)
      : e < .63 ? mixPose(point(1),scan(0,0),ramp(e,.55,.63))
      : e < .76 ? scan(0,(e-.63)/.13)
      : e < .81 ? mixPose(scan(0,1),scan(1,0),ramp(e,.76,.81))
      : e < .94 ? scan(1,(e-.81)/.13)
      : mixPose(scan(1,1),idle,ramp(e,.94,1));
    const beam = ((e>=.05 && e<.55)||(e>=.63 && e<.76)||(e>=.81 && e<.94)) ? target : null;
    const gx = target[0] + slideAt(p), gz = target[2];
    const by = TABLE.top - 108;
    bridge.cur = P(gx, by, 0, 0, Math.PI / 2, 0, 1);
    postA.cur = P(gx, by + 51, -112, 0, 0, Math.PI / 2, 1); postB.cur = P(gx, by + 51, 112, 0, 0, Math.PI / 2, 1);
    head.cur = P(gx, by + 30, gz, 0, Math.PI / 2, 0, 1);

    // 全部品の姿勢
    const draws = [], shadows = [], visibleParts = [];
    // 回転や搬送中にも全頂点が余白の内側に収まる倍率を選ぶ。
    fit = 1;
    for (const pc of pieces) {
      let pose = pc.name === 'gantry' ? pc.cur : poseOf(pc, pShown);
      if (!pose) continue;
      const alpha = pc.name === 'heroLog' ? 1 - ramp(p, 0.36, 0.54)
        : pc.name === 'pile' ? 1 - ramp(p, 0.1 + pc.idx * 0.03, 0.42 + pc.idx * 0.03)
        : pc.name === 'offcut' ? fuelAlpha
        : pc.name === 'gantry' || (pc.name === 'machine' && pc !== table && pc !== plinth) ? toolAlpha
        : pc.name === 'machine' || pc.name === 'coin' ? machineAlpha
        : pc === craft && p >= 4 ? ramp(p,4.42,4.54) : stackAlpha;
      if (alpha <= 0 || pose[6] < .02) continue;
      pc.cur = pose;
      const w = worldVerts(pc, pose), vv = w.map(toView);
      visibleParts.push({pc,pose,alpha,w,vv});
      for (const [x,y] of vv) fit = Math.min(fit, 416 / (cam.zoom * Math.max(Math.abs(x),Math.abs(y),1)));
    }
    for (const {pc,pose,alpha,w,vv} of visibleParts) {
      let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, maxY = -1e9;
      for (const q of w) { minX = Math.min(minX, q[0]); maxX = Math.max(maxX, q[0]); minZ = Math.min(minZ, q[2]); maxZ = Math.max(maxZ, q[2]); maxY = Math.max(maxY, q[1]); }
      if (pc.name !== 'gantry' && pc.name !== 'heroLog') shadows.push({ alpha, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, rx: (maxX - minX) / 2, rz: (maxZ - minZ) / 2, h: Math.max(0, (pc.groundY != null ? pc.groundY : GY) - maxY) });
      for (const f of pc.faces) {
        const q = f.i.map(j => vv[j]), pr = q.map(proj);
        let area = 0; pr.forEach((a, j) => { const b = pr[(j + 1) % pr.length]; area += a[0] * b[1] - b[0] * a[1]; });
        if (area >= 0) continue;
        const a = q[0], b = q[Math.floor(q.length / 3)], c = q[Math.floor((q.length * 2) / 3)];
        let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl; if (nz > 0) { nx = -nx; ny = -ny; nz = -nz; }
        const d = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
        let shade = d > 0.5 ? (d - 0.5) * 0.3 : -(0.5 - d) * 0.62;
        if (pc.name === 'machine' || pc.name === 'gantry') shade *= 0.8;
        // 長い板や桟木は面の中心深度だけでは順番が逆転するので、積層順を優先。
        let group = 0;
        if (pc.name === 'pile') group = -2;
        if (pc.name === 'heroLog') group = 11; // 板・端材の部品より手前に描いてカット線を隠す
        if (pc.name === 'stick') group = 2*pc.layer + 3;
        if (pc.name === 'board') group = 2*layerOf(pc.strip)+2;
        if (pc === plinth) group = 1;
        if (pc === table) group = 2;
        if (pc.name === 'coin' || (pc === craft && p >= 4)) group = 4;
        if (pc.name === 'machine' && pc !== table && pc !== plinth) group = 3;
        if (pc.name === 'gantry') group = 5;
        if (pc.name === 'offcut') {
          const depth = toView(pose)[2] - toView([T.x,pose[1],T.z])[2];
          group = p < 1.4 ? (pc.idx < 4 ? 10 : 0) : p < 3.23 ? 10 : depth > 0 ? 11 : 13;
        }
        const heat = pc.name === 'offcut' ? fire : 0;
        draws.push({group,alpha,heat,pts:pr,uv:f.uv,tex:f.tex,shade,z:pr.reduce((s,v)=>s+v[2],0)/pr.length});
      }
    }

    // 地面：やわらかい影
    const gc = proj(toView([30, GY, 0])), gf = cam.zoom * fit;
    const gg = g.createRadialGradient(gc[0], gc[1], 10, gc[0], gc[1], 520 * gf);
    gg.addColorStop(0, 'rgba(24,10,2,.34)'); gg.addColorStop(1, 'rgba(24,10,2,0)');
    g.save(); g.translate(gc[0], gc[1]); g.scale(1, 0.34 + cam.pitch * 0.4); g.translate(-gc[0], -gc[1]); g.fillStyle = gg; g.fillRect(gc[0] - 530*gf, gc[1] - 530*gf, 1060*gf, 1060*gf); g.restore();
    if (fire > 0) { // 焚き火の足もとの明かり
      const fc0 = proj(toView([T.x, GY, T.z])), ff = cam.zoom * fit;
      const fg = g.createRadialGradient(fc0[0], fc0[1], 5, fc0[0], fc0[1], 230 * ff);
      fg.addColorStop(0, `rgba(255,150,60,${0.4 * fire})`); fg.addColorStop(1, 'rgba(255,90,20,0)');
      g.save(); g.translate(fc0[0], fc0[1]); g.scale(1, 0.4); g.translate(-fc0[0], -fc0[1]); g.fillStyle = fg; g.fillRect(fc0[0] - 240*ff, fc0[1] - 240*ff, 480*ff, 480*ff); g.restore();
    }
    for (const s of shadows) {
      const a = s.alpha * 0.23 * (1 - clamp(s.h / 360)) * 0.9; if (a < 0.02) continue;
      for (const [m, al] of lite ? [[1, a * 0.7]] : [[1.18, a * 0.5], [0.82, a * 0.6]]) {
        g.beginPath();
        for (let j = 0; j < 18; j++) { const an = (j / 18) * TAU, pp = proj(toView([s.cx + Math.cos(an) * (s.rx + 8) * m, GY + 0.5, s.cz + Math.sin(an) * (s.rz + 8) * m])); j ? g.lineTo(pp[0], pp[1]) : g.moveTo(pp[0], pp[1]); }
        g.closePath(); g.fillStyle = `rgba(20,8,0,${al})`; g.fill();
      }
    }
    // 製材の刃
    if (pShown < 1.02 && !still) {
      const q = clamp((tseg(pShown) - 0.34) / 0.66);
      for (let c = 0; c < 5; c++) {
        const w0 = 0.04 + c * 0.095, u = (q - w0) / 0.09; if (u < 0 || u > 1) continue;
        const bz = 190 - u * 380, wy = CY + yb(c + 1) - 1, pts = [[-330, bz - 7], [330, bz - 7], [330, bz + 7], [-330, bz + 7]].map(([x, z]) => proj(toView([x, wy, z])));
        g.globalAlpha = Math.min(1, u * 8, (1 - u) * 8) * EASE.sine(intro); g.beginPath(); pts.forEach(p2 => g.lineTo(p2[0], p2[1])); g.closePath(); g.fillStyle = '#a7b0b6'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#3d4348'; g.stroke();
      }
      g.globalAlpha = EASE.sine(intro);
    }
    // 立体：遠い面から順に
    if (fire > 0) draws.push({group:12,z:0,flame:true});
    draws.sort((a,b)=>a.group-b.group || b.z-a.z);
    const base = proj(toView([0,GY,0]));
    const warmth = g.createRadialGradient(base[0],base[1],0,base[0],base[1],175*gf);
    warmth.addColorStop(0,'#ff872d'); warmth.addColorStop(.58,'#ee4511aa'); warmth.addColorStop(1,'#9e200000');
    for (const d of draws) {
      if (d.flame) { g.globalAlpha = fire; drawFire(t,fire); continue; }
      g.globalAlpha = d.alpha * EASE.sine(intro);
      paintFace(d.pts,d.uv,d.tex,d.shade);
      if (d.heat) {
        g.globalAlpha *= .66*d.heat;
        g.fillStyle = warmth; g.fill();
      }
    }
    g.globalAlpha = 1;

    // 炎（薪より炎が主役にならないよう控えめに）、レーザー、煙、粒子
    if (beam && !still) {
      const hp = proj(toView([gx, by + 46, gz])), bp = proj(toView(beam));
      g.save(); g.strokeStyle = 'rgba(255,92,60,.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(hp[0], hp[1]); g.lineTo(bp[0], bp[1]); g.stroke();
      g.globalCompositeOperation = 'lighter';
      const gl = g.createRadialGradient(bp[0], bp[1], 0, bp[0], bp[1], 16 * gf); gl.addColorStop(0, 'rgba(255,220,160,.9)'); gl.addColorStop(1, 'rgba(255,90,30,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(bp[0], bp[1], 16 * gf, 0, TAU); g.fill(); g.restore();
      for (let j = 0; j < (lite ? 3 : 6); j++) { // 細い煙
        const age = ((t / 1400 + j / 6) % 1), x = bp[0] + Math.sin(j * 5 + t / 500) * 6 * gf * age, y = bp[1] - age * 46 * gf;
        g.globalAlpha = (1 - age) * 0.3 * EASE.sine(intro); g.fillStyle = '#cfc6bb'; g.beginPath(); g.arc(x, y, (3 + age * 7) * gf, 0, TAU); g.fill();
      }
      g.globalAlpha = EASE.sine(intro);
    }
    g.globalAlpha = 1; particles(pShown, t); g.globalAlpha = 1;
    G_fire = fire;
  }
  let G_fire = 0;

  // ---- ループ：画面に見えていて、動くものがある時だけ回す ----
  function tick(now) {
    rafId = 0;
    if (lite && now-last < 30 && running) { rafId = requestAnimationFrame(tick); return; }
    const dt = clamp((now-last)/1000, .001, .05); last = now;
    if (playFrom) {
      playFrom.elapsed += dt;
      pTarget = clamp(playFrom.elapsed * .3,0,MAXP);
      if (pTarget >= MAXP && pShown === MAXP) playFrom = null;
    }
    else readScroll();
    // 進行度をなめらかに追従（フレームレートに依存しない）
    pShown = still ? pTarget : clamp(lerp(pShown,pTarget,1-Math.exp(-dt*6)),0,MAXP);
    if (Math.abs(pTarget - pShown) < 0.0004) pShown = pTarget;
    if (!still && intro < 1) { introT += dt; intro = clamp(introT / 1.6); }
    if (!still) {
      if (pShown >= 4.81) engrT = Math.max(E_TOTAL*ramp(pShown,5.02,5.4), Math.min(E_TOTAL*ramp(pShown,4.81,4.98),engrT+dt));
      else engrT = 0;
    }
    if (playFrom) {
      // 再生中は対応するカードへ横スクロールを追従させる
      if (stepsBox) {
        const i = Math.min(5, Math.floor(pShown));
        const a = arts[i], b = arts[i+1];
        const box = stepsBox.getBoundingClientRect();
        const target = stepsBox.scrollLeft + lerp(a.getBoundingClientRect().left, b.getBoundingClientRect().left, pShown - i) - box.left - 2;
        if (Math.abs(stepsBox.scrollLeft - target) > .6) stepsBox.scrollLeft = target;
      }
      highlight(pShown);
    }
    frame(now);
    const need = Math.abs(pTarget - pShown) > 0.0004 || intro < 1 || playFrom ||
      (!still && (G_fire > 0.02 || (pShown >= 4.81 && engrT < E_TOTAL*ramp(pShown,4.81,4.98))));
    if (need && visible && !document.hidden && !ctxLost) rafId = requestAnimationFrame(tick); else running = false;
  }
  function kick() { if (running || !visible || document.hidden || ctxLost) return; running = true; last = performance.now(); rafId = requestAnimationFrame(tick); }

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) { sizeCanvas(); kick(); } else { cancelAnimationFrame(rafId); running = false; } }).observe(story);
  addEventListener('scroll', () => { if (!still && !playFrom) kick(); }, { passive: true });
  if (stepsBox) {
    stepsBox.addEventListener('scroll', () => { if (!still && !playFrom) kick(); }, { passive: true });
    const goStep = dir => {
      playFrom = null;
      const cur = Math.round(pTarget);
      const next = Math.max(0, Math.min(arts.length - 1, cur + dir));
      const box = stepsBox.getBoundingClientRect();
      stepsBox.scrollTo({ left: stepsBox.scrollLeft + arts[next].getBoundingClientRect().left - box.left - 2, behavior: still ? 'auto' : 'smooth' });
      kick();
    };
    const prevBtn = document.getElementById('storyPrev'), nextBtn = document.getElementById('storyNext');
    if (prevBtn) prevBtn.onclick = () => goStep(-1);
    if (nextBtn) nextBtn.onclick = () => goStep(1);
    // PCではドラッグでも横スクロールできるようにする
    let drag = null;
    stepsBox.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      drag = { x: e.clientX, left: stepsBox.scrollLeft };
    });
    addEventListener('pointermove', e => {
      if (!drag) return;
      stepsBox.scrollLeft = drag.left - (e.clientX - drag.x);
    }, { passive: true });
    addEventListener('pointerup', () => { drag = null; }, { passive: true });
  }
  addEventListener('resize', () => { sizeCanvas(); kick(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(rafId); running = false; } else kick(); });
  if (window.ResizeObserver) new ResizeObserver(() => { sizeCanvas(); kick(); }).observe(story);
  cv.addEventListener('contextlost', e => { e.preventDefault(); ctxLost = true; });
  cv.addEventListener('contextrestored', () => { ctxLost = false; boardDrawn = -1; kick(); });

  // 最初から再生
  const replay = document.getElementById('storyPlay');
  if (replay) replay.onclick = () => {
    if (still) return;
    pShown = 0; pTarget = 0; engrT = 0; playFrom = { elapsed: 0 };
    if (stepsBox) stepsBox.scrollLeft = 0;
    highlight(0);
    kick();
  };
  // スクロール操作を始めたら、自動再生は止めてスクロールに戻す
  ['wheel','touchstart','keydown','pointerdown'].forEach(n => addEventListener(n, e => {
    if (e.type === 'keydown' && !['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key)) return;
    if (e.type === 'pointerdown' && e.target !== document.documentElement) return;
    playFrom = null;
  }, { passive:true }));

  sizeCanvas();
  readScroll(); pShown = pTarget;
  kick();
})();
