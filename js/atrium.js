// The hotel outside Suite 602: an open-air atrium, an elevator you can ride,
// a spiral staircase, and a lobby with steps down to the street.
//
// Floors 0-12 (the suite is on 6, at y = 0); the roof is above 12:
//   7-12 galleries with locked doors (12 is the top floor), except 1205:
//       it has an electronic lock that opens, and inside it an open-air pool
//       terrace on the left and a lounge on the right (kitchen, bathroom, two couches, two
//       tables with chairs, and a pool table)
//   6   your floor: the vestibule to Suite 602
//   2-5 galleries with locked doors
//   1   the bottom of the well: a courtyard with couches, a fountain, palms
//   0   the lobby (under the living and dining room): reception, a couch,
//       and the front doors with wide steps down to Paseo de la Reforma
//
// Each gallery floor is a U round the well. It's laid out below in its own
// plan, then turned half a turn about HOTEL_U_TURN (x -1.3, z 14.05), so in the
// world the elevators and stairs are at the west end and your rooms (602 and
// 602 is the middle door of the right gallery) opens off its south side, right
// in front of the suite. Room 1205, across the well, is the middle door of the
// left gallery and is built (pool and all) in the U's plan, behind it. The
// lobby, the suite and its vestibule are built straight in world coordinates.
//
//   z=9.15  ┌─k06─────k05────k04──┬────┐
//           │ left gallery        │ L  │  L = elevator 1 (you can ride it)
//   z=11.55 ├──── railing ─────┐  │ L2 │  L2 = elevator 2 (out of service)
//           │   open well      │  │ S  │  S = the stairs
//   z=16.55 ├──── railing ─────┘  │    │
//           │ right gallery       │    │
//   z=18.95 └─k01───[k02]───k03──┴────┘
//         x=-10                 7  9.4
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { meterUV } from './room.js';
import { STREET_Y, HOTEL_ELEVATOR, HOTEL_STAIRWELL, HOTEL_STAIR_HALL, HOTEL_1205, HOTEL_U_TURN } from './city.js';
import * as T from './textures.js';

const FH = 3.15; // floor-to-floor height
const OUR_K = 6;
const TOP_K = 13; // the roof (no floor up there: the elevator stops at 12)
const MAX_K = 12; // the highest floor
const levelY = (k) => (k - OUR_K) * FH;
const ROOF = levelY(TOP_K);
const L0 = levelY(0); // lobby floor
const L1 = levelY(1);
const X0 = -10; // the well's west wall
const XR = 7.0; // the well's east edge (start of the bottom gallery)
const XC = HOTEL_STAIRWELL.x0; // the core's face
const ZL = 9.15; // the left rooms' wall
const ZLR = 11.55; // left railing
const ZRR = 16.55; // right railing
const ZR = 18.95; // the right rooms' wall
const LIFT_Z = HOTEL_ELEVATOR.gallery.z; // elevator 1 (z of its door's centre)
const LIFT2_Z = 14.3; // elevator 2
const { cabHalfWidth, cabDepth } = HOTEL_ELEVATOR;
const CAB_SIDE = cabHalfWidth - 0.05;
const CAB_BACK = cabDepth - 0.05;
const STAIR_CENTER_X = 11.65;
const STAIR_CENTER_Z = 17.26;
const STAIR_INNER = 0.65;
const STAIR_OUTER = 1.57;
const STAIR_PORTAL = 0.64;
const STAIR_ENTRY_X = XC + 0.015;
const TURN = Math.PI * 2;
const FLIGHT_STEPS = 6;
const TREAD_DEPTH = 2 * STAIR_INNER / FLIGHT_STEPS;
const STEP_RISE = FH / (3 * FLIGHT_STEPS);
// The lobby (floor 0): right under the suite's living and dining room.
const LB = { x0: -3.1, x1: HOTEL_ELEVATOR.lobby.x, z0: -5.15, z1: 3.4 };
const STEP_RUN = 0.38;
const STEPS = 8;
const STAIR_X0 = -3.6;
const STAIR_X1 = 1.5;
const STAIR_Z1 = LB.z0 - STEP_RUN * STEPS; // bottom of the front steps

// Door centres along each gallery.
const LEFT_X = [-7.0, -1.1, 4.0];
const RIGHT_X = [4.0, -1.5, -7.0];
// From the U's own plan to the world, and back (the same either way).
const uX = (x) => 2 * HOTEL_U_TURN.x - x;
const uZ = (z) => 2 * HOTEL_U_TURN.z - z;
const OUR_X = RIGHT_X[1]; // 602, in the U's plan
// Room 1205: the middle door of the left gallery on floor 12 (in the U's
// plan), across the well from 602's side.
const R_K = 12;
const R_DX = LEFT_X[1]; // its doors' centre
const R_DW = 0.95; // the width of each of its two glass doors
const R_DH = 2.4; // their height
const WZ = uZ(ZR); // the wall the suite opens off, 9.15
const R_FX0 = -2.2; // the entry hall between the pool (west) and the room (east)
const R_FX1 = 0.0;
const POOL = { x0: -8.6, x1: -5.0, z0: 1.4, z1: 7.4 }; // with a wide deck on the entry side for tables

// Where elevator 1's cab stands on each floor, in the world (its door
// threshold). In the lobby it faces -x; on the galleries, turned with the U, +x.
const cabAt = (k) => (k === 0 ? new THREE.Vector3(LB.x1, L0, HOTEL_ELEVATOR.lobby.z) : new THREE.Vector3(uX(XC), levelY(k), uZ(LIFT_Z)));
const cabSign = (k) => (k === 0 ? 1 : -1);
const floorName = (k) => (k === 0 ? 'Lobby' : k === 1 ? 'Courtyard' : `Floor ${k}`);

export function buildAtrium(ctx) {
  const group = new THREE.Group();
  const api = {};
  const state = { level: OUR_K, riding: false };
  let stairProgress = null;
  const keyed = []; // [levelKey, collider]
  const levelKey = (k) => (k === 0 || k === 1 || k === OUR_K || k === R_K ? k : 'gal');
  // Everything built while inU is set goes in the U's plan and is turned.
  const ug = new THREE.Group();
  ug.rotation.y = Math.PI;
  ug.position.set(2 * HOTEL_U_TURN.x, 0, 2 * HOTEL_U_TURN.z);
  group.add(ug);
  let inU = false;
  const geos = {};
  const ugeos = {};
  const push = (key, geo) => {
    const g = inU ? ugeos : geos;
    (g[key] || (g[key] = [])).push(geo);
  };
  const boxGeo = (x0, y0, z0, x1, y1, z1) => {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const cz = (z0 + z1) / 2;
    return meterUV(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), cx, cy, cz).translate(cx, cy, cz);
  };
  // The trim pieces meet at the top corners without sharing a front face.
  const elevatorFrame = (x, y, z) => {
    push('frame', boxGeo(x - 0.03, y, z - 0.7, x, y + 2.2, z - 0.55));
    push('frame', boxGeo(x - 0.03, y, z + 0.55, x, y + 2.2, z + 0.7));
    push('frame', boxGeo(x - 0.03, y + 2.2, z - 0.7, x, y + 2.4, z + 0.7));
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
  };
  const mesh = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.userData.noShadow = true;
    (inU ? ug : group).add(m);
    return m;
  };
  const add = (o, x = 0, y = 0, z = 0, parent = inU ? ug : group) => {
    o.position.set(x, y, z);
    parent.add(o);
    o.traverse((c) => (c.userData.noShadow = true));
    return o;
  };
  const solid = (key, x0, z0, x1, z1) => {
    const c = inU ? { x0: uX(x1), z0: uZ(z1), x1: uX(x0), z1: uZ(z0), off: true } : { x0, z0, x1, z1, off: true };
    keyed.push([key, c]);
    return c;
  };
  const round = (key, x, z, r) => {
    const c = inU ? { x: uX(x), z: uZ(z), r, off: true } : { x, z, r, off: true };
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
    (inU ? ug : group).add(m);
    return m;
  };

  // ======================= the well and its galleries =======================
  // The core has openings for elevator 1 and the spiral stair landings.
  const WB = L1 - 0.3;
  const portalZ0 = STAIR_CENTER_Z - STAIR_PORTAL;
  const portalZ1 = STAIR_CENTER_Z + STAIR_PORTAL;
  // The vestibule's opening on floor 6 (x -3.0 .. 0.5 in the world).
  const VX0 = uX(0.5);
  const VX1 = uX(-3.0);
  inU = true;
  {
    const y = levelY(R_K);
    push('wall', boxGeo(X0, WB, ZL, XC, y, ZL + 0.02));
    push('wall', boxGeo(X0, y, ZL, R_DX - R_DW, ROOF, ZL + 0.02));
    push('wall', boxGeo(R_DX + R_DW, y, ZL, XC, ROOF, ZL + 0.02));
    push('wall', boxGeo(R_DX - R_DW, y + R_DH, ZL, R_DX + R_DW, ROOF, ZL + 0.02));
  }
  push('wall', boxGeo(X0, WB, ZR - 0.02, XC, 0, ZR));
  push('wall', boxGeo(X0, 0, ZR - 0.02, VX0, 2.85, ZR));
  push('wall', boxGeo(VX1, 0, ZR - 0.02, XC, 2.85, ZR));
  push('wall', boxGeo(X0, 2.85, ZR - 0.02, XC, ROOF, ZR));
  push('wall', boxGeo(X0, WB, ZL, X0 + 0.02, ROOF, ZR));
  push('wall', boxGeo(XC - 0.02, WB, ZL, XC, ROOF, LIFT_Z - 0.55));
  push('wall', boxGeo(XC - 0.02, WB, LIFT_Z + 0.55, XC, ROOF, portalZ0));
  push('wall', boxGeo(XC - 0.02, WB, portalZ1, XC, ROOF, ZR));
  push('wall', boxGeo(XC - 0.02, WB, portalZ0, XC, L1, portalZ1));
  push('wall', boxGeo(XC - 0.02, WB, LIFT_Z - 0.55, XC, L1, LIFT_Z + 0.55));
  for (let k = 1; k < TOP_K; k++) {
    push('wall', boxGeo(XC - 0.02, levelY(k) + 2.2, LIFT_Z - 0.55, XC, levelY(k + 1), LIFT_Z + 0.55));
    push('wall', boxGeo(XC - 0.02, levelY(k) + 2.45, portalZ0, XC, levelY(k + 1), portalZ1));
  }

  for (let k = 1; k <= TOP_K; k++) {
    const y = levelY(k);
    // U-shaped slab (the floor of each gallery and the ceiling of the one below).
    push('slab', boxGeo(X0, y - 0.3, ZL, XR, y, ZLR));
    push('slab', boxGeo(X0, y - 0.3, ZRR, XR, y, ZR));
    push('slab', boxGeo(XR, y - 0.3, ZL, XC, y, ZR));
    if (k === 1) push('stone', boxGeo(X0, y - 0.3, ZLR, XR, y, ZRR)); // the courtyard floor
    if (k === TOP_K) continue;
    const floorMat = 'carpet';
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
    // Room doors (your own, on floor 6, is in its vestibule instead).
    for (const x of LEFT_X) {
      if (k === R_K && x === R_DX) continue; // 1205 has a door that opens
      push('frame', boxGeo(x - 0.6, y, ZL + 0.02, x + 0.6, y + 2.3, ZL + 0.05));
      push('door', boxGeo(x - 0.5, y, ZL + 0.05, x + 0.5, y + 2.15, ZL + 0.08));
      push('brass', boxGeo(x + 0.33, y + 0.97, ZL + 0.08, x + 0.43, y + 1.03, ZL + 0.13));
    }
    for (const x of RIGHT_X) {
      if (k === OUR_K && x === OUR_X) continue; // 602 is in its vestibule
      push('frame', boxGeo(x - 0.6, y, ZR - 0.05, x + 0.6, y + 2.3, ZR - 0.02));
      push('door', boxGeo(x - 0.5, y, ZR - 0.08, x + 0.5, y + 2.15, ZR - 0.05));
      push('brass', boxGeo(x - 0.43, y + 0.97, ZR - 0.13, x - 0.33, y + 1.03, ZR - 0.08));
    }
    // Elevator frames and call buttons, and elevator 2's doors.
    elevatorFrame(XC - 0.02, y, LIFT_Z);
    push('brass', boxGeo(XC - 0.06, y + 1.04, LIFT_Z + 0.74, XC - 0.02, y + 1.16, LIFT_Z + 0.82));
    elevatorFrame(XC - 0.02, y, LIFT2_Z);
    push('steel', boxGeo(XC - 0.08, y, LIFT2_Z - 0.55, XC - 0.05, y + 2.2, LIFT2_Z + 0.55));
    for (const x of [-9.2, -4.3, 1.8, 6.2]) {
      push('sconce', boxGeo(x - 0.12, y + 1.9, ZL + 0.02, x + 0.12, y + 2.15, ZL + 0.09));
      push('sconce', boxGeo(x - 0.12, y + 1.9, ZR - 0.09, x + 0.12, y + 2.15, ZR - 0.02));
    }
  }

  // ======================= the open spiral staircase =======================
  {
    const shaft = HOTEL_STAIRWELL;
    const top = ROOF;
    const wall = 0.09;
    push('wall', boxGeo(XC, L0, shaft.z0, shaft.x1, top, shaft.z0 + wall));
    push('wall', boxGeo(XC, L0, shaft.z1 - wall, shaft.x1, top, shaft.z1));
    push('wall', boxGeo(shaft.x1 - wall, L0, shaft.z0 + wall, shaft.x1, top, shaft.z1 - wall));
    push('slab', boxGeo(XC, top, shaft.z0, shaft.x1, top + 0.18, shaft.z1));

    const inner = STAIR_INNER;
    const outer = STAIR_OUTER;
    const entry = XC - STAIR_CENTER_X;
    const point = (x, z, y) => new THREE.Vector3(STAIR_CENTER_X + x, y, STAIR_CENTER_Z + z);
    function platform(a, b, y) {
      push('slab', boxGeo(Math.min(a.x, b.x), y - 0.22, Math.min(a.z, b.z),
        Math.max(a.x, b.x), y, Math.max(a.z, b.z)));
    }
    function railBetween(a, b) {
      const length = a.distanceTo(b);
      const middle = a.clone().lerp(b, 0.5);
      const turn = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize(),
      );
      push('rail', new THREE.BoxGeometry(0.047, length + 0.015, 0.047)
        .applyQuaternion(turn).translate(middle.x, middle.y, middle.z));
    }
    const railHeight = 0.94;
    function landingRail(a, b, y) {
      railBetween(a, b);
      railBetween(a, new THREE.Vector3(a.x, y, a.z));
    }
    const postTop = levelY(MAX_K) + 1.1;
    const post = mesh(new THREE.BoxGeometry(0.38, postTop - L0, 0.38), M.rail);
    post.position.set(STAIR_CENTER_X, (postTop + L0) / 2, STAIR_CENTER_Z);
    const stairSign = plate('ESCALERAS / STAIRS', 640, 144);
    for (let k = 0; k <= MAX_K; k++) {
      const y = levelY(k);
      platform(point(-outer, -outer, y), point(-inner, outer, y), y);
      platform(point(entry, -STAIR_PORTAL, y), point(-outer, STAIR_PORTAL, y), y);
      const sign = mesh(new THREE.PlaneGeometry(1.34, 0.23), stairSign);
      sign.position.set(XC - 0.095, y + 2.55, STAIR_CENTER_Z);
      sign.rotation.y = -Math.PI / 2;
      const lamp = mesh(new THREE.BoxGeometry(0.36, 0.12, 0.06), M.sconce);
      lamp.position.set(STAIR_CENTER_X, y + 1.98, shaft.z1 - wall - 0.05);

      const railY = y + railHeight;
      landingRail(point(-inner, -inner, railY), point(-inner, inner, railY), y);
      for (const side of [-1, 1]) {
        const edge = point(-outer, side * outer, railY);
        const bridge = point(-outer, side * STAIR_PORTAL, railY);
        landingRail(edge, bridge, y);
        landingRail(bridge, point(entry + 0.045, side * STAIR_PORTAL, railY), y);
        railBetween(edge, point(-inner, side * outer, railY));
      }
      if (k === MAX_K || k === 0) {
        const side = k === MAX_K ? -1 : 1;
        landingRail(point(-inner, side * inner, railY), point(-inner, side * outer, railY), y);
      }
      if (k === 0) continue;
      // South, east and north flights meet at flat quarter-turn landings.
      const flights = [point, (run, across, h) => point(across, -run, h),
        (run, across, h) => point(-run, -across, h)];
      flights.forEach((at, flight) => {
        const startY = y - flight * FLIGHT_STEPS * STEP_RISE;
        const endY = startY - FLIGHT_STEPS * STEP_RISE;
        for (let i = 0; i < FLIGHT_STEPS; i++) {
          const a = -inner + i * TREAD_DEPTH;
          const b = i === FLIGHT_STEPS - 1 ? inner : a + TREAD_DEPTH;
          const stepY = startY - (i + 1) * STEP_RISE;
          platform(at(a, inner, stepY), at(b, outer, stepY), stepY);
          if (i % 2 === 0) {
            const middle = (a + b) / 2;
            for (const across of [inner, outer]) {
              railBetween(at(middle, across, stepY), at(middle, across, stepY + railHeight + STEP_RISE / 2));
            }
          }
        }
        for (const across of [inner, outer]) {
          railBetween(at(-inner, across, startY + railHeight), at(inner, across, endY + railHeight));
        }
        if (flight < flights.length - 1) {
          platform(at(inner, inner, endY), at(outer, outer, endY), endY);
          const corner = at(outer, outer, endY + railHeight);
          landingRail(corner, at(inner, outer, endY + railHeight), endY);
          railBetween(corner, at(outer, inner, endY + railHeight));
        }
      });
    }
  }

  inU = false;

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

  // ======================= room 1205: a pool and a room =======================
  // (In the U's plan, behind the left gallery's middle door.)
  const r1205 = { open: 0, target: 0, unlocked: false };
  inU = true;
  {
    const y = levelY(R_K);
    const R = HOTEL_1205;
    const H = 2.85;
    M.tile = std({ map: T.talavera(), color: 0xffffff, roughness: 0.35 });
    M.poolTile = std({ color: 0x3a9ac8, roughness: 0.3 });
    M.deckTile = std({ map: T.saltillo(), color: 0xf0e6da, roughness: 0.6 });
    M.floorWood = std({ map: T.woodFloor(), roughness: 0.7 });
    M.poolWater = std({ color: 0x48b8e0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.7, depthWrite: false });
    M.ledRed = new THREE.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false });
    M.ledGreen = new THREE.MeshBasicMaterial({ color: 0x2aff6a, toneMapped: false });
    // The shell: outer walls 2 cm inside the building's hole, and a ceiling
    // over the entry hall and the lounge. The pool terrace (x0 .. tx) is open
    // to the sky, with walls up to the roof on either side, and runs back to
    // the rear of the hotel (tz), where there's a low glass wall.
    const TZ0 = R.tz;
    push('wall', boxGeo(R.x0, y - 0.3, TZ0, R.x0 + 0.02, ROOF, ZL));
    push('wall', boxGeo(R.x1 - 0.02, y - 0.3, R.z0, R.x1, y + H, ZL));
    push('wall', boxGeo(R_FX0, y - 0.3, R.z0, R.x1, y + H, R.z0 + 0.02));
    push('white', boxGeo(R_FX0 - 0.06, y + H, R.z0, R.x1, y + H + 0.1, ZL));
    push('wall', boxGeo(R_FX0 - 0.06, y - 0.3, TZ0, R_FX0 + 0.06, ROOF, R.z0));
    push('wall', boxGeo(R_FX0 - 0.06, y + H, R.z0, R_FX0 + 0.06, ROOF, ZL));
    push('slab', boxGeo(R.x0, R.y0, TZ0, R_FX0 - 0.06, y - 0.3, TZ0 + 0.3)); // under the deck's edge
    // Floors: tiles round the pool, marble in the entry hall, wood in the room.
    const { x0: px0, x1: px1, z0: pz0, z1: pz1 } = POOL;
    push('deckTile', boxGeo(R.x0, y - 0.3, TZ0, R_FX0, y, pz0));
    push('deckTile', boxGeo(R.x0, y - 0.3, pz1, R_FX0, y, ZL));
    push('deckTile', boxGeo(R.x0, y - 0.3, pz0, px0, y, pz1));
    push('deckTile', boxGeo(px1, y - 0.3, pz0, R_FX0, y, pz1));
    push('marble', boxGeo(R_FX0, y - 0.3, R.z0, R_FX1, y, ZL));
    push('floorWood', boxGeo(R_FX1, y - 0.3, R.z0, R.x1, y, ZL));
    // The pool: a tiled basin sunk into the floor, with a white stone rim.
    const PD = 1.3;
    push('poolTile', boxGeo(px0, y - PD - 0.1, pz0, px1, y - PD, pz1));
    push('poolTile', boxGeo(px0 - 0.1, y - PD, pz0, px0, y - 0.3, pz1));
    push('poolTile', boxGeo(px1, y - PD, pz0, px1 + 0.1, y - 0.3, pz1));
    push('poolTile', boxGeo(px0, y - PD, pz0 - 0.1, px1, y - 0.3, pz0));
    push('poolTile', boxGeo(px0, y - PD, pz1, px1, y - 0.3, pz1 + 0.1));
    for (const [a, b, c, d] of [
      [px0 - 0.25, pz0 - 0.25, px1 + 0.25, pz0],
      [px0 - 0.25, pz1, px1 + 0.25, pz1 + 0.25],
      [px0 - 0.25, pz0, px0, pz1],
      [px1, pz0, px1 + 0.25, pz1],
    ]) push('white', boxGeo(a, y, b, c, y + 0.04, d));
    // A band of Talavera tiles along the terrace's west wall, and a white
    // coping along the tops of its side walls.
    push('tile', boxGeo(R.x0 + 0.02, y, TZ0 + 0.02, R.x0 + 0.03, y + 1.2, ZL));
    push('white', boxGeo(R.x0 - 0.05, ROOF, TZ0, R.x0 + 0.1, ROOF + 0.08, ZL));
    push('white', boxGeo(R_FX0 - 0.1, ROOF, TZ0, R_FX0 + 0.1, ROOF + 0.08, ZL));
    // The low glass wall at the back: a stone curb, glass panes, a rail on top.
    push('white', boxGeo(R.x0 + 0.02, y, TZ0, R_FX0 - 0.06, y + 0.12, TZ0 + 0.14));
    push('glass', boxGeo(R.x0 + 0.02, y + 0.12, TZ0 + 0.06, R_FX0 - 0.06, y + 1.1, TZ0 + 0.08));
    push('rail', boxGeo(R.x0 + 0.02, y + 1.08, TZ0 + 0.03, R_FX0 - 0.06, y + 1.14, TZ0 + 0.11));
    for (let x = R.x0 + 1.25; x < R_FX0 - 0.3; x += 1.25) push('rail', boxGeo(x - 0.025, y + 0.12, TZ0 + 0.045, x + 0.025, y + 1.08, TZ0 + 0.095));
    // Sun loungers along the back of the pool, facing it, with umbrellas.
    M.canvas = std({ color: 0xf2efe6, roughness: 0.9, side: THREE.DoubleSide });
    const lounger = (lx, lz) => {
      const g = new THREE.Group();
      const b = (w, h, d, bx, by, bz, m) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        o.position.set(bx, by, bz);
        g.add(o);
        return o;
      };
      b(0.7, 0.08, 1.3, 0, 0.32, 0.25, M.white);
      b(0.7, 0.08, 0.7, 0, 0.55, -0.62, M.white).rotation.x = 0.75; // the back, raised at the head end
      for (const [x, z] of [[-0.3, 0.8], [0.3, 0.8], [-0.3, -0.6], [0.3, -0.6]]) b(0.05, 0.3, 0.05, x, 0.15, z, M.wood);
      b(0.66, 0.05, 1.2, 0, 0.385, 0.25, M.sofa2);
      add(g, lx, y, lz);
      interact(g, {
        label: (h) => (h.distance < 3 ? 'Lie back on the lounger' : null),
        act: () => {
          // You face the pool (+z in the U's plan, which is -z in the world: yaw 0).
          ctx.sit({ eye: new THREE.Vector3(uX(lx), y + 0.95, uZ(lz - 0.35)), yaw: 0, pitch: 0.12, calm: true });
          ctx.toast('Sun on your face, the pool sparkling in front of you, and nothing but blue sky above. ¡Qué vida!', 4800);
        },
      });
      solid(R_K, lx - 0.4, lz - 1.05, lx + 0.4, lz + 0.95);
    };
    for (const x of [-8.0, -6.1, -4.2]) lounger(x, -0.25);
    for (const x of [-7.05, -5.15]) {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8), M.dark), x, y + 1.15, -1.25);
      add(new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.45, 12, 1, true), M.canvas), x, y + 2.3, -1.25);
      round(R_K, x, -1.25, 0.12);
    }
    const water = mesh(new THREE.PlaneGeometry(px1 - px0, pz1 - pz0), M.poolWater);
    water.rotation.x = -Math.PI / 2;
    water.position.set((px0 + px1) / 2, y - 0.14, (pz0 + pz1) / 2);
    api.poolWater = water;
    // Lights under the water.
    for (const z of [2.9, 5.9]) {
      const l = mesh(new THREE.CircleGeometry(0.14, 16), M.lit);
      l.position.set(px0 - 0.005 + 0.01, y - 0.8, z);
      l.rotation.y = Math.PI / 2;
    }
    // A ladder into the deep end.
    for (const dz of [-0.25, 0.25]) {
      const z = pz1 - 1.2 + dz;
      push('steel', boxGeo(px1 - 0.06, y - 1.0, z - 0.02, px1 - 0.02, y + 0.75, z + 0.02));
      push('steel', boxGeo(px1 - 0.06, y + 0.71, z - 0.02, px1 + 0.35, y + 0.75, z + 0.02));
      push('steel', boxGeo(px1 + 0.31, y, z - 0.02, px1 + 0.35, y + 0.75, z + 0.02));
    }
    for (const h of [-0.9, -0.6, -0.3]) push('steel', boxGeo(px1 - 0.12, y + h, pz1 - 1.45, px1 - 0.06, y + h + 0.03, pz1 - 0.95));
    interact(water, {
      label: (h) => (h.distance < 4 ? 'Dip your toes in' : null),
      act: () => {
        ctx.sound.whoosh && ctx.sound.whoosh();
        ctx.toast('Ooh, it’s warm! A heated pool out in the open air, twelve floors up — and you found the way in.', 4200);
      },
    });
    const ps = mesh(new THREE.PlaneGeometry(1.4, 0.32), plate('PISCINA · POOL', 640, 144, '#1f4f6a', '#ffffff'));
    ps.position.set(R.x0 + 0.04, y + 2.3, (pz0 + pz1) / 2);
    ps.rotation.y = Math.PI / 2;
    palm(R.x0 + 0.55, y, TZ0 + 0.55, R_K);
    palm(R.x0 + 0.6, y, ZL - 0.8, R_K);
    palm(R_FX0 - 0.6, y, TZ0 + 0.55, R_K);
    M.doorGlass = std({ color: 0xb8d4dc, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, depthWrite: false });
    // The entry hall runs the whole length of the pool, between two walls of
    // glass: on the left the pool side (open at the end to walk out onto the
    // deck), and on the right a row of sliding glass doors into the lounge.
    const W = 0.06;
    const OPEN0 = 5.9; // the pool opening
    const OPEN1 = 8.6;
    push('glass', boxGeo(R_FX0 - 0.01, y, R.z0, R_FX0 + 0.01, y + H, OPEN0));
    push('wall', boxGeo(R_FX0 - W, y, OPEN1, R_FX0 + W, y + H, ZL));
    push('wall', boxGeo(R_FX0 - W, y + 2.4, OPEN0, R_FX0 + W, y + H, OPEN1));
    for (const [y0, y1] of [[0, 0.06], [H - 0.06, H]]) push('rail', boxGeo(R_FX0 - 0.04, y + y0, R.z0, R_FX0 + 0.04, y + y1, OPEN0));
    for (const z of [R.z0 + 0.025, 1.9, 3.9, OPEN0 - 0.025]) push('rail', boxGeo(R_FX0 - 0.04, y, z - 0.025, R_FX0 + 0.04, y + H, z + 0.025));
    // Six glass panes in a row; the pair nearest the entrance is a door (a
    // sliding leaf over the opening, and the fixed pane it slides across).
    // Glass above them up to the ceiling.
    const DP = 1.25; // one pane's width
    const DZ0 = 1.15;
    const DZ1 = DZ0 + 6 * DP;
    const DH = 2.24;
    push('glass', boxGeo(R_FX1 - 0.01, y, R.z0, R_FX1 + 0.01, y + H, DZ0));
    push('glass', boxGeo(R_FX1 - 0.01, y, DZ1, R_FX1 + 0.01, y + H, ZL));
    push('glass', boxGeo(R_FX1 - 0.01, y + DH + 0.06, DZ0, R_FX1 + 0.01, y + H, DZ1)); // the transom
    push('rail', boxGeo(R_FX1 - 0.04, y + DH, DZ0, R_FX1 + 0.04, y + DH + 0.06, DZ1));
    push('rail', boxGeo(R_FX1 - 0.04, y, R.z0, R_FX1 + 0.04, y + 0.03, ZL)); // the sill (a low track)
    push('rail', boxGeo(R_FX1 - 0.04, y + H - 0.06, R.z0, R_FX1 + 0.04, y + H, ZL)); // the head
    for (const z of [R.z0 + 0.025, DZ0, DZ1, ZL - 0.025]) push('rail', boxGeo(R_FX1 - 0.04, y, z - 0.025, R_FX1 + 0.04, y + H, z + 0.025));
    const leaf = (fixed) => {
      const g = new THREE.Group();
      const part = (z0, y0, z1, y1, m, t = 0.025) => {
        const o = new THREE.Mesh(boxGeo(-t, y0, z0, t, y1, z1), m);
        o.userData.noShadow = true;
        g.add(o);
      };
      part(0, 0, 0.05, DH, M.rail); // the stiles
      part(DP - 0.05, 0, DP, DH, M.rail);
      part(0.05, 0, DP - 0.05, 0.08, M.rail); // the rails
      part(0.05, DH - 0.06, DP - 0.05, DH, M.rail);
      part(0.05, 0.08, DP - 0.05, DH - 0.06, M.doorGlass, 0.008);
      if (!fixed) {
        for (const sx of [-1, 1]) {
          const h = new THREE.Mesh(boxGeo(sx * 0.03, 0.75, 0.1, sx * 0.05, 1.5, 0.13), M.steel);
          g.add(h); // pull bars on both faces
        }
      }
      return g;
    };
    r1205.slides = [];
    for (let i = 0; i < 6; i++) {
      const z = DZ0 + i * DP;
      if (i !== 4) add(leaf(true), R_FX1, y, z); // a fixed pane
    }
    {
      const z = DZ0 + 4 * DP;
      const g = add(leaf(false), R_FX1 + 0.06, y, z); // the sliding leaf, on the lounge side
      r1205.slides.push({ g, z, open: 0, travel: DP - 0.06, at: [R_FX1, z + DP / 2], shut: [R_FX1 - W, z, R_FX1 + W, z + DP] });
    }
    r1205.fixedPanes = [[R.z0, DZ0 + 4 * DP], [DZ0 + 5 * DP, ZL]];
    // Ceiling lights.
    for (const [lx, lz] of [[-1.1, 7.3], [-1.1, 3.4], [2.2, 2.4], [2.2, 6.0], [7.0, 6.4], [6.2, 4.4], [7.9, 1.4]]) {
      push('lit', boxGeo(lx - 0.3, y + H - 0.02, lz - 0.3, lx + 0.3, y + H, lz + 0.3));
    }
    for (const [lx, lz, i, d] of [[5.4, 4.8, 13, 14], [6.4, 8.4, 3, 4]]) {
      const l = new THREE.PointLight(0xfff0dc, i, d, 1.4);
      l.position.set(lx, y + H - 0.4, lz);
      ug.add(l);
    }
    // Dark metal trim round the doorway, inside and out on the gallery.
    for (const [z0, z1] of [[ZL - 0.03, ZL], [ZL + 0.02, ZL + 0.05]]) {
      push('rail', boxGeo(R_DX - R_DW - 0.08, y, z0, R_DX - R_DW, y + R_DH + 0.1, z1));
      push('rail', boxGeo(R_DX + R_DW, y, z0, R_DX + R_DW + 0.08, y + R_DH + 0.1, z1));
      push('rail', boxGeo(R_DX - R_DW, y + R_DH, z0, R_DX + R_DW, y + R_DH + 0.1, z1));
    }
    // The name over the doors, on the gallery.
    const sign = mesh(new THREE.PlaneGeometry(1.2, 0.26), plate('LOUNGE', 640, 140));
    sign.position.set(R_DX, y + R_DH + 0.26, ZL + 0.06);

    // Two big glass doors, hinged at the sides and meeting in the middle;
    // they swing inwards.
    const leafOf = (dir) => {
      const g = new THREE.Group();
      const part = (x0, y0, z0, x1, y1, z1, m) => {
        const o = new THREE.Mesh(boxGeo(Math.min(dir * x0, dir * x1), y0, Math.min(z0, z1), Math.max(dir * x0, dir * x1), y1, Math.max(z0, z1)), m);
        o.userData.noShadow = true;
        g.add(o);
      };
      part(0.005, 0, -0.025, 0.07, R_DH - 0.01, 0.025, M.rail); // the stiles
      part(R_DW - 0.07, 0, -0.025, R_DW - 0.005, R_DH - 0.01, 0.025, M.rail);
      part(0.07, 0, -0.025, R_DW - 0.07, 0.14, 0.025, M.rail); // the rails
      part(0.07, R_DH - 0.08, -0.025, R_DW - 0.07, R_DH - 0.01, 0.025, M.rail);
      part(0.07, 0.14, -0.008, R_DW - 0.07, R_DH - 0.08, 0.008, M.doorGlass);
      for (const s of [-1, 1]) {
        part(R_DW - 0.2, 0.65, s * 0.045, R_DW - 0.17, 1.55, s * 0.06, M.steel); // long bar handles
        for (const hy of [0.75, 1.45]) part(R_DW - 0.195, hy, s * 0.025, R_DW - 0.175, hy + 0.03, s * 0.045, M.steel);
      }
      return g;
    };
    const hinges = [-1, 1].map((side) => {
      const h = new THREE.Group();
      h.add(leafOf(-side));
      add(h, R_DX + side * R_DW, y, ZL + 0.015);
      return h;
    });
    r1205.hinges = hinges;
    r1205.hinge = hinges[0];
    // The electronic lock beside it: a keypad with a light.
    const padTex = plateTex('', 128, 192, '#1a1c20');
    {
      const g = padTex.image.getContext('2d');
      g.fillStyle = '#1a1c20';
      g.fillRect(0, 0, 128, 192);
      g.fillStyle = '#9ab8c8';
      g.font = 'bold 22px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) {
        const t = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'][i];
        const cx = 28 + (i % 3) * 36;
        const cy = 62 + Math.floor(i / 3) * 34;
        g.strokeStyle = '#5a6a74';
        g.lineWidth = 2;
        g.strokeRect(cx - 14, cy - 13, 28, 26);
        g.fillText(t, cx, cy + 1);
      }
      padTex.needsUpdate = true;
    }
    const PX = R_DX + R_DW + 0.3;
    push('dark', boxGeo(PX - 0.08, y + 0.92, ZL + 0.02, PX + 0.08, y + 1.2, ZL + 0.045));
    const pad = mesh(new THREE.PlaneGeometry(0.13, 0.195), new THREE.MeshBasicMaterial({ map: padTex, toneMapped: false }));
    pad.position.set(PX, y + 1.05, ZL + 0.047);
    const led = mesh(new THREE.BoxGeometry(0.03, 0.015, 0.01), M.ledRed);
    led.position.set(PX, y + 1.175, ZL + 0.05);
    r1205.led = led;
    const padHit = hidden();
    padHit.scale.set(0.2, 0.32, 0.06);
    padHit.position.set(PX, y + 1.06, ZL + 0.05);
    const setLock = (unlocked) => {
      r1205.unlocked = unlocked;
      led.material = unlocked ? M.ledGreen : M.ledRed;
    };
    const openDoor = () => {
      r1205.target = 1;
      ctx.sound.click && ctx.sound.click();
    };
    const closeDoor = () => {
      r1205.target = 0;
      ctx.sound.click && ctx.sound.click();
    };
    interact(padHit, {
      label: (h) => (h.distance < 2.5 ? (r1205.target ? 'Electronic lock (unlocked)' : 'Tap the electronic lock') : null),
      act: () => {
        if (r1205.target) return;
        ctx.sound.beep && ctx.sound.beep();
        setLock(true);
        ctx.toast('Beep-beep! The light turns green and the lock clicks open.', 3200);
        setTimeout(openDoor, 450);
      },
    });
    const doorSpec = {
      label: (h) => {
        if (h.distance > 2.8) return null;
        if (r1205.target) return 'Close the doors';
        const inside = uZ(ctx.player().pos.z) < ZL;
        return inside || r1205.unlocked ? 'Open the doors' : 'Lounge (electronic lock)';
      },
      act: () => {
        if (r1205.target) return closeDoor();
        const inside = uZ(ctx.player().pos.z) < ZL;
        if (inside || r1205.unlocked) return openDoor();
        ctx.toast('The lounge has an electronic lock — tap the keypad beside the doors.', 3200);
      },
    };
    for (const h of hinges) interact(h, doorSpec);
    r1205.relock = () => setLock(false);

    // Colliders inside.
    solid(R_K, R.x0 - 0.3, TZ0, R.x0 + 0.08, ZL);
    solid(R_K, R.x1 - 0.08, R.z0, R.x1 + 0.3, ZL);
    solid(R_K, R_FX0, R.z0 - 0.3, R.x1, R.z0 + 0.08);
    solid(R_K, R_FX0 - 0.06, TZ0, R_FX0 + 0.06, R.z0);
    solid(R_K, R.x0, TZ0 - 0.3, R_FX0, TZ0 + 0.18); // the glass wall
    solid(R_K, R_FX0 - W, R.z0, R_FX0 + W, OPEN0);
    solid(R_K, R_FX0 - W, OPEN1, R_FX0 + W, ZL);
    for (const [z0, z1] of r1205.fixedPanes) solid(R_K, R_FX1 - W, z0, R_FX1 + W, z1);
    solid(R_K, px0 - 0.05, pz0 - 0.05, px1 + 0.05, pz1 + 0.05); // you can't fall in
    solid(R_K, px1, pz1 - 1.5, px1 + 0.4, pz1 - 0.9); // the ladder
  }
  // The door blocks the doorway while it's shut, and its open leaf the wall
  // beside it.
  const uBox = (x0, z0, x1, z1) => ({ x0: uX(x1), z0: uZ(z1), x1: uX(x0), z1: uZ(z0), off: true });
  const r1205Shut = uBox(R_DX - R_DW, ZL - 0.06, R_DX + R_DW, ZL + 0.1);
  const r1205Leaf = uBox(R_DX - R_DW - 0.1, ZL - R_DW - 0.05, R_DX - R_DW + 0.1, ZL - 0.05);
  const r1205Leaf2 = uBox(R_DX + R_DW - 0.1, ZL - R_DW - 0.05, R_DX + R_DW + 0.1, ZL - 0.05);
  const r1205Slides = r1205.slides.map((sl) => (sl.col = uBox(...sl.shut)));
  inU = false;

  // ======================= colliders for the gallery floors =======================
  inU = true;
  for (const key of ['gal', 6, 1, R_K]) {
    if (key === R_K) {
      solid(R_K, X0, 9.0, R_DX - R_DW, ZL + 0.08);
      solid(R_K, R_DX + R_DW, 9.0, XC, ZL + 0.08);
    } else solid(key, X0, 9.0, XC, ZL + 0.08);
    if (key === 6) {
      solid(6, X0, ZR - 0.08, VX0, ZR + 0.15);
      solid(6, VX1, ZR - 0.08, XC, ZR + 0.15);
    } else solid(key, X0, ZR - 0.08, XC, ZR + 0.2);
    solid(key, XC - 0.1, ZL, XC + 0.3, LIFT_Z - 0.55);
    solid(key, XC - 0.1, LIFT_Z + 0.55, XC + 0.3, portalZ0);
    solid(key, XC - 0.1, portalZ1, XC + 0.3, ZR);
    solid(key, X0 - 0.4, ZL, X0 + 0.08, ZR);
    if (key !== 1) {
      solid(key, X0, ZLR - 0.12, XR + 0.1, ZLR + 0.02);
      solid(key, X0, ZRR - 0.02, XR + 0.1, ZRR + 0.12);
      solid(key, XR - 0.02, ZLR - 0.12, XR + 0.12, ZRR + 0.12);
    }
  }

  // ======================= floor 1: the courtyard =======================
  const seat = (g, x, y, z, yaw, msg, task = 'lobby', label = 'Rest on the couch') => {
    if (inU) {
      x = uX(x);
      z = uZ(z);
      yaw += Math.PI;
    }
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    interact(g, {
      label: (h) => (h.distance < 3 ? label : null),
      act: () => {
        ctx.sit({ eye: new THREE.Vector3(x + fwd.x * 0.1, y + 1.05, z + fwd.z * 0.1), yaw: Math.atan2(-fwd.x, -fwd.z), pitch: msg ? 0.25 : 0, calm: true });
        if (task) ctx.complete(task);
        if (msg) ctx.toast(msg, 4800);
      },
    });
  };
  function sofa(x, y, z, yaw, mat, key, msg, task = 'lobby') {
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
    seat(g, x, y, z, yaw, msg, task);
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

  // ======================= room 1205: the lounge =======================
  // (In the U's plan, like the rest of 1205.) A kitchen along a partition,
  // with the bathroom behind it along the gallery wall, and in front of it
  // two couches, two tables with chairs and a pool table.
  {
    const y = levelY(R_K);
    const R = HOTEL_1205;
    const H = 2.85;
    const XE = R.x1; // the east wall
    M.felt = std({ color: 0x1f6a3a, roughness: 0.95 });
    M.ceramic = std({ color: 0xffffff, roughness: 0.2 });
    M.mirror = std({ color: 0xdfe8ee, metalness: 1, roughness: 0.05 });

    // --- the kitchen, along a partition wall; the bathroom is behind it ---
    const KB = 7.65; // the partition's kitchen face
    const KZ = KB - 0.65; // the front of the counters
    push('steel', boxGeo(3.9, y, KZ - 0.05, 4.58, y + 1.95, KB)); // the fridge
    push('dark', boxGeo(4.42, y + 0.95, KZ - 0.1, 4.47, y + 1.65, KZ - 0.05));
    push('dark', boxGeo(3.9, y + 1.3, KZ - 0.06, 4.58, y + 1.31, KZ - 0.05));
    push('wood', boxGeo(4.6, y, KZ, XE - 0.02, y + 0.86, KB)); // cupboards
    push('marble', boxGeo(4.6, y + 0.86, KZ - 0.05, XE - 0.02, y + 0.92, KB)); // the counter
    for (let x = 5.2; x < XE - 0.1; x += 0.6) push('dark', boxGeo(x - 0.005, y + 0.08, KZ - 0.006, x + 0.005, y + 0.8, KZ));
    push('tile', boxGeo(4.6, y + 0.92, KB - 0.01, XE - 0.02, y + 1.55, KB)); // backsplash
    push('steel', boxGeo(5.6, y + 0.92, KZ + 0.1, 6.4, y + 0.926, KZ + 0.5)); // the sink
    push('steel', boxGeo(5.97, y + 0.92, KZ + 0.5, 6.03, y + 1.25, KZ + 0.56));
    push('steel', boxGeo(5.97, y + 1.21, KZ + 0.3, 6.03, y + 1.25, KZ + 0.56));
    push('dark', boxGeo(7.2, y + 0.92, KZ + 0.04, 7.9, y + 0.93, KB - 0.04)); // the stove
    for (const bx of [7.38, 7.72]) {
      for (const bz of [KZ + 0.2, KZ + 0.45]) {
        const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 20), M.steel), bx, y + 0.935, bz);
        ring.rotation.x = -Math.PI / 2;
      }
    }
    push('steel', boxGeo(7.15, y + 1.75, KZ + 0.15, 7.95, y + 1.95, KB)); // the hood
    push('steel', boxGeo(7.4, y + 1.95, KZ + 0.4, 7.7, y + H, KB));
    push('wood', boxGeo(4.6, y + 1.55, KZ + 0.3, 7.15, y + 2.25, KB)); // wall cupboards
    push('wood', boxGeo(7.95, y + 1.55, KZ + 0.3, XE - 0.02, y + 2.25, KB));
    const fridge = hidden();
    fridge.scale.set(0.68, 1.9, 0.1);
    fridge.position.set(4.24, y + 0.97, KZ - 0.06);
    interact(fridge, {
      label: (h) => (h.distance < 2.5 ? 'Open the fridge' : null),
      act: () => {
        ctx.sound.click && ctx.sound.click();
        ctx.toast('Inside: jarritos, a jug of agua de jamaica, limes, salsa verde and a stack of tortillas.', 4200);
      },
    });
    solid(R_K, 3.85, KZ - 0.12, XE, KB);

    // --- the bathroom, behind the kitchen (between its partition and the
    // gallery wall), with its door at the west end ---
    const BW = 3.8; // its west wall
    const BZ = KB + 0.1; // the partition's bathroom face
    const BD0 = 8.05; // its doorway (in the west wall)
    const BD1 = 8.85;
    push('wall', boxGeo(BW - 0.05, y, KB, XE, y + H, BZ)); // the partition
    push('wall', boxGeo(BW - 0.05, y, BZ, BW + 0.05, y + H, BD0));
    push('wall', boxGeo(BW - 0.05, y, BD1, BW + 0.05, y + H, ZL));
    push('wall', boxGeo(BW - 0.05, y + 2.1, BD0, BW + 0.05, y + H, BD1));
    push('frame', boxGeo(BW - 0.08, y, BD0 - 0.08, BW - 0.05, y + 2.18, BD0));
    push('frame', boxGeo(BW - 0.08, y, BD1, BW - 0.05, y + 2.18, BD1 + 0.08));
    push('frame', boxGeo(BW - 0.08, y + 2.1, BD0, BW - 0.05, y + 2.18, BD1));
    push('door', boxGeo(BW + 0.05, y, BD1 + 0.02, BW + 0.85, y + 2.08, BD1 + 0.06)); // standing open
    push('marble', boxGeo(BW + 0.05, y, BZ, XE - 0.02, y + 0.006, ZL - 0.02));
    push('tile', boxGeo(BW + 0.05, y, ZL - 0.03, XE - 0.02, y + 1.2, ZL - 0.02));
    push('tile', boxGeo(XE - 0.03, y, BZ, XE - 0.02, y + 1.2, ZL - 0.02));
    push('lit', boxGeo(5.9, y + H - 0.02, BZ + 0.3, 6.9, y + H, ZL - 0.3));
    // A walk-in shower at the east end.
    const SX = 7.75;
    push('ceramic', boxGeo(SX, y, BZ, XE - 0.03, y + 0.06, ZL - 0.03));
    push('glass', boxGeo(SX - 0.02, y + 0.06, BZ, SX, y + 2.0, BZ + 0.75));
    push('steel', boxGeo(XE - 0.07, y + 1.0, 8.4, XE - 0.03, y + 2.05, 8.44));
    push('steel', boxGeo(XE - 0.3, y + 2.01, 8.4, XE - 0.03, y + 2.05, 8.44));
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), M.steel), XE - 0.3, y + 1.99, 8.42);
    const shower = hidden();
    shower.scale.set(1.2, 2.0, 1.3);
    shower.position.set(8.4, y + 1.0, 8.45);
    interact(shower, {
      label: (h) => (h.distance < 2.5 ? 'Turn on the shower' : null),
      act: () => {
        ctx.sound.whoosh && ctx.sound.whoosh();
        ctx.toast('Hot water rains down from the big shower head. Ahh. (You turn it off again.)', 3600);
      },
    });
    // The toilet against the gallery wall, facing the partition.
    const toilet = new THREE.Group();
    {
      const p = (geo, px, py, pz) => add(new THREE.Mesh(geo, M.ceramic), px, py, pz, toilet);
      p(new THREE.CylinderGeometry(0.2, 0.16, 0.4, 18), 0, 0.2, 0);
      p(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 18), 0, 0.42, 0);
      p(new THREE.BoxGeometry(0.2, 0.42, 0.44), 0.24, 0.62, 0);
    }
    toilet.rotation.y = -Math.PI / 2; // the tank against the wall
    add(toilet, 6.7, y, ZL - 0.36);
    interact(toilet, {
      label: (h) => (h.distance < 2.5 ? 'Flush the toilet' : null),
      act: () => {
        ctx.sound.whoosh && ctx.sound.whoosh();
        ctx.toast('Whoooosh!', 1800);
      },
    });
    // A vanity with a basin, and a mirror on the partition.
    push('wood', boxGeo(4.9, y, BZ, 5.9, y + 0.82, BZ + 0.5));
    push('ceramic', boxGeo(4.88, y + 0.82, BZ, 5.92, y + 0.86, BZ + 0.52));
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.12, 20), M.ceramic), 5.4, y + 0.92, BZ + 0.28);
    push('steel', boxGeo(5.37, y + 0.86, BZ + 0.02, 5.43, y + 1.12, BZ + 0.06));
    push('steel', boxGeo(5.37, y + 1.08, BZ + 0.02, 5.43, y + 1.12, BZ + 0.17));
    push('mirror', boxGeo(4.95, y + 1.2, BZ, 5.85, y + 2.0, BZ + 0.015));
    // Its colliders.
    solid(R_K, BW - 0.08, KB, XE, BZ + 0.03);
    solid(R_K, BW - 0.08, BZ, BW + 0.08, BD0);
    solid(R_K, BW - 0.08, BD1, BW + 0.08, ZL);
    solid(R_K, BW + 0.05, BD1, BW + 0.9, BD1 + 0.1);
    solid(R_K, SX - 0.05, BZ, SX + 0.03, BZ + 0.78);
    solid(R_K, 6.45, ZL - 0.62, 6.95, ZL);
    solid(R_K, 4.88, BZ, 5.92, BZ + 0.54);
    // --- the lounge: two couches facing each other across a coffee table,
    // each on its own rug (the far one is across the table from the pool table) ---
    const LX = 6.2;
    const LZ = 4.4;
    for (const [rz, map] of [[LZ - 0.95, T.rug()], [LZ + 0.95, T.sarape()]]) {
      const rug = add(new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.5), std({ map, roughness: 1 })), LX, y + 0.008, rz);
      rug.rotation.x = -Math.PI / 2;
    }
    sofa(LX, y, LZ - 1.15, 0, M.sofa, R_K, null, null);
    sofa(LX, y, LZ + 1.15, Math.PI, M.sofa2, R_K, null, null);
    add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.6), M.wood), LX, y + 0.4, LZ);
    add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.37, 0.5), M.dark), LX, y + 0.185, LZ);
    solid(R_K, LX - 0.57, LZ - 0.32, LX + 0.57, LZ + 0.32);

    // --- two tables with chairs ---
    function chair(x, z, yaw) {
      const g = new THREE.Group();
      const b = (w, h, d, bx, by, bz, m) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        o.position.set(bx, by, bz);
        g.add(o);
      };
      b(0.44, 0.05, 0.44, 0, 0.45, 0, M.wood);
      b(0.44, 0.48, 0.04, 0, 0.72, -0.2, M.wood);
      for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) b(0.04, 0.45, 0.04, lx, 0.225, lz, M.dark);
      b(0.4, 0.04, 0.4, 0, 0.49, 0.01, M.sofa);
      g.rotation.y = yaw;
      add(g, x, y, z);
      seat(g, x, y, z, yaw, null, null, 'Sit at the table');
      round(R_K, x, z, 0.24);
    }
    // Two little tables with chairs on the pool deck, between the entry and the water.
    for (const cz of [2.3, 4.7]) {
      const cx = -3.45;
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 24), M.white), cx, y + 0.72, cz);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 10), M.steel), cx, y + 0.35, cz);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 20), M.steel), cx, y + 0.015, cz);
      round(R_K, cx, cz, 0.42);
      chair(cx - 0.68, cz, Math.PI / 2);
      chair(cx + 0.68, cz, -Math.PI / 2);
    }
    for (const [cx, cz] of [[2.2, 6.0], [7.9, 1.4]]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), M.wood), cx, y + 0.74, cz);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 10), M.dark), cx, y + 0.36, cz);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 20), M.dark), cx, y + 0.015, cz);
      solid(R_K, cx - 0.47, cz - 0.47, cx + 0.47, cz + 0.47);
      chair(cx - 0.68, cz, Math.PI / 2);
      chair(cx + 0.68, cz, -Math.PI / 2);
      chair(cx, cz - 0.68, 0);
      chair(cx, cz + 0.68, Math.PI);
    }

    // --- the pool table ---
    const PX = 2.6;
    const PZ = 1.95;
    const FW = 1.12; // half the felt's length and width
    const FD = 0.56;
    push('wood', boxGeo(PX - 1.27, y + 0.62, PZ - 0.71, PX + 1.27, y + 0.78, PZ + 0.71));
    push('felt', boxGeo(PX - FW, y + 0.78, PZ - FD, PX + FW, y + 0.8, PZ + FD));
    push('wood', boxGeo(PX - 1.27, y + 0.78, PZ - 0.71, PX + 1.27, y + 0.85, PZ - FD));
    push('wood', boxGeo(PX - 1.27, y + 0.78, PZ + FD, PX + 1.27, y + 0.85, PZ + 0.71));
    push('wood', boxGeo(PX - 1.27, y + 0.78, PZ - FD, PX - FW, y + 0.85, PZ + FD));
    push('wood', boxGeo(PX + FW, y + 0.78, PZ - FD, PX + 1.27, y + 0.85, PZ + FD));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) push('wood', boxGeo(PX + sx * 1.05 - 0.08, y, PZ + sz * 0.5 - 0.08, PX + sx * 1.05 + 0.08, y + 0.62, PZ + sz * 0.5 + 0.08));
    }
    const pocketGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.012, 16);
    for (const [ox, oz] of [[-FW, -FD], [0, -FD], [FW, -FD], [-FW, FD], [0, FD], [FW, FD]]) {
      add(new THREE.Mesh(pocketGeo, M.dark), PX + ox * 0.98, y + 0.806, PZ + oz * 0.97);
    }
    // A cue lying along the far rail, and a lamp hanging over the table.
    const cue = add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 1.45, 8), M.wood), PX, y + 0.87, PZ + 0.635);
    cue.rotation.z = Math.PI / 2;
    push('dark', boxGeo(PX - 0.75, y + 1.95, PZ - 0.18, PX + 0.75, y + 2.1, PZ + 0.18));
    push('lit', boxGeo(PX - 0.7, y + 1.94, PZ - 0.14, PX + 0.7, y + 1.95, PZ + 0.14));
    for (const sx of [-0.6, 0.6]) push('dark', boxGeo(PX + sx - 0.005, y + 2.1, PZ - 0.005, PX + sx + 0.005, y + H, PZ + 0.005));
    // The balls, racked; play a shot and they scatter (and maybe one drops).
    const BR = 0.0285;
    const COLORS = [0xffffff, 0xf2c814, 0x1f4fb8, 0xd0281e, 0x5a2a8a, 0xf07a18, 0x1f7a3a, 0x7a1f24, 0x111111,
      0xf2c814, 0x1f4fb8, 0xd0281e, 0x5a2a8a, 0xf07a18, 0x1f7a3a, 0x7a1f24];
    const ballGeo = new THREE.SphereGeometry(BR, 14, 10);
    const balls = COLORS.map((c) => add(new THREE.Mesh(ballGeo, std({ color: c, roughness: 0.15 })), PX, y + 0.8 + BR, PZ));
    const rack = () => {
      balls[0].position.set(PX - 0.6, y + 0.8 + BR, PZ);
      balls[0].visible = true;
      let n = 1;
      for (let row = 0; row < 5; row++) {
        for (let j = 0; j <= row; j++) {
          const b = balls[[1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15][n - 1]];
          b.position.set(PX + 0.5 + row * BR * 1.74, y + 0.8 + BR, PZ + (j - row / 2) * BR * 2.02);
          b.visible = true;
          n++;
        }
      }
    };
    rack();
    let racked = true;
    const table = hidden();
    table.scale.set(2.54, 0.3, 1.42);
    table.position.set(PX, y + 0.72, PZ);
    interact(table, {
      label: (h) => (h.distance < 3 ? (racked ? 'Break!' : 'Rack the balls') : null),
      act: () => {
        ctx.sound.click && ctx.sound.click();
        if (!racked) {
          rack();
          racked = true;
          ctx.toast('You rack the balls up again.', 2200);
          return;
        }
        racked = false;
        const spots = [];
        for (const b of balls) {
          let x;
          let z;
          for (let tries = 0; tries < 30; tries++) {
            x = PX + (Math.random() * 2 - 1) * (FW - BR - 0.04);
            z = PZ + (Math.random() * 2 - 1) * (FD - BR - 0.04);
            if (spots.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > BR * 2.4)) break;
          }
          spots.push([x, z]);
          b.position.set(x, y + 0.8 + BR, z);
        }
        const sunk = Math.floor(Math.random() * 3);
        const names = [];
        for (let i = 0; i < sunk; i++) {
          const k = 1 + Math.floor(Math.random() * 15);
          if (balls[k].visible && k !== 8) {
            balls[k].visible = false;
            names.push(k);
          }
        }
        ctx.toast(names.length ? `Crack! The balls scatter — and the ${names.join(' and the ')} ${names.length > 1 ? 'drop' : 'drops'} into a pocket!` : 'Crack! The balls scatter across the felt. Nothing drops this time.', 4000);
      },
    });
    solid(R_K, PX - 1.3, PZ - 0.74, PX + 1.3, PZ + 0.74);
  }

  inU = false;

  // ======================= floor 0: the lobby =======================
  {
    const y = L0;
    const H = 2.85;
    const { x0, x1, z0, z1 } = LB;
    push('marble', boxGeo(x0, y - 0.1, z0, x1, y + 0.005, z1));
    push('white', boxGeo(x0, y + H, z0, x1, y + H + 0.1, z1));
    // (The walls stand 2 cm inside the building's own faces so they don't flicker.)
    push('wall', boxGeo(x0, y, z0, x0 + 0.02, y + H, z1)); // west
    const hall = HOTEL_STAIR_HALL;
    push('wall', boxGeo(x0, y, z1 - 0.02, hall.x0, y + H, z1)); // south, with stairs passage
    push('wall', boxGeo(hall.x1, y, z1 - 0.02, x1, y + H, z1));
    push('wall', boxGeo(hall.x0, y + 2.35, z1 - 0.02, hall.x1, y + H, z1));
    push('wall', boxGeo(x1 - 0.02, y, z0, x1, y + H, -0.55)); // east, with elevator 1
    push('wall', boxGeo(x1 - 0.02, y, 0.55, x1, y + H, z1));
    push('wall', boxGeo(x1 - 0.02, y + 2.2, -0.55, x1, y + H, 0.55));
    elevatorFrame(x1 - 0.02, y, 0);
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
        ctx.toast('“¡Buenas tardes! Welcome to Air BnB. You’re in Suite 602 on the sixth floor — your key card is in your backpack.”', 6500);
      },
    });
    // A couch along the south wall, facing the front doors, with a low table.
    sofa(-1.82, y, z1 - 0.55, Math.PI, M.sofa, 0, null);
    add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 0.55), M.wood), -1.82, y + 0.2, z1 - 1.55);
    solid(0, -2.39, z1 - 1.85, -1.25, z1 - 1.25);
    const rug = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.6), std({ map: T.rug(), roughness: 1 })), -1.05, y + 0.008, -2.5);
    rug.rotation.x = -Math.PI / 2;
    palm(-2.65, y, z0 + 0.55, 0);
    palm(0.55, y, z0 + 0.55, 0);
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
    solid(0, x0, z1 - 0.05, hall.x0, z1 + 0.3);
    solid(0, hall.x1, z1 - 0.05, x1, z1 + 0.3);
    solid(0, x1 - 0.05, z0, x1 + 0.3, -0.55);
    solid(0, x1 - 0.05, 0.55, x1 + 0.3, z1);
    solid(0, x0, z0 - 0.05, DX0, z0 + 0.08);
    solid(0, DX1, z0 - 0.05, x1, z0 + 0.08);

    // The passage runs under the gallery, then turns west to the bottom stair
    // landing.
    const TX = hall.turnX; // the stairs' doorway
    const pz0 = uZ(portalZ1);
    const pz1 = uZ(portalZ0);
    for (const [ax, az, bx, bz] of [
      [hall.x0, hall.z0, hall.x1, hall.turnZ1],
      [TX, hall.turnZ0, hall.x0, hall.turnZ1],
    ]) {
      push('marble', boxGeo(ax, y - 0.1, az, bx, y + 0.005, bz));
      push('white', boxGeo(ax, y + H - 0.04, az, bx, y + H, bz));
    }
    for (const [ax, az, bx, bz] of [
      [hall.x1 - 0.04, hall.z0, hall.x1, hall.turnZ1],
      [hall.x0, hall.z0, hall.x0 + 0.04, hall.turnZ0 + 0.04],
      [TX, hall.turnZ0, hall.x0, hall.turnZ0 + 0.04],
      [TX, hall.turnZ1 - 0.04, hall.x1, hall.turnZ1],
      [TX, hall.turnZ0, TX + 0.08, pz0],
      [TX, pz1, TX + 0.08, hall.turnZ1],
    ]) {
      push('wall', boxGeo(ax, y, az, bx, y + H, bz));
      solid(0, ax, az, bx, bz);
    }
    push('wall', boxGeo(TX, y + 2.45, pz0, TX + 0.08, y + H, pz1));
    const lobbyStairs = mesh(new THREE.PlaneGeometry(1.4, 0.24), plate('ESCALERAS / STAIRS', 640, 144));
    lobbyStairs.position.set((hall.x0 + hall.x1) / 2, y + 2.55, z1 - 0.032);
    lobbyStairs.rotation.y = Math.PI;
    for (const [x, z] of [[0.08, 5.6], [0.08, 9.2], [-3.4, 10.8], [-7.8, 10.8]]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.25), M.sconce), x, y + H - 0.06, z);
    }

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

  // The roof: just a cap over the elevator shaft (there's no floor 13).
  inU = true;
  push('slab', boxGeo(XC, ROOF, LIFT_Z - 0.85, XC + 1.85, ROOF + 0.2, LIFT_Z + 0.85));
  inU = false;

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
    b(0, -0.05, -CAB_SIDE, CAB_BACK, 0.02, CAB_SIDE, M.marble);
    b(0, 2.4, -CAB_SIDE, CAB_BACK, 2.45, CAB_SIDE, M.white);
    b(0.3, 2.38, -0.5, 1.3, 2.4, 0.5, M.lit);
    b(CAB_BACK, 0, -cabHalfWidth, cabDepth, 2.45, cabHalfWidth, M.steel);
    b(0, 0, CAB_SIDE, CAB_BACK, 2.45, cabHalfWidth, M.steel);
    b(0, 0, -cabHalfWidth, CAB_BACK, 2.45, -CAB_SIDE, M.steel);
    b(0.0, 0, -CAB_SIDE, 0.06, 2.45, -0.55, M.steel);
    b(0.0, 0, 0.55, 0.06, 2.45, CAB_SIDE, M.steel);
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
    for (let k = 0; k <= MAX_K; k++) {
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
  panel.position.set(0.32, 1.35, CAB_SIDE - 0.01);
  panel.rotation.y = Math.PI;
  cab.add(panel);
  // Each button has its own (invisible) target, so you can aim at a floor.
  for (let k = 0; k <= MAX_K; k++) {
    const col = k % 2;
    const row = 6 - Math.floor(k / 2);
    const bx = 0.32 + 0.15 - (80 + col * 96) / 256 * 0.3;
    const by = 1.35 + 0.3 - (120 + row * 54) / 512 * 0.6;
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), new THREE.MeshBasicMaterial());
    t.visible = false;
    t.position.set(bx, by, CAB_SIDE - 0.015);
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
  for (let k = 0; k <= MAX_K; k++) {
    const o = cabAt(k);
    const halves = [-1, 1].map((s) => {
      // Keep both sliding doors behind the trim and clear of the cab's front.
      const d = mesh(new THREE.BoxGeometry(0.012, 2.2, 0.55), M.steel);
      d.position.set(o.x - 0.01 * cabSign(k), o.y + 1.1, o.z + s * 0.275);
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
    const s = cabSign(k);
    cab.position.copy(o);
    cab.rotation.y = s > 0 ? 0 : Math.PI;
    outDispTex.redraw(String(k));
    const set = (c, x0, z0, x1, z1) => Object.assign(c, {
      x0: o.x + Math.min(s * x0, s * x1), x1: o.x + Math.max(s * x0, s * x1),
      z0: o.z + Math.min(s * z0, s * z1), z1: o.z + Math.max(s * z0, s * z1),
    });
    set(cabCols[0], 1.58, -0.9, 1.8, 0.9);
    set(cabCols[1], 0, 0.78, 1.8, 0.95);
    set(cabCols[2], 0, -0.95, 1.8, -0.78);
    set(cabCols[3], -0.08, 0.55, 0.06, 0.95);
    set(cabCols[4], -0.08, -0.95, 0.06, -0.55);
  }
  function placeDoorCol() {
    const o = cabAt(state.level);
    const s = cabSign(state.level);
    Object.assign(doorCol, { x0: o.x + Math.min(-0.1 * s, 0.02 * s), x1: o.x + Math.max(-0.1 * s, 0.02 * s), z0: o.z - 0.55, z1: o.z + 0.55 });
  }
  placeCab(OUR_K);
  const insideCab = (p) => {
    const o = cabAt(lift.k);
    const s = cabSign(lift.k);
    const dx = s * (p.x - o.x);
    return state.level === lift.k && dx > -0.05 && dx < CAB_BACK && Math.abs(p.z - o.z) < CAB_SIDE;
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
      // Keep your place in the cab, which may face the other way now.
      const sa = cabSign(from);
      const sb = cabSign(to);
      const yaw = pl.yaw + (sa === sb ? 0 : Math.PI);
      const pitch = pl.pitch;
      setLevel(to);
      pl.place({ x: b.x + sb * sa * (p.x - a.x), z: b.z + sb * sa * (p.z - a.z), yaw, pitch });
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
    else if (k === OUR_K) ctx.toast('Floor 6. Suite 602 is the middle door on your left as you step out.', 3200);
    else if (k === R_K) ctx.toast('Floor 12, the top floor. Every door is locked… except the lounge, behind the glass doors.', 4200);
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
  inU = true;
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
  inU = false;
  const FAR = -9999;
  function moveFollowers(k) {
    const o = cabAt(k);
    const s = cabSign(k);
    callBtn.position.set(o.x - 0.05 * s, o.y + 1.1, o.z + 0.78 * s);
    outDisp.position.set(o.x - 0.04 * s, o.y + 2.55, o.z);
    outDisp.rotation.y = -s * Math.PI / 2;
    outDispTex.redraw(String(lift.k));
    const gallery = k >= 1 && k <= MAX_K;
    const y = levelY(k);
    doorProxies.forEach(({ pr, side, i }, n) => {
      const pl = plateMeshes[n];
      const x = side === 'L' ? LEFT_X[i] : RIGHT_X[i];
      const ours = k === OUR_K && side === 'R' && i === 1;
      if (!gallery || ours) {
        pr.position.y = FAR;
        pl.position.y = FAR;
        return;
      }
      const opens = k === R_K && side === 'L' && i === 1; // 1205: see its own door
      // 01-03 are on the suite's side (seen from the world, west to east).
      const num = `${k}0${side === 'R' ? i + 1 : 6 - i}`;
      pr.userData.num = num;
      pr.position.set(x, opens ? FAR : y + 1.075, side === 'L' ? ZL + 0.08 : ZR - 0.08);
      pl.material.map.redraw(num);
      pl.position.set(side === 'L' ? x + 0.85 : x - 0.85, opens ? FAR : y + 1.55, side === 'L' ? ZL + 0.025 : ZR - 0.025);
      pl.rotation.y = side === 'L' ? 0 : Math.PI;
    });
    lift2.position.set(XC - 0.08, gallery ? y + 1.1 : FAR, LIFT2_Z);
  }

  // ======================= levels =======================
  const suiteSaved = new Map();
  function setLevel(k, onStairs = false) {
    if (!onStairs) stairProgress = null;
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
  inU = true;
  for (const [key, list] of Object.entries(ugeos)) mesh(mergeGeometries(list), M[key]);
  inU = false;

  // The same x/z positions occur on every turn. Keep an unwrapped angle so
  // the player can walk either way and step off at any landing.
  function limit(world, radius) {
    if (state.level === OUR_K && world.z < WZ - 0.5) return; // in the suite
    const pos = { x: uX(world.x), z: uZ(world.z) };
    const before = stairProgress;
    limitU(pos, radius);
    if (stairProgress !== null || before !== null) {
      world.x = uX(pos.x);
      world.z = uZ(pos.z);
    }
  }
  function limitU(pos, radius) {
    let x = pos.x - STAIR_CENTER_X;
    let z = pos.z - STAIR_CENTER_Z;
    const opening = STAIR_PORTAL - radius;
    if (stairProgress === null) {
      if (pos.x < STAIR_ENTRY_X || pos.x > XC + 0.22 || Math.abs(z) > opening) return;
      stairProgress = (MAX_K - state.level) * TURN;
    }

    const inner = STAIR_INNER + radius;
    const outer = STAIR_OUTER - radius;
    const clamp = THREE.MathUtils.clamp;
    // The bridge is the only opening in the outer guardrail.
    if (x < -outer && Math.abs(z) <= opening + 0.06) {
      z = clamp(z, -opening, opening);
    } else {
      x = clamp(x, -outer, outer);
      z = clamp(z, -outer, outer);
      if (Math.abs(x) < inner && Math.abs(z) < inner) {
        if (Math.abs(x) >= Math.abs(z)) x = x < 0 ? -inner : inner;
        else z = z < 0 ? -inner : inner;
      }
    }
    const change = Math.atan2(z, -x) - stairProgress;
    stairProgress += Math.atan2(Math.sin(change), Math.cos(change));
    // Block the closed ends of the staircase at floor 12 and the lobby.
    if (stairProgress < 0 || stairProgress > MAX_K * TURN) x = Math.min(x, -inner);
    pos.x = STAIR_CENTER_X + x;
    pos.z = STAIR_CENTER_Z + z;

    if (x <= -STAIR_INNER) {
      const floor = MAX_K - Math.round(stairProgress / TURN);
      if (floor !== state.level) setLevel(floor, true);
      if (pos.x < STAIR_ENTRY_X) stairProgress = null;
    }
  }

  // Where the floor is under you on each level.
  function floorAt(x, z) {
    if (stairProgress !== null && uX(x) >= STAIR_ENTRY_X) {
      const dx = uX(x) - STAIR_CENTER_X;
      const dz = uZ(z) - STAIR_CENTER_Z;
      if (dx <= -STAIR_INNER) return levelY(state.level);
      const startY = levelY(MAX_K - Math.floor(stairProgress / TURN));
      if (dx >= STAIR_INNER && Math.abs(dz) >= STAIR_INNER) {
        return startY - (dz > 0 ? 1 : 2) * FLIGHT_STEPS * STEP_RISE;
      }
      const flight = dz > STAIR_INNER ? 0 : dz < -STAIR_INNER ? 2 : 1;
      const run = flight === 0 ? dx : flight === 1 ? -dz : -dx;
      const step = THREE.MathUtils.clamp(1 + Math.floor((run + STAIR_INNER) / TREAD_DEPTH), 1, FLIGHT_STEPS);
      return startY - (flight * FLIGHT_STEPS + step) * STEP_RISE;
    }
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
    // Room 1205's door swings open or shut, and locks itself again when shut.
    {
      const was = r1205.open;
      r1205.open += (r1205.target - r1205.open) * (1 - Math.exp(-dt * 4));
      r1205.hinges[0].rotation.y = r1205.open * 1.62;
      r1205.hinges[1].rotation.y = -r1205.open * 1.62;
      const here = state.level === R_K;
      r1205Shut.off = !here || r1205.open > 0.6;
      r1205Leaf.off = !here || r1205.open < 0.6;
      r1205Leaf2.off = r1205Leaf.off;
      // The lounge's sliding glass doors open when you're near them.
      const pp = ctx.player().pos;
      for (const sl of r1205.slides) {
        const near = here && Math.hypot(uX(pp.x) - sl.at[0], uZ(pp.z) - sl.at[1]) < 1.6;
        sl.open += ((near ? 1 : 0) - sl.open) * (1 - Math.exp(-dt * 5));
        sl.g.position.z = sl.z + sl.open * sl.travel; // (in the U's plan)
        sl.col.off = !here || sl.open > 0.7;
      }
      if (r1205.target === 0 && was > 0.02 && r1205.open <= 0.02 && r1205.unlocked) r1205.relock();
      if (api.poolWater) api.poolWater.position.y = levelY(R_K) - 0.14 + Math.sin(t * 1.3) * 0.006;
    }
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
    colliders: [...keyed.map(([, c]) => c), ...cabCols, doorCol, r1205Shut, r1205Leaf, r1205Leaf2, ...r1205Slides],
    r1205,
    state,
    lift,
    setLevel,
    ride,
    call,
    floorAt,
    limit,
    update,
  });
  return api;
}
