/* Landing de Ludopik: interacción (sin dependencias salvo Lucide) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ic = (n) => `<i data-lucide="${n}"></i>`;
  const icons = () => window.lucide && lucide.createIcons();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cover = (id) => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg`;
  const header = (id) => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg`;
  const gb = (n, d = 1) => n.toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Corre fn(t) en cada cuadro solo mientras el elemento se ve
  function whenVisible(el, fn) {
    let on = false, raf = 0, last = 0;
    const loop = (t) => { fn(t, Math.min(64, t - (last || t))); last = t; raf = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; last = 0; raf = requestAnimationFrame(loop); }
      else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
    }).observe(el);
  }
  const inView = (el, fn, opts = { threshold: 0.35 }) => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, opts);
    io.observe(el);
  };

  /* ---------- Tiendas ---------- */
  const STORES = {
    steam: ['Steam', 'var(--steam)'], epic: ['Epic', 'var(--epic)'], xbox: ['Xbox', 'var(--xbox)'], ea: ['EA app', 'var(--ea)'],
    ubisoft: ['Ubisoft', 'var(--ubisoft)'], gog: ['GOG', 'var(--gog)'], rockstar: ['Rockstar', 'var(--rockstar)'],
  };
  const strip = [['Steam', 'steam'], ['Epic Games', 'epic'], ['Xbox y Game Pass', 'xbox'], ['EA app', 'ea'], ['Ubisoft Connect', 'ubisoft'], ['GOG', 'gog'],
    ['Battle.net', 'ubisoft'], ['Riot', 'ea'], ['Rockstar', 'rockstar'], ['Amazon Games', 'rockstar'], ['Humble', 'ea'], ['itch.io', 'epic'], ['PCSX2', 'gog']];
  $('#storeList').innerHTML = strip.map(([n, c]) => `<li class="store"><span class="dot" style="background:var(--${c})"></span>${n}</li>`).join('');

  /* ---------- Biblioteca ---------- */
  const GAMES = [
    [1245620, 'Elden Ring', 'steam', 212.4, 49.6, 'rpg souls mundo abierto', 2],
    [2379780, 'Balatro', 'steam', 46.2, 0.2, 'roguelike indie cartas', 0],
    [1145360, 'Hades', 'epic', 88.7, 15.2, 'roguelike indie accion', 1],
    [413150, 'Stardew Valley', 'steam', 302.5, 0.6, 'granja co-op indie relajado', 3],
    [548430, 'Deep Rock Galactic', 'steam', 94.3, 3.4, 'co-op shooter', 4],
    [367520, 'Hollow Knight', 'steam', 64.1, 8.9, 'metroidvania indie', 6],
    [1086940, "Baldur's Gate 3", 'steam', 176.0, 122.4, 'rpg co-op', 9],
    [553850, 'Helldivers 2', 'steam', 27.8, 104.9, 'co-op shooter', 11],
    [1091500, 'Cyberpunk 2077', 'gog', 131.2, 71.3, 'rpg mundo abierto', 14],
    [105600, 'Terraria', 'steam', 141.7, 0.9, 'co-op indie sandbox', 18],
    [1551360, 'Forza Horizon 5', 'xbox', 37.9, 103.1, 'carreras co-op mundo abierto', 21],
    [1174180, 'Red Dead Redemption 2', 'rockstar', 58.0, 119.4, 'mundo abierto accion', 33],
    [976730, 'Halo: The Master Chief Collection', 'xbox', 22.4, 61.7, 'shooter co-op', 48],
    [990080, 'Hogwarts Legacy', 'epic', 41.8, 79.2, 'mundo abierto rpg', 61],
    [1426210, 'It Takes Two', 'ea', 14.6, 45.2, 'co-op aventura', 87],
    [588650, 'Dead Cells', 'epic', 12.3, 1.5, 'roguelike metroidvania indie', 97],
    [2208920, "Assassin's Creed Valhalla", 'ubisoft', 19.2, 81.4, 'mundo abierto accion', 120],
    [1593500, 'God of War', 'epic', 33.5, 70.1, 'accion aventura', 140],
    [292030, 'The Witcher 3: Wild Hunt', 'gog', 248.9, 48.7, 'rpg mundo abierto', 210],
    [1716740, 'Starfield', 'xbox', 0, 125.6, 'rpg espacio', null],
    [1222670, 'Los Sims 4', 'ea', 0, 33.8, 'simulacion', null],
    [814380, 'Sekiro: Shadows Die Twice', 'steam', 0, 14.3, 'souls accion', null],
    [1966720, 'Lethal Company', 'steam', 0, 1.1, 'co-op indie terror', null],
    [2358720, 'Black Myth: Wukong', 'steam', 0, 130.0, 'souls accion', null],
  ].map(([id, name, store, h, size, tags, last]) => ({ id, name, store, h, size, tags, last, key: norm(`${name} ${tags}`) }));

  const CHIPS = [['all', 'Todos'], ['steam', 'Steam'], ['epic', 'Epic'], ['xbox', 'Xbox'], ['gog', 'GOG'], ['ea', 'EA app'], ['otras', 'Otras']];
  const SORTS = [
    ['Último uso', (a, b) => (a.last ?? 1e9) - (b.last ?? 1e9)],
    ['Más jugados', (a, b) => b.h - a.h],
    ['Nombre', (a, b) => a.name.localeCompare(b.name, 'es')],
    ['Tamaño', (a, b) => b.size - a.size],
  ];
  const lib = { q: '', store: 'all', sort: 0 };
  const inStore = (g, s) => s === 'all' || (s === 'otras' ? ['ubisoft', 'rockstar'].includes(g.store) : g.store === s);
  const matchQ = (g, q) => {
    if (!q) return true;
    const n = norm(q.trim());
    if ('sin jugar'.startsWith(n) && n.length > 3) return g.h === 0;
    return n.split(/\s+/).every((w) => g.key.includes(w));
  };
  const when = (d) => d === null ? '<span class="new">Sin jugar</span>' : '';

  function renderLib() {
    const byQ = GAMES.filter((g) => matchQ(g, lib.q));
    $('#chips').innerHTML = CHIPS.map(([k, label]) => {
      const n = byQ.filter((g) => inStore(g, k)).length;
      return `<button class="chip${lib.store === k ? ' on' : ''}" data-k="${k}" aria-pressed="${lib.store === k}">${label}<span class="num">${n}</span></button>`;
    }).join('');
    const list = byQ.filter((g) => inStore(g, lib.store)).sort(SORTS[lib.sort][1]);
    $('#libTotal').textContent = GAMES.length;
    $('#shown').innerHTML = `<span class="num">${list.length}</span> de <span class="num">${GAMES.length}</span>`;
    $('#sortLabel').textContent = SORTS[lib.sort][0];
    const box = $('#covers');
    if (!list.length) {
      box.style.display = 'block';
      box.innerHTML = `<div class="empty"><div class="empty-ico">${ic('search-x')}</div><div><b>Nada con “${lib.q.replace(/[<>&]/g, '')}”</b><p>Probá con otro nombre, una etiqueta como “co-op” o “sin jugar”.</p><button class="btn btn-ghost btn-sm" id="clearQ">${ic('rotate-ccw')}Limpiar búsqueda y filtros</button></div></div>`;
      icons();
      $('#clearQ').onclick = () => { stopDemo(); lib.q = ''; lib.store = 'all'; $('#q').value = ''; renderLib(); };
      return;
    }
    box.style.display = '';
    // Solo entran con animación las tarjetas que no estaban: así la grilla no tiembla mientras se escribe
    const before = new Set($$('.gcard', box).map((el) => +el.dataset.id));
    let k = 0;
    box.innerHTML = list.map((g) => `
      <div class="gcard${before.has(g.id) ? ' stay' : ''}" data-id="${g.id}" style="--i:${before.has(g.id) ? 0 : k++}">
        <div class="gcover skel"><img alt="" loading="lazy" src="${cover(g.id)}" data-name="${g.name}"><span class="gshine"></span>
          <button class="play" data-id="${g.id}">${ic('play')}Jugar</button></div>
        <div class="gname" title="${g.name}">${g.name}</div>
        <div class="gmeta"><span class="dot" style="background:${STORES[g.store][1]};width:6px;height:6px"></span>${STORES[g.store][0]}${g.h ? `<span class="num">${gb(g.h)} h</span>` : when(g.last)}</div>
      </div>`).join('');
    $$('.gcover img', box).forEach((img) => {
      const done = () => { img.classList.add('ok'); img.parentElement.classList.remove('skel'); };
      if (img.complete && img.naturalWidth) done(); else img.onload = done;
      img.onerror = () => { img.parentElement.classList.remove('skel'); img.insertAdjacentHTML('afterend', `<span class="fallback">${img.dataset.name}</span>`); img.remove(); };
    });
    icons();
  }
  $('#chips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; lib.store = b.dataset.k; renderLib(); });
  $('#sort').onclick = () => { lib.sort = (lib.sort + 1) % SORTS.length; renderLib(); };
  $('#q').addEventListener('input', (e) => { stopDemo(); lib.q = e.target.value; renderLib(); });
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); stopDemo(); $('#q').focus(); $('#app').scrollIntoView({ behavior: 'smooth', block: 'center' }); } });

  // Inclinación 3D de las portadas
  const covers = $('#covers');
  covers.addEventListener('pointermove', (e) => {
    const c = e.target.closest('.gcover'); if (!c || reduce) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.style.transform = `rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 14}deg) translateZ(10px)`;
    c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`);
  });
  covers.addEventListener('pointerout', (e) => { const c = e.target.closest('.gcover'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });

  // Jugar
  let toastT;
  covers.addEventListener('click', async (e) => {
    const b = e.target.closest('.play'); if (!b) return;
    stopDemo();
    const g = GAMES.find((x) => x.id === +b.dataset.id);
    const t = $('#toast'), bar = $('#toastBar');
    clearTimeout(toastT);
    $('#toastTxt').textContent = `Abriendo ${g.name}`;
    $('#toastSub').textContent = `Con ${STORES[g.store][0]}, sin buscarlo en su biblioteca`;
    bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)';
    t.classList.add('on');
    await sleep(30);
    bar.style.transition = 'transform 1.1s cubic-bezier(.16,1,.3,1)'; bar.style.transform = 'scaleX(1)';
    toastT = setTimeout(() => { $('#toastTxt').textContent = `${g.name} está abierto`; $('#toastSub').textContent = 'Que lo disfrutes. El tiempo jugado se suma solo.'; toastT = setTimeout(() => t.classList.remove('on'), 2400); }, 1200);
  });

  // Demostración: escribe búsquedas solo hasta que el usuario toca algo
  let demoOn = true;
  function stopDemo() { demoOn = false; }
  ['pointerdown', 'focusin'].forEach((ev) => $('#app').addEventListener(ev, stopDemo, { once: true }));
  async function typeDemo() {
    const input = $('#q');
    const qs = ['co-op', 'mundo abierto', 'sin jugar'];
    for (let k = 0; demoOn; k = (k + 1) % qs.length) {
      await sleep(2600); if (!demoOn) return;
      for (const ch of qs[k]) { if (!demoOn) return; input.value += ch; lib.q = input.value; renderLib(); await sleep(reduce ? 0 : 120); }
      await sleep(1900); if (!demoOn) return;
      while (input.value && demoOn) { input.value = input.value.slice(0, -1); lib.q = input.value; await sleep(38); }
      if (!demoOn) return; renderLib(); await sleep(1300);
    }
  }
  renderLib();
  inView($('#app'), () => { setTimeout(() => demoOn && typeDemo(), 900); });

  /* ---------- Limpiar ---------- */
  const ROWS = [
    { n: 'Shaders de Cyberpunk 2077', s: 'Caché de DirectX', g: 3.84, tag: ['regen', 'Se regenera'], on: true },
    { n: 'Descargas viejas de Epic', s: 'Instaladores que ya se usaron', g: 2.41, tag: ['regen', 'Se regenera'], on: true },
    { n: 'Registros de Battle.net', s: 'Más de <span class="num">90</span> días', g: 0.87, tag: ['regen', 'Se regenera'], on: true },
    { n: 'Partidas de The Witcher 3', s: 'El juego ya no está instalado', g: 0.41, tag: ['risk', 'Se respalda antes'], on: false },
    { n: 'Mods sueltos de Skyrim', s: 'Carpeta huérfana, <span class="num">1.284</span> archivos', g: 6.13, tag: ['risk', 'Revisar'], on: false },
    { n: 'Grabaciones viejas de NVIDIA', s: '<span class="num">14</span> videos de <span class="num">2024</span>', g: 2.36, tag: ['risk', 'Revisar'], on: false },
    { n: 'C:\\Windows\\Installer', s: 'Zona protegida: Windows y tus programas nunca se proponen', lock: true, tag: ['lock', 'Nunca se toca'] },
  ];
  let cleanStep = 0, freedTotal = 0;
  function renderClean() {
    $('#rows').innerHTML = ROWS.map((r, i) => `
      <li class="row${r.on ? ' on' : ''}${r.lock ? ' locked' : ''}${r.gone ? ' gone' : ''}" data-i="${i}" ${r.lock ? 'aria-disabled="true"' : 'role="checkbox" tabindex="0" aria-checked="' + !!r.on + '"'}>
        <span class="check">${r.lock ? ic('lock') : ic('check')}</span>
        <span>${r.n}<span class="tag ${r.tag[0]}">${r.tag[1]}</span><small>${r.s}</small></span>
        <span class="num">${r.lock ? '' : gb(r.g, 2) + ' GB'}</span>
      </li>`).join('');
    footClean();
    icons();
  }
  const chosen = () => ROWS.filter((r) => r.on && !r.lock && !r.gone);
  function footClean() {
    const f = $('#cleanFoot'), c = chosen(), tot = c.reduce((a, r) => a + r.g, 0);
    if (cleanStep === 2) {
      f.innerHTML = `<span class="msg">Quedan <b class="num">${ROWS.filter((r) => !r.gone && !r.lock).length}</b> restos para revisar con calma.</span><button class="btn btn-ghost btn-sm" style="margin-left:auto" id="cReset">${ic('rotate-ccw')}Volver a empezar</button>`;
      $('#cReset').onclick = () => { ROWS.forEach((r, i) => { r.gone = false; r.on = i < 3; }); cleanStep = 0; renderClean(); };
      $('#rows').insertAdjacentHTML('afterbegin', `<li class="done-block"><span class="done-ico">${ic('check')}</span><div><span class="done-title"><span class="num" id="freedNum">0,00 GB</span> liberados</span><p>Eran cachés que se regeneran solas. Nada del sistema se tocó.</p></div></li>`);
      countUp($('#freedNum'), freedTotal, 900, (v) => `${gb(v, 2)} GB`);
    } else if (cleanStep === 1) {
      f.innerHTML = `<span class="msg"><b>¿Borrar ${c.length} ${c.length === 1 ? 'elemento' : 'elementos'}?</b> Son <span class="num">${gb(tot, 2)} GB</span>. No se puede deshacer.</span>
        <button class="btn btn-ghost btn-sm" id="cNo">Cancelar</button><button class="btn btn-danger btn-sm" id="cYes">${ic('trash-2')}Sí, borrar</button>`;
      $('#cNo').onclick = () => { cleanStep = 0; footClean(); icons(); };
      $('#cYes').onclick = doClean;
    } else {
      f.innerHTML = c.length
        ? `<span class="msg">Elegidos <b class="num">${c.length}</b> · <span class="num">${gb(tot, 2)} GB</span></span><button class="btn btn-ghost btn-sm danger-text" id="cGo">${ic('trash-2')}Borrar <span class="num">${gb(tot, 2)} GB</span></button>`
        : `<span class="msg">Elegí al menos una fila para borrar.</span><button class="btn btn-ghost btn-sm" disabled style="opacity:.5;cursor:default">${ic('trash-2')}Borrar</button>`;
      if (c.length) $('#cGo').onclick = () => { cleanStep = 1; footClean(); icons(); };
    }
    icons();
  }
  async function doClean() {
    const c = chosen(); freedTotal = c.reduce((a, r) => a + r.g, 0);
    for (const r of c) { const el = $(`.row[data-i="${ROWS.indexOf(r)}"]`); el.classList.add('gone'); await sleep(reduce ? 0 : 110); }
    await sleep(380);
    c.forEach((r) => (r.gone = true));
    $$('.row.gone').forEach((el) => el.remove());
    cleanStep = 2; footClean(); coinBurst($('#tileClean'));
  }
  $('#rows').addEventListener('click', (e) => {
    const li = e.target.closest('.row'); if (!li || li.classList.contains('locked') || cleanStep === 2) return;
    const r = ROWS[+li.dataset.i]; r.on = !r.on; li.classList.toggle('on', r.on); li.setAttribute('aria-checked', r.on);
    cleanStep = 0; footClean();
  });
  $('#rows').addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('.row')) { e.preventDefault(); e.target.click(); } });
  renderClean();

  function countUp(el, to, ms, fmt) {
    const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / ms), v = to * (1 - Math.pow(1 - k, 3)); el.textContent = fmt(v); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function coinBurst(tile) {
    if (reduce) return;
    const r = tile.getBoundingClientRect(), foot = $('#freedNum').getBoundingClientRect();
    const ox = foot.left - r.left + 30, oy = foot.top - r.top + 10;
    for (let i = 0; i < 14; i++) {
      const c = document.createElement('span'); c.className = 'coin';
      c.style.left = ox + 'px'; c.style.top = oy + 'px'; tile.appendChild(c);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, v = 160 + Math.random() * 140;
      c.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * v * 0.6}px, ${Math.sin(a) * v * 0.55}px) scale(1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${Math.cos(a) * v * 0.85}px, ${Math.sin(a) * v * 0.2 + 60}px) scale(.4)`, opacity: 0 }],
      { duration: 900 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => c.remove();
    }
  }

  /* ---------- Ofertas ---------- */
  const DOLAR = 1887.6;
  const DEALS = [
    { id: 367520, n: 'Hollow Knight', w: 'Steam · precio Argentina', was: 14.99, now: 7.49, cut: 50, low: true, wish: true },
    { id: 1174180, n: 'Red Dead Redemption 2', w: 'Steam · precio Argentina', was: 59.99, now: 14.99, cut: 75, low: true },
    { id: 548430, n: 'Deep Rock Galactic', w: 'Fanatical · vía CheapShark', was: 29.99, now: 9.89, cut: 67, wish: true },
    { id: 1086940, n: "Baldur's Gate 3", w: 'GOG · vía CheapShark', was: 59.99, now: 47.99, cut: 20 },
    { id: 1145360, n: 'Hades', w: 'Steam · precio Argentina', was: 24.99, now: 9.99, cut: 60, low: true },
    { id: 413150, n: 'Stardew Valley', w: 'Steam · precio Argentina', was: 14.99, now: 8.99, cut: 40, wish: true },
  ];
  const usd = (v) => v.toLocaleString('es-AR', { minimumFractionDigits: 2 });
  const ars = (v) => Math.round(v * DOLAR).toLocaleString('es-AR');
  let top = 0;
  $('#deals').innerHTML = DEALS.map((d, i) => `
    <div class="deal" data-i="${i}">
      <img src="${header(d.id)}" alt="">
      <div class="deal-body">
        <div class="deal-name">${d.n}</div>
        <div class="deal-where">${d.w}${d.wish ? ' · en tu lista de deseados' : ''}</div>
        <div class="price"><span class="cut">−${d.cut} %</span><span class="was">USD ${usd(d.was)}</span><span class="now">USD ${usd(d.now)}</span></div>
        <div class="ars">${d.low ? `<span class="low" style="float:left">${ic('trending-down')}Mínimo histórico</span>` : ''}≈ <span class="num">$ ${ars(d.now)}</span> con dólar tarjeta</div>
      </div>
    </div>`).join('');
  $('#dealDots').innerHTML = DEALS.map(() => '<i></i>').join('');
  $('#dealMini').innerHTML = [['Cyberpunk 2077', 50, 29.99], ['It Takes Two', 75, 9.99], ['Terraria', 50, 4.99]]
    .map(([n, c, p]) => `<li><span>${n}</span><span class="cut">−${c} %</span><span class="now">USD ${usd(p)}</span></li>`).join('');
  function layoutDeals(fly) {
    $$('.deal').forEach((el) => {
      const k = (+el.dataset.i - top + DEALS.length) % DEALS.length;
      if (fly && k === DEALS.length - 1) {
        el.style.transition = 'transform .45s cubic-bezier(.4,0,.2,1), opacity .35s';
        el.style.transform = `translate(${fly * 130}%, -10px) rotate(${fly * 14}deg)`; el.style.opacity = '0';
        setTimeout(() => { el.style.transition = 'none'; el.style.zIndex = 0; el.style.transform = 'translateY(30px) scale(.82)'; requestAnimationFrame(() => { el.style.transition = ''; }); }, 460);
        return;
      }
      el.style.zIndex = DEALS.length - k;
      el.classList.toggle('back', k > 0);
      el.style.opacity = k > 2 ? '0' : String(1 - k * 0.22);
      el.style.transform = `translateY(${k * 16}px) scale(${1 - k * 0.06})`;
    });
    $$('#dealDots i').forEach((d, i) => d.classList.toggle('on', i === top));
    $('#dealCount').textContent = `${top + 1}/${DEALS.length}`;
  }
  const nextDeal = (dir = -1) => { top = (top + 1) % DEALS.length; layoutDeals(dir); };
  layoutDeals();
  let dealHover = false, dealTimer = 0;
  $('#tileDeals').addEventListener('pointerenter', () => (dealHover = true));
  $('#tileDeals').addEventListener('pointerleave', () => (dealHover = false));
  $('#dealNext').onclick = () => nextDeal(-1);
  // En pantallas táctiles no pasa sola: se desliza con el dedo o con "Siguiente", así se puede leer tranquilo
  if (!matchMedia('(pointer: coarse)').matches)
    inView($('#tileDeals'), () => { dealTimer = setInterval(() => { if (!dealHover && !reduce && document.visibilityState === 'visible') nextDeal(-1); }, 3600); });
  // Arrastrar la carta de arriba para pasarla
  $('#deals').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.deal'); if (!el || +el.dataset.i !== top) return;
    const x0 = e.clientX; el.setPointerCapture(e.pointerId); el.style.transition = 'none';
    const mv = (ev) => { const dx = ev.clientX - x0; el.style.transform = `translate(${dx}px, ${Math.abs(dx) * -0.05}px) rotate(${dx * 0.05}deg)`; };
    const up = (ev) => {
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.style.transition = '';
      const dx = ev.clientX - x0; if (Math.abs(dx) > 70) nextDeal(Math.sign(dx)); else layoutDeals();
    };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
  });

  /* ---------- Disco en píxeles ---------- */
  const cv = $('#diskCanvas'), cx = cv.getContext('2d');
  const COLS = 40, ROWSN = 22, CELL = 6; // 240 x 132
  const CAT = {
    game: ['Juegos', '#5b5c62', 260], sys: ['Sistema y programas', '#36373c', 92], inst: ['Instaladores viejos', '#f5a524', 31.4],
    dup: ['Duplicados exactos', '#e9d28a', 15.8], free: ['Libre', '#1d1e20', 65.8],
  };
  let cells = [], eatQueue = [], hiCat = null, reclaim = 47.2, pik = { x: -20, y: 0, ti: 0, wait: 0 };
  function seedDisk() {
    const counts = { sys: 174, game: 491, inst: 59, dup: 30 };
    const area = [];
    for (let i = 0; i < counts.sys; i++) area.push('sys');
    const mid = [];
    for (let i = 0; i < counts.game; i++) mid.push('game');
    for (let i = 0; i < counts.inst; i++) mid.push('inst');
    for (let i = 0; i < counts.dup; i++) mid.push('dup');
    let s = 7; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = mid.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [mid[i], mid[j]] = [mid[j], mid[i]]; }
    const all = area.concat(mid);
    while (all.length < COLS * ROWSN) all.push('free');
    cells = all.map((c, i) => ({ c, i, col: i % COLS, row: Math.floor(i / COLS), pop: 0 }));
    // Pik recorre las filas en zigzag y se come lo recuperable
    eatQueue = cells.filter((x) => x.c === 'inst' || x.c === 'dup')
      .sort((a, b) => a.row - b.row || (a.row % 2 ? b.col - a.col : a.col - b.col));
    reclaim = 47.2; pik = { x: eatQueue[0].col * CELL, y: eatQueue[0].row * CELL, ti: 0, wait: 40 };
    $('#diskNum').textContent = '47,2 GB'; $('#diskNum').style.color = ''; $('#diskLbl').textContent = 'se pueden liberar en C:';
  }
  const SPR = [
    '...LLLLLLLLLL...', '..LLLLLLLLLLLL..', '.LLLWWLLLLWWLLL.', '.LLLWDLLLLWDLLL.', 'LLLLLLLLLLLLLLLL',
    'LLDLLLLLLLLLLKLL', 'LDDDLLLLLLLLKLKL', 'LLDLLLLLLLLLLKLL', 'LLLLLL....LLLLLL', '.LLLL......LLLL.',
  ];
  const SPRC = { L: '#c3dd7a', W: '#f4f4ee', D: '#141a07', K: '#141a07' };
  function drawSprite(ctx, x, y, s = 1, frame = 0, blink = false) {
    SPR.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        let ch = row[i]; if (ch === '.') continue;
        if (blink && (ch === 'W' || ch === 'D') && (j === 2 || j === 3)) ch = j === 3 ? 'D' : 'L';
        if (frame && j >= 8) continue;
        ctx.fillStyle = SPRC[ch]; ctx.fillRect(Math.round(x + i * s), Math.round(y + j * s + (frame && j >= 8 ? 0 : 0)), s, s);
      }
    });
    if (frame) { ctx.fillStyle = SPRC.L; ctx.fillRect(Math.round(x + 1 * s), Math.round(y + 8 * s), 5 * s, s); ctx.fillRect(Math.round(x + 10 * s), Math.round(y + 8 * s), 5 * s, s); }
  }
  function drawDisk(t) {
    cx.clearRect(0, 0, cv.width, cv.height);
    for (const k of cells) {
      const dim = hiCat && k.c !== hiCat;
      cx.globalAlpha = dim ? 0.18 : 1;
      cx.fillStyle = CAT[k.c][1];
      cx.fillRect(k.col * CELL + 1, k.row * CELL + 1, CELL - 1, CELL - 1);
      if (k.pop > 0) { cx.globalAlpha = k.pop; cx.fillStyle = '#c3dd7a'; cx.fillRect(k.col * CELL + 1, k.row * CELL + 1 - (1 - k.pop) * 6, CELL - 1, CELL - 1); k.pop -= 0.05; }
    }
    cx.globalAlpha = 1;
    if (!hiCat) drawSprite(cx, pik.x - 5, pik.y - 2, 1, Math.floor(t / 140) % 2, Math.floor(t / 2600) % 7 === 0);
  }
  function stepDisk() {
    if (pik.wait > 0) { pik.wait--; return; }
    const target = eatQueue[pik.ti];
    if (!target) { $('#diskNum').textContent = '47,2 GB'; $('#diskNum').style.color = 'var(--accent)'; $('#diskLbl').textContent = 'liberados. Sin tocar el sistema.'; pik.wait = 150; pik.ti = -1; return; }
    if (pik.ti === -1) return;
    const tx = target.col * CELL, ty = target.row * CELL, sp = 2.2;
    const dx = tx - pik.x, dy = ty - pik.y, d = Math.hypot(dx, dy);
    if (d <= sp) {
      pik.x = tx; pik.y = ty;
      reclaim -= target.c === 'inst' ? 31.4 / 59 : 15.8 / 30;
      target.c = 'free'; target.pop = 1; pik.ti++;
      $('#diskNum').textContent = `${gb(Math.max(0, reclaim))} GB`;
    } else { pik.x += (dx / d) * sp; pik.y += (dy / d) * sp; }
  }
  seedDisk();
  $('#legend').innerHTML = Object.entries(CAT).map(([k, [n, c, g]]) =>
    `<li data-c="${k}"><i style="background:${c}${k === 'free' ? ';box-shadow:inset 0 0 0 1px #3a3b40' : ''}"></i>${n}${k === 'sys' ? `<span class="tag lock">${ic('lock')}Protegido</span>` : ''}<span class="num">${gb(g)} GB</span></li>`).join('');
  $('#legend').addEventListener('pointerover', (e) => { const li = e.target.closest('li'); hiCat = li ? li.dataset.c : null; });
  $('#legend').addEventListener('pointerleave', () => (hiCat = null));
  drawDisk(0); // primer cuadro ya pintado, aunque todavía no se vea
  let diskAcc = 0;
  whenVisible(cv, (t, dt) => {
    if (!reduce) { diskAcc += dt; while (diskAcc > 16) { stepDisk(); diskAcc -= 16; } }
    if (pik.ti === -1 && pik.wait <= 0) seedDisk();
    if (pik.ti === -1) pik.wait--;
    drawDisk(t);
  });

  /* ---------- Mover juegos ---------- */
  const DRIVES = {
    C: { name: 'C:', kind: 'SSD NVMe', total: 465, used: 423.6, games: [2358720, 1086940, 1593500, 990080] },
    D: { name: 'D:', kind: 'Disco rígido', total: 1863, used: 690.2, games: [814380, 553850] },
  };
  const G = (id) => GAMES.find((g) => g.id === id);
  let moving = false, lastMove = null;
  function renderMove() {
    $('#move').innerHTML = ['C', 'D'].map((k) => {
      const d = DRIVES[k], p = d.used / d.total;
      return `<div class="drive" data-d="${k}">
        <div class="drive-head">${ic('hard-drive')}<b>${d.name}</b><span style="color:var(--text-3);font-size:13px">${d.kind}</span><small><span class="num">${gb(d.total - d.used)} GB</span> libres</small></div>
        <div class="usage"><i style="transform:scaleX(${p});background:${p > 0.85 ? 'var(--warn)' : 'var(--text-3)'}"></i></div>
        <div class="usage-txt"><span><span class="num">${Math.round(p * 100)} %</span> ocupado</span><span class="num">${gb(d.total, 0)} GB</span></div>
        <div class="drive-games">${d.games.map((id) => { const g = G(id); return `<div class="mgame${k === 'C' ? ' drag' : ''}" data-id="${id}">${k === 'C' ? `<i data-lucide="grip-vertical" class="grip"></i>` : ''}<img src="${cover(id)}" alt=""><span class="mname" title="${g.name}">${g.name}</span><span class="num">${gb(g.size)} GB</span>${k === 'C' ? `<button class="btn btn-ghost btn-sm mv" data-id="${id}" aria-label="Mover ${g.name} a D:" style="height:28px;padding:0 10px;margin-left:4px">${ic('arrow-right')}D:</button>` : ''}</div>`; }).join('')}
          ${k === 'D' ? `<div class="drop-hint">${'Soltalo acá'}</div>` : ''}</div>
      </div>`;
    }).join('');
    icons();
  }
  function footMove(html) { $('#moveFoot').innerHTML = html; icons(); }
  const touch = matchMedia('(pointer: coarse)').matches;
  const idleFoot = () => footMove(touch
    ? `<span class="msg"><b>C: está casi lleno.</b> Tocá la flecha de un juego para pasarlo a D:.</span>`
    : `<span class="msg"><b>C: está casi lleno.</b> Arrastrá un juego al disco D: o tocá su flecha.</span>`);
  async function moveGame(id) {
    if (moving) return; moving = true;
    const g = G(id);
    footMove(`<div class="prog"><div class="prog-line"><span>Moviendo <b style="color:var(--text);font-weight:500">${g.name}</b> a D:</span><span class="num" id="mvPct">0 %</span></div><div class="bar"><i id="mvBar"></i></div><div class="prog-line" style="margin-top:6px;font-size:12px;color:var(--text-3)"><span id="mvStep">Copiando archivos</span><span class="num" id="mvLeft"></span></div></div>`);
    const total = reduce ? 200 : 3600, t0 = performance.now();
    await new Promise((res) => {
      const f = (t) => {
        const k = Math.min(1, (t - t0) / total);
        $('#mvBar').style.transform = `scaleX(${k})`; $('#mvPct').textContent = `${Math.round(k * 100)} %`;
        const secs = Math.round((1 - k) * 134); $('#mvLeft').textContent = secs ? `${Math.floor(secs / 60)} min ${secs % 60} s restantes` : '';
        $('#mvStep').textContent = k < 0.82 ? `Copiando archivos · ${gb(g.size * k)} de ${gb(g.size)} GB` : 'Verificando la copia';
        k < 1 ? requestAnimationFrame(f) : res();
      };
      requestAnimationFrame(f);
    });
    DRIVES.C.games = DRIVES.C.games.filter((x) => x !== id); DRIVES.C.used -= g.size;
    DRIVES.D.games.unshift(id); DRIVES.D.used += g.size; lastMove = id;
    renderMove();
    footMove(`<span class="msg"><b>Movido y verificado.</b> ${g.store === 'rockstar' ? 'Rockstar' : STORES[g.store][0]} ya sabe dónde quedó. C: tiene <span class="num">${gb(DRIVES.C.total - DRIVES.C.used)} GB</span> libres.</span><button class="btn btn-ghost btn-sm" id="mvUndo">${ic('undo-2')}Devolver a C:</button>`);
    $('#mvUndo').onclick = () => {
      const u = G(lastMove); DRIVES.D.games = DRIVES.D.games.filter((x) => x !== lastMove); DRIVES.D.used -= u.size;
      DRIVES.C.games.unshift(lastMove); DRIVES.C.used += u.size; renderMove(); idleFoot();
    };
    moving = false;
  }
  renderMove(); idleFoot();
  $('#move').addEventListener('click', (e) => { const b = e.target.closest('.mv'); if (b) moveGame(+b.dataset.id); });
  $('#move').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.mgame.drag'); if (!el || e.target.closest('.mv') || moving) return;
    e.preventDefault();
    const x0 = e.clientX, y0 = e.clientY, dD = $('.drive[data-d="D"]');
    el.classList.add('dragging'); el.setPointerCapture(e.pointerId); el.style.transition = 'none';
    const over = (ev) => { const r = dD.getBoundingClientRect(); return ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom; };
    const mv = (ev) => { el.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0}px) rotate(${(ev.clientX - x0) * 0.01}deg)`; dD.classList.toggle('over', over(ev)); };
    const up = (ev) => {
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up);
      el.classList.remove('dragging'); dD.classList.remove('over'); el.style.transition = '';
      if (over(ev)) { el.style.opacity = '0'; moveGame(+el.dataset.id); } else el.style.transform = '';
    };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
  });

  /* ---------- Banda: cifras ---------- */
  inView($('.stats'), () => $$('.stat .num').forEach((el) => {
    const to = +el.dataset.count; if (!to) return; const small = el.querySelector('small');
    countUp(el, to, 1100, (v) => Math.round(v)); if (small) setTimeout(() => el.appendChild(small), 1150);
  }));

  /* ---------- Fuentes ---------- */
  const SRC = [['Wikidata y Wikipedia', 'Fichas de juegos que no están en Steam'], ['CheapShark', 'Precios de otras tiendas y mínimos históricos'],
    ['Cotización del dólar', 'Steamcito, CriptoYa y DolarApi'], ['Catálogo de GOG', 'Descubrir juegos en GOG']];
  const srcOn = SRC.map(() => true);
  function renderSrc() {
    $('#srcOpt').innerHTML = SRC.map(([n, s], i) => `<div class="src"><div>${n}<small>${srcOn[i] ? s : 'Apagada: no se consulta'}</small></div><button class="switch" role="switch" aria-checked="${srcOn[i]}" aria-label="${n}" data-i="${i}"></button></div>`).join('');
    $('#srcCount').innerHTML = `<span class="num">${srcOn.filter(Boolean).length}</span> de <span class="num">${SRC.length}</span> opcionales encendidas`;
  }
  $('#srcOpt').addEventListener('click', (e) => { const b = e.target.closest('.switch'); if (!b) return; srcOn[+b.dataset.i] = !srcOn[+b.dataset.i]; renderSrc(); });
  renderSrc();

  /* ---------- Varios ---------- */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('solid', scrollY > 12);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $$('.tile').forEach((t) => t.addEventListener('pointermove', (e) => { const r = t.getBoundingClientRect(); t.style.setProperty('--sx', `${e.clientX - r.left}px`); t.style.setProperty('--sy', `${e.clientY - r.top}px`); }));
  /* La descarga y la versión siguen solas a la última publicada; si GitHub no responde quedan las de la página */
  fetch('https://api.github.com/repos/valenpae/ludopik-releases/releases/latest')
    .then((r) => (r.ok ? r.json() : null))
    .then((rel) => {
      const exe = rel?.assets?.find((a) => a.name.endsWith('.exe'));
      if (!exe) return;
      $$('[data-ver]').forEach((e) => (e.textContent = rel.tag_name.replace(/^v/, '')));
      $$('[data-file]').forEach((e) => (e.textContent = exe.name));
      $$('[data-dl]').forEach((e) => (e.href = exe.browser_download_url));
    })
    .catch(() => {});
  icons();
})();
