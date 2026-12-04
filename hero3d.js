// Escenas 3D: en la portada, una sola cinta de portadas que cae y sale del cuadro;
// en el cierre, Pik (el logo con ojos) junto al botón de descarga.
import * as THREE from 'three';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coverUrl = (id) => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg`;
const sstep = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

function makeRenderer(box) {
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    box.appendChild(r.domElement);
    return r;
  } catch { return null; }
}

// Corre el bucle solo mientras la sección se ve (el navegador ya lo frena en pestañas ocultas)
function loop(section, fn) {
  let running = false, last = 0;
  const frame = (now) => { if (!running) return; const dt = Math.max(0, Math.min(0.05, (now - (last || now)) / 1000)); last = now; fn(now, dt); requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was) { last = 0; requestAnimationFrame(frame); } }).observe(section);
}

/* ===================== Portada: cinta de portadas ===================== */
const FRONT = [
  [1245620, 'Elden Ring', 'Steam', '212 h jugadas'], [367520, 'Hollow Knight', 'Steam', '64 h jugadas'], [1091500, 'Cyberpunk 2077', 'GOG', '131 h jugadas'],
  [1145360, 'Hades', 'Epic', '88 h jugadas'], [1551360, 'Forza Horizon 5', 'Xbox', '37 h jugadas'], [1086940, "Baldur's Gate 3", 'Steam', '176 h jugadas'],
  [1174180, 'Red Dead Redemption 2', 'Rockstar', '58 h jugadas'], [413150, 'Stardew Valley', 'Steam', '302 h jugadas'], [292030, 'The Witcher 3', 'GOG', '248 h jugadas'],
  [553850, 'Helldivers 2', 'Steam', '27 h jugadas'], [976730, 'Halo MCC', 'Xbox', '22 h jugadas'], [2379780, 'Balatro', 'Steam', '46 h jugadas'],
  [1593500, 'God of War', 'Epic', '33 h jugadas'], [548430, 'Deep Rock Galactic', 'Steam', '94 h jugadas'], [990080, 'Hogwarts Legacy', 'Epic', '41 h jugadas'],
  [2358720, 'Black Myth: Wukong', 'Steam', 'Sin jugar'], [1426210, 'It Takes Two', 'EA app', '14 h jugadas'], [2208920, "Assassin's Creed Valhalla", 'Ubisoft', '19 h jugadas'],
];

(function hero() {
  const box = document.getElementById('hero3d');
  if (!box) return;
  const section = box.parentElement;
  const tip = document.getElementById('coverTip');
  const renderer = makeRenderer(box);
  if (!renderer) {
    box.innerHTML = FRONT.slice(0, 7).map(([id], i) => `<img src="${coverUrl(id)}" alt="" style="position:absolute;width:150px;border-radius:10px;right:${4 + i * 9}%;top:${-4 + i * 13}%;transform:rotate(${-14 + i * 4}deg)">`).join('');
    return;
  }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 14);
  const world = new THREE.Group(); scene.add(world);

  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  function roundedCard(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ShapeGeometry(s, 6), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - x) / w, (p.getY(i) - y) / h);
    return g;
  }
  const cardGeo = roundedCard(1.24, 1.86, 0.08);
  const edgeGeo = roundedCard(1.3, 1.92, 0.1);
  // Una sola forma: la cinta entra por arriba, cruza en diagonal y sale por la derecha, como un listón que respira.
  const pathDesk = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.9, 7.4, -5), new THREE.Vector3(1.6, 4.0, -2.2), new THREE.Vector3(2.4, 1.6, -0.2),
    new THREE.Vector3(3.6, -0.4, 0.7), new THREE.Vector3(5.6, -2.5, 0.2), new THREE.Vector3(8.8, -5.4, -2.6),
  ]);
  // En el celular la cinta cruza de lado a lado, como una vidriera en arco que se sale por los dos bordes
  const pathMob = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.2, 1.5, -2.6), new THREE.Vector3(-3.2, 0.35, -0.6), new THREE.Vector3(0, -0.05, 0.5),
    new THREE.Vector3(3.2, 0.35, -0.6), new THREE.Vector3(6.2, 1.5, -2.6),
  ]);
  let path = pathDesk, mobile = false;
  const cards = [];
  FRONT.forEach((item, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false });
    const edge = new THREE.Mesh(edgeGeo, new THREE.MeshBasicMaterial({ color: 0x0f0f10, transparent: true, opacity: 0 }));
    const m = new THREE.Mesh(cardGeo, mat);
    const g = new THREE.Group(); edge.position.z = -0.01; g.add(edge, m);
    g.userData = { u0: i / FRONT.length, item, mat, edge, loaded: false, lift: 0 };
    m.userData.card = g;
    loader.load(coverUrl(item[0]), (tex) => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; mat.map = tex; mat.needsUpdate = true; g.userData.loaded = true; });
    world.add(g); cards.push(g);
  });

  let W = 1, H = 1;
  function resize() {
    W = box.clientWidth; H = box.clientHeight; mobile = W < 900;
    path = mobile ? pathMob : pathDesk;
    renderer.setSize(W, H, false); camera.aspect = W / H;
    camera.position.z = mobile ? 9.5 : 14;
    world.position.set(mobile ? 0 : (W / H > 2 ? 0.8 : 0), mobile ? 0.55 : 0, 0);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(box); resize();

  const mouse = new THREE.Vector2(), target = new THREE.Vector2(), ndc = new THREE.Vector2(-9, -9), ray = new THREE.Raycaster();
  let hovered = null, pointer = { x: 0, y: 0 };
  section.addEventListener('pointermove', (e) => {
    const r = box.getBoundingClientRect(), s = section.getBoundingClientRect();
    target.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ndc.copy(target); pointer = { x: e.clientX - s.left, y: e.clientY - s.top };
  });
  section.addEventListener('pointerleave', () => { target.set(0, 0); ndc.set(-9, -9); });

  const tan = new THREE.Vector3(), tmpE = new THREE.Euler(), tmpQ = new THREE.Quaternion();
  let speedK = 1;
  const t0 = performance.now();
  loop(section, (now, dt) => {
    const t = (now - t0) / 1000;
    mouse.lerp(target, 0.06);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(cards.map((c) => c.children[1]), false).find((h) => h.object.userData.card.userData.mat.opacity > 0.6);
    const h = hit ? hit.object.userData.card : null;
    box.style.cursor = h ? 'pointer' : '';
    if (h !== hovered) {
      hovered = h;
      if (h) { const [, n, s, hrs] = h.userData.item; tip.innerHTML = `<b>${n}</b><span>${s} · ${hrs}</span>`; tip.classList.add('on'); }
      else tip.classList.remove('on');
    }
    if (hovered) { tip.style.left = `${pointer.x + 16}px`; tip.style.top = `${pointer.y + 14}px`; }
    speedK += ((hovered ? 0.06 : 1) - speedK) * 0.08;
    world.rotation.y = mouse.x * 0.1; world.rotation.x = -mouse.y * 0.06;

    for (const c of cards) {
      const d = c.userData;
      if (!reduce) d.u0 = (((d.u0 + 0.014 * dt * speedK) % 1) + 1) % 1;
      const u = Math.min(0.9999, Math.max(0, d.u0));
      path.getPointAt(u, c.position); path.getTangentAt(u, tan);
      d.lift += ((c === hovered ? 1 : 0) - d.lift) * 0.12;
      c.position.z += d.lift * 0.9;
      if (mobile) {
        // arco horizontal: cada portada se inclina hacia afuera como un abanico y sube y baja apenas
        c.position.y += Math.sin(u * 8 - t * 0.9) * 0.08;
        tmpE.set(-0.08, (0.5 - u) * 1.1, Math.atan2(tan.y, tan.x) * 0.55);
      } else {
        // la cinta "respira": una onda lenta la recorre
        c.position.x += Math.sin(u * 7 - t * 0.6) * 0.18;
        const ang = Math.atan2(tan.y, tan.x) + Math.PI / 2;
        tmpE.set(-0.18 + Math.sin(u * 9 + t * 0.3) * 0.05, -0.35 + u * 0.5 + Math.sin(u * 5 - t * 0.6) * 0.12, ang * 0.32 + Math.sin(u * 6) * 0.08);
      }
      tmpQ.setFromEuler(tmpE); c.quaternion.slerp(tmpQ, 0.5);
      c.scale.setScalar(1.08 * (1 + d.lift * 0.14));
      const op = d.loaded ? (mobile ? 1 : sstep(0, 0.07, u) * (1 - sstep(0.9, 1, u))) : 0;
      d.mat.opacity += (op - d.mat.opacity) * 0.1;
      d.edge.material.opacity = d.mat.opacity * 0.9;
      // ya visibles del todo, se dibujan sólidas: evita que las tarjetas superpuestas se vean lavadas
      const solid = d.mat.opacity > 0.985;
      if (solid !== !d.mat.transparent) { d.mat.transparent = !solid; d.edge.material.transparent = !solid; d.mat.needsUpdate = true; d.edge.material.needsUpdate = true; }
    }
    renderer.render(scene, camera);
  });
})();

/* ===================== Cierre: Pik ===================== */
(function pikScene() {
  const box = document.getElementById('pik3d');
  if (!box) return;
  const section = box.closest('section');
  const bubble = document.getElementById('bubble');
  const renderer = makeRenderer(box);
  if (!renderer) return;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0.35, 9);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 6, 9); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc3dd7a, 2.6); rim.position.set(-6, 3, -4); scene.add(rim);
  const fill = new THREE.PointLight(0x7fa7c4, 14, 16); fill.position.set(5, -2, 4); scene.add(fill);

  // Pik: el contorno del control del logo, extruido, con botones y ojos
  const pik = new THREE.Group();
  const S = 1 / 300, P = (x, y) => [(x - 512) * S, -(y - 560) * S];
  const sh = new THREE.Shape();
  sh.moveTo(...P(352, 330)); sh.lineTo(...P(672, 330));
  sh.bezierCurveTo(...P(786, 330), ...P(846, 398), ...P(868, 506)); sh.lineTo(...P(910, 704));
  sh.bezierCurveTo(...P(928, 790), ...P(846, 836), ...P(784, 790)); sh.lineTo(...P(688, 716)); sh.lineTo(...P(336, 716));
  sh.lineTo(...P(240, 790)); sh.bezierCurveTo(...P(178, 836), ...P(96, 790), ...P(114, 704)); sh.lineTo(...P(156, 506));
  sh.bezierCurveTo(...P(178, 398), ...P(238, 330), ...P(352, 330));
  const bodyGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.1, bevelSegments: 6, curveSegments: 32 });
  bodyGeo.translate(0, 0, -0.23);
  const lime = new THREE.MeshStandardMaterial({ color: 0xc3dd7a, roughness: 0.38, metalness: 0.05 });
  const ink = new THREE.MeshStandardMaterial({ color: 0x252c12, roughness: 0.32, metalness: 0.15 });
  const body = new THREE.Mesh(bodyGeo, lime); pik.add(body);
  const zF = 0.32;
  const [dx, dy] = P(342, 524);
  // Cruceta y botones con volumen (canto redondeado), no calcomanías planas
  const dShape = new THREE.Shape(); const a = 28 * S, b = 88 * S;
  dShape.moveTo(-a, b); dShape.lineTo(a, b); dShape.lineTo(a, a); dShape.lineTo(b, a); dShape.lineTo(b, -a); dShape.lineTo(a, -a); dShape.lineTo(a, -b);
  dShape.lineTo(-a, -b); dShape.lineTo(-a, -a); dShape.lineTo(-b, -a); dShape.lineTo(-b, a); dShape.lineTo(-a, a); dShape.lineTo(-a, b);
  const dpad = new THREE.Mesh(new THREE.ExtrudeGeometry(dShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.022, bevelSegments: 4 }), ink);
  dpad.position.set(dx, dy, zF); pik.add(dpad);
  const btns = [[704, 468], [638, 580]].map(([x, y]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(40 * S, 28, 16), ink); m.scale.z = 0.42; m.position.set(...P(x, y), zF + 0.03); pik.add(m); return m; });
  // Ojos sobrios: dos óvalos de tinta brillante, sin boca. Miran al mouse moviéndose apenas.
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x10130a, roughness: 0.12, metalness: 0.1 });
  const eyes = [-0.11, 0.15].map((x) => {
    const g = new THREE.Group(); g.position.set(x, 0.32, 0.375); // apenas delante de la cara del cuerpo (0,36)
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 28, 18), eyeMat); e.scale.set(1, 1.4, 0.45);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(0.022, 0.04, 0.03);
    g.add(e, glint); g.userData.x = x; pik.add(g); return { g };
  });
  scene.add(pik);

  // Abanico de portadas detrás, como una mano de cartas: el mismo idioma que la portada
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  const fan = new THREE.Group(); fan.position.set(0, -1.7, -1.8); scene.add(fan);
  const fanIds = [367520, 292030, 1245620, 413150, 1174180];
  const cardGeo = new THREE.PlaneGeometry(1.1, 1.65);
  const fanCards = fanIds.map((id, i) => {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false });
    loader.load(coverUrl(id), (tex) => { tex.colorSpace = THREE.SRGBColorSpace; mat.map = tex; mat.needsUpdate = true; mat.userData = { ok: true }; });
    const m = new THREE.Mesh(cardGeo, mat); m.geometry = cardGeo;
    const piv = new THREE.Group(); piv.add(m); m.position.y = 2.1; m.position.z = i * 0.02;
    piv.userData = { base: (i - 2) * 0.32 }; piv.rotation.z = piv.userData.base; fan.add(piv);
    return { piv, mat };
  });
  const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.3), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, -1.02, 0); scene.add(shadow);

  let W = 1, H = 1;
  // En pantallas angostas la cámara se aleja para que Pik y el abanico entren enteros
  function resize() { W = box.clientWidth; H = box.clientHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.position.z = W < 520 ? 11.5 : 9; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(box); resize();

  const mouse = new THREE.Vector2(), target = new THREE.Vector2();
  addEventListener('pointermove', (e) => {
    const r = box.getBoundingClientRect();
    target.set(Math.max(-1.5, Math.min(1.5, ((e.clientX - r.left) / r.width) * 2 - 1)), Math.max(-1.5, Math.min(1.5, -((e.clientY - r.top) / r.height) * 2 + 1)));
  }, { passive: true });

  const LINES = [
    'Son <span class="num">4 MB</span>. Ni se nota.',
    'Encontré <span class="num">24</span> juegos en <span class="num">2</span> discos',
    'Hay <span class="num">7,1 GB</span> de cachés que se regeneran solas',
    'Hollow Knight está a <span class="num">USD 7,49</span>',
    'Starfield está instalado y nunca lo abriste',
  ];
  let line = -1, jumpT = -1, until = 0, blinkAt = 1500, blinkT = 0, excited = 0;
  const say = (i, ms = 3000) => { line = i ?? (line + 1) % LINES.length; bubble.innerHTML = LINES[line]; bubble.classList.add('on'); until = performance.now() + ms; };
  const hop = () => { if (jumpT < 0) jumpT = 0; };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  box.addEventListener('pointerdown', (e) => {
    const r = box.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); if (ray.intersectObject(body).length) { hop(); say(); }
  });
  box.addEventListener('pointermove', (e) => {
    const r = box.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); box.style.cursor = ray.intersectObject(body).length ? 'pointer' : '';
  });
  document.querySelectorAll('[data-pik]').forEach((b) => {
    b.addEventListener('pointerenter', () => { excited = 1; hop(); say(0, 2600); });
    b.addEventListener('pointerleave', () => { excited = 0; });
  });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && line < 0) setTimeout(() => say(1, 3400), 700); }, { threshold: 0.5 }).observe(box);

  const v3 = new THREE.Vector3();
  const t0 = performance.now();
  loop(section, (now, dt) => {
    const t = (now - t0) / 1000;
    mouse.lerp(target, 0.07);
    let jy = 0, spin = 0;
    if (jumpT >= 0) { jumpT += dt; const k = jumpT / 0.7; jy = Math.sin(Math.min(1, k) * Math.PI) * 0.7; spin = Math.sin(Math.min(1, k) * Math.PI * 2) * 0.45; if (k >= 1) jumpT = -1; }
    // el abanico respira y se abre un poco cuando Pik se entusiasma
    fanCards.forEach(({ piv, mat }, i) => {
      const open = 1 + excited * 0.25 + jy * 0.15;
      piv.rotation.z = piv.userData.base * open + (reduce ? 0 : Math.sin(t * 0.8 + i) * 0.025) - mouse.x * 0.05;
      mat.opacity += ((mat.userData && mat.userData.ok ? 0.92 : 0) - mat.opacity) * 0.08;
    });
    const bob = reduce ? 0 : Math.sin(t * (excited ? 4 : 1.6)) * (excited ? 0.05 : 0.08);
    pik.position.set(0, bob + jy, 0);
    pik.rotation.y += ((mouse.x * 0.4 + spin) - pik.rotation.y) * (jumpT >= 0 ? 0.3 : 0.08);
    pik.rotation.x += (-mouse.y * 0.3 + 0.08 - pik.rotation.x) * 0.08;
    pik.rotation.z = Math.sin(t * 1.1) * 0.035 - jy * 0.05;
    const sq = jumpT >= 0 ? 1 + Math.sin(jumpT * 14) * 0.03 : 1;
    pik.scale.set(1 / sq, sq, 1);
    btns.forEach((b, i) => { b.position.z = zF + 0.03 - (excited && Math.sin(t * 9 + i * 2) > 0.6 ? 0.03 : 0); });
    shadow.scale.setScalar(1 - jy * 0.35); shadow.material.opacity = 1 - jy * 0.5;
    if (now > blinkAt) { blinkT = 0.14; blinkAt = now + 2400 + Math.random() * 2600; }
    if (blinkT > 0) blinkT -= dt;
    const lid = blinkT > 0 ? 0.12 : excited ? 1.12 : 1;
    eyes.forEach(({ g }) => {
      g.scale.y += (lid - g.scale.y) * 0.5;
      g.position.x += (g.userData.x + Math.max(-1, Math.min(1, mouse.x)) * 0.04 - g.position.x) * 0.2;
      g.position.y += (0.32 + Math.max(-1, Math.min(1, mouse.y)) * 0.035 - g.position.y) * 0.2;
    });
    renderer.render(scene, camera);
    if (bubble.classList.contains('on')) {
      pik.updateMatrixWorld(); v3.setFromMatrixPosition(pik.matrixWorld); v3.y += 1.05; v3.project(camera);
      const sr = section.getBoundingClientRect(), br = box.getBoundingClientRect();
      bubble.style.left = `${br.left - sr.left + (v3.x + 1) / 2 * W}px`; bubble.style.top = `${br.top - sr.top + (-v3.y + 1) / 2 * H}px`;
      if (now > until) bubble.classList.remove('on');
    }
  });
})();
