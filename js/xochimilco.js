// The Xochimilco dock, with painted trajineras and canalside market stalls.
import * as THREE from 'three';
import * as T from './textures.js';
import { buildCanalBirds } from './xochimilco-birds.js';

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
const GUIDE_OFFSET = 2.25;
const CANAL_END = -254;
const TRIP_DISTANCE = 200;
const TRIP_SECONDS = 95;
const CARMEN_BEAM = 1.56;
const CARMEN_EYE = 1.36;
const MARKET_Z = ROW_START - (ROW_SIZE - 1) * ROW_SPACING - TRIP_DISTANCE;
const FLOATING_NAMES = ['ISABEL', 'TERESA', 'VIOLETA', 'LUCÍA', 'JACINTA', 'INES', 'VALENTINA', 'ALMA', 'OLIVIA', 'PERLA', 'NATALIA', 'VERÓNICA', 'LOLA', 'CLARA'];
const CANAL_SERVICES = [
  { name: 'LOS ALEGRES', kind: 'music', z: -40, side: 1, price: 20, tune: 0 },
  { name: 'SOMBREROS', kind: 'hat', z: -66, side: -1, price: 10, item: 'Palm hat' },
  { name: 'LOS VIAJEROS', kind: 'music', z: -93, side: -1, price: 20, tune: 1 },
  { name: 'ELOTES', kind: 'corn', z: -121, side: 1, price: 5, item: 'an elote' },
  { name: 'SOMBREROS DEL CANAL', kind: 'hat', z: -148, side: 1, price: 10, item: 'Woven sun hat' },
  { name: 'LAS FLORES', kind: 'music', z: -177, side: -1, price: 20, tune: 2 },
];

function canalCenter(z) {
  const d = Math.max(0, -z - 19);
  return (1 - Math.exp(-d / 20)) * (5.2 * Math.sin(d * 0.039) + 2.7 * Math.sin(d * 0.069));
}

const canalHalfWidth = (z) => 11.6 + 8.4 * (1 - THREE.MathUtils.smoothstep(-z, 16, 36));
const MARKET_EDGE = canalCenter(MARKET_Z) + canalHalfWidth(MARKET_Z) - 4.7;
const MARKET_BOARDWALK = MARKET_EDGE + 5.6;
const MARKET_SPAWN = { x: MARKET_EDGE + 1.35, z: MARKET_Z, yaw: -Math.PI / 2 };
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
  const riverside = [];
  const passengerBoats = [];
  let trip = null;
  let activeService = null;
  let performance = null;
  let aboard = null;
  let deck = null;
  let atMarket = false;
  let passageBooked = false;
  let guideMoves = [];
  let guideProgress = -1;
  const rand = T.rng(1174);
  const material = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, ...extra });
  const board = material(0xaf784b, { map: T.woodFloor() });
  const post = material(0x64432c);
  const stone = material(0xdac1a0, { map: T.paving() });
  const soil = material(0x809651, { side: THREE.DoubleSide });
  const bankSide = material(0x8a6948, { side: THREE.DoubleSide });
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
  function tree(x, z, size, parent = group) {
    pole(parent, post, x, 1.5 * size, z, 0.15 * size, 3 * size);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5;
      const crown = mesh(parent, foliage, leaves[i % leaves.length], x + Math.cos(a) * size, (3.0 + rand()) * size, z + Math.sin(a) * size);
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
  for (let i = 0; i < 12; i++) tree(-27 + i * 5, 11 + rand() * 4, 0.8 + rand() * 0.65);

  function bankStrip(side, nearOffset, farOffset, nearY, farY, mat) {
    const positions = [];
    const indices = [];
    for (let z = 0; z >= CANAL_END; z -= 2) {
      const i = positions.length / 3;
      const edge = canalCenter(z) + side * canalHalfWidth(z);
      positions.push(edge + side * nearOffset, nearY, z, edge + side * farOffset, farY, z);
      if (i) indices.push(i - 2, i - 1, i, i - 1, i + 1, i);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    mesh(group, geo, mat, 0, 0, 0);
  }
  for (const side of [-1, 1]) {
    bankStrip(side, -0.55, 0.72, WATER_Y - 0.12, 0.22, bankSide);
    bankStrip(side, 0.72, 45, 0.22, 0.22, soil);
  }
  const farBank = new THREE.Group();
  group.add(farBank);
  riverside.push({ stretch: farBank, z: CANAL_END });
  box(farBank, soil, 0, -0.12, CANAL_END - 5, 116, 0.68, 10);
  for (let i = -6; i <= 6; i++) tree(i * 3.4, CANAL_END - 2 - rand() * 4, 1 + rand() * 0.7, farBank);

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
  waterMap.repeat.set(13, 28);
  const water = mesh(group, new THREE.PlaneGeometry(116, -CANAL_END),
    material(0x92b4aa, { map: waterMap, roughness: 0.34, metalness: 0.16 }), 0, WATER_Y, CANAL_END / 2);
  water.rotation.x = -Math.PI / 2;
  const promenadeDepth = PROMENADE_EDGE - DOCK_EDGE;
  box(group, post, 0, WALK_Y - 0.19, DOCK_EDGE + promenadeDepth / 2, 40, 0.14, promenadeDepth);
  for (let x = -19.8; x < 20; x += 0.4) {
    box(group, board, x, WALK_Y - 0.09, DOCK_EDGE + promenadeDepth / 2, 0.388, 0.18, promenadeDepth);
  }
  for (let z = DOCK_EDGE - 0.2; z > PIER_END; z -= 0.39) box(group, board, 0, WALK_Y - 0.09, z, 2 * PIER_HALF, 0.18, 0.38);
  for (let x = -18; x <= 18; x += 3) pole(group, post, x, 0.27, DOCK_EDGE + 0.08, 0.095, 1.18);
  for (const x of [-0.99, 0.99]) for (const z of [-2.2, -3.88]) pole(group, post, x, 0.29, z, 0.095, 1.14);

  function boat(index, x, z, yaw, { crossing = false, dining = false, name = FLEET[index][0] } = {}) {
    const [, paint, gold, trim] = FLEET[index];
    const boat = new THREE.Group();
    boat.name = `Trajinera · ${name}`;
    boat.position.set(x, -0.09, z);
    boat.rotation.y = yaw;
    group.add(boat);
    const deckwork = new THREE.Group();
    deckwork.scale.x = dining ? CARMEN_BEAM : 1;
    boat.add(deckwork);
    const hull = material(paint);
    const yellow = material(gold);
    const detail = material(trim);
    const shape = new THREE.Shape();
    shape.moveTo(-0.7, -4.22);
    for (const [px, pz] of [[0.7,-4.22],[1.23,-3.25],[1.23,3.25],[0.7,4.22],[-0.7,4.22],[-1.23,3.25],[-1.23,-3.25]]) shape.lineTo(px, pz);
    shape.closePath();
    const flatHull = new THREE.ExtrudeGeometry(shape, { depth: 0.43, bevelEnabled: false }).rotateX(-Math.PI / 2);
    mesh(deckwork, flatHull, hull, 0, -0.27, 0);
    mesh(deckwork, new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), yellow, 0, 0.17, 0);
    for (const side of [-1, 1]) {
      box(deckwork, yellow, side * 1.2, 0.26, 0, 0.08, 0.18, 6.56);
      box(deckwork, detail, side * 1.24, 0.04, 0, 0.025, 0.074, 6.48);
      for (const dz of [-2.95, -0.1, 2.75]) {
        box(deckwork, yellow, side * (dining ? 1.19 : 1.02), 1.27, dz, 0.085, 2.18, 0.085);
      }
      for (let i = 0; i < 5; i++) {
        const panel = box(deckwork, i % 2 ? yellow : detail, side * (0.12 + i * 0.225), 2.38 - i * 0.035, -0.1, 0.247, 0.07, 5.83);
        panel.rotation.z = -side * 0.15;
      }
      box(deckwork, detail, side * 1.12, 2.17, -0.1, 0.055, 0.18, 5.85);
      box(deckwork, yellow, side * 1.145, 2.115, -0.1, 0.025, 0.045, 5.87);
    }
    if (crossing) {
      // Low benches at the ends leave a clear path between the two hop points.
      for (const dz of [-3.54, 3.54]) {
        box(boat, hull, 0, 0.54, dz, 1.55, 0.1, 0.33);
        box(boat, yellow, 0, 0.34, dz, 1.32, 0.28, 0.15);
      }
    } else if (dining) {
      for (let i = 0; i < 5; i++) {
        const table = new THREE.Group();
        table.name = 'Carmen table';
        table.position.z = (i - 2) * 1.1;
        boat.add(table);
        box(table, board, 0, 0.89, 0, 0.71, 0.09, 1.05);
        box(table, yellow, 0, 0.944, 0, 0.26, 0.018, 0.96);
        for (const z of [-0.36, 0.36]) box(table, post, 0, 0.53, z, 0.12, 0.66, 0.12);
      }
      for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
        const chair = new THREE.Group();
        chair.name = side < 0 ? 'Carmen left chair' : 'Carmen right chair';
        chair.position.set(side * 0.77, 0, (i - 4.5) * 0.55);
        boat.add(chair);
        box(chair, yellow, 0, 0.54, 0, 0.37, 0.08, 0.37);
        box(chair, detail, side * 0.167, 0.82, 0, 0.055, 0.42, 0.37);
        for (const x of [-0.14, 0.14]) for (const z of [-0.14, 0.14]) {
          box(chair, post, x, 0.34, z, 0.046, 0.34, 0.046);
        }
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
      const sign = mesh(deckwork, new THREE.PlaneGeometry(2.55, 1.22), signMat, 0, 2.39, side * 2.94);
      if (side < 0) sign.rotation.y = Math.PI;
      box(deckwork, hull, 0, 1.94, side * 2.91, 2.1, 0.16, 0.08);
    }
    return boat;
  }

  const boatOrder = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10];
  const rows = ROW_X.map((x, row) => Array.from({ length: ROW_SIZE }, (_, i) => {
    const z = ROW_START - i * ROW_SPACING;
    const index = boatOrder[row * ROW_SIZE + i];
    boat(index, x, z, Math.PI / 2, { crossing: true });
    return { x, z, row, i, name: FLEET[index][0] };
  }));
  const tripBoat = boat(4, -3.27, rows[0][ROW_SIZE - 1].z, 0, { dining: true });

  const plaster = [0xe8ca99, 0xe78b69, 0xe9d9b7, 0xaac4a7, 0xd5a1a6, 0xd8b35c].map((c) => material(c));
  const roofTile = material(0xa34e36);
  const glass = material(0x3f7280, { roughness: 0.46 });
  const framePaint = material(0xeee1c3);
  function house(parent, x, z, side, index) {
    const building = new THREE.Group();
    building.name = 'Canalside house';
    building.position.set(x, 0.22, z);
    building.rotation.y = -side * Math.PI / 2;
    parent.add(building);
    const width = 4.2 + rand() * 2;
    const depth = 3.5 + rand() * 1.8;
    const height = 2.6 + rand() * 0.88;
    const front = depth / 2;
    box(building, plaster[index % plaster.length], 0, height / 2, 0, width, height, depth);
    box(building, framePaint, 0, 0.085, front + 0.38, 1.15, 0.17, 0.75);
    box(building, post, 0, 0.96, front + 0.012, 0.86, 1.92, 0.05);
    for (const side of [-1, 1]) {
      const wx = side * width * 0.29;
      box(building, framePaint, wx, 1.57, front + 0.018, 0.92, 0.98, 0.07);
      box(building, glass, wx, 1.57, front + 0.062, 0.73, 0.79, 0.03);
      box(building, framePaint, wx, 1.57, front + 0.088, 0.055, 0.79, 0.035);
    }
    if (index % 3 === 0) {
      for (const side of [-1, 1]) {
        const roof = box(building, roofTile, 0, height + 0.34, side * depth * 0.25, width + 0.44, 0.14, depth * 0.56);
        roof.rotation.x = side * 0.28;
      }
    } else {
      box(building, framePaint, 0, height + 0.045, 0, width + 0.25, 0.14, depth + 0.25);
      box(building, roofTile, 0, height + 0.21, front, width + 0.13, 0.21, 0.16);
    }
  }
  function fence(parent, x, z, index) {
    const mat = index % 3 === 0 ? framePaint : post;
    for (const height of [0.66, 1.03]) box(parent, mat, x, height, z, 0.1, 0.09, 7.3);
    for (let i = -3; i <= 3; i++) box(parent, mat, x, 0.73, z + i * 1.2, 0.13, 1.02, 0.14);
  }
  for (let i = 0; i < 11; i++) {
    const z = -29 - i * 17;
    const stretch = new THREE.Group();
    stretch.name = 'Riverside neighborhood';
    group.add(stretch);
    riverside.push({ stretch, z });
    for (const side of [-1, 1]) {
      const bank = canalCenter(z) + side * canalHalfWidth(z);
      house(stretch, bank + side * (4.5 + rand() * 1.75), z + (side > 0 ? 3.8 : 0), side, i + side + 2);
      fence(stretch, bank + side * 1.65, z, i + side);
      const nextZ = z - 7.5;
      tree(canalCenter(nextZ) + side * (canalHalfWidth(nextZ) + 2.25), nextZ, 1.15 + rand() * 0.68, stretch);
      tree(bank + side * (10 + rand() * 4), z + 5.2, 1.1 + rand() * 0.65, stretch);
      if (i % 2 === 0) {
        const sideBank = bank + side * 0.65;
        box(stretch, board, sideBank - side * 0.7, 0.13, z + 5.5, 2.1, 0.16, 1.8);
        for (const dz of [-0.8, 0.8]) pole(stretch, post, sideBank - side * 1.53, 0.21, z + 5.5 + dz, 0.08, 0.89);
      }
    }
  }

  const personGeo = new THREE.SphereGeometry(1, 10, 8);
  const passengerShirts = [0xb94e38, 0xe9bf5e, 0x2a799e, 0xe5dfcb, 0x74438b].map((c) => material(c));
  const passengerSkin = [0xb87e57, 0xe1a47d, 0x83563f].map((c) => material(c));
  const denim = material(0x364761);
  const passengerHair = material(0x3a2824);
  function passenger(parent, x, z, facing, index) {
    const figure = new THREE.Group();
    figure.name = 'Boat passenger';
    figure.position.set(x, 0.66, z);
    figure.rotation.y = facing;
    parent.add(figure);
    const outfit = passengerShirts[index % passengerShirts.length];
    const skinTone = passengerSkin[index % passengerSkin.length];
    const shirt = pole(figure, outfit, 0, 0.22, 0, 0.15, 0.42);
    shirt.scale.z *= 0.75;
    mesh(figure, personGeo, skinTone, 0, 0.52, 0.015).scale.set(0.12, 0.14, 0.12);
    mesh(figure, personGeo, passengerHair, 0, 0.58, -0.025).scale.set(0.124, 0.095, 0.116);
    for (const side of [-1, 1]) {
      box(figure, denim, side * 0.067, 0.015, 0.1, 0.11, 0.12, 0.27);
      box(figure, denim, side * 0.067, -0.13, 0.22, 0.095, 0.29, 0.1);
      pole(figure, outfit, side * 0.16, 0.2, 0.052, 0.043, 0.25).rotation.x = -0.36;
    }
    if (index % 4 === 0) pole(figure, roofTile, 0, 0.645, 0, 0.19, 0.032);
    return figure;
  }
  for (const [i, name] of FLOATING_NAMES.entries()) {
    const side = i % 2 ? 1 : -1;
    const z = -29 - Math.floor(i / 2) * 24 - (side > 0 ? 6.5 : 0);
    const facing = side > 0 ? Math.PI : 0;
    const lane = side * (7.4 + rand() * 0.7);
    const hull = boat(i % FLEET.length, canalCenter(z) + lane, z, facing, { name });
    passenger(hull, -0.42, 0, 0, i);
    passenger(hull, 0.42, 0, 0, i + 1);
    passenger(hull, 0.37, -2.32, 0, i + 2);
    if (i % 2 === 0) passenger(hull, -0.45, 2.32, Math.PI, i + 3);
    passengerBoats.push({ hull, z, facing, lane });
  }
  const goldBrass = material(0xe8bc57, { metalness: 0.38 });
  const honeyStraw = material(0xf0cf86);
  const redRibbon = material(0xb74846);
  const maize = material(0xffd248);
  const huskGreen = material(0x759552);
  function musician(hull, x, z, index) {
    const figure = passenger(hull, x, z, 0, index + 1);
    figure.name = 'Canal musician';
    pole(figure, post, 0, -0.27, 0, 0.096, 0.41);
    pole(figure, board, 0, -0.035, 0, 0.19, 0.06);
    const instrument = new THREE.Group();
    instrument.position.set(0, 0.26, 0.14);
    figure.add(instrument);
    if (index === 2) {
      pole(instrument, goldBrass, 0.06, 0.076, 0.19, 0.024, 0.31).rotation.x = Math.PI / 2;
      pole(instrument, goldBrass, 0.06, 0.076, 0.35, 0.076, 0.07).rotation.x = Math.PI / 2;
    } else {
      mesh(instrument, personGeo, honeyStraw, -0.073, 0, 0).scale.set(0.133, 0.154, 0.065);
      mesh(instrument, personGeo, post, -0.052, 0.034, 0.061).scale.set(0.045, 0.045, 0.004);
      box(instrument, post, 0.095, 0.10, 0.026, 0.057, 0.29, 0.042).rotation.z = -0.84;
    }
    return { figure, instrument, home: figure.position.clone() };
  }
  const services = CANAL_SERVICES.map((spec, index) => {
    const { name, kind, side, z } = spec;
    const hull = boat(index + 2, canalCenter(z) + side * 5.4, z, 0, { name, crossing: true });
    let musicians = [];
    if (kind === 'music') {
      musicians = [[-0.58, -1.5], [0, 0], [0.58, 1.5]].map(([x, z], i) => musician(hull, x, z, i));
    } else {
      passenger(hull, 0, -1.38, 0, index + 2);
      box(hull, board, 0, 0.84, 0.65, 1.65, 0.09, 1.5);
      box(hull, post, 0, 0.51, 0.65, 1.30, 0.62, 0.12);
      for (const z of [0.26, 1.01]) for (const x of [-0.52, 0, 0.52]) {
        if (kind === 'hat') {
          pole(hull, honeyStraw, x, 0.91, z, 0.22, 0.038);
          pole(hull, honeyStraw, x, 0.985, z, 0.12, 0.14);
          pole(hull, redRibbon, x, 0.935, z, 0.126, 0.031);
        } else {
          pole(hull, maize, x, 0.955, z, 0.066, 0.33).rotation.x = Math.PI / 2;
          pole(hull, huskGreen, x, 0.955, z + 0.12, 0.072, 0.13).rotation.x = Math.PI / 2;
        }
      }
    }
    return { ...spec, hull, musicians, sold: false };
  });
  const birds = buildCanalBirds(group, (side, z) => canalCenter(z) + side * canalHalfWidth(z), WATER_Y);

  const shops = [
    { x: -11, title: 'ANTOJITOS', sub: 'Snacks and drinks', color: 0xc44b2d, message: 'Warm elotes and colorful aguas frescas are on the counter.' },
    { x: -5.5, title: 'FLORES', sub: 'Canalside flower stall', color: 0xce4280, message: 'The flower stall has bunches of marigolds, dahlias, and pink blossoms.' },
    { x: 8, title: 'ARTESANÍAS', sub: 'Handmade souvenirs', color: 0x237e70, message: 'This stall displays painted pottery and little handmade keepsakes.' },
  ];
  const tortilla = material(0xe2b76a);
  const filling = material(0x9b582b);
  const husk = material(0x8b9e56);
  const corn = material(0xffd457);
  const foodPalette = [0xeea921, 0x4da39b, 0xdc4661, 0xe9ca83].map((color) => material(color));
  function displayFood(shop, title, x, z, i) {
    if (title === 'TACOS') {
      mesh(shop, personGeo, tortilla, x, 1.07, z).scale.set(0.18, 0.095, 0.09);
      mesh(shop, personGeo, filling, x, 1.135, z).scale.set(0.15, 0.044, 0.055);
      box(shop, husk, x, 1.17, z, 0.23, 0.028, 0.047);
    } else if (title === 'TAMALES' || title === 'ELOTES') {
      const wrap = title === 'TAMALES';
      const roll = pole(shop, wrap ? husk : corn, x, 1.09, z, 0.074, 0.32);
      roll.rotation.x = Math.PI / 2;
      const band = pole(shop, wrap ? framePaint : husk, x, 1.09, z + (wrap ? 0 : 0.12), 0.077, wrap ? 0.024 : 0.082);
      band.rotation.x = Math.PI / 2;
    } else {
      pole(shop, foodPalette[i % 4], x, 1.16, z, 0.102, 0.27);
      pole(shop, framePaint, x, 1.303, z, 0.108, 0.02);
      pole(shop, filling, x + 0.035, 1.36, z, 0.013, 0.14);
    }
  }
  function addShop({ x, z = 5.9, title, sub, color, message, price, itemName }, parent = group) {
    const shop = new THREE.Group();
    shop.name = title;
    shop.position.set(x, WALK_Y, z);
    parent.add(shop);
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
      const displayX = -1.38 + i * 0.45;
      const displayZ = -0.9 + (i % 2) * 0.17;
      if (price) {
        displayFood(shop, title, displayX, displayZ, i);
        continue;
      }
      const item = foodPalette[i % 4];
      const w = 0.11 + rand() * 0.05;
      pole(shop, item, displayX, 1.12, displayZ, w, 0.24);
      if (title === 'FLORES') {
        const bloom = mesh(shop, foliage, item, displayX, 1.43, displayZ);
        bloom.scale.set(0.18, 0.22, 0.18);
      }
    }
    shop.userData.interact = {
      label: (hit) => {
        if (hit.distance >= 3.8) return null;
        return price ? `Buy ${itemName} · $${price} pesos` : `Browse ${sub.toLowerCase()}`;
      },
      act() {
        if (price && !ctx.buy(price)) {
          ctx.toast(`You need $${price} pesos for ${itemName}.`);
          return;
        }
        ctx.complete('xoShops');
        ctx.toast(message);
      },
    };
    colliders.push({ x0: x - 1.88, x1: x + 1.88, z0: z - 1.1, z1: z + 1.17 });
  }
  for (const shop of shops) addShop(shop);
  label(group, 'XOCHIMILCO', 'Embarcadero · Boat dock', 3.05, 0.86, 5.3, 1.78, 1.3, 0);
  for (const x of [3.9, 6.7]) pole(group, post, x, 1.02, 1.3, 0.055, 1.96);
  colliders.push({ x0: 3.83, x1: 6.77, z0: 1.19, z1: 1.4 });

  const market = new THREE.Group();
  market.name = 'Downstream food dock';
  group.add(market);
  riverside.push({ stretch: market, z: MARKET_Z });
  box(market, board, MARKET_EDGE + 2.8, WALK_Y - 0.13, MARKET_Z, 5.6, 0.26, 2.8);
  box(market, board, MARKET_EDGE + 14.8, WALK_Y - 0.16, MARKET_Z, 18.4, 0.32, 16);
  for (const z of [MARKET_Z - 1.26, MARKET_Z + 1.26]) {
    for (const dx of [0.18, 2.56, 5.36]) pole(market, post, MARKET_EDGE + dx, WALK_Y + 0.16, z, 0.085, 1.16);
  }
  const food = [
    { title: 'TACOS', itemName: 'tacos', price: 10, color: 0xc04c35, message: 'Fresh tacos with salsa. ¡Buen provecho!' },
    { title: 'TAMALES', itemName: 'a tamal', price: 10, color: 0xbc873b, message: 'You unwrap a warm tamal.' },
    { title: 'ELOTES', itemName: 'an elote', price: 5, color: 0x617c47, message: 'Corn with lime, chile, and a dusting of cheese.' },
    { title: 'AGUAS FRESCAS', itemName: 'an agua fresca', price: 5, color: 0x25898b, message: 'You sip a cold agua fresca by the canal.' },
  ];
  for (const [i, stall] of food.entries()) {
    addShop({ ...stall, x: MARKET_EDGE + 8 + 4.65 * i, z: MARKET_Z + 4.65, sub: `$${stall.price} pesos` }, market);
  }
  label(market, 'MERCADO DEL CANAL', 'Food market', 3.5, 0.78, MARKET_EDGE + 8.1, WALK_Y + 2.02, MARKET_Z - 4.3, 0);
  const returnSign = label(market, 'REGRESO', 'Return to the first dock', 1.8, 0.53,
    MARKET_EDGE + 1, WALK_Y + 1.45, MARKET_Z - 0.93, Math.PI / 2);
  pole(market, post, MARKET_EDGE + 1, WALK_Y + 0.62, MARKET_Z - 0.93, 0.05, 1.23);
  returnSign.userData.interact = {
    label: (hit) => atMarket && hit.distance < 3 ? 'Return to the first dock' : null,
    act() {
      ctx.dockTransfer('Back at the embarcadero', () => {
        atMarket = false;
        resetBoat();
        ctx.place(XOCHIMILCO_SPAWN);
      });
    },
  };
  const marketCoins = [7.4, 9.1, 11.05, 13.1, 15.4, 17.3, 19.5, 21.5].map((dx) =>
    [MARKET_EDGE + dx, MARKET_Z + (dx % 2 < 1 ? -1.4 : 0.8)]);

  const workerHome = new THREE.Vector3(ROW_X[0] + GUIDE_OFFSET + 0.58, WALK_Y, 0.55);
  const trousers = material(0x354555);
  const skin = material(0xb88056);
  const straw = material(0xd3a653);
  const shoe = material(0x433124);
  const faceGeo = new THREE.SphereGeometry(1, 12, 8);
  function dockWorker(name, position, yaw, shirtColor) {
    const person = new THREE.Group();
    const shirt = material(shirtColor);
    person.name = name;
    person.position.copy(position);
    person.rotation.y = yaw;
    group.add(person);
    mesh(person, faceGeo, skin, 0, 1.58, 0).scale.set(0.155, 0.18, 0.14);
    pole(person, straw, 0, 1.73, 0, 0.255, 0.047);
    pole(person, straw, 0, 1.8, 0, 0.16, 0.14);
    pole(person, shoe, 0, 1.754, 0, 0.164, 0.025);
    pole(person, shirt, 0, 1.105, 0, 0.18, 0.53).scale.z *= 0.73;
    box(person, straw, 0.075, 1.215, 0.138, 0.09, 0.06, 0.015);
    for (const side of [-1, 1]) {
      pole(person, trousers, side * 0.096, 0.45, 0, 0.076, 0.8);
      pole(person, shirt, side * 0.23, 1.08, 0, 0.059, 0.43).rotation.z = side * 0.15;
      mesh(person, faceGeo, skin, side * 0.263, 0.84, 0).scale.setScalar(0.052);
      box(person, shoe, side * 0.096, 0.058, 0.041, 0.15, 0.1, 0.26);
      mesh(person, faceGeo, shoe, side * 0.052, 1.615, 0.126).scale.setScalar(0.014);
    }
    return person;
  }
  const worker = dockWorker('Rafael · Dock worker', workerHome, -0.35, 0x277966);
  worker.userData.interact = {
    label: (hit) => hit.distance < 3.6 ? (passageBooked ? 'Ask Rafael where to go' : 'Ask Rafael for a boat trip') : null,
    act() {
      if (passageBooked) ctx.toast('“Follow me across all five boats. Walk to the edge and you’ll hop across.”');
      else ctx.askForTrip();
    },
  };
  const workerCollider = { x: workerHome.x, z: workerHome.z, r: 0.29, off: false };
  colliders.push(workerCollider);

  const restroomPrice = 5;
  const restroomX = 14.3;
  const restroomFront = 4.6;
  const restroom = new THREE.Group();
  restroom.name = 'Dock restroom';
  restroom.position.set(restroomX, WALK_Y, restroomFront);
  group.add(restroom);
  const stucco = material(0xe4c989);
  const tile = material(0x318078);
  const white = material(0xfff9e9);
  const metal = material(0x8d9b95, { metalness: 0.45 });
  const addWall = (x, z, w, d) => {
    box(restroom, stucco, x, 1.26, z, w, 2.52, d);
    box(restroom, tile, x, 0.41, z, w + 0.025, 0.82, d + 0.025);
    const wx = restroomX + x;
    const wz = restroomFront + z;
    colliders.push({ x0: wx - w / 2, x1: wx + w / 2, z0: wz - d / 2, z1: wz + d / 2 });
  };
  addWall(-2.12, 1.7, 0.18, 3.4);
  addWall(2.12, 1.7, 0.18, 3.4);
  addWall(0, 3.35, 4.24, 0.18);
  addWall(-1.12, 0, 2.0, 0.18);
  addWall(1.72, 0, 0.8, 0.18);
  box(restroom, stucco, 0.6, 2.31, 0, 1.44, 0.42, 0.18);
  box(restroom, tile, 0, 2.58, 1.68, 4.55, 0.18, 3.72);
  box(restroom, white, 0, 0.013, 1.67, 4.08, 0.026, 3.29);
  label(restroom, 'BAÑOS', 'Restroom · $5 pesos', 2.14, 0.58, -0.84, 2.03, -0.107, Math.PI);
  const door = new THREE.Group();
  door.position.set(1.32, 0, 0);
  restroom.add(door);
  box(door, tile, -0.72, 1.04, 0, 1.42, 2.08, 0.08);
  box(door, metal, -1.23, 1.04, -0.064, 0.16, 0.045, 0.075);
  const threshold = { x0: restroomX - 0.12, x1: restroomX + 1.32, z0: restroomFront - 0.07, z1: restroomFront + 0.07 };
  colliders.push(threshold);
  let admission = 'closed';
  door.userData.interact = {
    label: (hit) => admission === 'closed' && hit.distance < 2.5 ? 'Restroom locked · pay the attendant' : null,
    act() { ctx.toast('Ask the attendant at the restroom entrance. Admission is $5 pesos.'); },
  };
  // A toilet against the back wall and a sink under the mirror.
  box(restroom, white, -1.24, 0.66, 3.03, 0.48, 0.62, 0.27);
  pole(restroom, white, -1.24, 0.21, 2.68, 0.19, 0.36);
  const bowl = pole(restroom, white, -1.24, 0.38, 2.65, 0.26, 0.17);
  bowl.scale.z *= 1.24;
  pole(restroom, material(0xabc9c7), -1.24, 0.47, 2.65, 0.165, 0.016).scale.z *= 1.3;
  box(restroom, white, 1.15, 0.76, 2.98, 0.8, 0.18, 0.51);
  pole(restroom, white, 1.15, 0.37, 3.02, 0.12, 0.73);
  pole(restroom, metal, 1.15, 0.94, 3.12, 0.027, 0.18);
  box(restroom, material(0xa3c6cf, { metalness: 0.45 }), 1.15, 1.47, 3.237, 0.65, 0.7, 0.056);
  colliders.push(
    { x0: restroomX - 1.56, x1: restroomX - 0.92, z0: restroomFront + 2.3, z1: restroomFront + 3.19 },
    { x0: restroomX + 0.75, x1: restroomX + 1.55, z0: restroomFront + 2.72, z1: restroomFront + 3.23 },
  );
  const attendant = dockWorker('Lucía · Restroom attendant',
    new THREE.Vector3(restroomX - 0.95, WALK_Y, restroomFront - 0.73), Math.PI, 0xb45665);
  box(attendant, white, 0.268, 0.82, 0.057, 0.125, 0.115, 0.023).rotation.z = 0.23;
  colliders.push({ x: attendant.position.x, z: attendant.position.z, r: 0.27 });
  attendant.userData.interact = {
    label: (hit) => hit.distance < 2.8 ? (admission === 'closed' ? 'Pay Lucía $5 pesos' : 'Talk to Lucía') : null,
    act() {
      if (admission !== 'closed') {
        ctx.toast('“You’re all set. The restroom is open.”');
        return;
      }
      if (!ctx.buy(restroomPrice)) {
        ctx.toast('“The restroom is $5 pesos. Look for a coin around the dock.”');
        return;
      }
      admission = 'admitted';
      ctx.giveToiletPaper();
      ctx.toast('Lucía hands you a piece of toilet paper and opens the restroom.');
    },
  };
  function updateRestroom(pos, dt) {
    if (admission === 'admitted' && Math.abs(pos.x - restroomX) < 2.06 &&
      pos.z > restroomFront + 0.32 && pos.z < restroomFront + 3.35) {
      admission = 'inside';
    } else if (admission === 'inside' && pos.z < restroomFront - 0.34) {
      admission = 'closed';
    }
    const target = admission === 'closed' ? 0 : Math.PI / 2;
    door.rotation.y = THREE.MathUtils.lerp(door.rotation.y, target, 1 - Math.exp(-dt * 10));
    threshold.off = admission !== 'closed' && door.rotation.y > 1.2;
  }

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
      const x = next.x + GUIDE_OFFSET + 0.42;
      moveGuide(x, FLOAT_Y, next.z - 0.58);
      moveGuide(x, FLOAT_Y, following.z + 0.58, 0.44);
    } else {
      moveGuide(next.x + 2.52, FLOAT_Y, next.z + 0.55);
    }
  }
  function hop(next, x, z) {
    const previous = deck;
    deck = next;
    const { yaw, pitch } = ctx.player();
    ctx.hop({ x, z, yaw, pitch, arc: 0.44 });
    if (next && (!previous || next.i > previous.i)) advanceGuide(next);
  }
  const lastBoat = rows[0].at(-1);
  const boarding = label(group, 'CARMEN', 'Canal trip', 1.1, 0.41, lastBoat.x + 2.96, FLOAT_Y + 1.25, lastBoat.z, -Math.PI / 2);
  boarding.userData.interact = {
    label: (hit) => !aboard && deck === lastBoat && hit.distance < 2.2 ? (passageBooked ? 'Board Carmen for your canal trip' : 'Step aboard Carmen') : null,
    act() {
      if (aboard) return;
      boardCarmen();
      if (passageBooked) startTrip();
      else ctx.complete('xoBoat');
    },
  };

  const berth = tripBoat.position.clone();
  const vertical = new THREE.Vector3(0, 1, 0);
  const riderOffset = new THREE.Vector3();
  const wake = new THREE.Group();
  wake.visible = false;
  group.add(wake);
  const wakeMap = paintedTexture(256, 256, (g) => {
    for (let i = 0; i < 13; i++) {
      const y = 12 + i * 17;
      const span = 34 + i * 6;
      g.strokeStyle = `rgba(221,244,223,${0.31 * (1 - i / 13)})`;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(128 - span, y + 11);
      g.quadraticCurveTo(128, y - 12, 128 + span, y + 11);
      g.stroke();
    }
  });
  const wakeSurface = mesh(wake, new THREE.PlaneGeometry(5, 6.8),
    new THREE.MeshBasicMaterial({ map: wakeMap, transparent: true, depthWrite: false }), 0, 0, 6.55);
  wakeSurface.rotation.x = -Math.PI / 2;
  wakeSurface.raycast = () => {};

  const marketBerthX = MARKET_EDGE - 1.23 * CARMEN_BEAM - 0.14;
  const tripX = (z) => THREE.MathUtils.lerp(
    canalCenter(z) + berth.x * Math.exp((z - berth.z) / 15),
    marketBerthX,
    THREE.MathUtils.smoothstep(MARKET_Z + 22 - z, 0, 22),
  );
  const heading = (x0, z0, x1, z1) => Math.atan2(x0 - x1, z0 - z1);
  function boardCarmen() {
    const player = ctx.player();
    aboard = { eye: player.eye, x: player.pos.x, z: player.pos.z, yaw: player.yaw, pitch: player.pitch };
    player.eye = CARMEN_EYE;
    ctx.place({ x: berth.x, z: berth.z + 3.42, yaw: 0, pitch: 0.02 });
  }
  function restoreEye() {
    if (!aboard) return;
    ctx.player().eye = aboard.eye;
    aboard = null;
  }
  function stepOff() {
    if (!aboard || trip) return;
    const landing = aboard;
    restoreEye();
    ctx.place(landing);
  }
  function startTrip() {
    trip = { elapsed: 0, returning: false };
    passageBooked = false;
    guideMoves = [];
    worker.visible = false;
    wake.visible = true;
    for (const service of services) service.sold = false;
    ctx.toast('¡Vámonos! Carmen is leaving the dock.');
  }
  function resetBoat() {
    finishPerformance();
    activeService = null;
    tripBoat.position.copy(berth);
    tripBoat.rotation.set(0, 0, 0);
    wake.visible = false;
    worker.visible = true;
    resetGuide();
  }

  function finishPerformance() {
    if (!performance) return;
    const { service, stop } = performance;
    stop?.();
    for (const { figure, instrument, home } of service.musicians) {
      service.hull.add(figure);
      figure.position.copy(home);
      instrument.rotation.z = 0;
    }
    performance = null;
  }
  function buyFromService() {
    const service = activeService;
    if (!trip || trip.returning || !service || service.sold || (service.kind === 'music' && performance)) return;
    if (!ctx.buy(service.price)) {
      ctx.toast(`You need $${service.price} pesos.`);
      return;
    }
    service.sold = true;
    activeService = null;
    if (service.kind === 'music') {
      performance = { service, started: trip.elapsed, stop: ctx.playCanalMusic(service.tune) };
      for (const { figure } of service.musicians) tripBoat.add(figure);
      ctx.toast(`${service.name} step aboard Carmen to play.`);
    } else if (service.kind === 'hat') {
      ctx.giveHat(service.item);
      ctx.toast(`You bought a ${service.item.toLowerCase()}. It’s in your backpack.`);
    } else ctx.toast('You get a warm elote with lime and chile.');
  }
  function serviceOffer() {
    if (!activeService) return null;
    const { kind, item, price } = activeService;
    if (kind === 'music' && performance) return null;
    return {
      label: kind === 'music' ? `Hire musicians aboard Carmen · $${price} pesos` : `Buy ${item} · $${price} pesos`,
      act: buyFromService,
    };
  }

  function updateServices(viewZ) {
    activeService = null;
    for (const service of services) {
      const { hull, z, side, sold } = service;
      const available = trip && !trip.returning;
      const distance = Math.abs(z - viewZ);
      hull.visible = distance < 100;
      if (!hull.visible) continue;
      const alongside = available ? 1 - THREE.MathUtils.smoothstep(distance, 8, 17) : 0;
      const homeX = canalCenter(z) + side * 5.4;
      hull.position.set(
        THREE.MathUtils.lerp(homeX, tripBoat.position.x + side * 3.65, alongside),
        -0.088 + Math.sin(time * 1.4 + z) * 0.025,
        THREE.MathUtils.lerp(z, tripBoat.position.z, alongside),
      );
      hull.rotation.y = tripBoat.rotation.y * alongside;
      if (available && distance < 8 && !sold) activeService = service;
    }
    if (!performance) return;
    const elapsed = trip.elapsed - performance.started;
    if (elapsed >= 10) {
      finishPerformance();
      return;
    }
    const u = Math.min(1, elapsed / 0.62);
    performance.service.musicians.forEach(({ figure, instrument }, index) => {
      const x = (index - 1) * 0.56;
      figure.position.set(
        THREE.MathUtils.lerp(performance.service.side * 3.3, x, u),
        0.66 + Math.sin(u * Math.PI) * 0.38,
        -3.2 + (index % 2) * 0.20,
      );
      instrument.rotation.z = Math.sin(elapsed * 12 + index) * 0.13;
    });
  }

  const limit = (pos, radius) => {
    if (aboard) {
      const local = riderOffset.set(pos.x - tripBoat.position.x, 0, pos.z - tripBoat.position.z)
        .applyAxisAngle(vertical, -tripBoat.rotation.y);
      local.z = THREE.MathUtils.clamp(local.z, -3.68, 3.68);
      const taper = Math.max(0, Math.abs(local.z) + radius - 3.25) * (0.53 / 0.97);
      const edge = (1.23 - taper) * CARMEN_BEAM - radius - 0.10;
      local.x = THREE.MathUtils.clamp(local.x, -edge, edge);
      // The tables and chairs leave a walkway on each side and at both ends.
      const furnitureX = 0.99 + radius;
      const furnitureZ = 2.73 + radius;
      const dx = furnitureX - Math.abs(local.x);
      const dz = furnitureZ - Math.abs(local.z);
      if (dx > 0 && dz > 0) {
        if (dz < dx || edge < furnitureX) local.z = (local.z < 0 ? -1 : 1) * furnitureZ;
        else local.x = (local.x < 0 ? -1 : 1) * furnitureX;
      }
      local.applyAxisAngle(vertical, tripBoat.rotation.y);
      pos.x = tripBoat.position.x + local.x;
      pos.z = tripBoat.position.z + local.z;
      return;
    }
    if (atMarket) {
      const marketEnd = MARKET_EDGE + 24 - radius;
      pos.x = THREE.MathUtils.clamp(pos.x, MARKET_EDGE + radius, marketEnd);
      const sideLimit = 1.4 - radius;
      if (pos.x < MARKET_BOARDWALK - radius + 0.06) {
        pos.z = THREE.MathUtils.clamp(pos.z, MARKET_Z - sideLimit, MARKET_Z + sideLimit);
      } else if (pos.x < MARKET_BOARDWALK + radius && Math.abs(pos.z - MARKET_Z) > sideLimit) {
        pos.x = MARKET_BOARDWALK + radius;
      }
      pos.z = THREE.MathUtils.clamp(pos.z, MARKET_Z - 8 + radius, MARKET_Z + 8 - radius);
      return;
    }
    const canHop = ctx.player().blend >= 1;
    if (deck) {
      pos.x = THREE.MathUtils.clamp(pos.x, deck.x - 3.24, deck.x + 3.24);
      const edge = 1.16 - radius;
      if (canHop && pos.z < deck.z - edge) {
        const next = rows[deck.row][deck.i + 1];
        if (next) return hop(next, pos.x, next.z + 0.55);
      }
      if (canHop && pos.z > deck.z + edge) {
        const previous = rows[deck.row][deck.i - 1];
        return hop(previous || null, pos.x, previous ? previous.z - 0.55 : DOCK_EDGE + 0.54);
      }
      pos.z = THREE.MathUtils.clamp(pos.z, deck.z - edge, deck.z + edge);
      return;
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -LAND_LIMIT + radius, LAND_LIMIT - radius);
    pos.z = Math.min(pos.z, 10.6 - radius);
    if (canHop && pos.z < DOCK_EDGE + radius) {
      const first = rows.find((row) => Math.abs(pos.x - row[0].x) <= 3.24)?.[0];
      if (first) return hop(first, pos.x, first.z + 0.55);
    }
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
    updateRestroom(p, dt);
    if (p.z < -2.5 && Math.abs(p.x) < PIER_HALF) ctx.complete('xoDock');
    const viewZ = trip ? tripBoat.position.z : p.z;
    updateServices(viewZ);
    birds.update(time, viewZ);
    for (const { stretch, z } of riverside) stretch.visible = Math.abs(z - viewZ) < 103;
    for (const [i, { hull, z, facing, lane }] of passengerBoats.entries()) {
      hull.visible = Math.abs(z - viewZ) < 100;
      if (!hull.visible) continue;
      const drift = z + Math.sin(time * 0.14 + i) * 2.2;
      hull.position.set(canalCenter(drift) + lane, -0.09 + Math.sin(time * 1.18 + i) * 0.023, drift);
      hull.rotation.y = facing + heading(canalCenter(drift), drift, canalCenter(drift - 0.6), drift - 0.6);
      hull.rotation.z = Math.sin(time * 0.9 + i) * 0.012;
    }
  }
  function updateTrip(dt) {
    if (trip && !trip.returning) {
      trip.elapsed = Math.min(TRIP_SECONDS, trip.elapsed + dt);
      const u = trip.elapsed / TRIP_SECONDS;
      // Ease away from the berth and slow again as we come alongside the market.
      const ramp = 0.08;
      const tail = (1 - u) ** 2 / (2 * ramp);
      const distance = u < ramp ? u * u / (2 * ramp) : u > 1 - ramp ? 1 - ramp - tail : u - ramp / 2;
      const z = THREE.MathUtils.lerp(berth.z, MARKET_Z, distance / (1 - ramp));
      const x = tripX(z);
      const yaw = heading(x, z, tripX(z - 0.6), z - 0.6) * Math.min(1, u / ramp);
      const turn = yaw - tripBoat.rotation.y;
      const y = berth.y + Math.sin(time * 1.8) * 0.022;
      const player = ctx.player();
      // Carry the player with the moving deck before applying their next footstep.
      riderOffset.copy(player.pos).sub(tripBoat.position).applyAxisAngle(vertical, turn);
      tripBoat.position.set(x, y, z);
      tripBoat.rotation.set(0, yaw, Math.sin(time * 1.32) * 0.012);
      player.pos.copy(tripBoat.position).add(riderOffset);
      player.look(-turn, 0);
      wake.position.set(x, WATER_Y + 0.012, z);
      wake.rotation.y = yaw;
      if (u === 1) {
        trip.returning = true;
        ctx.dockTransfer('Mercado del Canal · Food market', () => {
          finishPerformance();
          trip = null;
          deck = null;
          atMarket = true;
          wake.visible = false;
          restoreEye();
          ctx.place(MARKET_SPAWN);
          ctx.complete('xoBoat');
          ctx.toast('¡Llegamos! Browse the food stalls at the market dock.');
        });
      }
    }
  }
  function leaveDock() {
    const wasOnBoat = deck !== null;
    restoreEye();
    if (trip) {
      trip = null;
      resetBoat();
    }
    deck = null;
    resetGuide();
    if (passageBooked) moveToFirstBoat();
    return wasOnBoat;
  }
  return {
    group, colliders, floorAt: () => aboard ? tripBoat.position.y + 0.17 : deck ? FLOAT_Y : WALK_Y,
    limit, update, updateTrip, bookTrip, leaveDock, stepOff, serviceOffer, coinSpots: marketCoins,
    get aboard() { return aboard !== null; },
    get cruising() { return trip !== null; },
  };
}
