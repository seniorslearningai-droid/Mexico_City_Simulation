// The hotel outside Suite 602: an open-air atrium, an elevator you can ride,
// a lobby with steps down to the street, and a deck on the roof.
//
// Floors 0-13 (the suite is on 6, at y = 0):
//   13  top deck: the roof, open to the sky, with loungers and the city view
//   12  the sky deck: the galleries decked out like the roof, with loungers
//       and palms (the roof deck is still above it)
//   7-11 galleries with locked doors
//   6   your floor: the vestibule to Suite 602
//   2-5 galleries with locked doors
//   1   the bottom of the well: a courtyard with couches, a fountain, palms
//   0   the lobby (under the living and dining room): reception, a couch,
//       and the front doors with wide steps down to Paseo de la Reforma
//
// Each gallery floor is a U round the well (seen from above):
//
//   z=9.15  ┌─k01───[k02]───k03──┬────┐
//           │ left gallery        │ L  │  L = elevator 1 (you can ride it)
//   z=11.55 ├──── railing ─────┐  │ L2 │  L2 = elevator 2 (out of service)
//           │   open well      │  │ S  │  S = the stairs
//   z=16.55 ├──── railing ─────┘  │    │
//           │ right gallery       │    │
//   z=18.95 └─k06─────k05────k04──┴────┘
//         x=-10                 7  9.4
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { meterUV } from './room.js';
import { GROUND, STREET_Y } from './city.js';
import * as T from './textures.js';

const FH = 3.15; // floor-to-floor height
const OUR_K = 6;
const TOP_K = 13; // the roof deck
const SKY_K = 12; // a second deck, on the galleries just below the roof
const levelY = (k) => (k - OUR_K) * FH;
const ROOF = levelY(TOP_K);
const L0 = levelY(0); // lobby floor
const L1 = levelY(1);
const X0 = -10; // the well's west wall
const XR = 7.0; // the well's east edge (start of the bottom gallery)
const XC = 9.4; // the elevator core's face
const ZL = 9.15; // the left rooms' wall
const ZLR = 11.55; // left railing
const ZRR = 16.55; // right railing
const ZR = 18.95; // the right rooms' wall
const LIFT_Z = 12.4; // elevator 1 (z of its door's centre)
const LIFT2_Z = 14.3; // elevator 2
const STAIRS_Z = 17.3;
// The lobby (floor 0): right under the suite's living and dining room.
const LB = { x0: -3.1, x1: 1.0, z0: -5.15, z1: 3.4 };
const STEP_RUN = 0.38;
const STEPS = 8;
const STAIR_X0 = -3.6;
const STAIR_X1 = 1.5;
const STAIR_Z1 = LB.z0 - STEP_RUN * STEPS; // bottom of the front steps
// Building outline (for the roof deck's parapet).
const BX0 = -26;
const BX1 = 26;
const BZ0 = -5.15;
const BZ1 = 30;

// Door centres along each gallery.
const LEFT_X = [-7.0, -1.1, 4.0];
const RIGHT_X = [4.0, -1.5, -7.0];

// Where elevator 1's cab stands on each floor (its door threshold, facing -x).
const cabAt = (k) => (k === 0 ? new THREE.Vector3(LB.x1, L0, 0.0) : new THREE.Vector3(XC, levelY(k), LIFT_Z));
const floorName = (k) => (k === 0 ? 'Lobby' : k === TOP_K ? 'Top deck' : k === 1 ? 'Courtyard' : `Floor ${k}`);

export function buildAtrium(ctx) {
  const group = new THREE.Group();
  const api = {};
  const state = { level: OUR_K, riding: false };
  const keyed = []; // [levelKey, collider]
  const levelKey = (k) => (k === 0 || k === 1 || k === OUR_K || k === SKY_K || k === TOP_K ? k : 'gal');
  const geos = {};
  const push = (key, geo) => (geos[key] || (geos[key] = [])).push(geo);
  const boxGeo = (x0, y0, z0, x1, y1, z1) => {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const cz = (z0 + z1) / 2;
    return meterUV(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), cx, cy, cz).translate(cx, cy, cz);
  };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    wall: std({ map: T.plaster(), color: 0xeadfcc, roughness: 0.9 }),
    slab: std({ color: 0xd9d1c4, roughness: 0.85 }),
    carpet: std({ map: T.fabric(), color: 0x8a2f3c, roughness: 1 }),
    glass: std({ color: 0xa9c4d0, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false }),
    rail: std({ color: 0x2a2c30, metalness: 0.6, roughness: 0.35 }),
    door: std({ map: T.woodGrain(), color: 0x7a4a2a, roughness: 0.6 }),
    frame: std({ color: 0xf2ece2, roughness: 0.5 }),
    steel: std({ color: 0xb8bec4, metalness: 0.85, roughness: 0.25 }),
    brass: std({ color: 0xc8a050, metalness: 0.9, roughness: 0.3 }),
    marble: std({ map: T.marble(), color: 0xf0ece4, roughness: 0.3 }),
    stone: std({ map: T.paving(), color: 0xd8d0c4, roughness: 0.85 }),
    deck: std({ map: T.woodFloor(), color: 0xc89a6a, roughness: 0.8 }),
    plant: std({ color: 0x3e7a3a, roughness: 0.9, side: THREE.DoubleSide }),
    pot: std({ color: 0xb8643a, roughness: 0.8 }),
    sofa: std({ map: T.fabric(), color: 0x2f6a6a, roughness: 0.95 }),
    sofa2: std({ map: T.fabric(), color: 0xc87a3a, roughness: 0.95 }),
    wood: std({ map: T.woodGrain(), color: 0x8a5a32, roughness: 0.7 }),
    water: std({ color: 0x5a9ab8, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 }),
    sconce: std({ color: 0xfff0d0, emissive: 0xffd8a0, emissiveIntensity: 0.9 }),
    lit: new THREE.MeshBasicMaterial({ color: 0xfff2d8 }),
    dark: std({ color: 0x1a1c20, roughness: 0.4 }),
    white: std({ color: 0xf4f0ea, roughness: 0.6 }),
    canvas: std({ color: 0xf2f0e8, roughness: 0.9, side: THREE.DoubleSide }),
  };
  const mesh = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.userData.noShadow = true;
    group.add(m);
    return m;
  };
  const add = (o, x = 0, y = 0, z = 0, parent = group) => {
    o.position.set(x, y, z);
    parent.add(o);
    o.traverse((c) => (c.userData.noShadow = true));
    return o;
  };
  const solid = (key, x0, z0, x1, z1) => {
    const c = { x0, z0, x1, z1, off: true };
    keyed.push([key, c]);
    return c;
  };
  const round = (key, x, z, r) => {
    const c = { x, z, r, off: true };
    keyed.push([key, c]);
    return c;
  };
  const interact = (o, spec) => {
    o.traverse((c) => (c.userData.interact = spec));
    return o;
  };
  function plateTex(text, w = 256, h = 128, bg = '#2a2622', fg = '#e8c870') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const draw = (t) => {
      const g = c.getContext('2d');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d8b050';
      g.lineWidth = 6;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = fg;
      g.font = `bold ${Math.round(h * 0.5)}px Georgia, serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t, w / 2, h / 2 + 4);
    };
    draw(text);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.redraw = (t) => {
      draw(t);
      tex.needsUpdate = true;
    };
    return tex;
  }
  const plate = (text, w, h, bg, fg) => new THREE.MeshBasicMaterial({ map: plateTex(text, w, h, bg, fg), toneMapped: false });
  const hidden = () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    m.visible = false;
    group.add(m);
    return m;
  };

  // ======================= the well and its galleries =======================
  // Walls round the well from the courtyard (floor 1) to the roof. The core
  // wall has a gap for elevator 1's doors on every floor.
  const WB = L1 - 0.3;
  push('wall', boxGeo(X0, WB, ZL, XC, 0, ZL + 0.02));
  push('wall', boxGeo(X0, 0, ZL, -3.0, 2.85, ZL + 0.02));
  push('wall', boxGeo(0.5, 0, ZL, XC, 2.85, ZL + 0.02));
  push('wall', boxGeo(X0, 2.85, ZL, XC, ROOF, ZL + 0.02));
  push('wall', boxGeo(X0, WB, ZR - 0.02, XC, ROOF, ZR));
  push('wall', boxGeo(X0, WB, ZL, X0 + 0.02, ROOF, ZR));
  push('wall', boxGeo(XC - 0.02, WB, ZL, XC, ROOF, LIFT_Z - 0.55));
  push('wall', boxGeo(XC - 0.02, WB, LIFT_Z + 0.55, XC, ROOF, ZR));
  push('wall', boxGeo(XC - 0.02, WB, LIFT_Z - 0.55, XC, L1, LIFT_Z + 0.55));
  for (let k = 1; k < TOP_K; k++) push('wall', boxGeo(XC - 0.02, levelY(k) + 2.2, LIFT_Z - 0.55, XC, levelY(k + 1), LIFT_Z + 0.55));

  for (let k = 1; k <= TOP_K; k++) {
    const y = levelY(k);
    // U-shaped slab (the floor of each gallery and the ceiling of the one below).
    push('slab', boxGeo(X0, y - 0.3, ZL, XR, y, ZLR));
    push('slab', boxGeo(X0, y - 0.3, ZRR, XR, y, ZR));
    push('slab', boxGeo(XR, y - 0.3, ZL, XC, y, ZR));
    if (k === 1) push('stone', boxGeo(X0, y - 0.3, ZLR, XR, y, ZRR)); // the courtyard floor
    if (k === TOP_K) continue;
    const floorMat = k === SKY_K ? 'deck' : 'carpet'; // floor 12 is decked like the roof
    push(floorMat, boxGeo(X0, y, ZL + 0.02, XR, y + 0.012, ZLR));
    push(floorMat, boxGeo(X0, y, ZRR, XR, y + 0.012, ZR - 0.02));
    push(floorMat, boxGeo(XR, y, ZL + 0.02, XC - 0.02, y + 0.012, ZR - 0.02));
    if (k > 1) {
      // Glass railings round the well.
      push('glass', boxGeo(X0, y + 0.05, ZLR - 0.06, XR + 0.03, y + 1.0, ZLR - 0.04));
      push('glass', boxGeo(X0, y + 0.05, ZRR + 0.04, XR + 0.03, y + 1.0, ZRR + 0.06));
      push('glass', boxGeo(XR + 0.04, y + 0.05, ZLR - 0.05, XR + 0.06, y + 1.0, ZRR + 0.05));
      push('rail', boxGeo(X0, y + 1.0, ZLR - 0.1, XR + 0.1, y + 1.06, ZLR));
      push('rail', boxGeo(X0, y + 1.0, ZRR, XR + 0.1, y + 1.06, ZRR + 0.1));
      push('rail', boxGeo(XR, y + 1.0, ZLR - 0.1, XR + 0.1, y + 1.06, ZRR + 0.1));
      for (let x = X0 + 2; x < XR; x += 3) {
        push('rail', boxGeo(x - 0.02, y, ZLR - 0.07, x + 0.02, y + 1.0, ZLR - 0.03));
        push('rail', boxGeo(x - 0.02, y, ZRR + 0.03, x + 0.02, y + 1.0, ZRR + 0.07));
      }
    }
    // Room doors (your own, on floor 6, is in its vestibule instead; the
    // sky deck on 12 has none).
    for (const x of k === SKY_K ? [] : LEFT_X) {
      if (k === OUR_K && x === -1.1) continue;
      push('frame', boxGeo(x - 0.6, y, ZL + 0.02, x + 0.6, y + 2.3, ZL + 0.05));
      push('door', boxGeo(x - 0.5, y, ZL + 0.05, x + 0.5, y + 2.15, ZL + 0.08));
      push('brass', boxGeo(x + 0.33, y + 0.97, ZL + 0.08, x + 0.43, y + 1.03, ZL + 0.13));
    }
    for (const x of k === SKY_K ? [] : RIGHT_X) {
      push('frame', boxGeo(x - 0.6, y, ZR - 0.05, x + 0.6, y + 2.3, ZR - 0.02));
      push('door', boxGeo(x - 0.5, y, ZR - 0.08, x + 0.5, y + 2.15, ZR - 0.05));
      push('brass', boxGeo(x - 0.43, y + 0.97, ZR - 0.13, x - 0.33, y + 1.03, ZR - 0.08));
    }
    // Elevator frames and call buttons, elevator 2's doors, the stair door.
    push('frame', boxGeo(XC - 0.05, y, LIFT_Z - 0.7, XC - 0.02, y + 2.4, LIFT_Z - 0.55));
    push('frame', boxGeo(XC - 0.05, y, LIFT_Z + 0.55, XC - 0.02, y + 2.4, LIFT_Z + 0.7));
    push('frame', boxGeo(XC - 0.05, y + 2.2, LIFT_Z - 0.7, XC - 0.02, y + 2.4, LIFT_Z + 0.7));
    push('brass', boxGeo(XC - 0.06, y + 1.04, LIFT_Z + 0.74, XC - 0.02, y + 1.16, LIFT_Z + 0.82));
    push('frame', boxGeo(XC - 0.05, y, LIFT2_Z - 0.7, XC - 0.02, y + 2.4, LIFT2_Z + 0.7));
    push('steel', boxGeo(XC - 0.08, y, LIFT2_Z - 0.55, XC - 0.05, y + 2.2, LIFT2_Z + 0.55));
    push('frame', boxGeo(XC - 0.05, y, STAIRS_Z - 0.65, XC - 0.02, y + 2.3, STAIRS_Z + 0.65));
    push('door', boxGeo(XC - 0.08, y, STAIRS_Z - 0.55, XC - 0.05, y + 2.15, STAIRS_Z + 0.55));
    for (const x of [-9.2, -4.3, 1.8, 6.2]) {
      push('sconce', boxGeo(x - 0.12, y + 1.9, ZL + 0.02, x + 0.12, y + 2.15, ZL + 0.09));
      push('sconce', boxGeo(x - 0.12, y + 1.9, ZR - 0.09, x + 0.12, y + 2.15, ZR - 0.02));
    }
  }

  // ======================= floor 6: your vestibule =======================
  {
    push('carpet', boxGeo(-3.0, -0.2, 6.55, 0.5, 0.006, ZL));
    push('wall', boxGeo(0.5, 0, 6.55, 0.65, 2.85, ZL));
    push('slab', boxGeo(-3.0, 2.8, 6.55, 0.5, 2.95, ZL));
    push('sconce', boxGeo(-2.2, 1.9, 6.55, -1.96, 2.15, 6.62));
    const p602 = mesh(new THREE.PlaneGeometry(0.34, 0.17), plate('602'));
    p602.position.set(-0.25, 1.55, 6.565);
    solid(6, 0.5, 6.55, 0.65, ZL);
    solid(6, -3.25, 6.55, -3.0, 9.1);
  }

  // ======================= colliders for the gallery floors =======================
  for (const key of ['gal', 6, 1, SKY_K]) {
    if (key === 6) {
      solid(6, X0, 9.0, -3.0, ZL + 0.08);
      solid(6, 0.5, 9.0, XC, ZL + 0.08);
    } else solid(key, X0, 9.0, XC, ZL + 0.08);
    solid(key, X0, ZR - 0.08, XC, ZR + 0.2);
    solid(key, XC - 0.1, ZL, XC + 0.3, LIFT_Z - 0.55);
    solid(key, XC - 0.1, LIFT_Z + 0.55, XC + 0.3, ZR);
    solid(key, X0 - 0.4, ZL, X0 + 0.08, ZR);
    if (key !== 1) {
      solid(key, X0, ZLR - 0.12, XR + 0.1, ZLR + 0.02);
      solid(key, X0, ZRR - 0.02, XR + 0.1, ZRR + 0.12);
      solid(key, XR - 0.02, ZLR - 0.12, XR + 0.12, ZRR + 0.12);
    }
  }

  // ======================= floor 1: the courtyard =======================
  const seat = (g, x, y, z, yaw, msg) => {
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    interact(g, {
      label: (h) => (h.distance < 3 ? 'Rest on the couch' : null),
      act: () => {
        ctx.sit({ eye: new THREE.Vector3(x + fwd.x * 0.1, y + 1.05, z + fwd.z * 0.1), yaw: Math.atan2(-fwd.x, -fwd.z), pitch: msg ? 0.25 : 0, calm: true });
        ctx.complete('lobby');
        if (msg) ctx.toast(msg, 4800);
      },
    });
  };
  function sofa(x, y, z, yaw, mat, key, msg) {
    const g = new THREE.Group();
    const b = (w, h, d, bx, by, bz, m = mat) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(bx, by, bz);
      g.add(o);
    };
    b(2.0, 0.35, 0.85, 0, 0.22, 0);
    b(2.0, 0.5, 0.2, 0, 0.6, -0.33);
    for (const s of [-1, 1]) b(0.18, 0.5, 0.85, s * 0.98, 0.4, 0);
    for (let i = 0; i < 2; i++) b(0.88, 0.1, 0.62, -0.45 + i * 0.9, 0.44, 0.06);
    b(2.0, 0.06, 0.85, 0, 0.03, 0, M.dark);
    g.rotation.y = yaw;
    add(g, x, y, z);
    seat(g, x, y, z, yaw, msg);
    const c = Math.abs(Math.sin(yaw)) > 0.5;
    solid(key, x - (c ? 0.45 : 1.0), z - (c ? 1.0 : 0.45), x + (c ? 0.45 : 1.0), z + (c ? 1.0 : 0.45));
    return g;
  }
  function palm(px, y, pz, key) {
    const frond = new THREE.PlaneGeometry(0.35, 1.4).translate(0, 0.7, 0);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.26, 0.55, 16), M.pot), px, y + 0.28, pz);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.3, 8), M.wood), px, y + 1.2, pz);
    for (let i = 0; i < 8; i++) {
      const f = add(new THREE.Mesh(frond, M.plant), px, y + 1.8, pz);
      f.rotation.set(1.0, (i / 8) * Math.PI * 2, 0, 'YXZ');
    }
    round(key, px, pz, 0.42);
  }
  {
    const y = L1;
    const fx = -1.6;
    const fz = (ZLR + ZRR) / 2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.8, 0.5, 40), M.marble), fx, y + 0.25, fz);
    add(new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.04, 40), M.water), fx, y + 0.45, fz);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.2, 20), M.marble), fx, y + 0.8, fz);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.4, 0.15, 30), M.marble), fx, y + 1.45, fz);
    api.jet = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.6, 10), M.water), fx, y + 1.8, fz);
    round(1, fx, fz, 1.85);
    const msg = 'Ahh. From the courtyard you can look up through every floor of the hotel to the sky.';
    for (const [cx, mat] of [[-6.4, M.sofa], [2.9, M.sofa2]]) {
      const rug = add(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6), std({ map: T.rug(), roughness: 1 })), cx, y + 0.005, fz);
      rug.rotation.x = -Math.PI / 2;
      sofa(cx, y, fz - 1.35, 0, mat, 1, msg);
      sofa(cx, y, fz + 1.35, Math.PI, mat, 1, msg);
      add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.7), M.wood), cx, y + 0.42, fz);
      add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.38, 0.5), M.wood), cx, y + 0.19, fz);
      solid(1, cx - 0.62, fz - 0.37, cx + 0.62, fz + 0.37);
    }
    for (const [px, pz] of [[-9.1, 12.2], [-9.1, 15.9], [5.9, 12.2], [5.9, 15.9]]) palm(px, y, pz, 1);
  }

  // ======================= floor 0: the lobby =======================
  {
    const y = L0;
    const H = 2.85;
    const { x0, x1, z0, z1 } = LB;
    push('marble', boxGeo(x0, y - 0.1, z0, x1, y + 0.005, z1));
    push('white', boxGeo(x0, y + H, z0, x1, y + H + 0.1, z1));
    // (The walls stand 2 cm inside the building's own faces so they don't flicker.)
    push('wall', boxGeo(x0, y, z0, x0 + 0.02, y + H, z1)); // west
    push('wall', boxGeo(x0, y, z1 - 0.02, x1, y + H, z1)); // south
    push('wall', boxGeo(x1 - 0.02, y, z0, x1, y + H, -0.55)); // east, with elevator 1
    push('wall', boxGeo(x1 - 0.02, y, 0.55, x1, y + H, z1));
    push('wall', boxGeo(x1 - 0.02, y + 2.2, -0.55, x1, y + H, 0.55));
    push('frame', boxGeo(x1 - 0.05, y, -0.7, x1 - 0.02, y + 2.4, -0.55));
    push('frame', boxGeo(x1 - 0.05, y, 0.55, x1 - 0.02, y + 2.4, 0.7));
    push('frame', boxGeo(x1 - 0.05, y + 2.2, -0.7, x1 - 0.02, y + 2.4, 0.7));
    push('brass', boxGeo(x1 - 0.06, y + 1.04, 0.74, x1 - 0.02, y + 1.16, 0.82));
    // The front: glass on either side of the doors, which stand open.
    const DX0 = -2.05;
    const DX1 = -0.05;
    push('glass', boxGeo(x0, y, z0, DX0, y + H, z0 + 0.03));
    push('glass', boxGeo(DX1, y, z0, x1, y + H, z0 + 0.03));
    push('rail', boxGeo(x0, y + H - 0.12, z0 - 0.02, x1, y + H, z0 + 0.06));
    for (const x of [x0, DX0, DX1, x1]) push('rail', boxGeo(x - 0.04, y, z0 - 0.02, x + 0.04, y + H, z0 + 0.06));
    // The two glass door leaves stand wide open, swung out onto the landing.
    for (const hx of [DX0, DX1]) {
      push('glass', boxGeo(hx - 0.02, y, z0 - 0.98, hx + 0.02, y + 2.3, z0));
      push('rail', boxGeo(hx - 0.03, y + 2.26, z0 - 0.98, hx + 0.03, y + 2.3, z0));
    }
    // Name over the door, outside.
    const name = mesh(new THREE.PlaneGeometry(3.0, 0.6), plate('AIR BnB', 512, 110, '#1f3a4a', '#f2d68a'));
    name.position.set(-1.05, y + H + 0.45, z0 - 0.07);
    name.rotation.y = Math.PI;
    // Reception counter on the west side, with the receptionist behind it.
    push('wood', boxGeo(-2.35, y, -0.8, -1.75, y + 1.05, 1.9));
    push('marble', boxGeo(-2.42, y + 1.05, -0.85, -1.68, y + 1.1, 1.95));
    const rs = mesh(new THREE.PlaneGeometry(1.9, 0.42), plate('RECEPCIÓN · CHECK-IN', 640, 120));
    rs.position.set(x0 + 0.02, y + 2.2, 0.55);
    rs.rotation.y = Math.PI / 2;
    solid(0, -2.45, -0.9, -1.65, 2.0);
    const clerk = new THREE.Group();
    {
      const m = (hex) => std({ color: hex, roughness: 0.8 });
      const part = (geo, mat, px, py, pz) => add(new THREE.Mesh(geo, mat), px, py, pz, clerk);
      part(new THREE.CylinderGeometry(0.07, 0.065, 0.85, 8), m(0x2a3040), -0.1, 0.42, 0);
      part(new THREE.CylinderGeometry(0.07, 0.065, 0.85, 8), m(0x2a3040), 0.1, 0.42, 0);
      part(new THREE.CylinderGeometry(0.2, 0.17, 0.62, 10), m(0x1f4f7a), 0, 1.15, 0);
      part(new THREE.BoxGeometry(0.1, 0.04, 0.02), m(0xf2c14e), 0.08, 1.32, 0.18);
      part(new THREE.SphereGeometry(0.12, 14, 10), m(0xc89a74), 0, 1.6, 0);
      part(new THREE.SphereGeometry(0.125, 14, 10), m(0x2a1e14), 0, 1.66, -0.03).scale.set(1, 0.7, 1);
      for (const s of [-1, 1]) {
        const arm = part(new THREE.CylinderGeometry(0.05, 0.045, 0.55, 8), m(0x1f4f7a), s * 0.24, 1.15, 0.08);
        arm.rotation.x = -0.5;
      }
    }
    clerk.rotation.y = Math.PI / 2; // faces the room (+x)
    add(clerk, -2.75, y, 0.55);
    api.clerk = clerk;
    interact(clerk, {
      label: (h) => (h.distance < 3.5 ? 'Talk to the receptionist' : null),
      act: () => {
        ctx.sound.bell && ctx.sound.bell();
        ctx.toast('“¡Buenas tardes! Welcome to Air BnB. You’re in Suite 602 on the sixth floor — your key card is in your backpack. The top deck on 13 has the best view in the city!”', 6500);
      },
    });
    // A couch along the south wall, facing the front doors, with a low table.
    sofa(-1.05, y, z1 - 0.55, Math.PI, M.sofa, 0, null);
    add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 0.55), M.wood), -1.05, y + 0.2, z1 - 1.55);
    solid(0, -1.62, z1 - 1.85, -0.48, z1 - 1.25);
    const rug = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.6), std({ map: T.rug(), roughness: 1 })), -1.05, y + 0.008, -2.5);
    rug.rotation.x = -Math.PI / 2;
    palm(-2.65, y, z0 + 0.55, 0);
    palm(0.55, y, z0 + 0.55, 0);
    palm(0.55, y, z1 - 0.5, 0);
    // Pendant lights.
    for (const z of [-3.0, 1.5]) {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 4), M.dark), -1.05, y + H - 0.3, z);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), M.lit), -1.05, y + H - 0.62, z);
      const l = new THREE.PointLight(0xffe2b8, 6, 7, 1.6);
      l.position.set(-1.05, y + H - 0.8, z);
      group.add(l);
    }
    // Walls of the lobby (the front has the open doors).
    solid(0, x0 - 0.3, z0, x0 + 0.05, z1);
    solid(0, x0, z1 - 0.05, x1, z1 + 0.3);
    solid(0, x1 - 0.05, z0, x1 + 0.3, -0.55);
    solid(0, x1 - 0.05, 0.55, x1 + 0.3, z1);
    solid(0, x0, z0 - 0.05, DX0, z0 + 0.08);
    solid(0, DX1, z0 - 0.05, x1, z0 + 0.08);

    // The front steps down to the street, between two low walls with planters.
    for (let i = 0; i < STEPS; i++) {
      const top = y - ((y - STREET_Y) * (i + 1)) / STEPS;
      push('stone', boxGeo(STAIR_X0, STREET_Y - 0.05, z0 - STEP_RUN * (i + 1), STAIR_X1, top, z0 - STEP_RUN * i));
    }
    push('stone', boxGeo(STAIR_X0 - 0.3, STREET_Y - 0.05, STAIR_Z1, STAIR_X0, y + 0.6, z0));
    push('stone', boxGeo(STAIR_X1, STREET_Y - 0.05, STAIR_Z1, STAIR_X1 + 0.3, y + 0.6, z0));
    push('stone', boxGeo(x0 - 0.5, STREET_Y - 0.05, z0 - 0.02, STAIR_X0 - 0.3, y, z0 + 0.0));
    for (const x of [STAIR_X0 - 0.15, STAIR_X1 + 0.15]) {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.35, 14), M.pot), x, y + 0.78, STAIR_Z1 + 0.5);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), M.plant), x, y + 1.1, STAIR_Z1 + 0.5);
    }
    solid(0, STAIR_X0 - 0.3, STAIR_Z1, STAIR_X0, z0);
    solid(0, STAIR_X1, STAIR_Z1, STAIR_X1 + 0.3, z0);
    // A street sign on the sidewalk.
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), M.dark), 5.0, STREET_Y + 1.3, STAIR_Z1 - 1.0);
    const ss = mesh(new THREE.PlaneGeometry(1.3, 0.3), plate('PASEO DE LA REFORMA', 640, 140, '#2a6a3a', '#ffffff'));
    ss.position.set(5.0, STREET_Y + 2.5, STAIR_Z1 - 1.0);
    ss.rotation.y = Math.PI;
    round(0, 5.0, STAIR_Z1 - 1.0, 0.12);
    // How far you can wander along the sidewalk (the traffic is beyond).
    const SW0 = -14;
    const SW1 = 12;
    const SWZ = STAIR_Z1 - 3.2;
    solid(0, SW0 - 0.3, SWZ, SW0, z0);
    solid(0, SW1, SWZ, SW1 + 0.3, z0);
    solid(0, SW0, SWZ - 0.3, SW1, SWZ);
    solid(0, SW0, z0 - 0.05, STAIR_X0 - 0.3, z0 + 0.3);
    solid(0, STAIR_X1 + 0.3, z0 - 0.05, SW1, z0 + 0.3);
  }

  // A lounger: rot turns it (0 = you face +z); msg is what you see from it.
  function lounger(x, y, z, rot, key, msg) {
    const g = new THREE.Group();
    const b = (w, h, d, bx, by, bz, m) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(bx, by, bz);
      g.add(o);
      return o;
    };
    b(0.7, 0.08, 1.4, 0, 0.32, 0.2, M.white);
    b(0.7, 0.08, 0.7, 0, 0.55, -0.62, M.white).rotation.x = -0.75;
    for (const [lx, lz] of [[-0.3, 0.8], [0.3, 0.8], [-0.3, -0.6], [0.3, -0.6]]) b(0.05, 0.3, 0.05, lx, 0.15, lz, M.wood);
    b(0.66, 0.06, 1.3, 0, 0.38, 0.22, M.sofa2);
    g.rotation.y = rot;
    add(g, x, y, z);
    const fx = Math.sin(rot);
    const fz = Math.cos(rot);
    interact(g, {
      label: (h) => (h.distance < 3 ? 'Lie back on the lounger' : null),
      act: () => {
        ctx.sit({ eye: new THREE.Vector3(x - fx * 0.1, y + 0.95, z - fz * 0.1), yaw: Math.atan2(-fx, -fz), pitch: 0.12, calm: true });
        ctx.complete('deck');
        ctx.toast(msg, 5200);
      },
    });
    const along = Math.abs(fx) > 0.5;
    solid(key, x - (along ? 0.95 : 0.4), z - (along ? 0.4 : 0.95), x + (along ? 0.95 : 0.4), z + (along ? 0.4 : 0.95));
  }

  // ======================= floor 12: the sky deck =======================
  {
    const y = levelY(SKY_K);
    const msg = 'The sky deck: warm wood underfoot, palms all round, and the well dropping away twelve floors below.';
    // Loungers along the walls, facing along the galleries, with palms between.
    for (const x of [-8.2, -3.6, 1.6]) lounger(x, y, ZL + 0.6, Math.PI / 2, SKY_K, msg);
    for (const x of [6.0, 1.6, -3.6]) lounger(x, y, ZR - 0.6, -Math.PI / 2, SKY_K, msg);
    for (const x of [-6.0, -1.0, 4.2]) palm(x, y, ZL + 0.5, SKY_K);
    for (const x of [-8.6, -1.0, 4.0]) palm(x, y, ZR - 0.5, SKY_K);
    // Planters of flowers along the railings.
    const flowers = std({ color: 0xe8417a, roughness: 0.8 });
    for (const x of [-7.5, -2.5, 2.5]) {
      for (const z of [ZLR - 0.35, ZRR + 0.35]) {
        add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.35), M.wood), x, y + 0.18, z);
        add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.28), flowers), x, y + 0.4, z);
        solid(SKY_K, x - 0.7, z - 0.18, x + 0.7, z + 0.18);
      }
    }
    const sk = mesh(new THREE.PlaneGeometry(1.1, 0.34), plate('SKY DECK · 12', 512, 160));
    sk.position.set(XC - 0.03, y + 2.55, 15.85);
    sk.rotation.y = -Math.PI / 2;
  }

  // ======================= floor 13: the top deck =======================
  {
    const y = ROOF;
    // Decking everywhere except over the well.
    push('deck', boxGeo(BX0, y - 0.02, BZ0, BX1, y + 0.01, ZLR));
    push('deck', boxGeo(BX0, y - 0.02, ZRR, BX1, y + 0.01, BZ1));
    push('deck', boxGeo(BX0, y - 0.02, ZLR, X0, y + 0.01, ZRR));
    push('deck', boxGeo(XR, y - 0.02, ZLR, BX1, y + 0.01, ZRR));
    // Parapet round the edge, glass railing round the well.
    push('wall', boxGeo(BX0 - 0.25, y, BZ0 - 0.25, BX1 + 0.25, y + 1.1, BZ0));
    push('wall', boxGeo(BX0 - 0.25, y, BZ1, BX1 + 0.25, y + 1.1, BZ1 + 0.25));
    push('wall', boxGeo(BX0 - 0.25, y, BZ0, BX0, y + 1.1, BZ1));
    push('wall', boxGeo(BX1, y, BZ0, BX1 + 0.25, y + 1.1, BZ1));
    push('glass', boxGeo(X0, y + 0.02, ZLR - 0.03, XR, y + 1.0, ZLR));
    push('glass', boxGeo(X0, y + 0.02, ZRR, XR, y + 1.0, ZRR + 0.03));
    push('glass', boxGeo(X0 - 0.03, y + 0.02, ZLR, X0, y + 1.0, ZRR));
    push('glass', boxGeo(XR, y + 0.02, ZLR, XR + 0.03, y + 1.0, ZRR));
    push('rail', boxGeo(X0 - 0.05, y + 1.0, ZLR - 0.05, XR + 0.05, y + 1.05, ZLR + 0.02));
    push('rail', boxGeo(X0 - 0.05, y + 1.0, ZRR - 0.02, XR + 0.05, y + 1.05, ZRR + 0.05));
    push('rail', boxGeo(X0 - 0.05, y + 1.0, ZLR, X0 + 0.02, y + 1.05, ZRR));
    push('rail', boxGeo(XR - 0.02, y + 1.0, ZLR, XR + 0.05, y + 1.05, ZRR));
    // The elevator's little house on the roof, its door facing the well.
    const P = { x0: XC, x1: XC + 2.4, z0: LIFT_Z - 1.2, z1: LIFT_Z + 1.2, h: 2.9 };
    push('wall', boxGeo(P.x0 - 0.1, y, P.z0, P.x0, y + P.h, LIFT_Z - 0.55));
    push('wall', boxGeo(P.x0 - 0.1, y, LIFT_Z + 0.55, P.x0, y + P.h, P.z1));
    push('wall', boxGeo(P.x0 - 0.1, y + 2.2, LIFT_Z - 0.55, P.x0, y + P.h, LIFT_Z + 0.55));
    push('wall', boxGeo(P.x0 - 0.1, y, P.z0 - 0.1, P.x1, y + P.h, P.z0));
    push('wall', boxGeo(P.x0 - 0.1, y, P.z1, P.x1, y + P.h, P.z1 + 0.1));
    push('wall', boxGeo(P.x1, y, P.z0 - 0.1, P.x1 + 0.1, y + P.h, P.z1 + 0.1));
    push('slab', boxGeo(P.x0 - 0.2, y + P.h, P.z0 - 0.2, P.x1 + 0.2, y + P.h + 0.15, P.z1 + 0.2));
    push('frame', boxGeo(P.x0 - 0.13, y, LIFT_Z - 0.7, P.x0 - 0.1, y + 2.4, LIFT_Z - 0.55));
    push('frame', boxGeo(P.x0 - 0.13, y, LIFT_Z + 0.55, P.x0 - 0.1, y + 2.4, LIFT_Z + 0.7));
    push('frame', boxGeo(P.x0 - 0.13, y + 2.2, LIFT_Z - 0.7, P.x0 - 0.1, y + 2.4, LIFT_Z + 0.7));
    push('brass', boxGeo(P.x0 - 0.14, y + 1.04, LIFT_Z + 0.74, P.x0 - 0.1, y + 1.16, LIFT_Z + 0.82));
    const deckSign = mesh(new THREE.PlaneGeometry(1.6, 0.4), plate('TOP DECK · 13', 512, 128));
    deckSign.position.set(P.x0 - 0.12, y + 2.6, LIFT_Z);
    deckSign.rotation.y = -Math.PI / 2;
    solid(13, P.x0 - 0.15, P.z0 - 0.15, P.x1 + 0.15, LIFT_Z - 0.55);
    solid(13, P.x0 - 0.15, LIFT_Z + 0.55, P.x1 + 0.15, P.z1 + 0.15);
    solid(13, XC + 1.65, LIFT_Z - 0.6, P.x1 + 0.15, LIFT_Z + 0.6);
    // Parapet and well railing colliders.
    solid(13, BX0 - 0.3, BZ0 - 0.3, BX1 + 0.3, BZ0 + 0.1);
    solid(13, BX0 - 0.3, BZ1 - 0.1, BX1 + 0.3, BZ1 + 0.3);
    solid(13, BX0 - 0.3, BZ0, BX0 + 0.1, BZ1);
    solid(13, BX1 - 0.1, BZ0, BX1 + 0.3, BZ1);
    solid(13, X0 - 0.1, ZLR - 0.1, XR + 0.1, ZRR + 0.1);
    // Loungers in a row facing the avenue, with umbrellas between them.
    const umbrella = (x, z) => {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8), M.dark), x, y + 1.15, z);
      add(new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.45, 12, 1, true), M.canvas), x, y + 2.3, z);
      round(13, x, z, 0.15);
    };
    for (const [i, x] of [-20, -16, -12, -6, -2, 2, 14, 18, 22].entries()) {
      lounger(x, y, 1.5, Math.PI, 13, 'The whole city spreads out below: Reforma, the Ángel, and the volcanoes on the horizon.');
      if (i % 2 === 0) umbrella(x + 2, 1.0);
    }
    for (const x of [-22, -14, -6, 2, 10, 18]) palm(x, y, BZ1 - 0.8, 13);
    for (const z of [3, 22]) palm(BX0 + 0.8, y, z, 13);
  }

  // ======================= elevator 1: a cab you can ride =======================
  const cab = new THREE.Group();
  group.add(cab);
  {
    const b = (x0, y0, z0, x1, y1, z1, m) => {
      const o = new THREE.Mesh(boxGeo(x0, y0, z0, x1, y1, z1), m);
      o.userData.noShadow = true;
      cab.add(o);
      return o;
    };
    b(0, -0.05, -0.8, 1.6, 0.005, 0.8, M.marble);
    b(0, 2.4, -0.8, 1.6, 2.45, 0.8, M.white);
    b(0.3, 2.38, -0.5, 1.3, 2.4, 0.5, M.lit);
    b(1.6, 0, -0.85, 1.65, 2.45, 0.85, M.steel);
    b(0, 0, 0.8, 1.6, 2.45, 0.85, M.steel);
    b(0, 0, -0.85, 1.6, 2.45, -0.8, M.steel);
    b(0.0, 0, -0.85, 0.06, 2.45, -0.55, M.steel);
    b(0.0, 0, 0.55, 0.06, 2.45, 0.85, M.steel);
    b(0.0, 2.2, -0.55, 0.06, 2.45, 0.55, M.steel);
    b(1.5, 0.9, -0.6, 1.55, 0.95, 0.6, M.brass); // handrail
    const light = new THREE.PointLight(0xfff2dc, 4, 4, 1.5);
    light.position.set(0.8, 2.2, 0);
    cab.add(light);
  }
  // The button panel by the door, and the floor display above it.
  const panelTex = plateTex('', 256, 512);
  const panelC = panelTex.image;
  function drawPanel(lit = -1, now = 0) {
    const g = panelC.getContext('2d');
    g.fillStyle = '#2a2c30';
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = '#101214';
    g.fillRect(40, 18, 176, 64);
    g.fillStyle = '#ff7a3a';
    g.font = 'bold 48px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(now), 128, 52);
    for (let k = 0; k <= 13; k++) {
      const col = k % 2;
      const row = 6 - Math.floor(k / 2);
      const x = 80 + col * 96;
      const y2 = 120 + row * 54;
      g.beginPath();
      g.arc(x, y2, 22, 0, Math.PI * 2);
      g.fillStyle = k === lit ? '#ffd27a' : '#c8ccd2';
      g.fill();
      g.fillStyle = '#1a1c20';
      g.font = 'bold 24px sans-serif';
      g.fillText(String(k), x, y2 + 1);
    }
    panelTex.needsUpdate = true;
  }
  drawPanel(-1, OUR_K);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.6), new THREE.MeshBasicMaterial({ map: panelTex, toneMapped: false }));
  panel.position.set(0.32, 1.35, 0.79);
  panel.rotation.y = Math.PI;
  cab.add(panel);
  // Each button has its own (invisible) target, so you can aim at a floor.
  for (let k = 0; k <= 13; k++) {
    const col = k % 2;
    const row = 6 - Math.floor(k / 2);
    const bx = 0.32 + 0.15 - (80 + col * 96) / 256 * 0.3;
    const by = 1.35 + 0.3 - (120 + row * 54) / 512 * 0.6;
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), new THREE.MeshBasicMaterial());
    t.visible = false;
    t.position.set(bx, by, 0.785);
    cab.add(t);
    t.userData.interact = {
      label: (h) => (h.distance < 2.5 && !state.riding ? `${k} · ${floorName(k)}` : null),
      act: () => ride(k),
    };
  }
  const dispTex = plateTex(String(OUR_K), 128, 64, '#101214', '#ff7a3a');
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshBasicMaterial({ map: dispTex, toneMapped: false }));
  disp.position.set(0.07, 2.3, 0);
  disp.rotation.y = Math.PI / 2;
  cab.add(disp);
  // Landing doors on every floor (they only open where the cab is).
  const landings = [];
  for (let k = 0; k <= TOP_K; k++) {
    const o = cabAt(k);
    const halves = [-1, 1].map((s) => {
      const d = mesh(new THREE.BoxGeometry(0.04, 2.2, 0.55), M.steel);
      d.position.set(o.x - 0.07, o.y + 1.1, o.z + s * 0.275);
      return d;
    });
    landings.push({ halves, o, open: 0 });
  }
  // Colliders: the cab's walls (they move with it) and the doorway on your floor.
  const cabCols = [
    { x0: 0, x1: 0, z0: 0, z1: 0, off: false },
    { x0: 0, x1: 0, z0: 0, z1: 0, off: false },
    { x0: 0, x1: 0, z0: 0, z1: 0, off: false },
    { x0: 0, x1: 0, z0: 0, z1: 0, off: false },
    { x0: 0, x1: 0, z0: 0, z1: 0, off: false },
  ];
  const doorCol = { x0: 0, x1: 0, z0: 0, z1: 0, off: false };
  const lift = { k: OUR_K, open: 0, target: 0 };
  const outDispTex = plateTex(String(OUR_K), 128, 64, '#101214', '#ff7a3a');
  function placeCab(k) {
    lift.k = k;
    const o = cabAt(k);
    cab.position.copy(o);
    outDispTex.redraw(String(k));
    const set = (c, x0, z0, x1, z1) => Object.assign(c, { x0: o.x + x0, z0: o.z + z0, x1: o.x + x1, z1: o.z + z1 });
    set(cabCols[0], 1.58, -0.9, 1.8, 0.9);
    set(cabCols[1], 0, 0.78, 1.8, 0.95);
    set(cabCols[2], 0, -0.95, 1.8, -0.78);
    set(cabCols[3], -0.08, 0.55, 0.06, 0.95);
    set(cabCols[4], -0.08, -0.95, 0.06, -0.55);
  }
  function placeDoorCol() {
    const o = cabAt(state.level);
    Object.assign(doorCol, { x0: o.x - 0.1, x1: o.x + 0.02, z0: o.z - 0.55, z1: o.z + 0.55 });
  }
  placeCab(OUR_K);
  const insideCab = (p) => {
    const o = cabAt(lift.k);
    return state.level === lift.k && p.x > o.x - 0.05 && p.x < o.x + 1.6 && p.z > o.z - 0.8 && p.z < o.z + 0.8;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function ride(to) {
    if (state.riding) return;
    if (to === lift.k) {
      lift.target = 1;
      return;
    }
    state.riding = true;
    drawPanel(to, lift.k);
    lift.target = 0;
    ctx.sound.click && ctx.sound.click();
    await wait(900);
    const from = lift.k;
    const dir = Math.sign(to - from);
    for (let k = from + dir; ; k += dir) {
      await wait(380);
      dispTex.redraw(String(k));
      drawPanel(to, k);
      if (k === to) break;
    }
    // Arrive: the cab (and you in it) is now at the new floor.
    const p = ctx.player().pos;
    const a = cabAt(from);
    const b = cabAt(to);
    const inside = insideCab(p);
    placeCab(to);
    if (inside) {
      const pl = ctx.player();
      const yaw = pl.yaw;
      const pitch = pl.pitch;
      setLevel(to);
      pl.place({ x: p.x - a.x + b.x, z: p.z - a.z + b.z, yaw, pitch });
    }
    drawPanel(-1, to);
    ctx.sound.bell && ctx.sound.bell();
    await wait(250);
    lift.target = 1;
    state.riding = false;
    if (inside) arrived(to);
  }
  function arrived(k) {
    if (k === 0) ctx.toast('The lobby. Say hola at reception, or go out the front doors and down the steps to Reforma.', 5000);
    else if (k === 1) ctx.toast('The courtyard at the bottom of the well: couches, a fountain, and the sky far above.', 4500);
    else if (k === TOP_K) {
      ctx.toast('¡El top deck! The roof of the hotel, open to the sky, with all of Mexico City around you.', 5000);
      ctx.complete('deck');
    } else if (k === OUR_K) ctx.toast('Floor 6. Suite 602 is the middle door on the left.', 3200);
    else if (k === SKY_K) ctx.toast('Floor 12, the sky deck: loungers and palms round the well, one floor below the roof.', 4200);
    else ctx.toast(`Floor ${k}. Nothing to do here but wander — every door is locked.`, 3200);
  }
  async function call() {
    if (state.riding) return;
    if (lift.k === state.level) {
      lift.target = 1;
      return;
    }
    state.riding = true;
    ctx.toast('You press the button. The elevator is on its way…', 2000);
    const steps = Math.abs(lift.k - state.level);
    for (let i = 0; i < steps; i++) {
      await wait(300);
    }
    placeCab(state.level);
    drawPanel(-1, state.level);
    dispTex.redraw(String(state.level));
    ctx.sound.bell && ctx.sound.bell();
    lift.target = 1;
    state.riding = false;
  }
  // Things that follow you from floor to floor: the call button, the doors,
  // their number plates, elevator 2 and the stair door.
  const callBtn = hidden();
  callBtn.scale.set(0.08, 0.2, 0.2);
  callBtn.userData.interact = {
    label: (h) => (h.distance < 3 && !state.riding ? (lift.k === state.level && lift.open > 0.5 ? null : 'Call the elevator') : null),
    act: () => call(),
  };
  const outDisp = mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshBasicMaterial({ map: outDispTex, toneMapped: false }));
  const doorProxies = [];
  const plateMeshes = [];
  const mkDoor = (side, i) => {
    const pr = hidden();
    pr.scale.set(1.0, 2.15, 0.06);
    pr.userData.interact = {
      label: (h) => (h.distance < 3 ? `Room ${pr.userData.num}` : null),
      act: () => ctx.toast(`Room ${pr.userData.num} is locked. Your key only opens Suite 602 — this isn't your room!`, 3600),
    };
    const pl = mesh(new THREE.PlaneGeometry(0.34, 0.17), new THREE.MeshBasicMaterial({ map: plateTex('000'), toneMapped: false }));
    doorProxies.push({ pr, side, i });
    plateMeshes.push(pl);
  };
  for (let i = 0; i < 3; i++) mkDoor('L', i);
  for (let i = 0; i < 3; i++) mkDoor('R', i);
  const lift2 = hidden();
  lift2.scale.set(0.1, 2.2, 1.3);
  lift2.userData.interact = { label: (h) => (h.distance < 3 ? 'Elevator 2' : null), act: () => ctx.toast('A little sign says “FUERA DE SERVICIO” — elevator 2 is out of service. Use elevator 1.', 3600) };
  const stairs = hidden();
  stairs.scale.set(0.1, 2.15, 1.1);
  stairs.userData.interact = {
    label: (h) => {
      if (h.distance > 3 || state.riding) return null;
      const to = stairTarget();
      return `Take the stairs ${to < state.level ? 'down' : 'up'} to ${floorName(to).toLowerCase()}`;
    },
    act: () => walkStairs(),
  };
  const stairTarget = () => (state.level === 1 ? 2 : state.level - 1);
  async function walkStairs() {
    const to = stairTarget();
    state.riding = true;
    await ctx.fade(floorName(to), to < state.level ? 'Down a flight of stairs…' : 'Up a flight of stairs…', () => {
      setLevel(to);
      ctx.player().place({ x: XR + 1.2, z: STAIRS_Z - 0.3, yaw: Math.PI / 2, pitch: 0.05 });
    });
    state.riding = false;
    arrived(to);
  }
  const FAR = -9999;
  function moveFollowers(k) {
    const o = cabAt(k);
    const front = k === TOP_K ? 0.12 : 0; // the roof's elevator house has a thicker wall
    callBtn.position.set(o.x - 0.05 - front, o.y + 1.1, o.z + 0.78);
    outDisp.position.set(o.x - 0.04 - front, o.y + 2.55, o.z);
    outDisp.rotation.y = -Math.PI / 2;
    outDispTex.redraw(String(lift.k));
    const gallery = k >= 1 && k < TOP_K;
    const y = levelY(k);
    doorProxies.forEach(({ pr, side, i }, n) => {
      const pl = plateMeshes[n];
      const x = side === 'L' ? LEFT_X[i] : RIGHT_X[i];
      const ours = k === OUR_K && side === 'L' && i === 1;
      if (!gallery || ours || k === SKY_K) {
        pr.position.y = FAR;
        pl.position.y = FAR;
        return;
      }
      const num = `${k}0${side === 'L' ? i + 1 : 6 - i}`;
      pr.userData.num = num;
      pr.position.set(x, y + 1.075, side === 'L' ? ZL + 0.08 : ZR - 0.08);
      pl.material.map.redraw(num);
      pl.position.set(side === 'L' ? x + 0.85 : x - 0.85, y + 1.55, side === 'L' ? ZL + 0.025 : ZR - 0.025);
      pl.rotation.y = side === 'L' ? 0 : Math.PI;
    });
    lift2.position.set(XC - 0.08, gallery ? y + 1.1 : FAR, LIFT2_Z);
    stairs.position.set(XC - 0.08, gallery ? y + 1.075 : FAR, STAIRS_Z);
  }

  // ======================= levels =======================
  const suiteSaved = new Map();
  function setLevel(k) {
    const was = state.level;
    state.level = k;
    const key = levelKey(k);
    for (const [kk, c] of keyed) c.off = kk !== key;
    // The suite's own walls only matter on floor 6.
    if (ctx.suite) {
      if (was === OUR_K && k !== OUR_K) for (const c of ctx.suite) (suiteSaved.set(c, c.off), (c.off = true));
      if (k === OUR_K && was !== OUR_K) for (const c of ctx.suite) c.off = suiteSaved.has(c) ? suiteSaved.get(c) : c.off;
    }
    placeDoorCol();
    moveFollowers(k);
  }
  state.level = -1;
  setLevel(OUR_K);

  for (const [key, list] of Object.entries(geos)) mesh(mergeGeometries(list), M[key]);

  // Where the floor is under you on each level.
  function floorAt(x, z) {
    const k = state.level;
    if (k !== 0) return levelY(k);
    if (z >= LB.z0) return L0;
    if (z > STAIR_Z1 && x > STAIR_X0 && x < STAIR_X1) {
      const i = Math.min(STEPS - 1, Math.floor((LB.z0 - z) / STEP_RUN));
      return L0 - ((L0 - STREET_Y) * (i + 1)) / STEPS;
    }
    return STREET_Y;
  }

  let t = 0;
  let streetTold = false;
  function update(dt) {
    t += dt;
    lift.open += (lift.target - lift.open) * (1 - Math.exp(-dt * 5));
    landings.forEach((l, k) => {
      const open = k === lift.k ? lift.open : 0;
      l.halves[0].position.z = l.o.z - 0.275 - open * 0.52;
      l.halves[1].position.z = l.o.z + 0.275 + open * 0.52;
    });
    doorCol.off = lift.k === state.level && lift.open > 0.6;
    if (api.jet) api.jet.scale.y = 1 + Math.sin(t * 6) * 0.08;
    if (api.clerk) api.clerk.rotation.y = Math.PI / 2 + Math.sin(t * 0.4) * 0.15;
    // Close the doors a while after you step out.
    const p = ctx.player().pos;
    if (lift.target === 1 && !state.riding && !insideCab(p)) {
      lift.idle = (lift.idle || 0) + dt;
      if (lift.idle > 6) lift.target = 0;
    } else lift.idle = 0;
    if (state.level === 0 && p.z < STAIR_Z1 - 0.3 && !streetTold) {
      streetTold = true;
      ctx.complete('street');
      ctx.toast('Street level: Paseo de la Reforma. The traffic roars past — use the Places menu to head off somewhere.', 5200);
    }
  }

  Object.assign(api, {
    group,
    colliders: [...keyed.map(([, c]) => c), ...cabCols, doorCol],
    state,
    lift,
    setLevel,
    ride,
    call,
    floorAt,
    update,
  });
  return api;
}
