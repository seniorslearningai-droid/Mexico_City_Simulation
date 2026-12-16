import * as THREE from 'three';
import * as T from './textures.js';

export const PARK_SPAWN = { x: 0, z: 3.35, yaw: Math.PI, pitch: -0.04 };

export function buildPark(ctx) {
  const group = new THREE.Group();
  group.name = 'The Park';
  group.visible = false;
  const colliders = [];
  const rand = T.rng(728);
  const paint = (color, map = null) => new THREE.MeshStandardMaterial({ color, map, roughness: 0.82 });
  const grass = paint(0xa8ba78, T.grass());
  const paving = paint(0xe7ccb0, T.paving());
  const asphalt = paint(0x52565d);
  const cream = paint(0xf5e2b5);
  const brick = paint(0xc36c50);
  const teal = paint(0x256760);
  const wood = paint(0xa46b48);
  const iron = paint(0x324342);
  const stainless = paint(0xb5bdb6);
  const dough = paint(0xffd48a);
  const fried = paint(0xbc702b);
  const bark = paint(0x67513b);
  const white = paint(0xf9f1d4);
  const water = new THREE.MeshStandardMaterial({ color: 0x73afae, roughness: 0.28, metalness: 0.14 });
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 24);
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  const leavesGeo = new THREE.IcosahedronGeometry(1, 1);
  function mesh(parent, geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function box(parent, mat, x, y, z, w, h, d) {
    const m = mesh(parent, boxGeo, mat, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  function round(parent, mat, x, y, z, r, h) {
    const m = mesh(parent, cylinder, mat, x, y, z);
    m.scale.set(r, h, r);
    return m;
  }
  function oval(parent, mat, x, y, z, w, h, d) {
    const m = mesh(parent, sphere, mat, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  function solid(x, z, w, d) {
    colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  }
  function sign(title, subtitle, x, y, z, w, h, yaw) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const g = canvas.getContext('2d');
    g.fillStyle = '#17423b';
    g.fillRect(0, 0, 512, 160);
    g.strokeStyle = '#e6b767';
    g.lineWidth = 5;
    g.strokeRect(8, 8, 496, 144);
    g.fillStyle = '#fff4cc';
    g.textAlign = 'center';
    g.font = 'bold 49px Georgia, serif';
    g.fillText(title, 256, 70, 465);
    g.font = '27px sans-serif';
    g.fillText(subtitle, 256, 119, 450);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const m = mesh(group, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }), x, y, z);
    m.rotation.y = yaw;
    return m;
  }
  function interact(object, label, act) {
    object.userData.interact = { label: (hit) => hit.distance < 3.4 ? label : null, act };
  }

  const sun = new THREE.DirectionalLight(0xffe5bb, 2.25);
  sun.position.set(-16, 23, 8);
  group.add(sun, new THREE.HemisphereLight(0xe4efff, 0xb3a27f, 1.45));
  box(group, grass, 0, -0.25, -6, 62, 0.46, 57);
  box(group, asphalt, 0, -0.055, 0, 62, 0.11, 6);
  box(group, paving, 0, -0.065, 6.05, 52, 0.15, 6.1);
  box(group, paving, 0, -0.065, -3.65, 50, 0.15, 1.3);
  for (let z = -2.35; z <= 2.5; z += 0.66) box(group, white, 0, 0.013, z, 2.8, 0.024, 0.30);
  for (let x = -23; x <= 23; x += 3.2) {
    if (Math.abs(x) > 3) box(group, cream, x, 0.011, 0, 1.4, 0.02, 0.08);
  }
  box(group, paving, 0, -0.035, -13.45, 2.9, 0.085, 18.3);
  box(group, paving, 0, -0.045, -10, 21, 0.085, 1.9);
  box(group, paving, -5.4, -0.055, -19.5, 11.8, 0.085, 1.65);
  const canopy = [paint(0x709951), paint(0x507c51), paint(0x527849), paint(0xad78bd)];
  for (const [i, [x, z]] of [
    [-9, -6], [-5.7, -7], [5.1, -6], [9, -6], [-10, -13], [-6.5, -15],
    [-10, -20], [-5, -23], [2, -23], [10.5, -22], [12, -14], [8.4, -24],
    [-14.5, 5.4], [14.5, 5.4], [-17, -21], [17, -19],
  ].entries()) {
    const height = 2.7 + rand();
    round(group, bark, x, height / 2, z, 0.18, height);
    colliders.push({ x, z, r: 0.24 });
    for (let n = 0; n < 5; n++) {
      const a = n * Math.PI * 0.4;
      mesh(group, leavesGeo, canopy[i % 4], x + Math.sin(a) * 0.96, height + 0.48 + rand(), z + Math.cos(a) * 0.95)
        .scale.set(1.47, 1.37, 1.56);
    }
  }
  // Low iron fence with the opening aligned to the crossing.
  for (const x of [-6.85, 6.85]) {
    for (const y of [0.43, 0.85]) box(group, iron, x, y, -4.55, 10.1, 0.052, 0.052);
    for (let i = -9; i <= 9; i++) round(group, iron, x + i * 0.55, 0.48, -4.55, 0.025, 0.96);
    solid(x, -4.55, 10.1, 0.16);
  }
  sign('THE PARK', 'Parque de barrio', 3.8, 1.28, -4.34, 2.55, 0.75, 0);
  for (const x of [2.65, 4.95]) round(group, iron, x, 0.65, -4.36, 0.04, 1.32);

  round(group, cream, 0, 0.15, -10, 1.62, 0.30);
  round(group, teal, 0, 0.298, -10, 1.44, 0.034);
  round(group, water, 0, 0.323, -10, 1.32, 0.025);
  round(group, cream, 0, 0.68, -10, 0.23, 0.78);
  round(group, cream, 0, 1.08, -10, 0.55, 0.13);
  colliders.push({ x: 0, z: -10, r: 1.62 });
  const drops = [];
  for (let i = 0; i < 18; i++) drops.push(oval(group, water, 0, 0, -10, 0.025, 0.042, 0.025));
  round(group, cream, 6.4, 0.075, -17.1, 2.92, 0.18);
  round(group, water, 6.4, 0.183, -17.1, 2.72, 0.048);
  colliders.push({ x: 6.4, z: -17.1, r: 2.94 });
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    round(group, canopy[0], 6.4 + Math.sin(a) * (1 + rand()), 0.216, -17.1 + Math.cos(a) * 1.85, 0.10 + rand() * 0.13, 0.018);
  }
  function bench(x, z, yaw, patio = false) {
    const seat = new THREE.Group();
    group.add(seat);
    seat.position.set(x, 0, z);
    seat.rotation.y = yaw;
    box(seat, wood, 0, 0.45, 0, 1.9, 0.09, 0.48);
    box(seat, wood, 0, 0.78, 0.225, 1.9, 0.28, 0.065);
    for (const x of [-0.74, 0.74]) box(seat, iron, x, 0.23, 0, 0.08, 0.46, 0.4);
    solid(x, z, 1.9, 0.52);
    interact(seat, patio ? 'Sit outside the churro shop' : 'Sit on the park bench', () => {
      if (patio) ctx.complete('parkSit');
      ctx.sit({ eye: new THREE.Vector3(x - Math.sin(yaw) * 0.11, 1.18, z - Math.cos(yaw) * 0.11), yaw, pitch: 0, calm: true });
    });
    return seat.userData.interact;
  }
  bench(-3.6, -11.25, Math.PI);
  bench(3.7, -19.2, Math.PI);
  for (const x of [-8, 8]) {
    const sit = bench(x, x < 0 ? 6.1 : 5.7, 0, true);
    round(group, teal, x, 0.72, 4.9, 0.53, 0.09).userData.interact = sit;
    round(group, iron, x, 0.35, 4.9, 0.05, 0.7);
    colliders.push({ x, z: 4.9, r: 0.53 });
  }

  // Keep the front wall open around the order counter and window so the full
  // kitchen and its animation can be seen from the sidewalk.
  box(group, brick, 0, 1.55, 11.9, 12.2, 3.1, 0.25);
  for (const x of [-6, 6]) box(group, brick, x, 1.55, 9.5, 0.28, 3.1, 4.95);
  box(group, cream, 0, 3.12, 9.4, 12.55, 0.25, 5.35);
  box(group, brick, 0, 2.72, 7.05, 12.2, 0.58, 0.32);
  box(group, teal, 0, 0.48, 7.05, 12.2, 0.96, 0.30);
  for (const x of [-5.9, -0.8, 5.9]) box(group, brick, x, 1.7, 7.05, 0.35, 1.62, 0.3);
  box(group, cream, 0, 0.98, 6.97, 12.2, 0.13, 0.62);
  box(group, cream, 0, -0.04, 9.55, 12.1, 0.11, 5);
  solid(0, 9.63, 12.2, 5.22);
  for (let i = 0; i < 22; i++) {
    const panel = box(group, i % 2 ? cream : teal, (i - 10.5) * 0.55, 2.47, 6.63, 0.545, 0.08, 0.96);
    panel.rotation.x = -0.16;
  }
  sign('CHURRERÍA', 'Churros recién hechos', 0, 3.79, 6.79, 5.1, 0.93, Math.PI);
  for (const x of [-2.2, 2.2]) box(group, iron, x, 3.40, 6.91, 0.10, 0.49, 0.12);
  sign('ORDER HERE', 'Churros · $10 pesos', -3.25, 2.12, 6.84, 2.75, 0.66, Math.PI);
  sign('CHURROS IN THE MAKING', 'Watch through the window', 2.55, 2.12, 6.84, 3.7, 0.50, Math.PI);
  const windowMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const order = mesh(group, new THREE.PlaneGeometry(4.65, 1.54), windowMat, -3.3, 1.63, 6.79);
  const viewing = mesh(group, new THREE.PlaneGeometry(6.3, 1.54), windowMat, 2.55, 1.63, 6.79);
  interact(order, 'Buy churros · $10 pesos', () => {
    if (!ctx.buy(10)) {
      ctx.toast('Churros are $10 pesos. Look for coins by the crossing and the park paths.');
      return;
    }
    ctx.complete('parkChurros');
    ctx.toast('You get a paper cone of warm cinnamon-sugar churros.');
  });
  interact(viewing, 'Watch the cooks make churros', () => {
    ctx.complete('parkWatch');
    ctx.toast('The cooks pipe the dough, fry the churros, and roll them in cinnamon sugar.');
  });
  const kitchenLight = new THREE.PointLight(0xffdfae, 6, 9);
  kitchenLight.position.set(1, 2.3, 9.5);
  group.add(kitchenLight);
  const cooks = [];
  const skin = paint(0xb8815b);
  const hair = paint(0x4b3029);
  for (const x of [-3.2, 0.75, 3.5]) {
    box(group, teal, x, 0.48, 8.45, 2.16, 0.96, 0.98);
    box(group, stainless, x, 0.99, 8.45, 2.22, 0.11, 1);
    const cook = new THREE.Group();
    cook.position.set(x, 0, 9.25);
    group.add(cook);
    round(cook, cream, 0, 1.10, 0, 0.21, 0.64);
    oval(cook, skin, 0, 1.56, -0.02, 0.13, 0.16, 0.135);
    oval(cook, hair, 0, 1.65, 0.025, 0.134, 0.08, 0.13);
    round(cook, white, 0, 1.736, 0, 0.143, 0.10);
    box(cook, teal, 0, 1.02, -0.18, 0.27, 0.39, 0.08);
    const arm = round(cook, skin, 0.23, 1.23, -0.31, 0.057, 0.61);
    arm.rotation.x = -1.12;
    cooks.push(arm);
  }
  box(group, iron, 0.76, 1.081, 8.4, 1.52, 0.11, 0.66);
  const oil = paint(0xd29e54);
  box(group, oil, 0.76, 1.14, 8.4, 1.32, 0.022, 0.49);
  round(group, stainless, 0.12, 1.14, 8.88, 0.045, 0.31);
  box(group, iron, 0.45, 1.32, 8.84, 0.67, 0.1, 0.08);
  round(group, stainless, 0.7, 1.52, 8.64, 0.14, 0.39);
  round(group, dough, 0.7, 1.285, 8.64, 0.036, 0.12);
  box(group, cream, 3.5, 1.078, 8.4, 1.42, 0.072, 0.59);
  box(group, stainless, 2.13, 0.99, 8.45, 0.55, 0.11, 1);
  round(group, stainless, 4.05, 1.15, 8.62, 0.21, 0.13);
  round(group, white, 4.05, 1.22, 8.62, 0.181, 0.018);
  const pastries = [];
  for (let i = 0; i < 8; i++) {
    const x = i < 4 ? 0.33 + i * 0.28 : 3.01 + (i - 4) * 0.27;
    const piece = round(group, i < 4 ? dough : fried, x, 1.17, 8.42, 0.037, 0.31);
    piece.rotation.x = Math.PI / 2;
    pastries.push(piece);
  }

  let time = 0;
  function update(dt) {
    time += dt;
    if (ctx.player().pos.z < -5.6) ctx.complete('parkCross');
    drops.forEach((drop, i) => {
      const u = (time * 0.9 + i / drops.length) % 1;
      const a = i * 2.4;
      drop.position.set(Math.cos(a) * u * 1.13, 1.14 + 2.5 * u - 3.3 * u * u, -10 + Math.sin(a) * u * 1.13);
    });
    cooks.forEach((arm, i) => {
      arm.rotation.x = -1.12 + Math.sin(time * (i + 1.2) + i) * 0.38;
      arm.position.z = -0.31 + Math.sin(time * (i + 1.2) + i) * 0.072;
    });
    pastries.forEach((piece, i) => {
      if (i < 4) {
        piece.position.y = 1.157 + Math.sin(time * 2.7 + i) * 0.013;
        piece.rotation.z = Math.sin(time * 1.1 + i) * 0.14;
      }
    });
  }
  function limit(pos, radius) {
    pos.x = THREE.MathUtils.clamp(pos.x, -15.6 + radius, 15.6 - radius);
    pos.z = THREE.MathUtils.clamp(pos.z, -25.5 + radius, 9.9 - radius);
  }
  return { group, colliders, update, limit };
}
