// 動きのある仕掛け：焚き火、導火線
(() => {
  const still = window.knStill;
  const { plank, rng, make } = window.wood;
  const TAU = Math.PI * 2;

  // ---- 薪をくべる焚き火 ----
  {
    const cv = document.getElementById('campfire'), g = cv.getContext('2d');
    const bark = make(300, 70);
    plank(bark.getContext('2d'), 300, 70, 'walnut', 61);
    const r = rng(17);
    // 一本の薪（横向きの丸太）。右端に木口を見せる
    const log = ({ x, y, a, len, th }) => {
      g.save(); g.translate(x, y); g.rotate(a);
      g.shadowColor = '#000a'; g.shadowBlur = 14; g.shadowOffsetY = 6;
      g.beginPath(); g.roundRect(-len / 2, -th / 2, len, th, 10); g.fillStyle = '#3a2416'; g.fill();
      g.shadowColor = 'transparent'; g.save(); g.clip(); g.drawImage(bark, -len / 2, -th / 2, len, th);
      const shade = g.createLinearGradient(0, -th / 2, 0, th / 2);
      shade.addColorStop(0, '#0000'); shade.addColorStop(1, '#000a');
      g.fillStyle = shade; g.fillRect(-len / 2, -th / 2, len, th); g.restore();
      g.fillStyle = '#d9aa74'; g.beginPath(); g.ellipse(len / 2 - 4, 0, th * 0.24, th * 0.48, 0, 0, TAU); g.fill();
      g.strokeStyle = '#8a5a30'; g.lineWidth = 2;
      for (const k of [0.3, 0.16, 0.06]) { g.beginPath(); g.ellipse(len / 2 - 4, 0, th * k * 0.6, th * k, 0, 0, TAU); g.stroke(); }
      g.restore();
    };
    const first = () => [
      { x: 395, y: 440, a: 0.22, len: 300, th: 58 },
      { x: 510, y: 442, a: -0.24, len: 300, th: 58 },
      { x: 450, y: 468, a: 0.02, len: 330, th: 62 }
    ];
    let logs = first(), heat = 0.45, flames = [], sparks = [], count = 0, on = false, id, last = 0;
    const feedButton = document.getElementById('feed');
    const status = document.getElementById('fed');
    const perChapter = 3;
    const chapter = () => Math.floor(count / perChapter);
    const chapters = [
      status.textContent,
      '山小屋の窓に、ぽっと明かりがともりました。',
      '雪を踏む音。キタキツネが木の陰から顔を出しました。',
      '見上げると北斗七星。キタキツネと一緒に、星空をひとりじめ。'
    ];
    // 静かな背景は一度だけ描く。窓、キツネ、星座は薪の本数で順に現れる。
    const forest = make(900,520), bg = forest.getContext('2d'), rand = rng(821);
    function polygon(c,color,points) {
      c.fillStyle=color; c.beginPath();
      for(const [x,y] of points) c.lineTo(x,y);
      c.closePath(); c.fill();
    }
    function oval(c,color,x,y,w,h,angle=0) {
      c.fillStyle=color; c.beginPath(); c.ellipse(x,y,w,h,angle,0,TAU); c.fill();
    }
    const sky=bg.createLinearGradient(0,0,0,350);
    sky.addColorStop(0,'#081831'); sky.addColorStop(.5,'#31547a'); sky.addColorStop(.82,'#d28c79'); sky.addColorStop(1,'#ffc383');
    bg.fillStyle=sky; bg.fillRect(0,0,900,520);
    for(let i=0;i<104;i++) {
      const size=.5+rand()*1.25;
      oval(bg,'#fff3d099',rand()*900,rand()*210,size,size);
    }
    oval(bg,'#fff4d5',703,91,32,32);
    polygon(bg,'#475575',[[0,274],[170,179],[317,264],[421,204],[470,223],[561,161],[705,259],[817,201],[900,210],[900,430],[0,430]]);
    polygon(bg,'#dcd6da',[[484,214],[561,161],[639,214],[581,193],[572,211],[543,187]]);
    polygon(bg,'#cbd0dc',[[125,204],[170,179],[226,212],[171,194],[157,207],[155,196]]);
    function pine(x,y,h,color) {
      bg.fillStyle=color; bg.fillRect(x-h*.022,y-h*.56,h*.044,h*.56);
      for(let i=0;i<5;i++){
        const w=h*(.095+i*.035), top=y-h+i*h*.133;
        polygon(bg,color,[[x,top],[x+w,top+h*.34],[x,top+h*.3],[x-w,top+h*.34]]);
      }
    }
    for(let i=0;i<88;i++) pine(i*11,346,56+rand()*96,'#233958');
    for(let i=0;i<50;i++) pine(i*19,375,85+rand()*100,'#13293c');
    oval(bg,'#7686a0',435,478,780,150);
    oval(bg,'#485d77',90,501,650,148);
    oval(bg,'#334860',790,514,580,168);
    for(const x of [8,88,810,895]) pine(x,395,210+rand()*160,'#091e2d');
    // 山小屋
    bg.fillStyle='#46302c'; bg.fillRect(144,264,145,82);
    polygon(bg,'#603e32',[[144,269],[217,215],[289,269]]);
    for(let i=0;i<8;i++) {bg.fillStyle='#301f25';bg.fillRect(144,271+i*10,145,2);}
    bg.fillStyle='#382731'; bg.fillRect(252,214,19,42);
    polygon(bg,'#241c27',[[120,273],[216,201],[312,273],[299,282],[216,223],[133,282]]);
    polygon(bg,'#dde3ed',[[116,269],[216,194],[316,269],[308,275],[216,211],[125,275]]);
    bg.fillStyle='#221b23';bg.fillRect(231,281,35,65);
    oval(bg,'#8f9eb1',215,348,103,8);
    for(let i=0;i<45;i++) oval(bg,'#c2d6e455',rand()*900,375+rand()*145,2+rand()*8,1.6);
    const stars=[[243,73],[304,88],[361,80],[414,101],[513,93],[499,152],[427,158]];
    let progress=0, nightTime=0;
    function scenery(dt) {
      progress=still ? chapter() : Math.min(chapter(),progress+dt*(progress<2 ? .85 : .34));
      const stage=i=>Math.max(0,Math.min(1,progress-i));
      g.drawImage(forest,0,0);
      g.save();
      if(!still) nightTime+=dt;
      const t=nightTime, light=stage(0);
      if(!still){
        for(let i=0;i<(window.knLite?15:36);i++){
          const x=(i*137+15*Math.sin(t+i)+910)%900, y=(i*79+t*(15+i%5*5))%475;
          oval(g,'#eef7ff88',x,y,1+i%3*.55,1+i%3*.55);
        }
        for(let i=0;i<9;i++){
          const a=(t*.26+i/9)%1;
          g.globalAlpha=light*.25*Math.sin(Math.PI*a);
          oval(g,'#f5eee4',261+54*a+9*Math.sin(7*a+t),214-105*a,5+16*a,6+11*a);
        }
      }
      g.globalAlpha=1;
      g.fillStyle='#1c2331';
      for(let i=0;i<4;i++) g.fillRect(166+i%2*20,285+Math.floor(i/2)*19,16,15);
      g.globalAlpha=light;
      g.fillStyle=light ? '#ffcb72' : '#1c2331';
      for(let i=0;i<4;i++) g.fillRect(166+i%2*20,285+Math.floor(i/2)*19,16,15);
      g.globalAlpha=light*(.93+.07*Math.cos(t*4));
      const halo=g.createRadialGradient(184,303,2,184,303,94);
      halo.addColorStop(0,'#ffca67bd');halo.addColorStop(1,'#ff9d3000');
      g.fillStyle=halo;g.fillRect(88,207,192,192);
      // キタキツネの白い胸と尾先
      const fox=stage(1);
      g.globalAlpha=fox;g.translate(704+94*(1-fox)**2,418-7*Math.sin(fox*Math.PI*3)**2);
      oval(g,'#18212e99',12,7,86,10);
      g.save();
      g.rotate(.13*Math.sin(t*2.3));
      oval(g,'#cd531d',57,-24,55,19,-.38);
      oval(g,'#fff0d2',99,-43,18,14,-.6);
      g.restore();
      oval(g,'#ed7524',0,-40,33,48);
      oval(g,'#ffedcd',-8,-36,17,32);
      for(const x of [-20,10]) oval(g,'#35212a',x,-7,8,15);
      const reveal=stage(2);
      g.translate(-10,-68);
      g.rotate(-.23*reveal+.045*Math.sin(t*1.8));
      g.translate(10,68);
      polygon(g,'#f68125',[[-48,-136],[-14,-115],[29,-139],[24,-90],[-42,-89]]);
      polygon(g,'#652f2a',[[-41,-124],[-22,-109],[-36,-102]]);
      polygon(g,'#652f2a',[[21,-127],[4,-109],[19,-102]]);
      oval(g,'#f58329',-10,-91,40,32);
      polygon(g,'#ffefd7',[[-51,-92],[-15,-77],[30,-94],[-14,-58]]);
      for(const x of [-32,6]) oval(g,'#251921',x,-93,3.5,still?5:Math.min(5,.65+55*Math.abs(t%4-2)));
      oval(g,'#251921',-15,-76,6,4);
      g.restore();
      if(!reveal) return;
      g.save();g.strokeStyle='#ffe2a5';g.lineWidth=2;
      stars.forEach(([x,y],i)=>{
        const a=Math.max(0,Math.min(1,reveal*8-i));
        g.globalAlpha=a;
        const [u,v]=stars[i-1]||stars[0];
        g.beginPath();g.moveTo(u,v);g.lineTo(u+(x-u)*a,v+(y-v)*a);
        if(i===6 && a===1){const end=reveal*8-7;g.lineTo(x+(414-x)*end,y+(101-y)*end);}
        g.stroke();
        g.shadowColor='#ffd170';g.shadowBlur=14;
        g.save();g.translate(x,y);
        const scale=a*(1+.35*Math.sin(a*Math.PI)+(still?0:.14*Math.sin(t*3+i)));
        g.scale(scale,scale);g.translate(-x,-y);
        polygon(g,'#fff6cd',[[x,y-12],[x+3,y-3],[x+10,y],[x+3,y+3],[x,y+12],[x-3,y+3],[x-10,y],[x-3,y-3]]);
        g.restore();
      });
      g.restore();
    }
    function feed() {
      if(chapter()===chapters.length-1){
        count=progress=nightTime=0;logs=first();heat=.45;flames=[];sparks=[];
      } else {
        count++;
        heat=Math.min(1,heat+.09);
        const side=count%2 ? 1 : -1;
        // 熾火になった古い薪を下から入れ替え、炎の高さを一定範囲に収める。
        if(logs.length>=7) logs.splice(3,1);
        const to=406-((count-1)%4)*14;
        logs.push({x:450+side*40,y:still?to:-60,to:still?undefined:to,v:0,a:side*.23,len:214+count%3*15,th:36});
      }
      const scene = chapter();
      document.getElementById('fireCount').textContent='くべた薪：'+count+'本';
      status.textContent=chapters[scene];
      cv.setAttribute('aria-label',chapters[scene]);
      feedButton.textContent=scene===chapters.length-1?'もう一度遊ぶ':'薪をくべる';
      if(still) { flames=[]; draw(0); }
    }
    feedButton.onclick=feed;cv.onclick=feed;

    function draw(dt) {
      g.clearRect(0, 0, 900, 520);
      scenery(dt);
      heat = Math.max(.45 + count*.045, heat - dt * .035);
      const glow = g.createRadialGradient(450, 440, 10, 450, 440, 230 + heat * 90);
      glow.addColorStop(0, `rgba(255,120,30,${0.28 * heat + 0.1})`); glow.addColorStop(1, 'rgba(255,80,0,0)');
      g.fillStyle = glow; g.fillRect(0, 0, 900, 520);
      for (const l of logs) if (l.to !== undefined) { // 落ちて弾む
        l.v += dt * 2600; l.y += l.v * dt;
        if (l.y >= l.to) {
          l.y = l.to;
          if (l.v > 220) l.v *= -0.3; else delete l.to;
          for (let i = 0; i < 26; i++) sparks.push({ x: l.x + (Math.random() - 0.5) * l.len, y: l.y, vx: (Math.random() - 0.5) * 260, vy: -120 - Math.random() * 340, life: 1 });
        }
      }
      logs.slice(0, 2).forEach(log);
      // 炎
      if (!still) for (let i = 0; i < (window.knLite ? 1 : 2) + heat * 3; i++) flames.push({ x: (Math.random() - 0.5) * (130 + heat * 120), y: 0, v: 115 + Math.random() * 190 * heat, life: 1, s: 24 + Math.random() * 46 * heat });
      else if (!flames.length) for (let i = 0; i < 60; i++) flames.push({ x: (Math.random() - 0.5) * 180, y: Math.random() * (130 + count*6), life: 0.3 + Math.random() * 0.6, s: 40 });
      if (!still) flames = flames.filter(f => (f.life -= dt * 1.2) > 0);
      for (const f of flames) f.y += (f.v || 0) * dt;
      // 薪の奥と手前の両方に重ねて、炎が薪を包むように見せる
      const blaze = alpha => {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const f of flames) {
        const x = 450 + f.x * f.life + Math.sin(f.y / 26) * 7, y = 445 - f.y, rad = f.s * (0.35 + f.life * 0.65);
        const grd = g.createRadialGradient(x, y, 0, x, y, rad);
        grd.addColorStop(0, `rgba(255,${60 + f.life * 170},${f.life * 60},${f.life * alpha})`);
        grd.addColorStop(1, 'rgba(255,40,0,0)');
        g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
      }
      g.restore();
      };
      blaze(0.42);
      logs.slice(2).forEach(log);
      blaze(0.13);
      g.save(); g.globalCompositeOperation = 'lighter';
      sparks = sparks.filter(s => (s.life -= dt * 0.9) > 0);
      for (const s of sparks) {
        s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        g.fillStyle = `rgba(255,${120 + s.life * 130},60,${s.life})`;
        g.fillRect(s.x, s.y, 4, 4);
      }
      g.restore();
    }
    const tick = t => {
      draw(Math.min(0.05, (t - (last || t)) / 1000)); last = t;
      if (on) id = requestAnimationFrame(tick);
    };
    if (still) draw(0);
    else new IntersectionObserver(([e]) => {
      cancelAnimationFrame(id); last = 0;
      on = e.isIntersecting;
      if (on) id = requestAnimationFrame(tick);
    }).observe(cv);
  }

  if (still) return;

  // ---- 読み進み具合を示す導火線 ----
  const fuse = document.createElement('div');
  fuse.className = 'fuse'; fuse.ariaHidden = 'true';
  document.body.append(fuse);
  const burnDown = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    fuse.style.width = `${Math.min(1, scrollY / max) * 100}%`;
  };
  addEventListener('scroll', burnDown, { passive: true });
  burnDown();

})();
