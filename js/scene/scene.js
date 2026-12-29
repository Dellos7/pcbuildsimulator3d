// ---------------------------------------------------------------------------
// Escena 3D: cámara, luces, montaje y suelo. Se reconstruye entera cada vez
// que cambia el montaje (son pocas piezas, así el código queda simple).
// ---------------------------------------------------------------------------

import * as THREE from '../../vendor/three.module.min.js';
import { OrbitControls } from '../../vendor/OrbitControls.js';
import { MIRROR, planBuild } from './placement.js';
import { arrangeTable, boardZones, createPart, videoCable } from './parts.js';
import { studioEnvironment } from './materials.js';

const ACCENT = new THREE.Color('#1d6fe0');

export function initScene(container, hooks = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Curva de exposición fotográfica: sin ella los metales se queman en blanco.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#eef2f8');
  scene.fog = new THREE.Fog('#eef2f8', 140, 280);
  // Reflejos de estudio: es lo que distingue el aluminio del plástico gris.
  scene.environment = studioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 500);
  const HOME = { pos: new THREE.Vector3(52, 30, -62), target: new THREE.Vector3(0, 2, 0) };
  camera.position.copy(HOME.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 25;
  controls.maxDistance = 180;
  controls.maxPolarAngle = Math.PI * 0.52;
  controls.target.copy(HOME.target);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xc4cede, 0.55));
  const key = new THREE.DirectionalLight(0xfff6ea, 1.6);
  key.position.set(45, 62, -40);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 10;
  key.shadow.camera.far = 220;
  key.shadow.bias = -0.0009;
  key.shadow.normalBias = 0.05;
  const s = 55;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s });
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xe8f0ff, 0.45);
  fill.position.set(-40, 25, 30);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.35);
  rim.position.set(-10, 18, -55);
  scene.add(rim);

  // Suelo y rejilla de referencia.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(120, 64),
    new THREE.MeshStandardMaterial({ color: 0xe3e9f2, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(160, 32, 0xc2ccd9, 0xdbe2ec);
  grid.position.y = 0;
  scene.add(grid);

  // Las piezas se calculan en espejo; aquí quedan como en un PC real.
  const rig = new THREE.Group();
  rig.scale.fromArray(MIRROR);
  scene.add(rig);

  // Resplandor del RGB dentro de la torre. Siempre está en la escena, con
  // intensidad 0, porque añadir y quitar luces obliga a recompilar los materiales.
  const rgbLight = new THREE.PointLight(0xffffff, 0, 45);
  scene.add(rgbLight);
  let powered = false, fanSpeed = 0, hue = 0;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null, selectedUid = null, explode = 0, parts = [], userMovedCamera = false;
  let hidden = new Set(), link = null, layout = null;

  // ------------------------------------------------------------ reconstruir
  function discard(c) {
    c.removeFromParent();
    c.traverse(o => {
      o.userData.dispose?.();
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
    });
  }

  function render(build, opts = {}) {
    explode = opts.explode ?? explode;
    while (rig.children.length) discard(rig.children[0]);
    parts = [];
    link = null;
    hovered = null;
    powered = false;                             // las piezas nuevas nacen apagadas
    hooks.onHover?.(null);

    const { L, parts: plan } = planBuild(build.items);
    layout = L;
    // La caja primero, para que el resto se dibuje encima.
    const ordered = [...plan].sort((a, b) => (b.comp.cat === 'case') - (a.comp.cat === 'case'));
    for (const { item, comp, ctx } of ordered) {
      const g = createPart(comp, L, ctx);
      g.userData.uid = item.uid;
      g.userData.name = comp.name;
      g.userData.cat = comp.cat;
      g.visible = !hidden.has(item.uid);
      parts.push(g);
    }
    arrangeTable(parts, L);
    for (const g of parts) rig.add(g);

    // Centramos el montaje sobre el origen para que la órbita sea cómoda.
    rig.position.set(-(L.caseX0 + L.box.w / 2), 0, -MIRROR[2] * L.box.d / 2);
    rig.userData.centerY = L.box.h / 2;
    setVideo(build.video);
    applyExplode();
    applySelection();
    fitCamera(!userMovedCamera);
  }

  /** Cable de la pantalla. Sólo aparece al elegir salida y conector. */
  function setVideo({ source, port } = {}) {
    if (link) discard(link.group);
    link = null;
    const of = cat => parts.find(g => g.userData.cat === cat) || null;
    const monitor = of('monitor');
    if (!monitor || !source || !port) return;
    // Se calcula con las piezas en su sitio, sin despiece, centrado ni espejo.
    const from = of(source), ends = [from, monitor].filter(Boolean), at = ends.map(g => g.position.clone());
    const home = rig.position.clone();
    rig.position.set(0, 0, 0);
    rig.scale.set(1, 1, 1);
    ends.forEach(g => g.position.copy(g.userData.base));
    rig.updateMatrixWorld(true);
    link = { group: videoCable(from, monitor, port, layout), ends };
    ends.forEach((g, i) => g.position.copy(at[i]));
    rig.position.copy(home);
    rig.scale.fromArray(MIRROR);
    rig.add(link.group);
    showLink();
  }

  /** Como los demás cables, se esconde en el despiece; y si falta un extremo a la vista. */
  function showLink() {
    if (link) link.group.visible = explode < 0.02 && link.ends.every(g => g.visible);
  }

  /** Oculta piezas sin quitarlas del montaje (para poder mirar dentro). */
  function setHidden(uids) {
    hidden = uids instanceof Set ? uids : new Set(uids);
    for (const g of parts) g.visible = !hidden.has(g.userData.uid);
    showLink();
    fitCamera(!userMovedCamera);
  }

  /** Corriente y pantalla del equipo. `screen` es una de las fases de screen.js. */
  function setPower(on, screen = 'off', info) {
    powered = on;
    rig.traverse(o => {
      if (o.userData.litOnly) o.visible = on;
      o.userData.show?.(screen, info);
    });
    rgbLight.position.set(0, rig.userData.centerY || 20, 0);
  }

  /** Giro de los ventiladores y cambio de color, sólo con corriente. */
  function animate(dt) {
    fanSpeed += ((powered ? 14 : 0) - fanSpeed) * Math.min(1, dt * (powered ? 1.6 : 0.9));   // cogen y pierden velocidad poco a poco
    hue = (hue + dt * 0.12) % 1;
    let rgb = false;
    rig.traverse(o => {
      const u = o.userData;
      if (u.isFan) { if (fanSpeed > 0.01) o.rotation.z += dt * fanSpeed; return; }
      if (!powered || !(u.rgbSpin || u.rgbHue)) return;
      if (u.rgbSpin) o.rotation.z += dt * 1.6; else o.material.color.setHSL(hue, 1, 0.6);
      rgb = true;
    });
    rgbLight.intensity = rgb ? 260 : 0;
    if (rgb) rgbLight.color.setHSL(hue, 1, 0.6);
  }

  function applyExplode() {
    for (const g of parts) {
      g.position.copy(g.userData.explode).multiplyScalar(explode * 6).add(g.userData.base);
      // Al separar las piezas los cables quedarían colgando en el aire.
      g.traverse(o => { if (o.userData.isCable) o.visible = explode < 0.02; });
    }
    showLink();
  }

  function setExplode(v) { explode = v; applyExplode(); fitCamera(true, true); }

  // Ajusta la esfera que contiene las piezas, también en móvil y con monitor/despiece.
  // Preserva la dirección elegida por el usuario al mover el deslizador.
  function fitCamera(apply = true, preserveDirection = false) {
    rig.updateMatrixWorld(true);
    const bounds = new THREE.Box3();
    for (const g of parts) if (g.visible) bounds.expandByObject(g);
    if (bounds.isEmpty()) bounds.setFromCenterAndSize(new THREE.Vector3(0, 20, 0), new THREE.Vector3(22, 40, 40));
    const sphere = bounds.getBoundingSphere(new THREE.Sphere());
    const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
    const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
    const distance = Math.max(35, sphere.radius / Math.sin(Math.min(vertical, horizontal)) * 1.12);
    const direction = preserveDirection ? camera.position.clone().sub(controls.target).normalize() : new THREE.Vector3(1.5, 0.35, -1).normalize();
    HOME.target.copy(sphere.center);
    HOME.pos.copy(sphere.center).addScaledVector(direction, distance);
    controls.maxDistance = Math.max(180, distance * 2);
    camera.far = Math.max(500, distance * 4);
    scene.fog.near = distance + sphere.radius * 2;
    scene.fog.far = camera.far;
    camera.updateProjectionMatrix();
    if (apply) { controls.target.copy(HOME.target); camera.position.copy(HOME.pos); controls.update(); }
  }

  // -------------------------------------------------------- selección/hover
  function tint(group, color, intensity) {
    group.traverse(o => {
      if (!o.material || !o.material.emissive) return;
      if (!o.userData._emis) o.userData._emis = o.material.emissive.clone();
      o.material.emissive.copy(color ? color : o.userData._emis);
      o.material.emissiveIntensity = color ? intensity : 1;
    });
  }

  function applySelection() {
    for (const g of parts) {
      const on = g.userData.uid === selectedUid;
      tint(g, on ? ACCENT : null, 0.30);
    }
  }

  function setSelected(uid) { selectedUid = uid; applySelection(); }

  /**
   * Devuelve la pieza que hay bajo el ratón. La caja se deja para el final:
   * como envuelve todo el montaje, si contara como un impacto normal sería
   * imposible pinchar en las piezas de dentro.
   */
  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(parts.filter(p => p.visible), true);
    let box = null;
    for (const hit of hits) {
      let o = hit.object;
      while (o && !o.userData.uid) o = o.parent;
      if (!o) continue;
      if (o.userData.cat === 'case') { box = box || o; continue; }
      return o;
    }
    return box;
  }

  renderer.domElement.addEventListener('pointermove', ev => {
    const g = pick(ev);
    if (g === hovered) { hooks.onHoverMove?.(ev); return; }
    if (hovered && hovered.userData.uid !== selectedUid) tint(hovered, null);
    hovered = g;
    if (hovered && hovered.userData.uid !== selectedUid) tint(hovered, ACCENT, 0.10);
    renderer.domElement.style.cursor = g ? 'pointer' : 'grab';
    hooks.onHover?.(g ? { uid: g.userData.uid, name: g.userData.name } : null, ev);
  });
  renderer.domElement.addEventListener('pointerleave', () => {
    if (hovered && hovered.userData.uid !== selectedUid) tint(hovered, null);
    hovered = null;
    hooks.onHover?.(null);
  });
  // Sólo es un clic si el puntero casi no se ha movido: así girar la cámara
  // arrastrando no cambia la pieza seleccionada.
  let downAt = null;
  renderer.domElement.addEventListener('pointerdown', ev => {
    downAt = ev.button === 0 ? { x: ev.clientX, y: ev.clientY } : null;
  });
  renderer.domElement.addEventListener('pointerup', ev => {
    if (!downAt) return;
    const moved = Math.hypot(ev.clientX - downAt.x, ev.clientY - downAt.y);
    downAt = null;
    if (moved > 5) return;
    const g = pick(ev);
    hooks.onSelect?.(g ? g.userData.uid : null);
  });

  controls.addEventListener('start', () => { userMovedCamera = true; });

  function resetCamera() {
    userMovedCamera = false;
    fitCamera(true);
    camera.position.copy(HOME.pos);
    controls.target.copy(HOME.target);
    controls.update();
  }

  /** Foto del montaje entero para el informe, sin cambiar lo que se está viendo. Devuelve un JPEG en data URL. */
  function snapshot(width, height) {
    const before = { ratio: renderer.getPixelRatio(), size: renderer.getSize(new THREE.Vector2()), explode, hidden, selectedUid,
      pos: camera.position.clone(), target: controls.target.clone(), aspect: camera.aspect };
    try {
      renderer.setPixelRatio(1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      explode = 0; hidden = new Set(); selectedUid = null;
      for (const g of parts) g.visible = true;
      applyExplode(); applySelection(); fitCamera(true);
      // fitCamera encuadra una esfera, que deja mucho aire: aquí se ajusta a las piezas.
      const box = new THREE.Box3(), v = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
      for (const g of parts) box.expandByObject(g);
      for (let n = 0; n < 6 && !box.isEmpty(); n++) {
        camera.lookAt(controls.target); camera.updateMatrixWorld(true);
        const seen = new THREE.Box2();
        for (let i = 0; i < 8; i++) {
          v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
          seen.expandByPoint(new THREE.Vector2(v.x, v.y));
        }
        const middle = seen.getCenter(new THREE.Vector2()), half = seen.getSize(new THREE.Vector2()).multiplyScalar(0.5);
        const away = camera.position.clone().sub(controls.target), tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * away.length();
        camera.matrixWorld.extractBasis(side, up, v);
        controls.target.addScaledVector(side, middle.x * tan * camera.aspect).addScaledVector(up, middle.y * tan);
        camera.position.copy(controls.target).addScaledVector(away, Math.max(half.x, half.y) * 1.08);
      }
      camera.lookAt(controls.target);
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/jpeg', 0.9);
    } finally {
      ({ explode, hidden, selectedUid } = before);
      for (const g of parts) g.visible = !hidden.has(g.userData.uid);
      applyExplode(); applySelection();
      renderer.setPixelRatio(before.ratio);
      renderer.setSize(before.size.x, before.size.y, false);
      camera.aspect = before.aspect;
      camera.position.copy(before.pos); controls.target.copy(before.target);
      fitCamera(false, true);
      controls.update();
      renderer.render(scene, camera);
    }
  }

  /**
   * La placa sola y de frente, con los puertos a la izquierda como en las fotos,
   * y la zona que ocupa cada una de sus partes. No cambia lo que se está viendo.
   */
  function boardView(comp, pxHeight = 1400) {
    const { L, parts: [{ ctx }] } = planBuild([{ compId: comp.id }]);
    const board = createPart(comp, L, ctx), { zones, width, height, center } = boardZones(board);
    const before = { ratio: renderer.getPixelRatio(), size: renderer.getSize(new THREE.Vector2()), background: scene.background, near: scene.fog.near, far: scene.fog.far };
    const stand = new THREE.Group(), front = new THREE.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 1, 120);
    stand.scale.fromArray(MIRROR);
    stand.position.set(-center.x, -center.y, -MIRROR[2] * center.z);
    stand.add(board);
    front.position.set(60, 0, 0);
    front.lookAt(0, 0, 0);
    try {
      rig.visible = floor.visible = grid.visible = false;
      rgbLight.intensity = 0;                      // si está encendido, vuelve en el siguiente fotograma
      scene.background = new THREE.Color('#f7f9fc');
      Object.assign(scene.fog, { near: 500, far: 1000 });
      scene.add(stand);
      renderer.setPixelRatio(1);
      renderer.setSize(Math.round(pxHeight * width / height), pxHeight, false);
      renderer.render(scene, front);
      return { image: renderer.domElement.toDataURL('image/jpeg', 0.92), aspect: width / height, zones };
    } finally {
      discard(stand);
      rig.visible = floor.visible = grid.visible = true;
      scene.background = before.background;
      Object.assign(scene.fog, { near: before.near, far: before.far });
      renderer.setPixelRatio(before.ratio);
      renderer.setSize(before.size.x, before.size.y, false);
      renderer.render(scene, camera);
    }
  }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fitCamera(true, true);
  }
  new ResizeObserver(resize).observe(container);
  resize();

  const timer = new THREE.Timer();
  timer.connect(document);
  (function loop() {
    requestAnimationFrame(loop);
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    animate(dt);
    controls.update();
    renderer.render(scene, camera);
  })();

  return { render, setSelected, setExplode, setHidden, setPower, setVideo, resetCamera, snapshot, boardView };
}
