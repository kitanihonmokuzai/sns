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
        const master = byCode.get(item.code);
        if (!master) continue;
        const card = document.querySelector(
          `.item[data-product="${item.id}"]`,
        );
        if (Array.isArray(master.variants) && master.variants.length) {
          item.variants = master.variants;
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
