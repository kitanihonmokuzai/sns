// 動きの設定。OSの「視差効果を減らす」か、サイトの「動きを止める」で静止表示にする。
// 画面が小さい端末・処理能力が低そうな端末では、粒の数などを減らす。
(() => {
  let saved = false;
  try { saved = localStorage.getItem('kn-still') === '1'; } catch {}
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.knStill = reduce || saved;
  window.knLite = window.knStill || matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  document.documentElement.classList.toggle('still', window.knStill);
  window.knSetStill = on => {
    try { localStorage.setItem('kn-still', on ? '1' : '0'); } catch {}
    location.reload();
  };
})();
