(() => {
  const W = 1318, H = 736;
  const css = document.createElement('style');
  css.textContent = `
    .stage-3d-wrap, .pixel-preview { position:relative; aspect-ratio:1318 / 736; min-height:0; height:auto; }
    .stage-3d-wrap .pixel-scene { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
    .stage-3d-wrap [onclick="resetCamera3D()"] { display:none; }
    .pixel-preview { width:100%; margin-bottom:16px; border-radius:14px; overflow:hidden; flex-shrink:0; }
    .pixel-preview .pixel-scene { display:block; width:100%; height:100%; }
    .sim-3d-controls { z-index:2; }
    @media (max-width:600px) {
      .stage-3d-wrap .sim-3d-controls { right:6px; bottom:6px; gap:4px; }
      .stage-3d-wrap .sim-3d-chip { min-height:0; padding:3px 8px; font-size:10px; }
    }
    .banner-fields { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px; }
    .banner-fields .full { grid-column:1 / -1; }
    .banner-fields input[type=color] { width:100%; height:42px; padding:4px; }
  `;
  document.head.append(css);

  /* ---------- aset ---------- */
  const files = {
    ruko: '01_bangunan_ruko', cart: '02_gerobak_bakso', vehicles: '04_kendaraan',
    coklat_w: '03_karakter_jaket_coklat_walk', coklat_o: '07_karakter_jaket_coklat_pesan',
    hijab_w: '12_karakter_hijab_walk', hijab_o: '11_karakter_hijab_pesan',
    ojol_w: '14_karakter_ojol_walk', ojol_o: '13_karakter_ojol_pesan',
    batik_w: '18_karakter_bapak_batik_walk_v2', batik_o: '17_karakter_bapak_batik_pesan_v2',
    cowok_w: '20_karakter_pelajar_cowok_walk', cowok_o: '19_karakter_pelajar_cowok_pesan',
    cewek_w: '22_karakter_pelajar_cewek_walk', cewek_o: '21_karakter_pelajar_cewek_pesan',
    kantor_w: '26_karakter_bapak_kantoran_walk', kantor_o: '25_karakter_bapak_kantoran_pesan',
    seller_w: '24_karakter_penjual_walk', seller_o: '23_karakter_penjual_pesan',
    ruko_tutup: '27_ruko_tutup', cart_tutup: '28_gerobak_tutup',
    ibu: '29_ngobrol_ibu', kantor: '30_ngobrol_kantor', pelajar: '31_ngobrol_pelajar', bapak_ojol: '32_ngobrol_bapak_ojol',
    makan: '33_makan', duduk: '34_bangku', ojol_parkir: '35_ojol_parkir',
    payung: '36_prop_payung', bangku: '36_prop_bangku_kosong', kursi: '36_prop_kursi', papan: '36_prop_papan',
    tanaman: '36_prop_tanaman', sampah: '36_prop_tempat_sampah', sepeda: '36_prop_sepeda', kucing: '36_prop_kucing'
  };
  const img = {};
  for (const [key, name] of Object.entries(files)) {
    img[key] = new Image();
    img[key].onerror = () => console.error('Aset gagal dimuat:', name);
    img[key].src = './game-assets/' + name + '.png';
  }
  // Latar per waktu; tint = rona yang dikenakan ke bangunan, orang, dan kendaraan.
  const TIMES = {
    subuh: { tint: 'rgba(40,50,110,.28)', glow: .4 },
    pagi: { tint: 'rgba(255,200,130,.08)', glow: 0 },
    siang: { tint: 'rgba(0,0,0,0)', glow: 0 },
    sore: { tint: 'rgba(230,120,40,.16)', glow: .2 },
    malam: { tint: 'rgba(18,28,70,.40)', glow: .6 }
  };
  for (const key of Object.keys(TIMES)) {
    img['bg_' + key] = new Image();
    img['bg_' + key].onerror = () => console.error('Latar gagal dimuat:', key);
    img['bg_' + key].src = './game-assets/37_waktu_' + key + '.jpg';
  }
  const timeAt = h => {
    h = ((h % 24) + 24) % 24;
    return h >= 18 || h < 5 ? 'malam' : h < 6 ? 'subuh' : h < 10 ? 'pagi' : h < 15 ? 'siang' : 'sore';
  };
  const FADE = 1200; // ms
  const ready = i => i && i.complete && i.naturalWidth > 0;
  // Baju bapak batik di sheet jalan biru, di sheet pesan cokelat: warnai ulang piksel birunya saja.
  img.batik_w.addEventListener('load', () => {
    try {
      const c = document.createElement('canvas');
      c.width = img.batik_w.naturalWidth; c.height = img.batik_w.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img.batik_w, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let n = 0; n < p.length; n += 4) {
        if (p[n + 2] > p[n] + 12) {
          const v = (p[n] + p[n + 1] + p[n + 2]) / 3;
          p[n] = v * 1.12; p[n + 1] = v * 0.93; p[n + 2] = v * 0.76;
        }
      }
      g.putImageData(d, 0, 0);
      batikWalk = c;
    } catch (_) { /* dibuka lewat file://: browser melarang baca piksel, pakai warna asli */ }
  }, { once: true });
  let batikWalk = null;
  const PEOPLE = ['coklat', 'hijab', 'ojol', 'batik', 'cowok', 'cewek', 'kantor'];
  const CELL = 126;               // tinggi satu frame karakter di kanvas
  const FOOT = CELL * 13 / 216;   // ruang kosong di bawah kaki
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- tata letak ---------- */
  const SHOPS = {
    gerobak: {
      key: 'cart', box: [146, 116, 721, 815], x: 790, ground: 540, h: 215,
      base: x => x < 755 ? 524 - (755 - x) * 0.33 : 524 - (x - 755) * 0.4,
      spot: [884, 548], step: [36, 22], face: { row: 2, flip: true },
      seller: { x: 674, y: 524, row: 0 }, sign: [792, 268],
      entries: [[1000, 790], [1120, 790]], exits: [[[832, 624], [770, 790]], [[800, 612], [660, 780]]]
    },
    ruko: {
      key: 'ruko', box: [375, 51, 608, 670], x: 815, ground: 562, h: 460,
      base: x => x < 827 ? 562 - (827 - x) * 0.32 : 562 - (x - 827) * 0.38,
      spot: [698, 568], step: [-40, 22], face: { row: 2, flip: false },
      seller: { x: 748, y: 530, row: 3, inside: true }, sign: [815, 78],
      entries: [[430, 790], [540, 790]], exits: [[[772, 612], [930, 790]], [[800, 625], [1010, 790]]]
    }
  };
  // Potongan peta yang digambar ulang supaya orang/kendaraan bisa lewat di belakangnya.
  const PROPS = [
    // tanaman di tepi bawah layar: orang lewat di belakangnya
    { y: 800, pts: [[1255,609],[1260,595],[1275,586],[1288,588],[1296,580],[1309,585],[1319,587],[1319,737],[1300,737],[1292,726],[1275,727],[1252,727],[1221,721],[1214,704],[1206,694],[1212,685],[1209,674],[1216,664],[1228,656],[1236,654],[1230,640],[1228,631],[1240,618],[1255,617]] },
    { y: 800, pts: [[1116,722],[1125,700],[1134,700],[1146,708],[1155,691],[1166,693],[1163,710],[1170,704],[1180,706],[1186,716],[1198,705],[1200,720],[1201,737],[1116,737]] },
    { y: 681, pts: [[0,615],[11,613],[20,606],[23,625],[34,627],[38,650],[26,658],[24,679],[15,682],[0,682]] },
    // tembok dan rumah di ujung jalan: kendaraan menghilang di baliknya
    { y: 372, pts: [[814,276],[862,268],[862,222],[932,150],[1000,84],[1112,96],[1112,372],[940,394],[816,344]] },
    { y: 462, pts: [[362,345],[372,305],[366,282],[386,260],[399,214],[430,183],[470,188],[500,214],[532,240],[546,268],[540,292],[566,325],[550,350],[522,352],[505,373],[470,382],[470,462],[450,464],[448,386],[420,376],[384,362]] },
    { y: 476, pts: [[934,362],[945,320],[956,303],[960,260],[990,214],[1025,204],[1056,224],[1076,258],[1096,276],[1106,306],[1090,330],[1100,350],[1062,376],[1040,382],[1039,474],[1019,474],[1017,386],[988,386],[956,374]] },
    { y: 532, pts: [[253,230],[285,228],[322,236],[330,250],[331,450],[336,532],[316,532],[320,450],[321,256],[285,248],[255,244]] },
    { y: 550, pts: [[436,470],[455,455],[470,468],[492,458],[512,475],[514,500],[535,515],[528,550],[505,552],[500,540],[482,540],[478,528],[448,527],[446,500],[434,492]] }
  ];
  // Lalu lintas kiri (Indonesia): lajur jauh ke kanan-atas, lajur dekat ke kiri-bawah.
  const LANES = {
    down: { from: [960, 271], to: [-170, 621], kinds: [
      { box: [85, 51, 419, 336], w: 190 }, { box: [607, 107, 214, 267], w: 82 },
      { box: [974, 105, 227, 269], w: 86 }, { box: [858, 412, 403, 301], w: 178 } ] },
    up: { from: [-120, 529], to: [960, 194], kinds: [{ box: [177, 432, 222, 270], w: 86 }] }
  };
  // Pejalan lewat (bukan pembeli).
  const STROLLS = [
    [[300, 548], [720, 778]], [[720, 778], [300, 548]],
    [[-50, 436], [350, 330]], [[350, 330], [-50, 436]],
    [[1350, 590], [1040, 780]], [[1040, 780], [1350, 590]]
  ];

  // Suasana di sekitar usaha. jam: [mulai, selesai). buka: hanya muncul saat usaha buka.
  const SCENES = [
    // trotoar seberang: kelompok ngobrol bergantian
    { key: 'ibu', frames: 4, h: 102, x: 112, y: 388, jam: [[6, 11]] },
    { key: 'kantor', frames: 4, h: 102, x: 112, y: 388, jam: [[11, 14]] },
    { key: 'pelajar', frames: 4, h: 106, x: 112, y: 388, jam: [[14, 17]] },
    { key: 'bapak_ojol', frames: 4, h: 104, x: 112, y: 388, jam: [[17, 22]] },
    // kanan usaha
    { key: 'makan', frames: 3, order: [0, 1, 0, 2], h: 112, x: 1082, y: 590, jam: [[7, 10], [11, 15], [18, 21]], buka: true },
    { key: 'duduk', frames: 4, h: 112, x: 1148, y: 652, jam: [[9, 11], [15, 22]] },
    { key: 'ojol_parkir', frames: 4, h: 112, x: 566, y: 458, jam: [[10, 15], [19, 22]] }
  ];
  // Perabot selalu ada.
  const FURNITURE = [
    { key: 'payung', h: 128, x: 1212, y: 566 },
    { key: 'kursi', h: 52, x: 990, y: 548 },
    { key: 'sepeda', h: 58, x: 378, y: 556 },
    { key: 'kucing', h: 24, x: 556, y: 556 },
    { key: 'sampah', h: 54, x: 1292, y: 540 }
  ];
  const BOARD = { gerobak: [634, 574], ruko: [902, 582] };

  function still(ctx, key, x, y, h) {
    const i = img[key];
    if (!ready(i)) return;
    const w = h * i.naturalWidth / i.naturalHeight;
    ctx.drawImage(i, x - w / 2, y - h, w, h);
  }
  function scene(ctx, a, clock) {
    const i = img[a.key];
    if (!ready(i)) return;
    const order = a.order || [0, 1, 2, 3], fw = i.naturalWidth / a.frames, w = a.h * fw / i.naturalHeight;
    const f = order[Math.floor(clock / 0.75 + a.x / 100) % order.length];
    ctx.drawImage(i, f * fw, 0, fw, i.naturalHeight, a.x - w / 2, a.y - a.h, w, a.h);
  }

  function bag(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.lineWidth = 2; ctx.strokeStyle = '#4a2f17';
    ctx.beginPath(); ctx.arc(0, 0, 5, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#c98f4e';
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(10, 17); ctx.lineTo(-10, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f6e3b4'; ctx.fillRect(-4, 6, 8, 5);
    ctx.restore();
  }

  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const setting = () => ({
    name: (state.bizName || '').trim() || 'Warung Kopi Senja',
    banner: (state.bannerText ?? '').trim(),
    color: state.bannerColor || '#b8411f'
  });
  const hours = () => {
    const o = Number(document.getElementById('ctrlOpen')?.value);
    const open = Math.max(0, Math.min(22, Number.isFinite(o) ? o : 8));
    return [open, Math.max(open + 1, Math.min(23, Number(document.getElementById('ctrlClose')?.value) || 21))];
  };

  /* ---------- gerak ---------- */
  // Melangkah ke titik berikutnya; arah sprite mengikuti arah gerak (0 ↘, 1 ↗, 2 ↖, 3 ↙).
  function move(a, dt) {
    const t = a.path[0];
    if (!t) return true;
    const dx = t[0] - a.x, dy = t[1] - a.y, d = Math.hypot(dx, dy), s = a.speed * dt;
    if (d > 0.5) a.row = dx >= 0 ? (dy >= 0 ? 0 : 1) : (dy >= 0 ? 3 : 2);
    if (d <= s) { a.x = t[0]; a.y = t[1]; a.path.shift(); }
    else { a.x += dx / d * s; a.y += dy / d * s; a.anim += dt; }
    return !a.path.length;
  }

  function world(canvas, mode) {
    const w = { canvas, mode, type: null, customers: [], walkers: [], cars: [], pending: 0,
      time: null, prevTime: null, fadeAt: 0, layer: Object.assign(document.createElement('canvas'), { width: W, height: H }),
      seen: 0, day: 0, clock: 0, spawnT: 0, demoT: 1, walkT: 0, carT: { down: 0, up: 3 }, liveUntil: 0, served: 0,
      notice: '', noticeUntil: 0, remoteBusiness: false };

    w.status = () => {
      if (mode !== 'sim') return 'open';
      const [open, close] = hours();
      if (state.simEndedDay || state.simHour < open || state.simHour > close) return 'closed';
      return state.stockLeft > 0 ? 'open' : 'soldout';
    };

    function leave(c) {
      if (c.phase === 'leave') return;
      const shop = SHOPS[w.type];
      c.bag = c.phase === 'order';
      c.phase = 'leave';
      c.path = pick(shop.exits).map(p => [...p]);
      c.speed = 150;
    }

    w.update = (dt, now) => {
      const type = mode === 'hero' || state.businessType !== 'gerobak' ? 'ruko' : 'gerobak';
      if (type !== w.type) { w.type = type; w.customers = []; w.pending = 0; }
      w.remoteBusiness = mode === 'sim' && ['Jasa & Kreatif', 'Produk Digital & Online'].includes(state.selectedCategory);
      const shop = SHOPS[type];

      if (mode === 'sim') {
        // Pembeli visual mengikuti angka "Pembeli Hari Ini" dari mesin simulasi.
        if (state.simDay !== w.day || state.buyersToday < w.seen) {
          w.customers.forEach(leave);
          w.day = state.simDay; w.seen = 0; w.pending = 0;
        }
        if (state.buyersToday > w.seen) {
          const newOrders = state.buyersToday - w.seen;
          if (w.remoteBusiness) {
            const label = state.selectedCategory === 'Jasa & Kreatif' ? 'permintaan jasa' : 'pesanan online';
            w.notice = `${newOrders} ${label} masuk!`;
            w.noticeUntil = now + 3000;
          } else {
            w.pending = Math.min(12, w.pending + newOrders);
          }
          w.seen = state.buyersToday;
          w.liveUntil = now + 9000;
        }
        if (w.remoteBusiness) { w.pending = 0; w.customers = []; w.walkers = []; }
        // Tombol Jeda membekukan dunia (kecuali sesaat setelah "+1 Jam").
        if (!state.simRunning && !state.simEndedDay && now > w.liveUntil) return;
      } else {
        w.demoT -= dt;
        if (w.demoT <= 0) { w.pending++; w.demoT = rnd(2.2, 4); }
      }

      w.clock += dt;
      // Saat tutup: tidak ada pesanan baru maupun yang dilanjutkan, semua pulang.
      if (mode === 'sim' && w.status() === 'closed') {
        w.pending = 0;
        w.customers.forEach(c => { if (c.phase === 'order') c.phase = 'wait'; leave(c); });
      }

      const hour = mode === 'sim' ? state.simHour : 10;
      w.spawnT -= dt;
      if (w.pending > 0 && w.spawnT <= 0 && w.customers.filter(c => c.phase !== 'leave').length < 4) {
        const from = pick(shop.entries);
        w.customers.push({ who: pick(PEOPLE), x: from[0], y: from[1], path: [], row: 2, anim: 0, speed: rnd(180, 210), phase: 'come', t: 0, slot: -1 });
        w.pending--; w.spawnT = 0.7;
      }

      w.customers.filter(c => c.phase !== 'leave').forEach((c, i) => {
        if (c.slot !== i) {
          const spot = [shop.spot[0] + shop.step[0] * i, shop.spot[1] + shop.step[1] * i];
          // Pendatang baru masuk dari belakang antrean.
          const tail = [spot[0] + shop.step[0] * 1.2, spot[1] + shop.step[1] * 1.2];
          c.path = c.slot < 0 ? [tail, spot] : [spot];
          c.slot = i; c.phase = 'come';
        }
        if (c.phase === 'come' && move(c, dt)) { c.phase = i === 0 ? 'order' : 'wait'; c.t = 0; }
        if (c.phase === 'order') {
          c.t += dt;
          if (c.t > 2.2) { w.served++; leave(c); }
        }
      });
      w.customers.filter(c => c.phase === 'leave').forEach(c => move(c, dt));
      w.customers = w.customers.filter(c => c.phase !== 'leave' || c.path.length);

      for (const lane of ['down', 'up']) {
        w.carT[lane] -= dt;
        if (w.carT[lane] > 0) continue;
        const busy = (hour >= 6 && hour <= 9) || (hour >= 16 && hour <= 19);
        const quiet = hour >= 22 || hour < 5;
        w.carT[lane] = rnd(2.6, 5) * (busy ? 0.7 : quiet ? 2.6 : 1) * (lane === 'up' ? 1.6 : 1);
        const L = LANES[lane];
        w.cars.push({ kind: pick(L.kinds), x: L.from[0], y: L.from[1], path: [L.to], row: 0, anim: 0, speed: 165 });
      }
      w.cars = w.cars.filter(v => !move(v, dt));

      if (!w.remoteBusiness) {
        w.walkT -= dt;
        if (w.walkT <= 0 && w.walkers.length < (hour >= 22 || hour < 5 ? 1 : 4)) {
          const [from, to] = pick(STROLLS);
          w.walkers.push({ who: pick(PEOPLE), x: from[0], y: from[1], path: [to], row: 0, anim: 0, speed: rnd(55, 80) });
          w.walkT = rnd(1.5, 4);
        }
        w.walkers = w.walkers.filter(p => !move(p, dt));
      }
    };

    w.draw = now => {
      const out = canvas.getContext('2d');
      out.imageSmoothingQuality = 'high';
      const time = timeAt(mode === 'sim' ? (state.simHour ?? 10) : 12);
      if (time !== w.time) { w.prevTime = w.time; w.time = time; w.fadeAt = now; }
      const k = w.prevTime ? Math.min(1, (now - w.fadeAt) / FADE) : 1;
      const bg = img['bg_' + w.time];
      if (!ready(bg)) {
        out.fillStyle = '#d9d3c4'; out.fillRect(0, 0, W, H);
        label(out, 'Memuat kawasan… (cek folder game-assets)', W / 2, H / 2, 34, '#3a342a');
        return;
      }
      if (k < 1 && ready(img['bg_' + w.prevTime])) out.drawImage(img['bg_' + w.prevTime], 0, 0, W, H);
      else out.drawImage(bg, 0, 0, W, H);
      out.globalAlpha = k; out.drawImage(bg, 0, 0, W, H); out.globalAlpha = 1;
      // Semua benda digambar di lapisan terpisah supaya rona waktu tidak mengenai latar.
      const ctx = w.layer.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, W, H);
      const bubbles = [];
      const shop = SHOPS[w.type || 'gerobak'];
      const status = w.status();
      const items = [];
      const shopZ = shop.base(shop.x);
      // Urutan kedalaman terhadap bangunan dihitung dari garis alas bangunan.
      const depth = (x, y) => Math.abs(x - shop.x) < 200
        ? (y < shop.base(x) ? Math.min(y, shopZ - 1) : Math.max(y, shopZ + 1)) : y;

      // Benda di depan "melubangi" lapisan, sehingga latar (pohon, tembok) menutupi yang di belakangnya.
      PROPS.forEach(p => items.push({ z: p.y, draw: () => {
        ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.beginPath();
        p.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath(); ctx.fill(); ctx.restore();
      } }));
      items.push({ z: shopZ, draw: () => drawShop(ctx, shop, status === 'closed') });

      const hourNow = mode === 'sim' ? (state.simHour ?? 10) : 12;
      FURNITURE.forEach(f => items.push({ z: f.y, draw: () => still(ctx, f.key, f.x, f.y, f.h) }));
      const [bx, by] = BOARD[w.type || 'gerobak'];
      items.push({ z: by, draw: () => {
        still(ctx, 'papan', bx, by, 62);
      } });
      SCENES.forEach(a => {
        if (w.remoteBusiness) return;
        if (!a.jam.some(([from, to]) => hourNow >= from && hourNow < to)) return;
        if (a.buka && status !== 'open') return;
        items.push({ z: a.y, draw: () => scene(ctx, a, w.clock) });
      });

      const busyNow = w.customers.some(c => c.phase !== 'leave');
      if (!w.remoteBusiness && (status === 'open' || (status === 'soldout' && busyNow))) {
        const s = shop.seller;
        const serving = w.customers.some(c => c.phase === 'order');
        items.push({ z: s.inside ? shopZ + 0.5 : depth(s.x, s.y), draw: () =>
          sprite(ctx, serving ? 'seller_o' : 'seller_w', serving ? 1 + Math.floor(now / 400) % 2 : 0, serving ? (s.inside ? 3 : 1) : s.row, s.x, s.y) });
      }
      w.walkers.forEach(p => items.push({ z: depth(p.x, p.y), draw: () =>
        sprite(ctx, p.who + '_w', Math.floor(p.anim * 9) % 6, p.row, p.x, p.y) }));
      w.customers.forEach(c => items.push({ z: depth(c.x, c.y), draw: () => {
        if (c.phase === 'order') {
          const frame = c.t < 0.8 ? 1 : c.t < 1.5 ? 4 : 5;
          sprite(ctx, c.who + '_o', frame, shop.face.row, c.x, c.y, shop.face.flip);
          bubbles.push([c.t < 0.8 ? 'Pesan 1 ya!' : c.t < 1.5 ? 'Ini uangnya' : 'Makasih!', c.x + (shop.key === 'cart' ? 72 : -86), c.y - 108]);
        } else if (c.phase === 'wait') {
          sprite(ctx, c.who + '_o', 0, shop.face.row, c.x, c.y, shop.face.flip);
        } else {
          sprite(ctx, c.who + '_w', Math.floor(c.anim * 10) % 6, c.row, c.x, c.y);
          if (c.bag) bag(ctx, c.x + (c.row < 2 ? 17 : -17), c.y - 40);
        }
      } }));
      w.cars.forEach(v => items.push({ z: v.y, draw: () => {
        if (!ready(img.vehicles)) return;
        const [sx, sy, sw, sh] = v.kind.box, vw = v.kind.w, vh = vw * sh / sw;
        ctx.drawImage(img.vehicles, sx, sy, sw, sh, v.x - vw / 2, v.y - vh * 0.78, vw, vh);
      } }));

      items.sort((a, b) => a.z - b.z).forEach(i => i.draw());

      ctx.save(); ctx.globalCompositeOperation = 'source-atop';
      if (k < 1 && w.prevTime) { ctx.globalAlpha = 1 - k; ctx.fillStyle = TIMES[w.prevTime].tint; ctx.fillRect(0, 0, W, H); }
      ctx.globalAlpha = k; ctx.fillStyle = TIMES[w.time].tint; ctx.fillRect(0, 0, W, H);
      ctx.restore();
      out.drawImage(w.layer, 0, 0);

      const glow = TIMES[w.time].glow * k + (w.prevTime ? TIMES[w.prevTime].glow * (1 - k) : 0);
      if (glow && status === 'open') shopGlow(out, shop, glow);
      bubbles.forEach(([text, x, y]) => bubble(out, text, x, y));
      if (w.remoteBusiness && now < w.noticeUntil) label(out, w.notice, W / 2, 92, 25, '#fff', '#2f402e');
      if (status !== 'open') label(out, status === 'soldout' ? 'STOK HABIS' : 'TUTUP', shop.sign[0], shop.sign[1], 34, '#fff', '#8c2f1c');
    };
    return w;
  }

  /* ---------- gambar ---------- */
  function sprite(ctx, key, frame, row, x, y, flip) {
    const i = key === 'batik_w' && batikWalk ? batikWalk : img[key];
    if (i !== batikWalk && !ready(i)) return;
    const cw = (i.naturalWidth || i.width) / 6, ch = (i.naturalHeight || i.height) / 4, width = CELL * cw / ch;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(30,22,12,.22)';
    ctx.beginPath(); ctx.ellipse(0, -2, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(i, frame * cw, row * ch, cw, ch, -width / 2, -CELL + FOOT, width, CELL);
    ctx.restore();
  }

  function drawShop(ctx, shop, closed) {
    const i = img[shop.key], shut = img[shop.key + '_tutup'];
    if (!ready(i)) return;
    const [sx, sy, sw, sh] = shop.box, width = shop.h * sw / sh;
    const left = shop.x - width / 2, top = shop.ground - shop.h, k = shop.h / sh;
    // Versi tutup digambar di kotak yang sama supaya posisinya tidak meloncat.
    if (closed && ready(shut)) ctx.drawImage(shut, left, top, width, shop.h);
    else ctx.drawImage(i, sx, sy, sw, sh, left, top, width, shop.h);
    // Teks menempel pada papan di gambar asli: titik (ix, iy) piksel sumber, miring mengikuti papan.
    const onBoard = (ix, iy, slope, maxW, text, size, fg, bg, bh) => {
      ctx.save();
      ctx.translate(left + (ix - sx) * k, top + (iy - sy) * k);
      ctx.transform(1, slope, 0, 1, 0, 0);
      const w = maxW * k;
      if (bg) { ctx.fillStyle = bg; ctx.fillRect(-w / 2, -bh * k / 2, w, bh * k); }
      ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let fs = size;
      do { ctx.font = `800 ${fs}px Inter, system-ui, sans-serif`; } while (ctx.measureText(text).width > w - 6 && --fs > 7);
      ctx.fillText(text, 0, 1, w - 4);
      ctx.restore();
    };
    const s = setting();
    if (shop.key === 'ruko') {
      onBoard(571, 158, 0.228, 196, s.name, 24, '#33291a');
      if (s.banner) onBoard(544, 404, 0.24, 174, s.banner, 17, '#fff', s.color, 46);
    } else {
      label(ctx, s.name, shop.x + 4, top - 4, 21, '#33291a', '#f6e3b4'); // papan nama di atap, supaya terbaca
      if (s.banner) onBoard(600, 778, -0.38, 370, s.banner, 16, '#fff', s.color, 78);
    }
  }

  function label(ctx, text, x, y, size, fg, bg) {
    ctx.save();
    ctx.font = `800 ${size}px Inter, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (bg) {
      const w = ctx.measureText(text).width + 32; ctx.fillStyle = bg;
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.8, w, size * 1.6, 10); ctx.fill();
    }
    ctx.fillStyle = fg; ctx.fillText(text, x, y + 2);
    ctx.restore();
  }
  const bubble = (ctx, text, x, y) => label(ctx, text, x, y, 20, '#2b2418', '#fffaf0');

  // Cahaya warung saat hari gelap.
  function shopGlow(ctx, shop, strength) {
    const x = shop.x - 20, y = shop.ground - 90, r = 190;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,196,96,${0.38 * strength})`); g.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  /* ---------- pemasangan ke halaman ---------- */
  const worlds = [];
  function makeCanvas(mode) {
    const c = document.createElement('canvas');
    c.className = 'pixel-scene'; c.width = W; c.height = H;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', 'Kawasan usaha pixel 2D: pembeli, pejalan kaki, dan kendaraan');
    worlds.push(world(c, mode));
    return c;
  }
  for (const [id, mode] of [['heroCanvas', 'hero'], ['simCanvas', 'sim']]) {
    const original = document.getElementById(id);
    original.style.display = 'none';
    original.parentElement.append(makeCanvas(mode));
  }
  // Pratinjau saat memilih ide dan mengisi formulir.
  for (const view of ['view-q3', 'view-form']) {
    const host = document.querySelector(`#${view} .split-stage`)?.children[1];
    if (!host) continue;
    const box = document.createElement('div');
    box.className = 'pixel-preview';
    box.append(makeCanvas('preview'));
    host.prepend(box);
  }
  document.querySelectorAll('.stage-3d-hint').forEach(el => el.textContent = 'Kawasan usaha • Pixel 2D');
  const heroLabel = document.getElementById('heroStageLabel');
  if (heroLabel) heroLabel.textContent = 'Pratinjau kawasan UMKM';

  /* ---------- kustomisasi nama & banner ---------- */
  const fields = (prefix, withName) => `<div class="banner-fields">
    ${withName ? `<div class="full"><label class="field-label" for="${prefix}Name">Nama di Papan</label><input class="ctrl-input" id="${prefix}Name" maxlength="28"></div>` : ''}
    <div><label class="field-label" for="${prefix}Banner">Tulisan Banner</label><input class="ctrl-input" id="${prefix}Banner" maxlength="32"></div>
    <div><label class="field-label" for="${prefix}Color">Warna Banner</label><input class="ctrl-input" id="${prefix}Color" type="color" value="#b8411f"></div>
  </div>`;
  document.querySelector('#view-form .form-grid')?.insertAdjacentHTML('afterend', fields('form', false));
  document.querySelector('#view-sim .ctrl-grid')?.insertAdjacentHTML('beforebegin', fields('sim', true));
  const el = id => document.getElementById(id);
  const link = (ids, apply) => ids.forEach(id => el(id)?.addEventListener('input', e => {
    ids.forEach(other => { if (other !== id && el(other)) el(other).value = e.target.value; });
    apply(e.target.value);
  }));
  link(['formBanner', 'simBanner'], v => state.bannerText = v);
  link(['formColor', 'simColor'], v => state.bannerColor = v);
  link(['fBizName', 'simName'], v => {
    state.bizName = v.trim();
    if (el('simBizHeading')) el('simBizHeading').textContent = setting().name;
  });
  // Tombol "Tab" mengisi nama tanpa event input, jadi samakan setelah klik/tombol di formulir.
  for (const type of ['click', 'keyup']) el('view-form')?.addEventListener(type, () => setTimeout(() => {
    if (el('fBizName').value) state.bizName = el('fBizName').value.trim();
  }));

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (const w of worlds) {
      if (!w.canvas.offsetParent) continue;
      // "Kurangi gerakan": pratinjau diam, simulasi tetap berjalan karena itu isinya.
      w.update(reduced && w.mode !== 'sim' ? 0 : dt, now);
      w.draw(now);
    }
    if (el('simName') && ![el('simName'), el('fBizName')].includes(document.activeElement)) el('simName').value = setting().name;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.SimuPixel = { worlds, images: img };
})();
