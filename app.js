(() => {
  const $ = id => document.getElementById(id);
  const yen = n => n.toLocaleString('ja-JP') + '円';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const TEL = '0166-24-1276';
  const TEL_HREF = 'tel:0166241276';
  const SHIP_LATER = '注文確認後にご案内';
  const TOTAL_LATER = '担当者確定後にご案内';
  const LABELS = {
    wood: { detail: '商品詳細', buy: '数量を選ぶ' },
    laser: { detail: '製作例を見る', buy: '名入れを試す' }
  };

  // ─────────────────────────────────────────────
  // 商品データ（ここだけ直せば商品カード・詳細・注文に反映されます）
  //   image         写真のパス（img/ に写真を入れて書き換える）
  //   imageAlt      写真の説明文（写真に合わせて書き換える）
  //   imageStatus   'sample' = イメージ画像（「画像はイメージ」と表示） / 'actual' = 実際の商品写真
  //   tags          購入条件（カードに文字で表示）
  //   uses          おすすめ用途
  //   shippingNote  送料・配送の補足
  //   art は刻印プレビューのキー。生成した使用例には sample を指定する
  // ─────────────────────────────────────────────
  const ITEMS = [
    { id: 'allinone', code: 'S-001', category: 'wood', name: '広葉樹薪オールインワンセット', desc: '巾着バッグに約5kg。板状の大割薪入りと、小割薪・焚付材のみの2パターンから選べます。', price: 1800, priceLabel: '税込',
      variants: ['板状の大割薪入り（小割薪・焚付材）', '小割薪・焚付材のみ'],
      image: 'img/set-ita.jpg', imageAlt: '巾着バッグに入った広葉樹薪オールインワンセット', imageStatus: 'actual',
      tags: ['本社で引き取り可', 'オンライン販売なし'], uses: ['焚き付け用', '少量パック'], availability: '', shippingNote: '薪はオンライン販売を行っていません。販売場所での購入と、注文・お問い合わせの受付のみです。',
      buy: true, delivery: ['本社で引き取り'] },
    { id: 'kobataba', code: 'S-005', category: 'wood', name: '小束薪 5kg', desc: '小割薪と焚付材のセット（約5kg）。バッグなし、ステッカー付き。本社だけで販売しています。', price: 500, priceLabel: '税込',
      image: 'img/set-8kg.jpg', imageAlt: '小束薪（小割薪と焚付材のセット）', imageStatus: 'actual',
      tags: ['本社限定', '在庫確認推奨'], uses: ['焚き付け用', '少量パック'], availability: '在庫は電話でご確認ください', shippingNote: '',
      offline: '本社の窓口でお買い求めください。在庫はお電話でご確認ください。' },
    { id: 'coaster', category: 'laser', name: '名入れコースター', desc: '草花のリースで店名やお名前を囲みます。丸形と角形から選べます。', art: 'coaster', uses: ['カフェ・飲食店', '記念品'],
      image: 'img/craft-coaster.webp', imageAlt: '草花のリースの中に「北日本木材」と刻んだコースターとコーヒー', imageStatus: 'sample' },
    { id: 'tray', category: 'laser', name: 'カフェプレート', desc: 'パンや果物をそのまま盛りつける長方形の木の器。右下にお店のロゴを刻めます。', art: 'tray', uses: ['カフェ・飲食店', 'ロゴ刻印'],
      image: 'img/craft-tray.webp', imageAlt: '右下に北日本木材のロゴを刻み、クロワッサンと果物を盛りつけたプレート', imageStatus: 'sample' },
    { id: 'menu', category: 'laser', name: 'メニューボード', desc: '木の表紙にお店の個性を。メニューを板に直接刻むこともできます。', art: 'menu', uses: ['店舗用', '表紙・お品書き'],
      image: 'img/craft-menu.webp', imageAlt: 'コーヒーの枝とMENUの文字を刻んだ木製のメニュー表紙', imageStatus: 'sample' },
    { id: 'key', category: 'laser', name: '木札', desc: 'お店や企業のロゴを縦長の木札に。店内に飾ったり、バッグや商品に取り付けたりできます。', art: 'key', uses: ['ブランドタグ', 'ロゴ刻印'],
      image: 'img/craft-key.webp', imageAlt: 'トートバッグに革ひもで付けた北日本木材のロゴ入りの縦長の木札', imageStatus: 'sample' },
    { id: 'pet', category: 'laser', name: 'ペット用チャーム', desc: '犬には骨形、猫には魚形。首輪につける木のチャームに、大切なペットの名前を刻みます。', art: 'pet', uses: ['犬・猫', '名前の刻印'],
      image: 'img/craft-pet.webp', imageAlt: '首輪に付けた骨形のMUGIと魚形のSORAの木製チャーム', imageStatus: 'sample' },
    { id: 'magnet', category: 'laser', name: 'マグネット', desc: '動物や風景など、お好きな絵柄を木目に重ねて刻みます。', art: 'magnet', uses: ['イラスト刻印', '記念品'],
      image: 'img/craft-magnet.webp', imageAlt: 'キツネと針葉樹の絵を刻んだマグネットで冷蔵庫に写真を留めた様子', imageStatus: 'sample' },
    { id: 'qr', category: 'laser', name: 'QRコードプレート', desc: 'お店のInstagramやウェブサイトへご案内。レジ横に置ける台座付きです。', art: 'qr', uses: ['店舗用', '台座付き'],
      image: 'img/craft-qr.webp', imageAlt: 'カフェのカウンターに置いた北日本木材のInstagramのQRコードプレート', imageStatus: 'sample' },
    { id: 'ornament', category: 'laser', name: '木製オーナメント', desc: 'ツリーや窓辺に吊るす木の飾り。雪の結晶やお好きな模様を刻めます。', art: 'ornament', uses: ['クリスマス', '季節の飾り'],
      image: 'img/craft-ornament.webp', imageAlt: 'モミの木に吊るした雪の結晶の刻印入りの星形オーナメント', imageStatus: 'sample' },
    { id: 'frecon', code: 'S-009', category: 'wood', name: 'フレコン薪 約600kg', desc: '本社から30km以内は配達無料、30km以上50km未満は1袋あたり2,000円、50km以上はお見積り。荷下ろしの場所が必要です。', price: 19800, priceLabel: '税込',
      image: 'img/frecon.jpg', imageAlt: 'フレコンバッグに詰まった広葉樹の薪', imageStatus: 'actual',
      tags: ['30km以内は配達無料', '30〜50km未満は1袋2,000円', '50km以上はお見積り'], uses: ['大量購入'], availability: '', shippingNote: '荷下ろし・設置ができる十分な場所が必要です。',
      buy: true, space: true, delivery: ['配達（30km以内は無料）', '配達（30km以上50km未満・1袋あたり2,000円）', '配達（50km以上・お見積り）', '距離がわからない（ご相談）'], note: 'フレコンは手下ろしでのお渡しです。荷下ろしと設置ができる十分な場所が必要です。' },
    { id: 'owari', code: 'S-010', category: 'wood', name: '大割薪 1㎥', desc: '火持ち重視の方へ。配送は半径30km以内です。', price: 29800, priceLabel: '税込',
      image: 'img/owari.jpg', imageAlt: '大きく割った広葉樹の薪', imageStatus: 'actual',
      tags: ['期間限定', '在庫確認推奨', '配送は半径30km以内', '配送料は別（4,000円／6,000円）', '大量注文は要相談'], uses: ['火持ち重視', '大量購入'], availability: '在庫はお問い合わせください', shippingNote: '',
      buy: true, delivery: ['本社で引き取り（配送料なし）', '配送・リフトあり（4,000円）', '配送・リフトなし／ユニック（6,000円）'], note: '配送は本社から半径30km以内に限ります。荷下ろし場所の状況は、注文の備考欄にご記入ください。' }
  ];
  window.LP_ITEMS = ITEMS; // lp-sync.js（価格・在庫の連携）用
  const canBuy = p => !!(p.buy || p.art);
  const isDelivery = d => !d.includes('引き取り');

  // ─────────────────────────────────────────────
  // ダイアログ共通：背景の固定、見出しへフォーカス、閉じたら元のボタンへ戻す、背景クリックで閉じる
  // ─────────────────────────────────────────────
  const dialogs = [...document.querySelectorAll('dialog')];
  let lastTrigger = null;
  document.addEventListener('click', e => { const t = e.target.closest('button, a'); if (t) lastTrigger = t; }, true);
  for (const d of dialogs) {
    new MutationObserver(() => {
      if (d.open) {
        document.body.classList.add('lock');
        d._back = d._opener || lastTrigger; d._opener = null;
        const t = d.querySelector('[data-dlg-title]');
        if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
      } else {
        const others = dialogs.some(x => x.open);
        if (!others) document.body.classList.remove('lock');
        const b = d._back; d._back = null;
        if (b && b.isConnected && !others) b.focus({ preventScroll: true });
      }
    }).observe(d, { attributes: true, attributeFilter: ['open'] });
    d.addEventListener('click', e => {
      const r = d.getBoundingClientRect();
      if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
    });
  }
  for (const b of document.querySelectorAll('dialog [data-close]')) b.onclick = () => b.closest('dialog').close();
  const live = msg => { const el = $('live'); el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 50); };
  function openDialog(dlg, opener) { dlg._opener = opener; dlg.showModal(); dlg.scrollTop = 0; }

  // ─────────────────────────────────────────────
  // 入力欄：説明・エラーの関連付け、日本語のエラー、数量の安全な入力
  // ─────────────────────────────────────────────
  let uid = 0;
  function enhance(root) {
    for (const f of root.querySelectorAll('.field')) {
      const input = f.querySelector('input:not([type=hidden]), select, textarea');
      if (!input || input.dataset.ready) continue;
      input.dataset.ready = '1';
      const id = `f${++uid}`, ids = [];
      const eg = f.querySelector('.eg'), err = f.querySelector('.err');
      if (eg) { eg.id = `${id}-eg`; ids.push(eg.id); }
      if (err) { err.id = `${id}-err`; ids.push(err.id); }
      if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
      input.addEventListener('input', () => { if (err) err.textContent = ''; input.removeAttribute('aria-invalid'); });
    }
  }
  function messageFor(el) {
    const v = el.validity;
    if (v.valueMissing) return el.dataset.missing || (el.tagName === 'SELECT' ? '選んでください。' : '入力してください。');
    if (v.typeMismatch) return el.type === 'email' ? 'メールアドレスの形式で入力してください。例：info@example.jp' : '入力の形式をご確認ください。';
    if (v.patternMismatch) return el.dataset.pattern || '入力の形式をご確認ください。';
    if (v.rangeUnderflow) return el.type === 'date' ? '本日以降の日付を選んでください。' : `${el.min}以上の数を入力してください。`;
    if (v.rangeOverflow) return `${el.max}以下の数を入力してください。`;
    if (v.tooLong) return '文字数が多すぎます。';
    return '';
  }
  function validate(form) {
    let first = null;
    for (const el of form.elements) {
      if (!el.willValidate || el.name === 'website' || el.closest('[hidden]')) continue;
      const f = el.closest('.field'); if (!f) continue;
      const m = messageFor(el), err = f.querySelector('.err');
      if (err) err.textContent = m;
      if (m) { el.setAttribute('aria-invalid', 'true'); first ||= el; } else el.removeAttribute('aria-invalid');
    }
    if (first) first.focus();
    return !first;
  }
  // 数量：1以上の整数、上限あり。＋／−ボタン付き
  function qtyInit(box, max) {
    const input = box.querySelector('input'), msg = box.parentElement.querySelector('.qty-msg');
    input.max = max;
    const fix = say => {
      let n = Math.floor(Number(input.value)), m = '';
      if (!Number.isFinite(n) || n < 1) { n = 1; if (say) m = '数量は1以上の整数で入力してください。'; }
      if (n > max) { n = max; m = `数量は${max}までです。それ以上は、備考欄かお電話でご相談ください。`; }
      input.value = n; if (msg) msg.textContent = m;
    };
    input.addEventListener('keydown', e => { if (['e', 'E', '+', '-', '.', ','].includes(e.key)) e.preventDefault(); });
    input.addEventListener('input', () => { if (input.value !== '' && Number(input.value) > max) fix(true); });
    input.addEventListener('change', () => fix(true));
    box.addEventListener('click', e => {
      const d = Number(e.target.closest('[data-qty]')?.dataset.qty);
      if (!d) return;
      fix(false); input.value = Math.min(max, Math.max(1, Number(input.value) + d)); if (msg) msg.textContent = '';
    });
    return { reset: () => { input.value = 1; if (msg) msg.textContent = ''; }, fix: () => fix(false) };
  }
  const pickQty = qtyInit(document.querySelector('#pickForm .qty'), 99);
  const laserQty = qtyInit(document.querySelector('#laserForm .qty'), 9999);
  for (const root of [$('pickForm'), $('laserForm'), $('cartForm'), $('contactForm')]) enhance(root);

  // ─────────────────────────────────────────────
  // 商品カード・詳細
  // ─────────────────────────────────────────────
  const grid = $('grid');
  let pickFrom;
  function buy(p, button) {
    pickFrom = button;
    if (p.buy) return choose(p, button);
    $('laserForm').reset(); laserQty.reset();
    $('laser')._opener = button;
    engrave.open(p.art);
  }
  const isSample = p => p.art ? !p.image || p.imageStatus === 'sample' || !p.imageStatus : p.imageStatus === 'sample';

  // QRは写真と独立したベクターで、一覧と詳細のどちらでも同じURLを使う。
  function productPhoto(p, image) {
    if (p.art !== 'qr') return image;
    const frame = document.createElement('div');
    frame.className = 'qr-example';
    const matrix = QRCore.create(engrave.instagram, {errorCorrectionLevel:'M'}).modules;
    let cells = '';
    for (let y=0; y<matrix.size; y++) for (let x=0; x<matrix.size; x++) {
      if (matrix.get(y,x)) cells += 'M'+x+' '+y+'h1v1h-1z';
    }
    frame.innerHTML = `<svg viewBox="0 0 1536 1024" aria-hidden="true" fill="#301a0e">
      <svg x="479" y="149" width="556" height="556" viewBox="0 0 ${matrix.size} ${matrix.size}">
        <path shape-rendering="crispEdges" d="${cells}"/>
      </svg>
      <text x="757" y="790" text-anchor="middle" font-family="Georgia,serif" font-size="61">Instagram</text>
    </svg>`;
    frame.prepend(image);
    return frame;
  }

  function showDetail(p, card) {
    $('detailName').textContent = p.name;
    const pic = new Image();
    pic.src = p.image; pic.alt = p.imageAlt || p.name;
    $('detailPic').replaceChildren(productPhoto(p,pic));
    $('detailSample').hidden = !isSample(p);
    $('detailPrice').innerHTML = p.price ? `<b>${yen(p.price)}</b>（${p.priceLabel || '税込'}）` : '<b>お見積り</b>（内容を確認してご返信します）';
    $('detailDesc').textContent = p.desc;
    const rows = p.art ? [
      ['大きさの目安', engrave.info(p.art).join('\n')],
      ['樹種', 'ナラ・タモ・シラカバ・チェリー・ウォールナット'],
      ['数量', '1個から'],
      ['制作期間', '内容が固まってから約2週間'],
      ['受け取り', '本社で引き取り／宅配便等で発送（送料は小物350円、厚み・大型650円）'],
      ['おすすめ用途', p.uses.join('・')]
    ] : [
      ...(p.buy ? [['受け取り', p.delivery.join('\n')]] : [['販売場所', '北日本木材 本社のみ（旭川市東8条8丁目1-32）\nオンラインでは注文できません。']]),
      ...(p.variants ? [['パターン', p.variants.join('\n')]] : []),
      ['条件', p.tags.join('\n')],
      ...(p.shippingNote ? [['送料・配送', p.shippingNote]] : []),
      ...(p.availability ? [['在庫', p.availability]] : []),
      ...(p.note ? [['ご注意', p.note]] : []),
      ['おすすめ用途', p.uses.join('・')]
    ];
    $('detailList').replaceChildren(...rows.flatMap(([k, v]) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = k; dd.textContent = v;
      return [dt, dd];
    }));
    $('detailNotice').hidden = !canBuy(p);
    $('detailNotice').textContent = p.art ? '文字や形を試して、カートから見積もりを依頼できます。' : '送料・納期・お支払い方法は担当者がご案内します。注文時点では決済されません。';
    $('detailBuy').hidden = !canBuy(p);
    $('detailBuy').textContent = card.querySelector('[data-act=buy]')?.textContent || '';
    $('detailOffline').hidden = !p.offline;
    $('detailOffline').innerHTML = p.offline ? `${esc(p.offline)}<br><a href="${TEL_HREF}">電話 ${TEL}</a>` : '';
    $('detailBuy').onclick = () => { const b = card.querySelector('[data-act=buy]'); $('detail').close(); buy(p, b); };
    openDialog($('detail'), card.querySelector('[data-act=detail]'));
  }

  for (const p of ITEMS) {
    const el = document.createElement('article');
    el.className = 'item'; el.dataset.category = p.category; el.dataset.product = p.id;
    const L = p.art && !['pet','coaster'].includes(p.art) ? {...LABELS.laser, buy:'刻印を試す'} : LABELS[p.category];
    const tags = p.art ? p.uses : p.id === 'owari' ? ['期間限定','半径30km以内・送料別'] : p.tags.slice(0,2);
    el.innerHTML = `<div class="pic"><img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.name)}" width="${p.art ? 1536 : 900}" height="${p.art ? 1024 : 1200}" loading="lazy" decoding="async">${isSample(p) ? '<span class="tag">画像はイメージ</span>' : ''}</div>
      <h3>${esc(p.name)}</h3><p class="desc">${esc(p.desc)}</p>
      <ul class="cond">${tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="price">${p.price ? `${yen(p.price)} <small>${p.priceLabel || '税込'}</small>` : 'お見積り'}</div>
      <div class="item-actions"><button class="btn line" type="button" data-act="detail" aria-label="${esc(p.name)}の${L.detail}">${L.detail}</button>${canBuy(p) ? `<button class="btn primary" type="button" data-act="buy" aria-label="${esc(p.name)}の${L.buy}">${L.buy}</button>` : `<a class="btn primary" href="${TEL_HREF}">在庫を電話確認</a>`}</div>`;
    grid.querySelector(`[data-group="${p.category}"] .grid`).append(el);
    const img = el.querySelector('img');
    if (img) img.addEventListener('error', () => { img.replaceWith(Object.assign(document.createElement('div'), { className: 'pic-missing', textContent: '写真を準備中です' })); });
    if (p.art === 'qr') el.querySelector('.pic').prepend(productPhoto(p,img));
    el.querySelector('[data-act=detail]').onclick = () => showDetail(p, el);
    const buyButton = el.querySelector('[data-act=buy]');
    if (buyButton) buyButton.onclick = () => buy(p, buyButton);
  }

  const categories = document.querySelector('.shop .tabs');
  const choices = document.querySelector('.wood-choice');
  const woodCards = [...$('wood-items').querySelectorAll('.item')];
  const matches = {
    all: () => true,
    camp: p => ['allinone'].includes(p.id),
    start: p => p.uses.includes('焚き付け用'),
    bulk: p => p.uses.includes('大量購入'),
    ship: p => p.delivery?.some(isDelivery),
    local: p => !!p.offline
  };
  function filterWood(use) {
    for (const b of choices.children) b.setAttribute('aria-pressed', b.dataset.use === use);
    let count = 0;
    for (const card of woodCards) {
      card.hidden = !matches[use](ITEMS.find(p => p.id === card.dataset.product));
      if (!card.hidden) count++;
    }
    $('woodCount').textContent = count + '商品を表示中';
  }
  function category(f) {
    for (const b of categories.children) b.setAttribute('aria-pressed', b.dataset.f === f);
    for (const el of grid.children) el.hidden = f !== 'all' && el.dataset.group !== f;
    filterWood('all');
    if (f !== 'all') showFlow(f === 'wood' ? 'bulk' : 'meire');
  }
  filterWood('all');
  choices.onclick = e => { if (e.target.dataset.use) filterWood(e.target.dataset.use); };
  categories.onclick = e => {
    if (!e.target.dataset.f) return;
    category(e.target.dataset.f);
    live(e.target.textContent + 'を表示しています');
  };
  // アンカー移動前に非表示を解除。同じリンクの再選択と履歴移動にも対応する。
  const jumpTargets = {'#wood-items':'wood', '#laser-items':'laser', '#shop':'all'};
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const f = jumpTargets[link.hash];
    if (f) category(f);
  });
  addEventListener('hashchange', () => {
    const f = jumpTargets[location.hash];
    if (f && $(location.hash.slice(1)).hidden) {
      category(f);
      $(location.hash.slice(1)).scrollIntoView();
    }
  });

  // 販売場所は元の住所・利用時間・電話番号を共用する。
  for (const store of document.querySelectorAll('.stores > li')) {
    const dl = store.querySelector('dl'), links = store.querySelector('.links');
    const data = Object.fromEntries([...dl.querySelectorAll('dt')].map(dt => [dt.textContent, dt.nextElementSibling]));
    const extra = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = '在庫・連絡先を確認';
    const facts = document.createElement('dl');
    for (const key of ['取扱商品','住所','利用時間']) {
      const dd = data[key];
      facts.append(dd.previousElementSibling, dd);
    }
    const tel = dl.querySelector('a[href^="tel:"]');
    if (tel) {
      const call = tel.cloneNode();
      call.textContent = data['電話'].textContent.includes('無人') ? '本社に電話' : '電話する';
      links.append(call);
    }
    links.firstElementChild.textContent = '地図を開く ↗';
    links.firstElementChild.setAttribute('aria-label', store.querySelector('h3').textContent+'の地図を開く（外部サイト）');
    store.insertBefore(facts,dl);
    extra.append(summary,dl);
    store.insertBefore(extra,links);
  }

  // 薪がカートへ飛んでいく
  function toss(from) {
    if (window.knStill || !from || !from.isConnected) return Promise.resolve();
    const a = from.getBoundingClientRect(), b = $('cartBtn').getBoundingClientRect();
    const log = document.createElement('i');
    log.className = 'toss'; log.ariaHidden = 'true';
    log.style.left = `${a.left + a.width / 2}px`; log.style.top = `${a.top}px`;
    document.body.append(log);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top - a.top;
    const fly = log.animate([
      { transform: 'translate(0,0) rotate(0)' },
      { transform: `translate(${dx * 0.5}px,${Math.min(dy, 0) - 110}px) rotate(400deg)` },
      { transform: `translate(${dx}px,${dy}px) rotate(760deg) scale(.4)` }
    ], { duration: 750, easing: 'cubic-bezier(.4,0,.7,1)' });
    return new Promise(done => setTimeout(() => { log.remove(); done(); }, fly.effect.getTiming().duration));
  }

  // ─────────────────────────────────────────────
  // 薪：数量と受け取り方法を選んでカートへ
  // ─────────────────────────────────────────────
  const INTAKE = 'https://jyzsmckjogdrvxmoqkyy.supabase.co/functions/v1/web-intake';
  const fields = form => Object.fromEntries(new FormData(form));
  const pick = $('pick'), pickForm = $('pickForm');
  let picking;
  function choose(p, button) {
    picking = p; pickFrom = button;
    pickForm.reset(); pickQty.reset();
    $('pickName').textContent = `${p.name}`;
    $('pickPrice').textContent = yen(p.price);
    $('pickTags').replaceChildren(...p.tags.map(t => Object.assign(document.createElement('li'), { textContent: t })));
    pickForm.elements.delivery.replaceChildren(...p.delivery.map(d => new Option(d)));
    $('patternRow').hidden = !p.variants;
    // パターンは未選択（プレースホルダ）から始める。自動で先頭を選ばない。
    if (p.variants) pickForm.elements.pattern.replaceChildren(new Option('選択してください', ''), ...p.variants.map(v => new Option(v)));
    $('spaceRow').hidden = !p.space;
    $('pickNote').textContent = p.note || '';
    $('pickNote').hidden = !p.note;
    openDialog(pick, button);
  }
  pickForm.addEventListener('submit', e => {
    e.preventDefault();
    pickQty.fix();
    if (!validate(pickForm)) return;
    // パターンがある商品は未選択のままカートに入れない（必須チェックの二重確認）
    if (picking.variants && !picking.variants.includes(pickForm.elements.pattern.value)) {
      const err = $('patternRow').querySelector('.err');
      if (err) err.textContent = 'パターンを選択してください。';
      pickForm.elements.pattern.setAttribute('aria-invalid', 'true');
      pickForm.elements.pattern.focus();
      return;
    }
    const go = e.submitter?.value === 'go';
    const f = fields(pickForm), n = Number(f.n), p = picking;
    const line = { id: p.id, pattern: p.variants ? f.pattern : '', delivery: f.delivery, space: p.space ? f.space : '' };
    pick.close();
    toss(pickFrom).then(() => {
      const same = cart.find(l => l.id === line.id && (l.pattern || '') === line.pattern && l.delivery === line.delivery && l.space === line.space);
      if (same) same.n = Math.min(99, same.n + n); else cart.push({ ...line, n });
      renderCart(); live(`${p.name}${line.pattern ? `（${line.pattern}）` : ''}をカートに追加しました`); openCart(go);
    });
  });

  // ─────────────────────────────────────────────
  // カート（この端末のブラウザに保存。支払いはサイト上では行わない）
  // ─────────────────────────────────────────────
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('kn-cart2')) || []; } catch {}
  const item = l => ITEMS.find(i => i.id === l.id && i.buy);
  const valid = l => l && Number.isInteger(l.n) && l.n > 0 && (l.spec ? typeof l.name === 'string' && String(l.thumb).startsWith('data:image/') : item(l) && item(l).delivery.includes(l.delivery) && (!item(l).variants || item(l).variants.includes(l.pattern)));
  cart = Array.isArray(cart) ? cart.filter(valid) : [];
  const total = () => cart.reduce((s, l) => s + (l.spec ? 0 : item(l).price * l.n), 0);
  const hasLaser = () => cart.some(l => l.spec), hasWood = () => cart.some(l => !l.spec);
  const anyDelivery = () => cart.some(l => isDelivery(l.delivery));
  const lineName = l => l.spec ? `【見積】${l.name}` : item(l).name + (l.pattern ? `（パターン: ${l.pattern}）` : '');
  const lineAmount = l => l.spec ? 'お見積もり' : yen(item(l).price * l.n);
  const summary = () => cart.map(l => `${lineName(l)} × ${l.n}（${lineAmount(l)}）\n　受け取り：${l.delivery}${l.space ? `／荷下ろし場所：${l.space}` : ''}`).join('\n');
  const subtotalText = () => hasWood() ? `${yen(total())}（税込）${hasLaser() ? '・名入れの商品は別途お見積り' : ''}` : '名入れの商品のため、内容を確認してご返信します';
  const shipText = () => cart.every(l => !isDelivery(l.delivery)) ? '本社でのお受け取りのため送料はかかりません' : SHIP_LATER;
  // 受付に送る本文（名入れは刻印の内容まで）
  const details = () => cart.map(l => l.spec
    ? `■ 名入れ × ${l.n}／受け取り：${l.delivery}\n${l.spec}${l.note ? `\nご要望：${l.note}` : ''}`
    : `■ ${lineName(l)} × ${l.n}（${yen(item(l).price * l.n)}）／受け取り：${l.delivery}${l.space ? `／荷下ろし場所：${l.space}` : ''}`).join('\n\n');

  function updateRequestLabels() {
    const quote = hasLaser(), mixed = quote && hasWood();
    const request = mixed ? '薪の注文と名入れの見積もり' : quote ? '見積もり' : '注文';
    const action = mixed ? '薪の注文と見積もりを申し込む' : quote ? '見積もりを依頼する' : 'この内容で注文を申し込む';
    const notice = quote ? (mixed ? '薪は注文、名入れは見積もりとして承ります。' : '見積もりのご依頼です。金額は担当者が返信します。') : '送料・納期・お支払い方法は担当者がご案内します。';
    $('checkout').textContent = mixed ? '注文・見積もりに進む' : quote ? '見積もりに進む' : '注文に進む';
    $('formTitle').textContent = quote ? 'ご依頼者の情報' : 'ご注文者の情報';
    $('confirmTitle').textContent = request+'の確認';
    $('sendOrder').textContent = action;
    $('cartConfirm').querySelector('caption').textContent = '対象の商品';
    $('cartConfirm').querySelector('.notice').textContent = 'まだ送信されていません。内容をご確認のうえ「'+action+'」を押してください。決済はありません。';
    $('cartItems').querySelector('.notice').textContent = notice+' 送信時に決済はありません。';
    const info = $('cartForm').querySelector('.notice');
    const legal = info.querySelector('a');
    info.replaceChildren(notice+' 送信時に決済はありません。', document.createElement('br'),'お申し込みの前に', legal,'をご確認ください。');
  }
  function renderCart() {
    updateRequestLabels();
    const list = $('cartList');
    list.textContent = '';
    for (const l of cart) {
      const p = l.spec ? null : item(l), li = document.createElement('li');
      const name = lineName(l);
      li.innerHTML = `<span></span><div class="qty-mini"><button type="button" data-d="-1" aria-label="${esc(name)}の数量を1つ減らす">−</button><b aria-label="数量">${l.n}</b><button type="button" data-d="1" aria-label="${esc(name)}の数量を1つ増やす">＋</button></div><button type="button" class="del" data-del="1" aria-label="${esc(name)}をカートから削除">削除</button>`;
      const info = li.firstChild, small = document.createElement('small');
      if (l.spec) {
        const img = new Image(); img.src = l.thumb; img.alt = ''; li.prepend(img);
        info.append(l.name, document.createElement('br'), 'お見積り');
        small.textContent = `${l.spec.split('\n').filter(s => /^(形|樹種|文字)/.test(s)).map(s => s.split('（')[0]).join('／')}／${l.delivery}`;
      } else {
        info.append(p.name, document.createElement('br'), yen(p.price));
        small.textContent = `${l.pattern ? `パターン：${l.pattern}／` : ''}${l.delivery}${l.space ? `／${l.space}` : ''}`;
      }
      info.append(small);
      li.onclick = e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.del) cart.splice(cart.indexOf(l), 1);
        else { l.n = Math.min(l.spec ? 9999 : 99, l.n + +t.dataset.d); if (l.n < 1) cart.splice(cart.indexOf(l), 1); }
        renderCart();
      };
      list.append(li);
    }
    if (!cart.length) list.innerHTML = '<li class="empty">カートは空です。商品の「数量を選ぶ」「名入れを試す」から追加できます。</li>';
    $('cartQuote').hidden = !hasLaser();
    const count = cart.reduce((s, l) => s + l.n, 0);
    $('cartCount').textContent = count;
    $('cartBtn').setAttribute('aria-label', `カート（${count}点）`);
    $('cartTotal').textContent = hasWood() ? `${yen(total())}（税込）` : 'お見積り';
    $('cartShip').textContent = cart.length ? shipText() : SHIP_LATER;
    $('checkout').disabled = !cart.length;
    try { localStorage.setItem('kn-cart2', JSON.stringify(cart)); } catch {}
  }

  const cartForm = $('cartForm');
  const STEPS = { list: 'cartItems', form: 'cartForm', confirm: 'cartConfirm', done: 'cartComplete' };
  function cartStep(name, focus = true) {
    for (const [k, id] of Object.entries(STEPS)) $(id).hidden = k !== name;
    $('cart').scrollTop = 0;
    const heading = { list: $('cartTitle'), form: $('formTitle'), confirm: $('confirmTitle'), done: $('doneTitle') }[name];
    if (focus && heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  }
  function openCart(goCheckout) {
    cartStep('list', false);
    if (!$('cart').open) openDialog($('cart'), $('cartBtn'));
    if (goCheckout && cart.length) startCheckout();
  }
  function syncReceipt() { $('receiptNameRow').hidden = cartForm.elements.receipt.value !== '必要'; }
  function startCheckout() {
    const ship = anyDelivery();
    for (const row of cartForm.querySelectorAll('.ship-only')) {
      row.hidden = !ship;
      for (const i of row.querySelectorAll('input')) i.required = ship;
    }
    cartForm.elements.date.min = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    $('cartFormSummary').textContent = `${summary()}\n\n商品小計：${subtotalText()}\n送料：${shipText()}`;
    $('methods').textContent = [...new Set(cart.map(l => l.delivery))].join('\n');
    syncReceipt();
    cartStep('form');
  }
  cartForm.elements.receipt.addEventListener('change', syncReceipt);

  const orderMessage = f => [
    ...(hasLaser() ? ['名入れ商品は見積もり依頼です。'] : []),
    details(),
    `\n商品小計：${subtotalText()}\n送料：${shipText()}\nお支払い合計：${TOTAL_LATER}`,
    `支払いの希望：${f.pay}`,
    `領収書：${f.receipt}${f.receipt === '必要' && f.receiptName ? `（宛名：${f.receiptName}）` : ''}／請求書：${f.invoice}`,
    f.note ? `備考：${f.note}` : ''
  ].filter(Boolean).join('\n');
  const payload = () => {
    const f = fields(cartForm), message = orderMessage(f);
    if (message.length > 4000) throw new Error('カートの内容が多いため、分けて送ってください。');
    return {
      website: f.website, type: !hasLaser() ? '薪の注文' : hasWood() ? '商品の注文' : 'レーザー商品の注文',
      name: f.name, company: f.company, email: f.email, tel: f.tel, kind: f.kind,
      address: anyDelivery() ? `〒${f.zip} ${f.address}`.trim() : '', date: f.date,
      qty: cart.reduce((s, l) => s + l.n, 0),
      amount: hasLaser() ? undefined : total(), // 見積りがある時は金額欄を空にする
      delivery: [...new Set(cart.map(l => l.delivery))].join('、'),
      message
    };
  };

  // 確認画面
  function renderConfirm() {
    const f = fields(cartForm);
    const rows = [
      ['商品小計', subtotalText()], ['送料', shipText()], ['お支払い合計', TOTAL_LATER],
      ['受け取り方法', [...new Set(cart.map(l => l.delivery))].join('\n')],
      ...(anyDelivery() ? [['配送先', `〒${f.zip}\n${f.address}`]] : []),
      ['希望納期', f.date || '指定なし'],
      ['お支払いの希望', f.pay],
      ['領収書・請求書', `領収書：${f.receipt}${f.receipt === '必要' && f.receiptName ? `（宛名：${f.receiptName}）` : ''}／請求書：${f.invoice}`],
      ['お名前', f.company ? `${f.company}　${f.name} 様` : `${f.name} 様`],
      ['メール・電話', `${f.email}\n${f.tel}`],
      ...(f.note ? [['備考', f.note]] : [])
    ];
    $('confirmLines').replaceChildren(...cart.map(l => {
      const tr = document.createElement('tr');
      [lineName(l), `${l.n}`, l.spec ? 'お見積り' : yen(item(l).price * l.n)].forEach((v, i) => {
        const td = document.createElement(i === 0 ? 'th' : 'td'); if (i === 0) td.scope = 'row'; td.textContent = v; tr.append(td);
      });
      return tr;
    }));
    $('confirmList').replaceChildren(...rows.flatMap(([k, v]) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = k; dd.textContent = v; return [dt, dd];
    }));
    $('orderResult').textContent = '';
  }
  cartForm.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate(cartForm)) return;
    renderConfirm(); cartStep('confirm');
  });
  $('backToForm').onclick = () => cartStep('form');
  $('backCart').onclick = () => cartStep('list');
  $('checkout').onclick = startCheckout;

  let sending = false;
  $('sendOrder').onclick = async () => {
    if (sending) return;
    sending = true;
    const btn = $('sendOrder'), label = btn.textContent, result = $('orderResult');
    btn.disabled = true; $('backToForm').disabled = true; btn.textContent = '送信中…'; result.textContent = '';
    try {
      const res = await fetch(INTAKE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload()) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || '送信できませんでした。');
      // 完了：カートとフォームを空にして、受付完了の画面を出す
      const receipt = body.id || body.receipt || body.number;
      $('receiptNo').hidden = !receipt; if (receipt) $('receiptNo').textContent = `受付番号：${receipt}`;
      $('receivedAt').textContent = `受付日時：${new Date().toLocaleString('ja-JP', { dateStyle: 'medium', timeStyle: 'short' })}`;
      $('doneTitle').textContent = hasLaser() ? (hasWood() ? '注文と見積もりを受け付けました' : '見積もりのご依頼を受け付けました') : 'ご注文を受け付けました';
      $('cartComplete').querySelector('.done-text').textContent = '担当者が内容を確認し、'+(hasLaser() ? 'お見積もりと' : '')+'送料・納期・お支払い方法をメールまたはお電話でご案内します。';
      cart = []; renderCart(); cartForm.reset(); cartStep('done');
    } catch (err) {
      const why = err instanceof TypeError ? '通信できませんでした。電波の良い場所で、もう一度お試しください。' : err.message;
      result.textContent = `まだ送信されていません。${why}\n入力した内容は残っています。「${label}」をもう一度押すと再送できます。お急ぎの方はお電話（${TEL}）でご連絡ください。`;
    } finally {
      sending = false; btn.disabled = false; $('backToForm').disabled = false; btn.textContent = label;
    }
  };
  $('goTop').onclick = () => { $('cart').close(); scrollTo({ top: 0 }); };
  $('goShop').onclick = () => { $('cart').close(); category('all'); $('shop').scrollIntoView(); };
  $('cartBtn').onclick = () => openCart(false);
  renderCart();

  // 名入れの注文フォームからカートに入れる
  const laserForm = $('laserForm');
  laserForm.addEventListener('submit', e => {
    e.preventDefault();
    laserQty.fix();
    if (!validate(laserForm)) return;
    const go = e.submitter?.value === 'go';
    const f = fields(laserForm);
    cart.push({ spec: engrave.spec(), name: engrave.name(), thumb: engrave.thumb(), n: Number(f.qty), delivery: f.delivery, note: f.note.trim() });
    $('laser').close();
    toss(pickFrom).then(() => { renderCart(); live(`${engrave.name()}をカートに追加しました`); openCart(go); });
  });

  // ─────────────────────────────────────────────
  // お問い合わせ（注文とは別。確認 → 送信の2段階）
  // ─────────────────────────────────────────────
  {
    const form = $('contactForm'), check = form.querySelector('[type=submit]'), send = form.querySelector('.send'), result = form.querySelector('.result');
    const label = send.textContent;
    let busy = false;
    const reset = () => { send.hidden = true; check.hidden = false; if (!busy) result.textContent = ''; };
    form.addEventListener('input', reset);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!validate(form)) return;
      const f = fields(form);
      check.hidden = true; send.hidden = false;
      result.textContent = `まだ送信されていません。内容をご確認ください。\nご用件：${f.type}\nお名前：${f.name}\nメール：${f.email}`;
    });
    send.onclick = async () => {
      if (busy) return;
      busy = true; send.disabled = true; send.textContent = '送信中…';
      let ok = false;
      try {
        const res = await fetch(INTAKE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields(form)) });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || '送信できませんでした。');
        ok = true;
      } catch (err) {
        const why = err instanceof TypeError ? '通信できませんでした。' : err.message;
        result.textContent = `${why}\n入力内容は残っています。もう一度押すと再送できます。お急ぎの方はお電話（${TEL}）でご連絡ください。`;
      } finally {
        busy = false; send.disabled = false; send.textContent = label;
      }
      if (ok) { form.reset(); reset(); result.textContent = '送信しました。ありがとうございます。\n担当者から折り返しご連絡します。'; }
    };
  }

  // ご注文の流れの切り替え
  function showFlow(flow) {
    for (const b of document.querySelectorAll('[data-flow]')) b.setAttribute('aria-pressed', b.dataset.flow === flow);
    for (const list of document.querySelectorAll('.flow')) list.hidden = list.dataset.panel !== flow;
  }
  document.querySelector('.flow-tabs').addEventListener('click', e => {
    if (e.target.dataset.flow) showFlow(e.target.dataset.flow);
  });

  // ヘッダーとメニュー
  const hd = $('hd'), nav = $('nav'), menu = $('menuBtn');
  const onScroll = () => hd.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const setMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); if (open) hd.classList.add('solid'); else onScroll(); };
  menu.onclick = () => setMenu(!nav.classList.contains('open'));
  nav.onclick = () => setMenu(false);
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

  // 動きを止める／再開する（OSの「視差効果を減らす」が有効な時は、最初から静止表示なのでボタンを隠す）
  const osReduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const b of document.querySelectorAll('[data-still]')) {
    if (osReduce) { b.hidden = true; continue; }
    b.textContent = window.knStill ? '動きを再開する' : '動きを止める';
    b.setAttribute('aria-pressed', !!window.knStill);
    b.onclick = () => window.knSetStill(!window.knStill);
  }
})();
