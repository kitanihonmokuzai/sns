// ダッシュボード連携（価格・在庫状況・販売先の取扱商品）
// 公開用エンドポイントから取得できた場合だけ表示を更新し、
// 失敗した場合はページ内の静的表示（フォールバック）をそのまま使う。
(() => {
  const ENDPOINT =
    'https://firewood-laser-dashboard.vercel.app/api/public/stock';
  // LPの販売先名 -> ダッシュボードの販売先名（表記ゆれ吸収）
  const OUTLET_ALIASES = {
    '北日本木材 本社': '自社（北日本木材）',
    'outdoor base WAKI': 'outdoorbace WAKI',
  };
  const yen = (n) => n.toLocaleString('ja-JP') + '円';
  // 商品ID振り直し（2026-12-18）の移行SQL実行前でも同期できるよう、
  // 新コードで引いて商品名が合わなければ旧コードで引く
  // （移行前は新コードが別商品を指すため、名前で確認する）。
  const CODE_FALLBACKS = { 'S-009': 'S-012', 'S-010': 'S-013' };
  // S-001 の公式2パターン。マスタがこれと一致する場合だけ上書きし、
  // 一致しなければ静的な公式パターンを維持する（3つ目等を増やさない）。
  const OFFICIAL_S001_VARIANTS = [
    '板状の大割薪入り（小割薪・焚付材）',
    '小割薪・焚付材のみ',
  ];
  const NAME_KEYWORDS = {
    allinone: 'オールインワン',
    kobataba: '小束薪',
    frecon: 'フレコン薪',
    owari: '大割薪',
  };

  fetch(ENDPOINT, { headers: { Accept: 'application/json' } })
    .then((res) => {
      if (!res.ok) throw new Error('public data unavailable');
      return res.json();
    })
    .then((data) => {
      const byCode = new Map(
        (data.products || []).map((p) => [p.code, p]),
      );

      // 商品価格と在庫状況（code が付いた商品のみ）
      for (const item of window.LP_ITEMS || []) {
        if (!item.code) continue;
        const keyword = NAME_KEYWORDS[item.id];
        const candidates = [item.code, CODE_FALLBACKS[item.code]]
          .filter(Boolean)
          .map((code) => byCode.get(code))
          .filter(Boolean);
        const master =
          candidates.find(
            (c) => !keyword || (c.name || '').includes(keyword),
          ) || null;
        if (!master) continue;
        const card = document.querySelector(
          `.item[data-product="${item.id}"]`,
        );
        if (Array.isArray(master.variants) && master.variants.length) {
          const isS001 = item.code === 'S-001' || item.id === 'allinone';
          const matchesOfficial =
            master.variants.length === OFFICIAL_S001_VARIANTS.length &&
            OFFICIAL_S001_VARIANTS.every((v) => master.variants.includes(v));
          if (!isS001 || matchesOfficial) {
            item.variants = master.variants;
          }
          // S-001 で公式2パターンと一致しない場合は静的表示を維持する
        }
        if (typeof master.price === 'number' && master.price > 0) {
          item.price = master.price; // カート計算にも反映する
          const priceEl = card?.querySelector('.price');
          if (priceEl) {
            priceEl.innerHTML =
              yen(master.price) +
              ' <small>' +
              (item.priceLabel || '税込') +
              '</small>';
          }
        }
        if (card && master.stock_status) {
          const badge = document.createElement('p');
          badge.className =
            'stock-badge' +
            (master.stock_status === '在庫なし'
              ? ' stock-out'
              : master.stock_status === '残りわずか'
                ? ' stock-low'
                : '');
          badge.textContent = master.stock_status;
          const priceEl = card.querySelector('.price');
          if (priceEl) priceEl.after(badge);
        }
      }

      // 販売先の取扱商品（電話・利用時間・住所は静的表示を維持する）
      const outlets = new Map(
        (data.outlets || []).map((o) => [o.name, o]),
      );
      for (const store of document.querySelectorAll('.stores > li')) {
        const name = store.querySelector('h3')?.textContent.trim();
        if (!name) continue;
        const outlet = outlets.get(OUTLET_ALIASES[name] || name);
        if (!outlet || !outlet.products?.length) continue;
        for (const dt of store.querySelectorAll('dt')) {
          if (dt.textContent.trim() === '取扱商品') {
            const dd = dt.nextElementSibling;
            if (dd) dd.textContent = outlet.products.join('・');
          }
        }
      }
    })
    .catch(() => {
      // 取得できない場合は静的表示のまま（ページは通常どおり使える）
    });
})();
