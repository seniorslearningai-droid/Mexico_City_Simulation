import * as THREE from 'three';

const SPECIES = {
  moorhen: { name: 'Eurasian moorhen', body: 0x30353b, wing: 0x493d34, head: 0x282e34 },
  egret: { name: 'Great egret', body: 0xf6f5e8, wing: 0xfffffa, head: 0xfaf9ef, neck: 0xf6f5e8,
    bill: 0xe9ad30, legs: 0x232524, height: 0.65, reach: 0.53, size: 1 },
  tricolored: { name: 'Tricolored heron', body: 0xf0eee3, wing: 0x53688c, head: 0x354661, neck: 0x776481,
    bill: 0xcfaa51, legs: 0xa6925a, height: 0.51, reach: 0.38, size: 0.84 },
  green: { name: 'Green heron', body: 0x8b5445, wing: 0x365954, head: 0x294845, neck: 0x9a5543,
    bill: 0x333332, legs: 0xb99a41, height: 0.31, reach: 0.19, size: 0.71 },
};

// Pairs of moorhens swim offshore; the wading birds use both banks.
const SIGHTINGS = [
  ['moorhen', -1, -22], ['egret', 1, -26], ['green', -1, -34],
  ['tricolored', 1, -43], ['moorhen', 1, -48], ['egret', -1, -54],
  ['green', 1, -63], ['tricolored', -1, -69], ['moorhen', 1, -78],
  ['egret', -1, -83], ['green', -1, -94], ['tricolored', 1, -104],
  ['moorhen', -1, -112], ['egret', 1, -120], ['green', -1, -129],
  ['tricolored', -1, -138], ['moorhen', 1, -145], ['egret', -1, -153],
  ['green', 1, -165], ['tricolored', 1, -175], ['moorhen', -1, -185],
  ['egret', 1, -193], ['green', -1, -203], ['moorhen', -1, -218],
  ['tricolored', 1, -224], ['egret', 1, -232],
];

export function buildCanalBirds(parent, shoreX, waterY) {
  const root = new THREE.Group();
  root.name = 'Wild canal birds';
  parent.add(root);
  const birds = [];
  const materials = new Map();
  const sphere = new THREE.SphereGeometry(1, 10, 8);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 6);
  const cone = new THREE.ConeGeometry(1, 1, 6);
  const up = new THREE.Vector3(0, 1, 0);
  const mat = (color) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
    return materials.get(color);
  };
  function ball(parent, color, x, y, z, sx, sy, sz) {
    const object = new THREE.Mesh(sphere, mat(color));
    object.position.set(x, y, z);
    object.scale.set(sx, sy, sz);
    parent.add(object);
    return object;
  }
  function line(parent, color, from, to, radius, pointed = false) {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const delta = b.clone().sub(a);
    const object = new THREE.Mesh(pointed ? cone : cylinder, mat(color));
    object.scale.set(radius, delta.length(), radius);
    object.position.copy(a).lerp(b, 0.5);
    object.quaternion.setFromUnitVectors(up, delta.normalize());
    parent.add(object);
  }
  function eyes(head, x, y, z, iris) {
    for (const side of [-1, 1]) {
      ball(head, iris, side * x, y, z, 0.012, 0.012, 0.012);
      ball(head, 0x191512, side * (x + 0.008), y + 0.001, z + 0.003, 0.006, 0.006, 0.006);
    }
  }

  function moorhen(group, s) {
    ball(group, s.body, 0, 0.097, 0, 0.088, 0.09, 0.155);
    for (const side of [-1, 1]) {
      ball(group, s.wing, side * 0.062, 0.115, -0.021, 0.037, 0.062, 0.122);
      const flank = ball(group, 0xf3ede3, side * 0.086, 0.084, -0.018, 0.012, 0.014, 0.064);
      flank.rotation.x = -0.18;
      ball(group, 0xf5f0e6, side * 0.026, 0.11, -0.137, 0.021, 0.033, 0.039);
    }
    const tail = ball(group, s.body, 0, 0.16, -0.149, 0.046, 0.037, 0.065);
    tail.rotation.x = 0.55;
    const head = new THREE.Group();
    head.position.set(0, 0.18, 0.105);
    group.add(head);
    ball(head, s.head, 0, 0.005, 0.008, 0.047, 0.052, 0.056);
    ball(head, 0xd43739, 0, 0.025, 0.059, 0.021, 0.028, 0.016);
    line(head, 0xd43739, [0, 0.001, 0.045], [0, -0.005, 0.09], 0.018, true);
    line(head, 0xf3c840, [0, -0.004, 0.078], [0, -0.008, 0.114], 0.009, true);
    eyes(head, 0.044, 0.015, 0.025, 0xc44d3c);
    return head;
  }

  function wader(group, s) {
    group.scale.setScalar(s.size);
    for (const side of [-1, 1]) {
      const x = side * 0.054;
      const knee = [x, s.height * 0.47, -0.04];
      line(group, s.legs, [x, s.height, 0], knee, 0.011);
      line(group, s.legs, knee, [x, 0.015, 0.03], 0.009);
      for (const spread of [-0.025, 0, 0.025]) {
        line(group, s.legs, [x, 0.015, 0.03], [x + spread, 0.009, 0.095], 0.004);
      }
    }
    ball(group, s.body, 0, s.height + 0.069, 0, 0.117, 0.121, 0.224);
    for (const side of [-1, 1]) {
      ball(group, s.wing, side * 0.073, s.height + 0.111, -0.052, 0.069, 0.092, 0.213);
    }
    ball(group, s.wing, 0, s.height + 0.085, -0.232, 0.065, 0.035, 0.069);
    const neck = new THREE.Group();
    neck.position.set(0, s.height + 0.106, 0.14);
    group.add(neck);
    const h = s.reach;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, h * 0.33, 0.082),
      new THREE.Vector3(0, h * 0.68, -0.02), new THREE.Vector3(0, h, 0.075),
    ]);
    const girth = s === SPECIES.green ? 0.063 : 0.046;
    neck.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, girth, 7), mat(s.neck)));
    if (s === SPECIES.tricolored) {
      const stripe = curve.clone();
      for (const p of stripe.points) p.z += 0.038;
      neck.add(new THREE.Mesh(new THREE.TubeGeometry(stripe, 10, 0.015, 5), mat(s.body)));
    }
    ball(neck, s.head, 0, h + 0.016, 0.093, 0.052, 0.059, 0.081);
    line(neck, s.bill, [0, h, 0.144], [0, h - 0.017, s === SPECIES.green ? 0.29 : 0.331], 0.022, true);
    eyes(neck, 0.048, h + 0.027, 0.125, 0xf0c444);
    return neck;
  }
  for (const [i, [key, side, z]] of SIGHTINGS.entries()) {
    const s = SPECIES[key];
    const swims = key === 'moorhen';
    for (let n = 0; n < (swims ? 2 : 1); n++) {
      const group = new THREE.Group();
      group.name = s.name;
      root.add(group);
      const head = swims ? moorhen(group, s) : wader(group, s);
      const at = z - n * 0.57;
      const shallow = !swims && i % 5 === 0;
      const offset = swims ? -1.07 - n * 0.27 : shallow ? -0.23 : 1.0;
      const y = swims ? waterY - 0.028 : shallow ? waterY - 0.04 : 0.22;
      group.position.set(shoreX(side, at) + side * offset, y, at);
      const yaw = swims ? (i % 2 ? Math.PI : 0) : -side * (1.29 + (i % 3) * 0.16);
      group.rotation.y = yaw;
      birds.push({ group, head, swims, side, at, offset, y, yaw, phase: i * 1.72 + n * 0.52 });
    }
  }
  return {
    update(time, viewZ) {
      for (const b of birds) {
        b.group.visible = Math.abs(b.at - viewZ) < 96;
        if (!b.group.visible) continue;
        if (b.swims) {
          const movement = time * 0.24 + b.phase;
          const z = b.at + Math.sin(movement) * 1.2;
          b.group.position.set(shoreX(b.side, z) + b.side * (b.offset + Math.cos(movement) * 0.16),
            b.y + Math.sin(time * 4.1 + b.phase) * 0.011, z);
          b.group.rotation.y = Math.atan2(-b.side * Math.sin(movement) * 0.16, Math.cos(movement) * 1.2);
          b.head.rotation.x = Math.sin(time * 2.7 + b.phase) * 0.13;
        } else {
          const dip = Math.max(0, Math.sin(time * 0.7 + b.phase)) ** 11;
          b.head.rotation.x = dip * 0.66;
          b.head.rotation.y = Math.sin(time * 0.58 + b.phase) * 0.27;
        }
      }
    },
  };
}
