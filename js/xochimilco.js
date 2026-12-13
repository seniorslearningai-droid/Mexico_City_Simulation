// The Xochimilco dock, with painted trajineras and canalside market stalls.
import * as THREE from 'three';
import * as T from './textures.js';

export const XOCHIMILCO_SPAWN = { x: 0, z: 5.2, yaw: -0.1, pitch: 0.03 };

const FLEET = [
  ['MARGARITA', '#df233b', '#ffcf26', '#16a176'],
  ['CONCHITA', '#2549ac', '#ffba24', '#ee4762'],
  ['LUPITA', '#0c9273', '#ffd745', '#f64a29'],
  ['XOCHITL', '#ae286d', '#ffdf4d', '#5bbd63'],
  ['CARMEN', '#d94023', '#ffdb39', '#3576ca'],
  ['ROSITA', '#ec396b', '#ffe15a', '#0b9479'],
  ['GUADALUPE', '#193e96', '#ffc62d', '#ec554f'],
  ['ELENA', '#137d5d', '#ffc72e', '#d43148'],
  ['DALIA', '#d7502e', '#ffdc4d', '#505bb5'],
  ['PALOMA', '#8d398f', '#fbd648', '#55b763'],
  ['AZUCENA', '#2374b6', '#ffd236', '#f14576'],
];
const DOCK_EDGE = -0.85;
const PROMENADE_EDGE = 1.91;
const PIER_END = -4.1;
const PIER_HALF = 1.05;
const LAND_LIMIT = 19;
const WALK_Y = 0.32;
const WATER_Y = -0.22;
const FLOAT_Y = 0.08;
const ROW_SIZE = 5;
const ROW_START = -2.55;
const ROW_SPACING = 2.95;
const ROW_X = [-9.7, 9.7];
const HOP_X = [2.25, -2.25, 2.25, -2.25, 2.25];
export const BOAT_OPENING_FARE = 50;
const BOAT_MIN_FARE = 25;

export function bargainBoatFare(asking, offer) {
  if (offer < BOAT_MIN_FARE) {
    return { asking, message: `“I can’t go that low, amigo. How about $${asking} pesos?”` };
  }
  const counter = Math.max(BOAT_MIN_FARE, asking - 5);
  if (offer >= counter) {
    return { asking: offer, agreed: true, message: `“Deal! $${offer} pesos for the trip.”` };
  }
  return { asking: counter, message: `“$${offer}? I could do $${counter} pesos. What do you say?”` };
}

function paintedTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function trajineraSign(name, paint, gold, trim) {
  return paintedTexture(512, 256, (g) => {
    g.beginPath();
    g.moveTo(12, 242);
    g.lineTo(12, 155);
    g.bezierCurveTo(30, 88, 76, 66, 135, 78);
    g.bezierCurveTo(171, 76, 193, 15, 256, 12);
    g.bezierCurveTo(319, 15, 341, 76, 377, 78);
    g.bezierCurveTo(436, 66, 482, 88, 500, 155);
    g.lineTo(500, 242);
    g.closePath();
    g.fillStyle = paint;
    g.fill();
    g.lineWidth = 13;
    g.strokeStyle = gold;
    g.stroke();

    for (const [x, y, size] of [[65, 132, 19], [123, 109, 19], [185, 88, 18], [256, 57, 26], [327, 88, 18], [389, 109, 19], [447, 132, 19]]) {
      g.fillStyle = trim;
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * i / 3;
        g.beginPath();
        g.arc(x + Math.cos(a) * size * 0.72, y + Math.sin(a) * size * 0.72, size * 0.44, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#fff2be';
      g.beginPath();
      g.arc(x, y, size * 0.38, 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    g.moveTo(30, 188);
    g.quadraticCurveTo(256, 100, 482, 188);
    g.lineTo(482, 231);
    g.quadraticCurveTo(256, 181, 30, 231);
    g.closePath();
    g.fillStyle = '#21272c';
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = '#fff2be';
    g.stroke();
    g.fillStyle = '#fff4bb';
    g.font = 'bold 46px Georgia, serif';
    g.textAlign = 'center';
    g.fillText(name, 256, 185, 382);
  });
}

export function buildXochimilco(ctx) {
  const group = new THREE.Group();
  group.name = 'Xochimilco boat dock';
  group.visible = false;
  const colliders = [];
  let trip = null;
  let deck = null;
  let passageBooked = false;
  let guideMoves = [];
  let guideProgress = -1;
  const rand = T.rng(1174);
  const material = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, ...extra });
  const board = material(0xaf784b, { map: T.woodFloor() });
  const post = material(0x64432c);
  const stone = material(0xdac1a0, { map: T.paving() });
  const soil = material(0x809651);
  const leaves = [material(0x567b43), material(0x708f42), material(0x395f3a)];
  const foliage = new THREE.IcosahedronGeometry(1, 1);
  const boxGeo = new THREE.BoxGeometry();
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 10);
  function mesh(parent, geo, mat, x, y, z) {
    const object = new THREE.Mesh(geo, mat);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }
  function box(parent, mat, x, y, z, w, h, d) {
    const object = mesh(parent, boxGeo, mat, x, y, z);
    object.scale.set(w, h, d);
    return object;
  }
  function pole(parent, mat, x, y, z, radius, height) {
    const object = mesh(parent, cylinder, mat, x, y, z);
    object.scale.set(radius, height, radius);
    return object;
  }
  function label(parent, title, detail, w, h, x, y, z, yaw) {
    const map = paintedTexture(512, 144, (g) => {
      g.fillStyle = '#173c34';
      g.fillRect(0, 0, 512, 144);
      g.strokeStyle = '#ffd271';
      g.lineWidth = 5;
      g.strokeRect(8, 8, 496, 128);
      g.fillStyle = '#fff4d0';
      g.textAlign = 'center';
      g.font = 'bold 43px Georgia, serif';
      g.fillText(title, 256, 63, 460);
      g.font = '25px sans-serif';
      g.fillText(detail, 256, 111, 455);
    });
    const sign = mesh(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }), x, y, z);
    sign.rotation.y = yaw;
    return sign;
  }
  function tree(x, z, size) {
    pole(group, post, x, 1.5 * size, z, 0.15 * size, 3 * size);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5;
      const crown = mesh(group, foliage, leaves[i % leaves.length], x + Math.cos(a) * size, (3.0 + rand()) * size, z + Math.sin(a) * size);
      crown.scale.set(1.36 * size, 1.6 * size, 1.45 * size);
    }
  }

  const ambient = new THREE.HemisphereLight(0xfff0dc, 0x82946f, 1.65);
  const sun = new THREE.DirectionalLight(0xffe7ba, 2.25);
  sun.position.set(-15, 24, 8);
  group.add(ambient, sun);
  box(group, soil, 0, -0.34, 8, 116, 0.64, 16);
  box(group, stone, 0, WALK_Y - 0.4, (14 + PROMENADE_EDGE) / 2, 40, 0.8, 14 - PROMENADE_EDGE);
  box(group, soil, 0, -0.16, 21, 108, 0.72, 20);
  box(group, soil, 0, -0.15, -42, 112, 0.75, 14);
  for (let i = 0; i < 27; i++) tree(-44 + i * 3.5, -37 - rand() * 8, 0.9 + rand() * 0.8);
  for (let i = 0; i < 12; i++) tree(-27 + i * 5, 11 + rand() * 4, 0.8 + rand() * 0.65);

  const waterMap = paintedTexture(512, 512, (g) => {
    g.fillStyle = '#486b60';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 540; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const w = 8 + rand() * 78;
      g.fillStyle = i % 4 ? 'rgba(200,225,181,0.13)' : 'rgba(18,58,57,0.28)';
      g.fillRect(x, y, w, 1 + rand() * 2);
      if (x + w > 512) g.fillRect(x - 512, y, w, 2);
    }
  });
  waterMap.wrapS = waterMap.wrapT = THREE.RepeatWrapping;
  waterMap.repeat.set(13, 6);
  const water = mesh(group, new THREE.PlaneGeometry(116, 48),
    material(0x92b4aa, { map: waterMap, roughness: 0.34, metalness: 0.16 }), 0, WATER_Y, -24);
  water.rotation.x = -Math.PI / 2;
  const promenadeDepth = PROMENADE_EDGE - DOCK_EDGE;
  box(group, post, 0, WALK_Y - 0.19, DOCK_EDGE + promenadeDepth / 2, 40, 0.14, promenadeDepth);
  for (let x = -19.8; x < 20; x += 0.4) {
    box(group, board, x, WALK_Y - 0.09, DOCK_EDGE + promenadeDepth / 2, 0.388, 0.18, promenadeDepth);
  }
  for (let z = DOCK_EDGE - 0.2; z > PIER_END; z -= 0.39) box(group, board, 0, WALK_Y - 0.09, z, 2 * PIER_HALF, 0.18, 0.38);
  for (let x = -18; x <= 18; x += 3) pole(group, post, x, 0.27, DOCK_EDGE + 0.08, 0.095, 1.18);
  for (const x of [-0.99, 0.99]) for (const z of [-2.2, -3.88]) pole(group, post, x, 0.29, z, 0.095, 1.14);

  function boat(index, x, z, yaw, crossing = false) {
    const [name, paint, gold, trim] = FLEET[index];
    const boat = new THREE.Group();
    boat.name = `Trajinera · ${name}`;
    boat.position.set(x, -0.09, z);
    boat.rotation.y = yaw;
    group.add(boat);
    const hull = material(paint);
    const yellow = material(gold);
    const detail = material(trim);
    const shape = new THREE.Shape();
    shape.moveTo(-0.7, -4.22);
    for (const [px, pz] of [[0.7,-4.22],[1.23,-3.25],[1.23,3.25],[0.7,4.22],[-0.7,4.22],[-1.23,3.25],[-1.23,-3.25]]) shape.lineTo(px, pz);
    shape.closePath();
    const flatHull = new THREE.ExtrudeGeometry(shape, { depth: 0.43, bevelEnabled: false }).rotateX(-Math.PI / 2);
    mesh(boat, flatHull, hull, 0, -0.27, 0);
    mesh(boat, new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), yellow, 0, 0.17, 0);
    for (const side of [-1, 1]) {
      box(boat, yellow, side * 1.2, 0.26, 0, 0.08, 0.18, 6.56);
      box(boat, detail, side * 1.24, 0.04, 0, 0.025, 0.074, 6.48);
      for (const dz of [-2.95, -0.1, 2.75]) box(boat, yellow, side * 1.02, 1.27, dz, 0.085, 2.18, 0.085);
      for (let i = 0; i < 5; i++) {
        const panel = box(boat, i % 2 ? yellow : detail, side * (0.12 + i * 0.225), 2.38 - i * 0.035, -0.1, 0.247, 0.07, 5.83);
        panel.rotation.z = -side * 0.15;
      }
      box(boat, detail, side * 1.12, 2.17, -0.1, 0.055, 0.18, 5.85);
      box(boat, yellow, side * 1.145, 2.115, -0.1, 0.025, 0.045, 5.87);
    }
    if (crossing) {
      // Low benches at the ends leave a clear path between the two hop points.
      for (const dz of [-3.54, 3.54]) {
        box(boat, hull, 0, 0.54, dz, 1.55, 0.1, 0.33);
        box(boat, yellow, 0, 0.34, dz, 1.32, 0.28, 0.15);
      }
    } else {
      for (const dz of [-2.32, 0, 2.32]) {
        box(boat, hull, 0, 0.65, dz, 1.92, 0.09, 0.36);
        box(boat, yellow, 0, 0.39, dz, 1.7, 0.44, 0.18);
      }
      box(boat, board, 0, 0.93, -1.18, 0.74, 0.1, 0.86);
      box(boat, yellow, 0, 0.57, -1.18, 0.12, 0.7, 0.12);
    }
    const signMat = new THREE.MeshBasicMaterial({ map: trajineraSign(name, paint, gold, trim), alphaTest: 0.5, toneMapped: false });
    for (const side of [-1, 1]) {
      const sign = mesh(boat, new THREE.PlaneGeometry(2.55, 1.22), signMat, 0, 2.39, side * 2.94);
      if (side < 0) sign.rotation.y = Math.PI;
      box(boat, hull, 0, 1.94, side * 2.91, 2.1, 0.16, 0.08);
    }
    return boat;
  }

  const boatOrder = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10];
  const rows = ROW_X.map((x, row) => Array.from({ length: ROW_SIZE }, (_, i) => {
    const z = ROW_START - i * ROW_SPACING;
    const index = boatOrder[row * ROW_SIZE + i];
    boat(index, x, z, Math.PI / 2, true);
    return { x, z, row, i, name: FLEET[index][0] };
  }));
  const tripBoat = boat(4, -3.75, rows[0][ROW_SIZE - 1].z, 0);

  const shops = [
    { x: -11, title: 'ANTOJITOS', sub: 'Snacks and drinks', color: 0xc44b2d, message: 'Warm elotes and colorful aguas frescas are on the counter.' },
    { x: -5.5, title: 'FLORES', sub: 'Canalside flower stall', color: 0xce4280, message: 'The flower stall has bunches of marigolds, dahlias, and pink blossoms.' },
    { x: 8, title: 'ARTESANÍAS', sub: 'Handmade souvenirs', color: 0x237e70, message: 'This stall displays painted pottery and little handmade keepsakes.' },
  ];
  for (const { x, title, sub, color, message } of shops) {
    const shop = new THREE.Group();
    shop.position.set(x, WALK_Y, 5.9);
    group.add(shop);
    const accent = material(color);
    const linen = material(0xffe9bc);
    box(shop, accent, 0, 1.15, 1.08, 3.62, 2.3, 0.12);
    box(shop, accent, 0, 0.44, -0.87, 3.58, 0.88, 0.24);
    box(shop, board, 0, 0.94, -0.86, 3.72, 0.12, 0.58);
    for (const sx of [-1.76, 1.76]) for (const sz of [-1.03, 1.07]) box(shop, post, sx, 1.25, sz, 0.1, 2.5, 0.1);
    for (let i = 0; i < 12; i++) {
      const roof = box(shop, i % 2 ? linen : accent, (i - 5.5) * 0.322, 2.38, -0.03, 0.32, 0.085, 2.74);
      roof.rotation.x = -0.13;
    }
    label(shop, title, sub, 3.2, 0.72, 0, 2.62, -1.45, Math.PI);
    for (let i = 0; i < 7; i++) {
      const item = material([0xeea921, 0x4da39b, 0xdc4661, 0xe9ca83][i % 4]);
      const w = 0.11 + rand() * 0.05;
      pole(shop, item, -1.38 + i * 0.45, 1.12, -0.9 + (i % 2) * 0.17, w, 0.24);
      if (title === 'FLORES') {
        const bloom = mesh(shop, foliage, item, -1.38 + i * 0.45, 1.43, -0.9 + (i % 2) * 0.17);
        bloom.scale.set(0.18, 0.22, 0.18);
      }
    }
    shop.userData.interact = {
      label: (hit) => hit.distance < 3.8 ? `Browse ${sub.toLowerCase()}` : null,
      act() { ctx.complete('xoShops'); ctx.toast(message); },
    };
    colliders.push({ x0: x - 1.88, x1: x + 1.88, z0: 4.8, z1: 7.07 });
  }
  label(group, 'XOCHIMILCO', 'Embarcadero · Boat dock', 3.05, 0.86, 5.3, 1.78, 1.3, 0);
  for (const x of [3.9, 6.7]) pole(group, post, x, 1.02, 1.3, 0.055, 1.96);
  colliders.push({ x0: 3.83, x1: 6.77, z0: 1.19, z1: 1.4 });

  const worker = new THREE.Group();
  worker.name = 'Rafael · Dock worker';
  const workerHome = new THREE.Vector3(ROW_X[0] + HOP_X[0] + 0.58, WALK_Y, 0.55);
  worker.position.copy(workerHome);
  worker.rotation.y = -0.35;
  group.add(worker);
  const shirt = material(0x277966);
  const trousers = material(0x354555);
  const skin = material(0xb88056);
  const straw = material(0xd3a653);
  const shoe = material(0x433124);
  const faceGeo = new THREE.SphereGeometry(1, 12, 8);
  const head = mesh(worker, faceGeo, skin, 0, 1.58, 0);
  head.scale.set(0.155, 0.18, 0.14);
  pole(worker, straw, 0, 1.73, 0, 0.255, 0.047);
  pole(worker, straw, 0, 1.8, 0, 0.16, 0.14);
  pole(worker, shoe, 0, 1.754, 0, 0.164, 0.025);
  const torso = pole(worker, shirt, 0, 1.105, 0, 0.18, 0.53);
  torso.scale.z *= 0.73;
  box(worker, straw, 0.075, 1.215, 0.138, 0.09, 0.06, 0.015);
  for (const side of [-1, 1]) {
    pole(worker, trousers, side * 0.096, 0.45, 0, 0.076, 0.8);
    const arm = pole(worker, shirt, side * 0.23, 1.08, 0, 0.059, 0.43);
    arm.rotation.z = side * 0.15;
    mesh(worker, new THREE.SphereGeometry(0.052, 8, 6), skin, side * 0.263, 0.84, 0);
    box(worker, shoe, side * 0.096, 0.058, 0.041, 0.15, 0.1, 0.26);
    mesh(worker, new THREE.SphereGeometry(0.014, 6, 4), shoe, side * 0.052, 1.615, 0.126);
  }
  worker.userData.interact = {
    label: (hit) => hit.distance < 3.6 ? (passageBooked ? 'Ask Rafael where to go' : 'Ask Rafael for a boat trip') : null,
    act() {
      if (passageBooked) ctx.toast('“Follow me across all five boats. Use the hop signs at the gaps.”');
      else ctx.askForTrip();
    },
  };
  const workerCollider = { x: workerHome.x, z: workerHome.z, r: 0.29, off: false };
  colliders.push(workerCollider);

  function moveGuide(x, y, z, arc = 0) {
    const to = new THREE.Vector3(x, y, z);
    const from = (guideMoves.at(-1)?.to || worker.position).clone();
    const duration = arc ? 0.56 : Math.max(0.25, from.distanceTo(to) / 4.2);
    guideMoves.push({ from, to, duration, elapsed: 0, arc });
  }
  function resetGuide() {
    guideMoves = [];
    guideProgress = -1;
    worker.position.copy(workerHome);
    worker.rotation.y = -0.35;
    workerCollider.off = false;
  }
  function moveToFirstBoat() {
    const first = rows[0][0];
    workerCollider.off = true;
    moveGuide(workerHome.x, WALK_Y, DOCK_EDGE + 0.27);
    moveGuide(workerHome.x, FLOAT_Y, first.z + 0.52, 0.4);
  }
  function bookTrip() {
    passageBooked = true;
    moveToFirstBoat();
    ctx.toast('Rafael: “This way! Follow me across five boats to Carmen.”', 4300);
  }

  function advanceGuide(next) {
    if (!passageBooked || next?.row !== 0 || next.i <= guideProgress) return;
    guideProgress = next.i;
    const following = rows[0][next.i + 1];
    if (following) {
      const x = next.x + HOP_X[next.i + 1] + 0.42;
      moveGuide(x, FLOAT_Y, next.z - 0.58);
      moveGuide(x, FLOAT_Y, following.z + 0.58, 0.44);
    } else {
      moveGuide(next.x + 2.52, FLOAT_Y, next.z + 0.55);
    }
  }
  function marker({ x, y, z, facing, title, from, text, action }) {
    const sign = label(group, title, 'Cross the gap', 0.96, 0.36, x, y + 1.1, z, facing);
    const handle = pole(group, post, x, y + 0.47, z, 0.034, 0.94);
    sign.userData.interact = handle.userData.interact = {
      label: (hit) => deck === from && hit.distance < 2 ? text : null,
      act() { if (deck === from) action(); },
    };
  }
  function hop(next, x, z, yaw) {
    const previous = deck;
    deck = next;
    ctx.hop({ x, z, yaw, arc: 0.48 });
    if (next && (!previous || next.i > previous.i)) advanceGuide(next);
  }
  for (const row of rows) {
    let previous = null;
    for (const next of row) {
      const from = previous;
      const x = next.x + HOP_X[next.i];
      const nearZ = from ? from.z - 0.91 : DOCK_EDGE + 0.16;
      marker({
        x, y: from ? FLOAT_Y : WALK_Y, z: nearZ, facing: 0, title: 'HOP',
        from, text: `Hop onto ${next.name}`, action: () => hop(next, x, next.z + 0.64, 0),
      });
      marker({
        x, y: FLOAT_Y, z: next.z + 0.93, facing: Math.PI, title: 'BACK',
        from: next, text: from ? `Hop back to ${from.name}` : 'Hop back to the dock',
        action: () => hop(from, x, from ? from.z - 0.61 : DOCK_EDGE + 0.55, Math.PI),
      });
      previous = next;
    }
  }
  const lastBoat = rows[0].at(-1);
  const boarding = label(group, 'CARMEN', 'Canal trip', 1.1, 0.41, lastBoat.x + 2.96, FLOAT_Y + 1.25, lastBoat.z, -Math.PI / 2);
  boarding.userData.interact = {
    label: (hit) => deck === lastBoat && hit.distance < 2.2 ? (passageBooked ? 'Board Carmen for your canal trip' : 'Sit aboard Carmen') : null,
    act() {
      if (passageBooked) startTrip();
      else {
        ctx.complete('xoBoat');
        ctx.sit({ eye: seatOnBoat.clone().add(berth), yaw: 0, pitch: 0.04, calm: true });
      }
    },
  };

  const berth = tripBoat.position.clone();
  const seatOnBoat = new THREE.Vector3(0, 1.85, 2.32);
  const tripDuration = 28;
  function startTrip() {
    const eye = seatOnBoat.clone().add(berth);
    trip = { eye, elapsed: 0 };
    passageBooked = false;
    guideMoves = [];
    worker.visible = false;
    ctx.sit({ eye, yaw: 0, pitch: 0.04, calm: true, boatTrip: true });
    ctx.toast('¡Vámonos! Carmen is leaving the dock.');
  }
  function endTrip() {
    if (!trip) return;
    trip = null;
    tripBoat.position.copy(berth);
    tripBoat.rotation.set(0, 0, 0);
    worker.visible = true;
    resetGuide();
    const player = ctx.player();
    if (player.seat?.boatTrip) player.stand();
  }

  const limit = (pos, radius) => {
    if (deck) {
      pos.x = THREE.MathUtils.clamp(pos.x, deck.x - 3.24, deck.x + 3.24);
      pos.z = THREE.MathUtils.clamp(pos.z, deck.z - 1.16 + radius, deck.z + 1.16 - radius);
      return;
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -LAND_LIMIT + radius, LAND_LIMIT - radius);
    pos.z = Math.min(pos.z, 10.6 - radius);
    // Keep the player on the promenade and the one pier that extends into the canal.
    if (pos.z < DOCK_EDGE + radius && Math.abs(pos.x) <= PIER_HALF - radius + 0.06) {
      pos.x = THREE.MathUtils.clamp(pos.x, -PIER_HALF + radius, PIER_HALF - radius);
      pos.z = Math.max(pos.z, PIER_END + radius);
    } else {
      pos.z = Math.max(pos.z, DOCK_EDGE + radius);
    }
  };
  let time = 0;
  function update(dt, playing) {
    time += dt;
    waterMap.offset.set(time * 0.028, time * 0.007);
    if (playing && guideMoves.length) {
      const move = guideMoves[0];
      move.elapsed += dt;
      const u = Math.min(1, move.elapsed / move.duration);
      worker.position.lerpVectors(move.from, move.to, u);
      worker.position.y += Math.sin(u * Math.PI) * move.arc;
      worker.rotation.y = Math.atan2(move.to.x - move.from.x, move.to.z - move.from.z);
      if (u === 1) guideMoves.shift();
    }
    const p = ctx.player().pos;
    if (p.z < -2.5 && Math.abs(p.x) < PIER_HALF) ctx.complete('xoDock');
    if (trip && playing) {
      trip.elapsed = Math.min(tripDuration, trip.elapsed + dt);
      const u = trip.elapsed / tripDuration;
      const distance = 0.5 - 0.5 * Math.cos(u * 2 * Math.PI);
      tripBoat.position.set(berth.x + 0.48 * distance, berth.y + Math.sin(u * 35) * 0.024 * distance, berth.z - 11.6 * distance);
      tripBoat.rotation.z = Math.sin(u * 26) * 0.014 * distance;
      tripBoat.updateMatrixWorld(true);
      trip.eye.copy(seatOnBoat).applyMatrix4(tripBoat.matrixWorld);
      if (u === 1) {
        endTrip();
        ctx.complete('xoBoat');
        ctx.toast('¡Gracias por viajar! Follow the back signs across the boats to the dock.');
      }
    }
  }
  function leaveDock() {
    const wasOnBoat = deck !== null;
    endTrip();
    deck = null;
    resetGuide();
    if (passageBooked) moveToFirstBoat();
    return wasOnBoat;
  }
  return { group, colliders, floorAt: () => deck ? FLOAT_Y : WALK_Y, limit, update, bookTrip, leaveDock };
}
