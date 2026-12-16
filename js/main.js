import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildRoom, SUITE_SPAWN } from './room.js';
import { buildAtrium } from './atrium.js';
import { buildWorld } from './city.js';
import { buildArena, ARENA_SPAWN } from './arena.js';
import { buildAviary, AVIARY_SPAWN, BIRDS } from './aviary.js';
import { buildPandas, PANDA_SPAWN } from './pandas.js';
import { buildCoastal, COASTAL_COINS, COASTAL_SPAWN } from './coastal.js';
import { buildAxolotls, AXOLOTL_COINS, AXOLOTL_SPAWN } from './axolotls.js';
import { buildCastle, CASTLE_SPAWN } from './castle.js';
import { buildPesos } from './pesos.js';
import { buildForest, FOREST_SPAWN } from './forest.js';
import { buildTropical, TROPICAL_SPAWN } from './tropical.js';
import { buildAtm, ATM_SPAWN } from './atm.js';
import { buildBandera, BANDERA_SPAWN, TOYS } from './bandera.js';
import { bargainBoatFare, BOAT_OPENING_FARE, buildXochimilco, XOCHIMILCO_SPAWN } from './xochimilco.js';
import { buildPark, PARK_SPAWN } from './park.js';
import { Player } from './player.js';
import { Sound } from './audio.js';
import { MASKS, maskFace, drawPanda } from './textures.js';

const $ = (s) => document.querySelector(s);
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);

const HOTEL_TASKS = [
  ['curtains', 'Open the living room curtains'],
  ['balcony', 'Step out onto the balcony'],
  ['tv', 'Turn on the TV'],
  ['couch', 'Relax on the big couch'],
  ['dine', 'Sit at the dining table'],
  ['coffee', 'Make a coffee in the kitchen'],
  ['fridge', 'Check the fridge'],
  ['lamp', 'Switch on a bedside lamp'],
  ['bed', 'Lie down on a bed'],
  ['closet', 'Find the secret bathroom'],
  ['sink', 'Wash your hands'],
  ['lock', 'Lock the front door'],
  ['lobby', 'Ride the elevator down and rest on a couch'],
  ['street', 'Walk down the front steps to the street'],
  ['night', 'See the city at night'],
];
const ARENA_TASKS = [
  ['mask', 'Buy a luchador mask'],
  ['wear', 'Put on your mask'],
  ['snacks', 'Grab a snack'],
  ['bell', 'Ring the bell'],
  ['ring', 'Climb into the ring'],
  ['ropes', 'Bounce off the ropes'],
  ['turnbuckle', 'Climb a turnbuckle'],
  ['lights', 'Start the light show'],
  ['fans', 'Let the fans in'],
  ['seat', 'Take a seat in the stands'],
];
const AVIARY_TASKS = [
  ['all', 'Visit every exhibit on the trail'],
  ['peacock', 'Make a peacock fan its tail'],
  ['emus', 'Toss feed to the emus'],
  ['parakeets', 'Hold out a seed stick for the parakeets'],
  ['rheas', 'Feed the rheas (find the albino ones!)'],
  ['macaws', 'Feed the macaws'],
  ['trumpeters', 'Call to the trumpeter swans'],
  ['pond', 'Feed the ducks and geese at the big pond'],
  ['parrot', 'Say ¡hola! to a parrot'],
  ['mix', 'Fill the feeder in the mixed aviary'],
  ['sign', 'Read an aviary sign'],
  ['toucan', 'Spot the wild toucan with binoculars'],
  ['photo', 'Take a photo'],
  ['tape', 'Peek past the caution tape'],
];
const PANDA_TASKS = [
  ['pSpot', 'Spot Xin Xin the panda'],
  ['pEat', 'Watch Xin Xin munch bamboo'],
  ['pNap', 'Catch Xin Xin taking a nap'],
  ['pTree', 'Find Xin Xin on the family tree'],
  ['pKeeper', 'Chat with the keeper'],
  ['pSign', 'Read a panda sign'],
  ['pPlush', 'Buy a panda plushie'],
  ['pCoin', 'Press a panda souvenir coin'],
  ['pPhoto', 'Take a photo of Xin Xin'],
  ['pFlamingo', 'Visit the flamingos next door'],
];

const COASTAL_TASKS = [
  ['coastPenguins', 'Spot a Humboldt penguin'],
  ['coastSeaLions', 'Watch a California sea lion'],
  ['coastSign', 'Read an animal sign'],
  ['coastBench', 'Sit and watch the pools'],
  ['coastPhoto', 'Take a penguin photo'],
  ['coastPenguinCoin', 'Press a Penguin coin'],
  ['coastSealCoin', 'Press a Seal coin'],
];

const AXOLOTL_TASKS = [
  ['axEnter', 'Enter the axolotl hall'],
  ['axPink', 'Spot a pink axolotl'],
  ['axWild', 'Spot a wild-type axolotl'],
  ['axSign', 'Read about axolotls'],
  ['axPhoto', 'Take an axolotl photo'],
  ['axCoin', 'Press an Axolotl coin outside'],
];

const CASTLE_TASKS = [
  ['castleGarden', 'Walk through the Alcázar garden'],
  ['castlePhoto', 'Take a garden photo'],
  ['castleGallery', 'Enter the carriage hall'],
  ['castleGala', 'Read about the imperial gala coach'],
  ['castleDaily', 'Find the everyday coach'],
  ['castleJuarez', 'Find Benito Juárez’s calesa'],
  ['castleService', 'Examine the dining service'],
  ['castleDress', 'Read about nineteenth-century dress'],
];

const FOREST_TASKS = [
  ['forestTiger', 'Read about the Bengal tiger'],
  ['forestElk', 'Find the wapití'],
  ['forestWolf', 'Find the Canadian wolf'],
  ['forestSnow', 'Read about the snow leopard'],
  ['forestBlack', 'Find the black bear'],
  ['forestNight', 'Go inside the Nocturnario'],
  ['forestOwl', 'Read about the barn owl'],
  ['forestPhoto', 'Take a tiger photo'],
];

// ---------- renderer / scene ----------
const canvas = $('#scene');
// Show what went wrong with the graphics, with a button to try again.
function graphicsTrouble(title, note) {
  const btn = $('#startBtn');
  btn.textContent = title;
  btn.disabled = false;
  btn.onclick = () => location.reload();
  let p = $('#glNote');
  if (!p) {
    p = document.createElement('p');
    p.id = 'glNote';
    p.style.cssText = 'margin:10px auto 0;max-width:30em;font-size:14px;opacity:.85;line-height:1.4';
    btn.after(p);
  }
  p.textContent = note;
  const start = $('#start');
  if (start) start.classList.remove('hidden');
  if (document.pointerLockElement) document.exitPointerLock();
}
// The browser sometimes refuses a WebGL context for a moment (too many 3D
// tabs open, or its graphics process just restarted), so try a few lighter
// settings before giving up.
let renderer;
let glWhy = '';
canvas.addEventListener('webglcontextcreationerror', (e) => { if (e.statusMessage) glWhy = e.statusMessage; });
const glTries = () => { try { return Number(sessionStorage.getItem('glTries')) || 0; } catch { return 2; } };
for (const options of [
  { antialias: true, powerPreference: 'high-performance' },
  { antialias: true },
  { antialias: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false },
]) {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, ...options });
    break;
  } catch (err) {
    console.warn('WebGL context failed with', options, err);
  }
}
if (!renderer) {
  // Often it's only a moment's refusal: quietly reload once or twice first.
  if (glTries() < 2) {
    try { sessionStorage.setItem('glTries', String(glTries() + 1)); } catch {}
    $('#startBtn').textContent = 'Starting the 3D graphics…';
    setTimeout(() => location.reload(), 1500);
  } else {
    try { sessionStorage.removeItem('glTries'); } catch {}
    graphicsTrouble('Try again', 'The 3D graphics (WebGL) couldn’t start. Close other tabs with 3D pages or games, then press Try again. If it keeps happening, fully close and reopen the browser (it can block 3D for a site after the graphics card resets), and check that hardware acceleration is on in its settings.'
      + (glWhy ? ` (The browser says: “${glWhy}”)` : ''));
  }
  throw new Error('WebGL is not available' + (glWhy ? `: ${glWhy}` : ''));
}
try { sessionStorage.removeItem('glTries'); } catch {}
// While the shaders for a place are compiling in the background, don't draw
// it: drawing would force them all to compile at once, which can freeze the
// graphics card long enough for the browser to reset it (and then block 3D).
let compiling = false;
async function compileInBackground() {
  compiling = true;
  try {
    await Promise.race([renderer.compileAsync(scene, camera), wait(10000)]);
  } catch (err) {
    console.warn('Shader warm-up failed', err);
  }
  compiling = false;
}
// If the graphics drop out mid-game (the browser reclaims the GPU), ask for
// them back; three.js rebuilds everything when they return.
let glLostTimer = 0;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  clearTimeout(glLostTimer);
  glLostTimer = setTimeout(() => graphicsTrouble('Reload', 'The 3D graphics stopped (WebGL was lost). Press Reload to start them again.'), 4000);
});
canvas.addEventListener('webglcontextrestored', () => {
  clearTimeout(glLostTimer);
  const p = $('#glNote');
  if (p) p.remove();
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // (the soft kind makes every lit shader much bigger)

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// Portrait phones get a wider view so the room doesn't feel like a keyhole.
const fovFor = (aspect) => (aspect < 1 ? 82 : 70);
const camera = new THREE.PerspectiveCamera(fovFor(window.innerWidth / window.innerHeight), window.innerWidth / window.innerHeight, 0.05, 12000);
scene.add(camera);

// ---------- HUD helpers ----------
const toastEl = $('#toast');
let toastTimer = 0;
function toast(msg, ms = 3800) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

const sound = new Sound();
let player;
let loc; // the place we're in right now

const taskList = $('#taskList');
function renderTasks(flashId) {
  const { tasks, done } = loc;
  taskList.innerHTML = tasks
    .map(([id, label]) => `<li class="${done.has(id) ? 'done' : ''} ${id === flashId ? 'flash' : ''}"><span class="tick" aria-hidden="true"></span>${label}</li>`)
    .join('');
  $('#taskCount').textContent = `${done.size}/${tasks.length}`;
  $('#tasks').classList.toggle('all-done', done.size === tasks.length);
  $('#tasksTitle').textContent = loc.tasksTitle;
  $('#roomChip').textContent = loc.chip;
}

// Tasks belong to whichever place lists them (wearing the mask in the hotel still counts).
function complete(id) {
  const owner = PLACES.find((l) => l.tasks.some(([t]) => t === id));
  if (!owner || owner.done.has(id)) return;
  owner.done.add(id);
  sound.chime();
  if (owner !== loc) return;
  renderTasks(id);
  if (owner.done.size === owner.tasks.length) setTimeout(() => celebrate(owner), 1600);
}

// ---------- the two places ----------
const world = buildWorld(scene);
const room = buildRoom({ toast, complete, sit: (seat) => player.sit(seat), player: () => player });
scene.add(room.group);
room.group.traverse((o) => {
  if (!o.isMesh) return;
  o.castShadow = !o.userData.noShadow && !(o.material && o.material.transparent);
  o.receiveShadow = true;
});
room.mirror.castShadow = false;
room.mirror.receiveShadow = false;

// The open-air atrium outside the front door: galleries round a well that
// goes down to the lobby and up to the sky.
async function fadeThrough(title, sub, mid) {
  state.traveling = true;
  $('#fade .place').textContent = title;
  $('#fade .sub').textContent = sub;
  fadeEl.classList.add('show');
  await wait(650);
  mid();
  await wait(450);
  fadeEl.classList.remove('show');
  state.traveling = false;
}
const atrium = buildAtrium({ toast, complete, sound, sit: (seat) => player.sit(seat), player: () => player, suite: room.colliders.slice() });
room.group.add(atrium.group);
room.colliders.push(...atrium.colliders);

const arenaWorld = buildArena({
  toast,
  complete,
  sound,
  sit: (seat) => player.sit(seat),
  warp: (w) => player.warp(w),
  push: (x, z) => player.push.set(x, z),
  player: () => player,
  buyMask,
  buy: buyWithPesos,
});
scene.add(arenaWorld.group);
arenaWorld.group.traverse((o) => {
  if (!o.isMesh) return;
  o.castShadow = !!o.userData.cast;
  o.receiveShadow = !o.isInstancedMesh;
});

const hotel = {
  id: 'hotel',
  title: 'Air BnB',
  sub: 'Suite 602 · Sixth floor · Paseo de la Reforma',
  chip: 'Suite 602',
  tasksTitle: 'Settle in',
  tasks: HOTEL_TASKS,
  done: new Set(),
  root: room.group,
  colliders: room.colliders,
  floorAt: (x, z) => atrium.floorAt(x, z),
  limit: atrium.limit,
  spawn: SUITE_SPAWN,
  saved: null,
  enter() {
    room.group.visible = true;
    world.setActive(true);
    scene.environmentIntensity = 0.55;
  },
  exit() {
    room.group.visible = false;
    world.setActive(false);
  },
};
const arena = {
  id: 'arena',
  title: 'Arena México',
  sub: 'Colonia Doctores · La Catedral de la Lucha Libre',
  chip: 'Arena México',
  tasksTitle: 'Fan checklist',
  tasks: ARENA_TASKS,
  done: new Set(),
  root: arenaWorld.group,
  colliders: arenaWorld.colliders,
  floorAt: arenaWorld.floorAt,
  spawn: ARENA_SPAWN,
  saved: null,
  visited: false,
  enter() {
    arenaWorld.group.visible = true;
    scene.environmentIntensity = 0.3;
  },
  exit() {
    arenaWorld.group.visible = false;
  },
};
const aviaryWorld = buildAviary({
  toast,
  complete,
  sound,
  camera,
  sit: (seat) => player.sit(seat),
  player: () => player,
  travel: (id) => travel(id),
});
scene.add(aviaryWorld.group);
aviaryWorld.group.traverse((o) => {
  if (!o.isMesh) return;
  o.castShadow = !!o.userData.cast;
  o.receiveShadow = !o.isInstancedMesh;
});
const aviaryFog = new THREE.Fog(0xb7c9b1, 22, 130);
const aviary = {
  id: 'aviary',
  title: 'Aviario',
  sub: 'Zoológico de Chapultepec · Bird trail',
  chip: 'Aviary',
  tasksTitle: 'Bird spotter',
  tasks: AVIARY_TASKS,
  done: new Set(),
  root: aviaryWorld.group,
  colliders: aviaryWorld.colliders,
  floorAt: aviaryWorld.floorAt,
  limit: aviaryWorld.limit,
  spawn: AVIARY_SPAWN,
  saved: null,
  visited: false,
  enter() {
    aviaryWorld.group.visible = true;
    scene.fog = aviaryFog;
    scene.environmentIntensity = 0.5;
  },
  exit() {
    aviaryWorld.group.visible = false;
    scene.fog = null;
  },
};
const pandaWorld = buildPandas({
  buy: buyWithPesos,
  pay: () => payPeso(),
  toast,
  complete,
  sound,
  camera,
  showCoin,
  souvenir: (kind, data) => addSouvenir(kind, data),
  sit: (seat) => player.sit(seat),
  player: () => player,
});
scene.add(pandaWorld.group);
pandaWorld.group.traverse((o) => {
  if (!o.isMesh) return;
  o.castShadow = !!o.userData.cast;
  o.receiveShadow = !o.isInstancedMesh;
});
const pandaFog = new THREE.Fog(0xbfcfc0, 28, 140);
const pandas = {
  id: 'pandas',
  title: 'Pabellón del Panda',
  sub: 'Zoológico de Chapultepec · Panda exhibit',
  chip: 'Pandas',
  tasksTitle: 'Panda watch',
  tasks: PANDA_TASKS,
  done: new Set(),
  root: pandaWorld.group,
  colliders: pandaWorld.colliders,
  floorAt: pandaWorld.floorAt,
  limit: pandaWorld.limit,
  spawn: PANDA_SPAWN,
  saved: null,
  visited: false,
  enter() {
    pandaWorld.group.visible = true;
    scene.fog = pandaFog;
    scene.environmentIntensity = 0.5;
  },
  exit() {
    pandaWorld.group.visible = false;
    scene.fog = null;
  },
};
const coastalWorld = buildCoastal({
  pay: () => payPeso(),
  toast,
  complete,
  sound,
  camera,
  showCoin,
  souvenir: addSouvenir,
  sit: (seat) => player.sit(seat),
  player: () => player,
});
scene.add(coastalWorld.group);
coastalWorld.group.traverse((o) => {
  if (!o.isMesh) return;
  o.castShadow = !!o.userData.cast;
  o.receiveShadow = !o.material.transparent;
});

const coastalSky = new THREE.Color(0xb4d9e7);
const coastalFog = new THREE.Fog(0xb4d9e7, 29, 81);
const coastal = {
  id: 'coastal',
  title: 'Franja Costera',
  sub: 'Zoológico de Chapultepec · Coastal Zone',
  chip: 'Coastal',
  tasksTitle: 'Coastal explorer',
  tasks: COASTAL_TASKS,
  done: new Set(),
  root: coastalWorld.group,
  colliders: coastalWorld.colliders,
  floorAt: coastalWorld.floorAt,
  limit: coastalWorld.limit,
  spawn: COASTAL_SPAWN,
  saved: null,
  visited: false,
  enter() {
    coastalWorld.group.visible = true;
    scene.background = coastalSky;
    scene.fog = coastalFog;
    scene.environmentIntensity = 0.5;
  },
  exit() {
    coastalWorld.group.visible = false;
    scene.background = null;
    scene.fog = null;
  },
};

const axolotlWorld = buildAxolotls({
  pay: payPeso,
  toast,
  complete,
  sound,
  camera,
  showCoin,
  souvenir: addSouvenir,
  sit: (seat) => player.sit(seat),
  player: () => player,
});
scene.add(axolotlWorld.group);
const axolotlSky = new THREE.Color(0xb9d7e7);
const axolotlFog = new THREE.Fog(0xb9d7e7, 28, 76);
const axolotls = {
  id: 'axolotls',
  title: 'Ajolotario',
  sub: 'Zoológico de Chapultepec · Axolotl Exhibit',
  chip: 'Axolotls',
  tasksTitle: 'Tank explorer',
  tasks: AXOLOTL_TASKS,
  done: new Set(),
  root: axolotlWorld.group,
  colliders: axolotlWorld.colliders,
  floorAt: axolotlWorld.floorAt,
  limit: axolotlWorld.limit,
  spawn: AXOLOTL_SPAWN,
  saved: null,
  visited: false,
  enter() {
    axolotlWorld.group.visible = true;
    scene.background = axolotlSky;
    scene.fog = axolotlFog;
    scene.environmentIntensity = 0.45;
  },
  exit() {
    axolotlWorld.group.visible = false;
    scene.background = null;
    scene.fog = null;
  },
};

const castleWorld = buildCastle({ toast, complete, player: () => player, sit: (seat) => player.sit(seat) });
scene.add(castleWorld.group);
const castleSky = new THREE.Color(0xaacde1);
const castleFog = new THREE.Fog(0xaacde1, 50, 130);
const castle = {
  id: 'castle',
  title: 'Castillo de Chapultepec',
  sub: 'Museo Nacional de Historia · Garden and galleries',
  chip: 'Castle',
  tasksTitle: 'Castle visit',
  tasks: CASTLE_TASKS,
  done: new Set(),
  root: castleWorld.group,
  colliders: castleWorld.colliders,
  floorAt: castleWorld.floorAt,
  limit: castleWorld.limit,
  spawn: CASTLE_SPAWN,
  saved: null,
  visited: false,
  enter() {
    castleWorld.group.visible = true;
    scene.background = castleSky;
    scene.fog = castleFog;
    scene.environmentIntensity = 0.54;
  },
  exit() {
    castleWorld.group.visible = false;
    scene.background = null;
    scene.fog = null;
  },
};

const forestWorld = buildForest({ toast, complete, player: () => player, sit: (seat) => player.sit(seat) });
scene.add(forestWorld.group);
const forestSky = new THREE.Color(0xa4c7d3);
const forestFog = new THREE.Fog(0xa4c7d3, 35, 93);
const forest = {
  id: 'forest',
  title: 'Bosque Templado',
  sub: 'Zoológico de Chapultepec · Temperate Forest',
  chip: 'Forest',
  tasksTitle: 'Forest explorer',
  tasks: FOREST_TASKS,
  done: new Set(),
  root: forestWorld.group,
  colliders: forestWorld.colliders,
  floorAt: forestWorld.floorAt,
  limit: forestWorld.limit,
  spawn: FOREST_SPAWN,
  saved: null,
  visited: false,
  enter() {
    forestWorld.group.visible = true;
    scene.background = forestSky;
    scene.fog = forestFog;
    scene.environmentIntensity = 0.5;
  },
  exit() {
    forestWorld.group.visible = false;
    scene.background = null;
    scene.fog = null;
  },
};

const TROPICAL_TASKS = [
  ['trAll', 'Visit every exhibit'],
  ['trBlack', 'Spot the black jaguar'],
  ['trLion', 'Hear the lion roar'],
  ['trSpider', 'Watch a spider monkey swing'],
  ['trSloth', 'Find the sloth hanging in its tree'],
  ['trBats', 'Peek into the bat house'],
  ['trCroc', 'See the crocodile'],
  ['trBear', 'Meet the spectacled bear'],
  ['trSign', 'Read an animal sign'],
  ['trMap', 'Look at the zoo map'],
];
const tropicalWorld = buildTropical({
  toast,
  complete,
  sound,
  camera,
  sit: (seat) => player.sit(seat),
  player: () => player,
});
scene.add(tropicalWorld.group);
tropicalWorld.group.traverse((o) => {
  if (!o.isMesh) return;
  o.castShadow = !!o.userData.cast;
  o.receiveShadow = !o.isInstancedMesh && !(o.material && o.material.transparent);
});
const tropicalFog = new THREE.Fog(0xb8cbb0, 26, 120);
const tropical = {
  id: 'tropical',
  title: 'Bosque Tropical',
  sub: 'Zoológico de Chapultepec · Tropical forest',
  chip: 'Tropical',
  tasksTitle: 'Jungle explorer',
  tasks: TROPICAL_TASKS,
  done: new Set(),
  root: tropicalWorld.group,
  colliders: tropicalWorld.colliders,
  floorAt: tropicalWorld.floorAt,
  limit: tropicalWorld.limit,
  spawn: TROPICAL_SPAWN,
  saved: null,
  visited: false,
  enter() {
    tropicalWorld.group.visible = true;
    scene.fog = tropicalFog;
    scene.environmentIntensity = 0.5;
  },
  exit() {
    tropicalWorld.group.visible = false;
    scene.fog = null;
  },
};

const ATM_TASKS = [
  ['atmBalance', 'Check your balance'],
  ['atmTrade', 'Trade a $20 bill for four $5 coins'],
  ['atmReceipt', 'Take your receipt'],
];
const atmWorld = buildAtm({
  toast,
  complete,
  sound,
  wallet: () => wallet,
  takeBill: () => {
    if (wallet.bills < 1) return false;
    wallet.bills--;
    updateWallet();
    return true;
  },
  giveCoins: (n) => {
    wallet.coins += n;
    sound.coinIn();
    updateWallet();
    toast(`+$${n * 5} · ${wallet.coins} coins ($${wallet.coins * 5}). Spend them at the zoo’s coin presses!`, 3800);
  },
});
scene.add(atmWorld.group);
const atmPlace = {
  id: 'atm',
  title: 'Cajero automático',
  sub: 'Banco Jacaranda · Paseo de la Reforma',
  chip: 'ATM',
  tasksTitle: 'At the ATM',
  tasks: ATM_TASKS,
  done: new Set(),
  root: atmWorld.group,
  colliders: atmWorld.colliders,
  floorAt: atmWorld.floorAt,
  limit: atmWorld.limit,
  spawn: ATM_SPAWN,
  saved: null,
  visited: false,
  enter() {
    atmWorld.group.visible = true;
    scene.background = null;
    scene.fog = null;
    scene.environmentIntensity = 0.45;
  },
  exit() {
    atmWorld.group.visible = false;
  },
};

const BANDERA_TASKS = [
  ['bnFlag', 'Look up at the giant flag'],
  ['bnShadow', 'Stand in the flag’s shadow'],
  ['bnPlaque', 'Read the plaque'],
  ['bnBench', 'Sit on a bench by the flag'],
  ['bnToy', 'Buy a traditional toy'],
  ['bnThree', 'Buy three different toys'],
];
const banderaWorld = buildBandera({
  toast,
  complete,
  sound,
  sit: (seat) => player.sit(seat),
  player: () => player,
  buy: buyWithPesos,
  souvenir: (toy) => addSouvenir('toy', toy),
});
scene.add(banderaWorld.group);
const banderaSky = new THREE.Color(0xa8cbe8);
const banderaFog = new THREE.Fog(0xa8cbe8, 90, 260);
const bandera = {
  id: 'bandera',
  title: 'Bandera Monumental',
  sub: 'Campo Marte · Bosque de Chapultepec',
  chip: 'Bandera',
  tasksTitle: 'Plaza visit',
  tasks: BANDERA_TASKS,
  done: new Set(),
  root: banderaWorld.group,
  colliders: banderaWorld.colliders,
  floorAt: banderaWorld.floorAt,
  limit: banderaWorld.limit,
  spawn: BANDERA_SPAWN,
  saved: null,
  visited: false,
  enter() {
    banderaWorld.group.visible = true;
    scene.background = banderaSky;
    scene.fog = banderaFog;
    scene.environmentIntensity = 0.5;
  },
  exit() {
    banderaWorld.group.visible = false;
    scene.background = null;
    scene.fog = null;
  },
};

const xochimilcoWorld = buildXochimilco({
  toast, complete, hop: (landing) => player.warp(landing),
  place: (landing) => player.place(landing), player: () => player, askForTrip: openBoatFare, buy: buyWithPesos,
  giveToiletPaper, giveHat, playCanalMusic: (tune) => sound.canalMusic(tune),
  dockTransfer: (title, arrive) => fadeThrough('Xochimilco', title, arrive),
});
scene.add(xochimilcoWorld.group);
const xochimilcoSky = new THREE.Color(0xc2deee);
const xochimilcoFog = new THREE.Fog(0xc2deee, 34, 100);
const xochimilco = {
  id: 'xochimilco',
  title: 'Xochimilco',
  sub: 'Embarcadero · Canal dock',
  chip: 'Xochimilco',
  tasksTitle: 'Dock visit',
  tasks: [
    ['xoDock', 'Walk out onto the pier'],
    ['xoShops', 'Browse a dockside shop'],
    ['xoBoat', 'Sit aboard a trajinera'],
  ],
  done: new Set(),
  root: xochimilcoWorld.group,
  colliders: xochimilcoWorld.colliders,
  coinSpots: xochimilcoWorld.coinSpots,
  floorAt: xochimilcoWorld.floorAt,
  limit: xochimilcoWorld.limit,
  spawn: XOCHIMILCO_SPAWN,
  saved: null,
  visited: false,
  enter() {
    xochimilcoWorld.group.visible = true;
    scene.background = xochimilcoSky;
    scene.fog = xochimilcoFog;
    scene.environmentIntensity = 0.45;
  },
  exit() {
    if (xochimilcoWorld.leaveDock()) this.saved = null;
    xochimilcoWorld.group.visible = false;
    scene.background = null;
    scene.fog = null;
  },
};

const parkWorld = buildPark({ toast, complete, buy: buyWithPesos, sit: (seat) => player.sit(seat), player: () => player });
scene.add(parkWorld.group);
const parkSky = new THREE.Color(0xc1ddeb);
const parkFog = new THREE.Fog(0xc1ddeb, 35, 95);
const park = {
  id: 'park',
  title: 'The Park',
  sub: 'Churrería · Neighborhood park',
  chip: 'The Park',
  tasksTitle: 'Afternoon at the park',
  tasks: [
    ['parkWatch', 'Watch the cooks make churros'],
    ['parkChurros', 'Buy a cone of churros'],
    ['parkSit', 'Sit outside the churro shop'],
    ['parkCross', 'Cross the street to the park'],
  ],
  done: new Set(),
  root: parkWorld.group,
  colliders: parkWorld.colliders,
  limit: parkWorld.limit,
  floorAt: () => 0,
  spawn: PARK_SPAWN,
  saved: null,
  enter() {
    parkWorld.group.visible = true;
    scene.background = parkSky;
    scene.fog = parkFog;
    scene.environmentIntensity = 0.45;
  },
  exit() {
    parkWorld.group.visible = false;
    scene.background = null;
    scene.fog = null;
  },
};

const PLACES = [hotel, arena, aviary, pandas, coastal, axolotls, castle, forest, tropical, atmPlace, bandera, xochimilco, park];

// ---------- $5 peso coins: pick them up, spend two per pressed coin ----------
const wallet = { coins: 0, found: 0, bills: 0, billFound: false };
function updateWallet() {
  $('#walletBtn').hidden = wallet.found === 0 && !wallet.billFound;
  $('#walletCount').textContent = `$${wallet.coins * 5 + wallet.bills * 20}`;
  $('#walletBtn').setAttribute('aria-label', `You have ${wallet.coins} five-peso coins${wallet.bills ? ` and ${wallet.bills} twenty-peso bill` : ''}`);
  if (typeof bag !== 'undefined' && bag.open) renderBag();
}
function payPeso() {
  return buyWithPesos(5);
}
function buyWithPesos(price) {
  const coins = Math.ceil(price / 5);
  if (wallet.coins < coins) return false;
  wallet.coins -= coins;
  updateWallet();
  return true;
}
const pesos = buildPesos(PLACES, {
  collectBill: () => {
    wallet.bills++;
    wallet.billFound = true;
    sound.coinIn();
    const btn = $('#walletBtn');
    btn.classList.remove('bump');
    void btn.offsetWidth;
    btn.classList.add('bump');
    updateWallet();
    toast('💵 You found a $20 peso bill! Choose the ATM on the Zoo map to trade it for four $5 coins.', 5600);
  },
  collect: () => {
    wallet.coins++;
    wallet.found++;
    sound.coinIn();
    const btn = $('#walletBtn');
    btn.classList.remove('bump');
    void btn.offsetWidth;
    btn.classList.add('bump');
    updateWallet();
    toast(
      wallet.found === 1
        ? 'You found a $5 peso coin! Coin presses take 2 coins per souvenir coin.'
        : `+$5 · ${wallet.coins} coin${wallet.coins === 1 ? '' : 's'} ($${wallet.coins * 5})`,
      wallet.found === 1 ? 4500 : 1800,
    );
  },
});
loc = hotel;
arenaWorld.group.visible = false;

player = new Player(camera, room.colliders);
player.floorAt = hotel.floorAt;
player.limit = hotel.limit;
player.place(hotel.spawn);

// ---------- avatar (only seen in the bathroom mirror, layer 1) ----------
const avatar = makeAvatar();
scene.add(avatar);
room.mirror.camera.layers.enable(1);

function makeAvatar() {
  const g = new THREE.Group();
  const m = (color, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough });
  const skin = m(0xc58b62, 0.6);
  const shirt = m(0xf3efe6, 0.9);
  const pants = m(0x2f3b57);
  const add = (geo, mat, x, y, z, parent = g) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.07, 0.72, 4, 10), pants, s * 0.1, 0.45, 0);
    add(new THREE.BoxGeometry(0.11, 0.07, 0.26), m(0x4a3324), s * 0.1, 0.035, -0.05);
    const arm = add(new THREE.CapsuleGeometry(0.05, 0.52, 4, 10), shirt, s * 0.25, 1.1, 0);
    arm.rotation.z = s * 0.1;
    add(new THREE.SphereGeometry(0.05, 10, 8), skin, s * 0.28, 0.8, 0);
  }
  const torso = add(new THREE.CapsuleGeometry(0.17, 0.4, 6, 14), shirt, 0, 1.13, 0);
  torso.scale.z = 0.62;
  // Guayabera pleats.
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.02, 0.45, 0.01), m(0xe2dccf), s * 0.07, 1.12, -0.108);
  add(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 10), skin, 0, 1.44, 0);
  const head = add(new THREE.SphereGeometry(0.115, 20, 16), skin, 0, 1.58, 0);
  head.scale.set(0.92, 1.08, 1);
  const hairMat = m(0x2a1c14, 0.95);
  const hair = add(new THREE.SphereGeometry(0.122, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), hairMat, 0, 1.6, 0.008);
  hair.scale.set(0.95, 1.08, 1.02);
  add(new THREE.SphereGeometry(0.112, 16, 12), hairMat, 0, 1.6, 0.03);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.014, 8, 6), m(0x1a1a1a, 0.3), s * 0.04, 1.6, -0.1);
  add(new THREE.ConeGeometry(0.018, 0.04, 8), skin, 0, 1.565, -0.115).rotation.x = -Math.PI / 2;

  // The luchador mask, shown when you wear it.
  const mask = new THREE.Group();
  mask.visible = false;
  g.add(mask);
  const maskBase = m(0xc8282e, 0.45);
  const maskTrim = m(0xf2c14e, 0.4);
  const maskEyes = m(0xffffff, 0.4);
  const shell = add(new THREE.SphereGeometry(0.126, 22, 16), maskBase, 0, 1.59, 0.004, mask);
  shell.scale.set(0.95, 1.12, 1.02);
  for (const s of [-1, 1]) {
    const rim = add(new THREE.SphereGeometry(0.036, 12, 8), maskTrim, s * 0.042, 1.605, -0.112, mask);
    rim.scale.set(1.35, 0.8, 0.45);
    const white = add(new THREE.SphereGeometry(0.027, 12, 8), maskEyes, s * 0.042, 1.605, -0.121, mask);
    white.scale.set(1.3, 0.7, 0.4);
    add(new THREE.SphereGeometry(0.012, 8, 6), m(0x1a1a1a, 0.3), s * 0.042, 1.605, -0.13, mask);
  }
  const mouth = add(new THREE.SphereGeometry(0.026, 10, 8), maskTrim, 0, 1.52, -0.118, mask);
  mouth.scale.set(1.2, 0.7, 0.4);
  g.userData.mask = { group: mask, base: maskBase, trim: maskTrim, eyes: maskEyes };

  g.traverse((o) => o.layers.set(1));
  return g;
}

// ---------- luchador mask ----------
const maskState = { owned: false, on: false, design: 0 };
function paintMask() {
  const [base, trim, , accent] = MASKS[maskState.design];
  const root = document.documentElement.style;
  root.setProperty('--mask-base', base);
  root.setProperty('--mask-trim', trim);
  root.setProperty('--mask-accent', accent);
  const am = avatar.userData.mask;
  am.base.color.set(base);
  am.trim.color.set(trim);
}
function buyMask(design, price) {
  if (bag.masks.includes(design)) {
    toast('You already have that color in your backpack.');
    return;
  }
  if (!buyWithPesos(price)) {
    toast(`You need $${price} MXN in $5 peso coins to buy a mask.`);
    return;
  }
  const first = bag.masks.length === 0;
  maskState.owned = true;
  maskState.design = design;
  paintMask();
  $('#maskBtn').hidden = false;
  complete('mask');
  addSouvenir('mask', { design });
  toast(
    first
      ? `You bought a máscara! Press ${touch ? 'the mask button' : 'K'} to put it on.`
      : 'Another máscara for your backpack! ¡Qué bonita!',
  );
}
function toggleMask() {
  if (!maskState.owned) {
    toast('Buy a mask at the merch stand in Arena México first.');
    return;
  }
  maskState.on = !maskState.on;
  document.body.classList.toggle('masked', maskState.on);
  avatar.userData.mask.group.visible = maskState.on;
  $('#maskBtn').classList.toggle('active', maskState.on);
  if (maskState.on) {
    complete('wear');
    toast('Mask on. You are now a luchador incógnito.');
  }
  if (bag.open) renderBag();
}
paintMask();

// ---------- the backpack: souvenirs from every place ----------
const COIN_DESIGNS = 2 + COASTAL_COINS.length + AXOLOTL_COINS.length;
const bag = { masks: [], coins: new Map(), plush: 0, photos: [], toys: new Map(), hats: new Map(), toiletPaper: 0, key: true, hinted: false, open: false };
function giveToiletPaper() {
  bag.toiletPaper++;
  if (bag.open) renderBag();
}
function giveHat(name) {
  bag.hats.set(name, (bag.hats.get(name) || 0) + 1);
  $('#bagCount').textContent = bagCount();
  if (bag.open) renderBag();
}
// The key card to Suite 602, drawn once for the backpack.
const keyIcon = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#d9447a';
  g.beginPath();
  g.roundRect(14, 30, 100, 68, 10);
  g.fill();
  g.fillStyle = '#f2c14e';
  g.fillRect(14, 44, 100, 12);
  g.fillStyle = '#fff';
  g.font = 'bold 28px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('602', 64, 88);
  return c.toDataURL();
})();
const bagIcons = {};
function maskIcon(d) {
  if (!bagIcons['mask' + d]) bagIcons['mask' + d] = maskFace(d).image.toDataURL();
  return bagIcons['mask' + d];
}
function plushIcon() {
  if (!bagIcons.plush) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    drawPanda(c.getContext('2d'), 128, 150, 1.05);
    bagIcons.plush = c.toDataURL();
  }
  return bagIcons.plush;
}
const hatCount = () => [...bag.hats.values()].reduce((total, count) => total + count, 0);
const bagCount = () => bag.masks.length + [...bag.coins.values()].reduce((n, c) => n + c.n, 0) + bag.plush + bag.photos.length + [...bag.toys.values()].reduce((n, c) => n + c.n, 0) + hatCount();
function addSouvenir(kind, data = {}) {
  if (kind === 'mask') {
    if (!bag.masks.includes(data.design)) bag.masks.push(data.design);
  } else if (kind === 'coin') {
    const c = bag.coins.get(data.key) || { name: data.name, img: data.img, n: 0 };
    c.n++;
    bag.coins.set(data.key, c);
  } else if (kind === 'toy') {
    const c = bag.toys.get(data.key) || { name: data.name, img: data.img, n: 0 };
    c.n++;
    bag.toys.set(data.key, c);
  } else if (kind === 'plush') bag.plush++;
  else if (kind === 'photo') {
    bag.photos.unshift({ url: data.url, caption: data.caption });
    if (bag.photos.length > 12) bag.photos.pop();
  }
  const btn = $('#bagBtn');
  btn.classList.remove('bump');
  void btn.offsetWidth;
  btn.classList.add('bump');
  $('#bagCount').textContent = bagCount();
  if (bag.open) renderBag();
  if (!bag.hinted) {
    bag.hinted = true;
    setTimeout(() => toast(`🎒 Saved in your backpack — open it from the top right${touch ? '' : ' or press B'}.`, 4200), 4600);
  }
}
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
function renderBag() {
  const sec = (title, count, body) => `<section class="bag-sec"><h4><span>${title}</span><span class="c">${count}</span></h4>${body}</section>`;
  const empty = (msg) => `<p class="bag-empty">${msg}</p>`;
  const num = (n) => (n > 1 ? `<b class="n">×${n}</b>` : '');
  const worn = (d) => maskState.on && maskState.design === d;
  const masks = bag.masks.length
    ? `<div class="bag-grid">${bag.masks.map((d) => `<button type="button" class="bag-item${worn(d) ? ' on' : ''}" data-mask="${d}" title="${worn(d) ? 'Take it off' : 'Put it on'}"><img src="${maskIcon(d)}" alt="Luchador mask"><span>${worn(d) ? 'Wearing' : 'Wear it'}</span></button>`).join('')}</div>`
    : empty('Buy one at the merch stand in Arena México.');
  const coins = bag.coins.size
    ? `<div class="bag-grid bag-coins">${[...bag.coins.values()].map((c) => `<div class="bag-item"><img src="${c.img}" alt="${esc(c.name)}"><span>${esc(c.name)}</span>${num(c.n)}</div>`).join('')}</div>`
    : empty('Find a coin press at the zoo and press a souvenir.');
  const plush = bag.plush
    ? `<div class="bag-grid"><div class="bag-item"><img src="${plushIcon()}" alt="Panda plushie"><span>Panda plushie</span>${num(bag.plush)}</div></div>`
    : empty('Pick one up at the panda exhibit’s souvenir kiosk.');
  const photos = bag.photos.length
    ? `<div class="bag-grid bag-photos">${bag.photos.map((p, i) => `<button type="button" class="bag-photo" data-photo="${i}" title="${esc(p.caption)}"><img src="${p.url}" alt="${esc(p.caption)}"></button>`).join('')}</div>`
    : empty('Snap one at a FOTO sign at the zoo.');
  const toys = bag.toys.size
    ? `<div class="bag-grid">${[...bag.toys.values()].map((c) => `<div class="bag-item"><img src="${c.img}" alt="${esc(c.name)}"><span>${esc(c.name)}</span>${num(c.n)}</div>`).join('')}</div>`
    : empty('Buy traditional toys at the stalls by the Bandera Monumental.');
  $('#bagTotal').textContent = bagCount() === 1 ? '1 souvenir' : `${bagCount()} souvenirs`;
  $('#bagBody').innerHTML =
    sec('Llave · Room key', 1, `<div class="bag-grid"><div class="bag-item"><img src="${keyIcon}" alt="Suite 602 key card"><span>Suite 602 key</span></div></div><p class="bag-empty">It opens your room, and only your room.</p>`) +
    sec('Máscaras · Masks', bag.masks.length, masks) +
    sec('Monedas · Coins', `${bag.coins.size}/${COIN_DESIGNS}`, coins) +
    sec('Peluches · Plushies', bag.plush, plush) +
    sec('Fotos · Photos', bag.photos.length, photos) +
    sec('Juguetes · Toys', `${bag.toys.size}/${TOYS.length}`, toys) +
    (bag.hats.size ? sec('Sombreros · Hats', hatCount(), `<div class="bag-grid">${[...bag.hats].map(([name, count]) =>
      `<div class="bag-item"><span aria-hidden="true">👒</span><span>${esc(name)}</span>${num(count)}</div>`).join('')}</div>`) : '') +
    (bag.toiletPaper ? sec('Toilet paper', bag.toiletPaper, `<p class="bag-empty">${bag.toiletPaper} ${bag.toiletPaper === 1 ? 'piece' : 'pieces'} from the Xochimilco restroom.</p>`) : '') +
    sec('Pesos · $5 coins', `$${wallet.coins * 5}`, wallet.found || wallet.coins ? `<p class="bag-empty">${wallet.coins} coin${wallet.coins === 1 ? '' : 's'} to spend at the zoo and other shops.</p>` : '<p class="bag-empty">Look for $5 coins glinting on the ground around the zoo, the shops and Arena México.</p>') +
    sec('Billete · $20 bill', wallet.bills, wallet.bills ? '<p class="bag-empty">💵 A $20 peso bill. Trade it at the ATM for four $5 coins.</p>' : wallet.billFound ? '<p class="bag-empty">You traded your $20 bill at the ATM.</p>' : '<p class="bag-empty">Someone dropped a $20 bill somewhere in the zoo. It’s hard to spot!</p>');
}
function wearMask(d) {
  if (maskState.on && maskState.design === d) toggleMask();
  else {
    maskState.design = d;
    paintMask();
    if (maskState.on) toast('Mask swapped. ¡Qué bonita!');
    else toggleMask();
  }
  renderBag();
}
// Re-lock the mouse without falling back to drag mode if the browser says no.
function relock() {
  if (state.dragMode) return;
  try {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  } catch {}
}
function openBag() {
  if (bag.open || !state.started) return;
  bag.open = true;
  renderBag();
  $('#bag').classList.remove('hidden');
  $('#bagBtn').classList.add('active');
  state.modal = true;
  if (document.pointerLockElement) document.exitPointerLock();
}
function closeBag(lockAgain = true) {
  if (!bag.open) return;
  bag.open = false;
  $('#bag').classList.add('hidden');
  $('#bagBtn').classList.remove('active');
  state.modal = false;
  if (lockAgain && state.playing) relock();
}
const toggleBag = () => (bag.open ? closeBag() : openBag());

// ---------- input ----------
const state = { started: false, playing: false, locked: false, dragMode: touch, modal: false, traveling: false };
const keys = new Set();
const has = (c) => keys.has(c);
const joy = { x: 0, y: 0 };
const hudPlaces = $('#hudPlaces');
const placesMenus = [hudPlaces, $('#pausePlaces')];
const placeOptions = document.querySelectorAll('.places-options [data-place]');
const zooMap = $('#zooMap');
const zooMapView = $('#zooMapView');
const zooMapZoom = $('#zooMapZoom');
const zooMapStops = zooMap.querySelectorAll('[data-zoo-stop]');
let restoreMapPointerLock = false;

const boatFare = $('#boatFare');
const boatOffer = $('#boatOffer');
const boatOfferValue = $('#boatOfferValue');
const boatFarePay = $('#boatFarePay');
let askingFare = BOAT_OPENING_FARE;
let restoreBoatPointerLock = false;
function showBoatFare(message, agreed = false) {
  $('#boatFareReply').textContent = message;
  $('#boatFareWallet').textContent = `You have $${wallet.coins * 5} pesos in coins.`;
  boatFarePay.textContent = `Pay $${askingFare}`;
  boatOffer.hidden = agreed;
  if (agreed) boatFarePay.focus();
}
function openBoatFare() {
  if (loc !== xochimilco || !state.playing || state.modal || state.traveling) return;
  askingFare = BOAT_OPENING_FARE;
  restoreBoatPointerLock = document.pointerLockElement === canvas;
  keys.clear();
  shiftDown = -1;
  joy.x = joy.y = 0;
  boatOffer.reset();
  showBoatFare(`“¡Buenas! A trip on Carmen costs $${askingFare} pesos.”`);
  state.modal = true;
  boatFare.showModal();
  if (restoreBoatPointerLock) document.exitPointerLock();
}
boatOffer.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!boatFare.open || !boatOffer.reportValidity()) return;
  const offer = bargainBoatFare(askingFare, boatOfferValue.valueAsNumber);
  askingFare = offer.asking;
  showBoatFare(offer.message, offer.agreed);
});
boatFarePay.addEventListener('click', () => {
  if (!boatFare.open || loc !== xochimilco) return;
  if (!buyWithPesos(askingFare)) {
    $('#boatFareReply').textContent = `“I’ll need $${askingFare} in coins. Look for pesos around the dock and come back.”`;
    return;
  }
  boatFare.close();
  xochimilcoWorld.bookTrip();
});
$('#boatFareClose').addEventListener('click', () => boatFare.close());
boatFare.addEventListener('close', () => {
  state.modal = false;
  if (restoreBoatPointerLock && state.playing && loc === xochimilco) relock();
  restoreBoatPointerLock = false;
});

function openZooMap() {
  if (!state.started || state.modal || state.traveling || zooMap.open) return;
  closePlacesMenus();
  restoreMapPointerLock = document.pointerLockElement === canvas;
  keys.clear();
  shiftDown = -1;
  joy.x = joy.y = 0;
  for (const stop of zooMapStops) {
    if (stop.dataset.zooStop === loc.id) stop.setAttribute('aria-current', 'location');
    else stop.removeAttribute('aria-current');
  }
  zooMap.showModal();
  if (restoreMapPointerLock) document.exitPointerLock();
}
zooMap.addEventListener('close', () => {
  if (restoreMapPointerLock && state.playing && !state.modal) relock();
  restoreMapPointerLock = false;
});

function useAction() {
  if (!state.playing || hudPlaces.open || zooMap.open || boatFare.open) return;
  if (loc === xochimilco && xochimilcoWorld.aboard) {
    if (focus) {
      focus.act();
      sound.click();
    } else xochimilcoWorld.stepOff();
    return;
  }
  if (player.seat) {
    if (player.seat.binoculars && focus) {
      focus.act(focusHit);
      sound.click();
    } else if (player.blend >= 1) player.stand();
    return;
  }
  if (focus) {
    focus.act(focusHit);
    sound.click();
  }
}

let nightTarget = 0;
let night = 0;
function toggleNight() {
  if (loc !== hotel) return;
  nightTarget = nightTarget ? 0 : 1;
  $('#dayNight').dataset.mode = nightTarget ? 'night' : 'day';
  $('#dayNight .label').textContent = nightTarget ? 'Day' : 'Night';
  toast(nightTarget ? 'The sun sets over the city…' : 'Good morning, Ciudad de México!', 2600);
}

window.addEventListener('keydown', (e) => {
  if (zooMap.open || boatFare.open) return;
  const openMenu = placesMenus.find((menu) => menu.open);
  if (openMenu) {
    if (e.code === 'Escape') {
      e.preventDefault();
      openMenu.open = false;
      openMenu.querySelector('summary').focus();
    }
    return;
  }
  if (!state.playing) return;
  if ((e.code === 'Enter' || e.code === 'Space') && e.target.closest?.('.places-menu, [data-bandera-wind]')) return;
  if (e.code === 'KeyZ' && !e.repeat) {
    openZooMap();
    return;
  }
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    useAction();
  }
  if (e.code === 'KeyN') toggleNight();
  if (e.code === 'KeyV') toggleBanderaWind();
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyK') toggleMask();
  if (e.code === 'KeyG') travel();
  if (e.code === 'Digit1') travel('hotel');
  if (e.code === 'Digit2') travel('arena');
  if (e.code === 'Digit3') travel('aviary');
  if (e.code === 'Digit4') travel('pandas');
  if (e.code === 'Digit5') travel('coastal');
  if (e.code === 'Digit6') travel('axolotls');
  if (e.code === 'Digit7') travel('castle');
  if (e.code === 'Digit8') travel('forest');
  if (e.code === 'Digit9') travel('tropical');
  if (e.code === 'Digit0') travel('atm');
  if (e.code === 'Minus') travel('bandera');
  if (e.code === 'KeyT') $('#tasks').classList.toggle('collapsed');
  if (e.code === 'KeyB') toggleBag();
  if (e.code === 'Escape' && bag.open) closeBag(false);
});
// Tap Shift (press and let go quickly) to dash; hold it to sprint.
let shiftDown = -1;
window.addEventListener('keydown', (e) => {
  if (!zooMap.open && !hudPlaces.open && (e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) shiftDown = performance.now();
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && shiftDown > 0) {
    const held = performance.now() - shiftDown;
    shiftDown = -1;
    if (held < 220 && state.playing && !state.traveling && !xochimilcoWorld.aboard && player.blend >= 1 && player.dash()) sound.whoosh();
  }
});
let pendingYaw = 0;
let pendingPitch = 0;
let drag = null;
window.addEventListener('blur', () => {
  keys.clear();
  pendingYaw = 0;
  pendingPitch = 0;
});

function canLook() {
  return state.playing && !state.traveling && !state.modal && !hudPlaces.open && !zooMap.open;
}

function pointerLook(dx, dy, scale, verticalScale = 1) {
  if (!canLook() || !Number.isFinite(dx) || !Number.isFinite(dy)) return;
  const yawDelta = dx * scale;
  const pitchDelta = dy * scale * verticalScale;
  // Ignore isolated jumps while preserving the normal input on either axis.
  if (Math.abs(yawDelta) <= 0.65) pendingYaw += yawDelta;
  if (Math.abs(pitchDelta) <= 0.5) pendingPitch += pitchDelta;
}

function lock() {
  if (state.dragMode) return;
  try {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => (state.dragMode = true));
  } catch {
    state.dragMode = true;
  }
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas && bag.open) closeBag(false);
  state.locked = document.pointerLockElement === canvas;
  pendingYaw = 0;
  pendingPitch = 0;
  drag = null;
  document.body.classList.toggle('locked', state.locked);
  if (!state.locked && state.playing && !state.dragMode && !state.modal && !zooMap.open) pause();
});
document.addEventListener('pointerlockerror', () => (state.dragMode = true));
document.addEventListener('mousemove', (e) => {
  if (state.locked) pointerLook(e.movementX, e.movementY, 0.0021 * (camera.fov / 70), 0.8);
});
canvas.addEventListener('mousedown', (e) => {
  if (state.locked && e.button === 0) useAction();
});

// Drag to look (touch, or mouse when pointer lock isn't available).
canvas.addEventListener('pointerdown', (e) => {
  if (state.locked || !state.playing) return;
  if (!state.dragMode && e.pointerType === 'mouse') {
    lock();
    return;
  }
  if (drag) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (state.locked || !drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  const k = (e.pointerType === 'touch' ? 0.0055 : 0.004) * (camera.fov / 70);
  pointerLook(dx, dy, k, e.pointerType === 'touch' ? 1 : 0.8);
});
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.moved < 8 && performance.now() - drag.t < 350) useAction();
  drag = null;
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// Thumb joystick.
const joyEl = $('#joy');
const knob = $('#joy .knob');
let joyId = null;
function joyMove(e) {
  const r = joyEl.getBoundingClientRect();
  let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
  let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
  const l = Math.hypot(dx, dy);
  if (l > 1) {
    dx /= l;
    dy /= l;
  }
  joy.x = dx;
  joy.y = -dy;
  knob.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
}
joyEl.addEventListener('pointerdown', (e) => {
  joyId = e.pointerId;
  joyEl.setPointerCapture(e.pointerId);
  joyMove(e);
});
joyEl.addEventListener('pointermove', (e) => e.pointerId === joyId && joyMove(e));
const joyEnd = (e) => {
  if (e.pointerId !== joyId) return;
  joyId = null;
  joy.x = joy.y = 0;
  knob.style.transform = '';
};
joyEl.addEventListener('pointerup', joyEnd);
joyEl.addEventListener('pointercancel', joyEnd);
$('#useBtn').addEventListener('click', useAction);

// ---------- buttons + overlays ----------
function closePlacesMenus() {
  for (const menu of placesMenus) menu.open = false;
}
for (const menu of placesMenus) {
  menu.addEventListener('toggle', () => {
    if (!menu.open) return;
    keys.clear();
    shiftDown = -1;
  });
  menu.querySelector('.places-options').addEventListener('click', (e) => {
    const option = e.target.closest('button');
    if (!option) return;
    menu.open = false;
    menu.querySelector('summary').focus({ preventScroll: true });
    if (option.hasAttribute('data-open-zoo-map')) {
      openZooMap();
      return;
    }
    const destId = option.dataset.place;
    if (destId === loc.id) return;
    if (!state.playing) begin();
    travel(destId);
  });
}
document.addEventListener('click', (e) => {
  for (const menu of placesMenus) {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  }
});
$('#zooMapClose').addEventListener('click', () => zooMap.close());
zooMapZoom.addEventListener('click', () => {
  const zoomed = zooMapView.classList.toggle('zoomed');
  zooMapZoom.textContent = zoomed ? 'Zoom out' : 'Zoom in';
  if (!zoomed) zooMapView.scrollTo(0, 0);
});
for (const stop of zooMapStops) {
  stop.addEventListener('click', () => {
    if (!zooMap.open) return;
    const destId = stop.dataset.zooStop;
    zooMap.close();
    if (destId === loc.id) return;
    if (!state.playing) begin();
    travel(destId);
  });
}
const windButtons = document.querySelectorAll('[data-bandera-wind]');
function syncBanderaWind() {
  for (const button of windButtons) {
    button.hidden = loc !== bandera;
    button.setAttribute('aria-pressed', String(banderaWorld.state.windy));
  }
}
function toggleBanderaWind() {
  if (loc !== bandera) return;
  banderaWorld.state.windy = !banderaWorld.state.windy;
  syncBanderaWind();
  toast(banderaWorld.state.windy ? 'Gusts sweep across the plaza.' : 'The wind settles.');
}
for (const button of windButtons) button.addEventListener('click', toggleBanderaWind);
$('#dayNight').addEventListener('click', toggleNight);
function toggleMute() {
  const muted = sound.toggleMute();
  $('#muteBtn').dataset.muted = muted ? '1' : '0';
  $('#muteBtn').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
}
$('#muteBtn').addEventListener('click', toggleMute);
$('#maskBtn').addEventListener('click', toggleMask);
$('#bagBtn').addEventListener('click', toggleBag);
$('#walletBtn').addEventListener('click', toggleBag);
$('#bagClose').addEventListener('click', () => closeBag());
$('#bagBody').addEventListener('click', (e) => {
  const m = e.target.closest('[data-mask]');
  if (m) {
    wearMask(+m.dataset.mask);
    sound.click();
  }
  const p = e.target.closest('[data-photo]');
  if (p) {
    const ph = bag.photos[+p.dataset.photo];
    if (ph) showPolaroid(ph.url, ph.caption);
  }
});
$('#tasksToggle').addEventListener('click', () => $('#tasks').classList.toggle('collapsed'));
if (touch || window.innerWidth < 700) $('#tasks').classList.add('collapsed');

function show(id, on) {
  $(id).classList.toggle('hidden', !on);
}
function begin() {
  closePlacesMenus();
  state.started = true;
  state.playing = true;
  show('#start', false);
  show('#pause', false);
  document.body.classList.add('playing');
  sound.start();
  lock();
  if (!state.welcomed) {
    state.welcomed = true;
    setTimeout(() => toast('Welcome to Air BnB! Let some light in — open the curtains.'), 600);
  }
}
function pause() {
  closePlacesMenus();
  state.playing = false;
  keys.clear();
  show('#pause', true);
}
$('#startBtn').addEventListener('click', begin);
$('#resumeBtn').addEventListener('click', begin);
$('#pauseBtn').addEventListener('click', () => {
  if (document.pointerLockElement) document.exitPointerLock();
  else pause();
});

const DONE_TEXT = {
  hotel: {
    eyebrow: 'All settled in',
    title: '¡Bienvenidos a la Ciudad de México!',
    lede: 'You’ve unpacked, seen the view, and watched the city light up. Enjoy your stay at Air BnB.',
  },
  arena: {
    eyebrow: '¡Lu-cha! ¡Lu-cha!',
    title: '¡Eres un aficionado de verdad!',
    lede: 'You rang the bell, flew off the top rope and packed the cathedral of lucha libre. The luchadores arrive soon…',
  },
  aviary: {
    eyebrow: '¡Qué bonito!',
    title: 'You’re a true bird spotter!',
    lede: 'You walked the whole trail, fed the emus, rheas and macaws, called to the swans, chatted with a parrot and saw a peacock show off. The birds of Chapultepec say ¡hasta pronto!',
  },
  pandas: {
    eyebrow: '¡Qué ternura!',
    title: 'You’re a true panda pal!',
    lede: 'You watched Xin Xin munch her bamboo and doze off, found her on the family tree, said hi to the flamingos next door, and took home a plushie and a panda coin. ¡Hasta pronto, Xin Xin!',
  },
  coastal: {
    eyebrow: 'Coastal explorer',
    title: '¡Hasta pronto!',
    lede: 'You met the Humboldt penguins and California sea lions and brought home both pressed coins.',
  },
  axolotls: {
    eyebrow: 'Axolotl explorer',
    title: '¡Hasta pronto, ajolotes!',
    lede: 'You explored the axolotl tanks, took a photo, and pressed an Axolotl coin to take home.',
  },
  castle: {
    eyebrow: 'Castle visit',
    title: '¡Hasta pronto, Chapultepec!',
    lede: 'You explored the terrace, found three historic carriages, and visited the artifact gallery.',
  },
  forest: {
    eyebrow: 'Forest explorer',
    title: '¡Hasta pronto, Bosque Templado!',
    lede: 'You explored the forest habitats, met the owl, and took home a Bengal tiger photo.',
  },
  tropical: {
    eyebrow: 'Jungle explorer',
    title: '¡Hasta pronto, Bosque Tropical!',
    lede: 'You visited all 22 exhibits, heard the lion roar, and peeked in on the bats.',
  },
  bandera: {
    eyebrow: '¡Viva México!',
    title: '¡Hasta pronto, Bandera Monumental!',
    lede: 'You stood in the shadow of the giant flag and took home three traditional toys.',
  },
  xochimilco: {
    eyebrow: 'Dock visit',
    title: '¡Hasta pronto, Xochimilco!',
    lede: 'You explored the pier, visited the market, and sat aboard a painted trajinera.',
  },
  park: {
    eyebrow: 'Afternoon at the park',
    title: '¡Hasta pronto!',
    lede: 'You watched the churros being made, tried some outside, and walked across to the park.',
  },
  atm: {
    eyebrow: 'Cambio listo',
    title: '¡Gracias por su visita!',
    lede: 'You traded your $20 bill for four $5 coins. Spend them at the zoo’s coin presses.',
  },
};
function celebrate(place) {
  if (place !== loc) return;
  const t = DONE_TEXT[place.id];
  $('#done .eyebrow').textContent = t.eyebrow;
  $('#done h2').textContent = t.title;
  $('#done .lede').textContent = t.lede;
  state.modal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  state.playing = false;
  keys.clear();
  show('#done', true);
}
$('#keepBtn').addEventListener('click', () => {
  state.modal = false;
  show('#done', false);
  begin();
});

// ---------- travel between the hotel and the arena ----------
const fadeEl = $('#fade');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function syncPlaceUI() {
  for (const p of PLACES) document.body.classList.toggle(`in-${p.id}`, loc === p);
  for (const option of placeOptions) {
    if (option.dataset.place === loc.id) option.setAttribute('aria-current', 'location');
    else option.removeAttribute('aria-current');
  }
  syncBanderaWind();
  renderTasks();
}
async function travel(destId) {
  if (state.traveling || !state.started || boatFare.open) return;
  if (xochimilcoWorld.cruising) {
    toast('You can switch places when Carmen reaches the dock.');
    return;
  }
  const dest = destId ? PLACES.find((p) => p.id === destId) : PLACES[(PLACES.indexOf(loc) + 1) % PLACES.length];
  if (!dest || dest === loc) return;
  state.traveling = true;
  $('#fade .place').textContent = dest.title;
  $('#fade .sub').textContent = dest.sub;
  fadeEl.classList.add('show');
  await wait(650);
  arrive(dest, true);
  await compileInBackground();
  renderer.render(scene, camera);
  await wait(250);
  fadeEl.classList.remove('show');
  state.traveling = false;
  if (loc === arena && !arena.visited) {
    arena.visited = true;
    setTimeout(() => toast('¡Bienvenidos a la Arena México, the cathedral of lucha libre! The luchadores haven’t arrived yet.', 5200), 500);
  }
  if (loc === aviary && !aviary.visited) {
    aviary.visited = true;
    setTimeout(() => toast('¡Bienvenidos! Follow the forest trail past aviaries, paddocks and ponds — peacocks first, on your left.', 5200), 500);
  }
  if (loc === pandas && !pandas.visited) {
    pandas.visited = true;
    setTimeout(() => toast('¡Bienvenidos al Pabellón del Panda! Xin Xin, Chapultepec’s giant panda, is straight ahead — and the flamingos are just next door.', 5200), 500);
  }
  if (loc === coastal && !coastal.visited) {
    coastal.visited = true;
    setTimeout(() => {
      if (loc === coastal) toast('¡Bienvenidos a la Franja Costera! Penguins are on the left and sea lions on the right.', 5200);
    }, 500);
  }
  if (loc === axolotls && !axolotls.visited) {
    axolotls.visited = true;
    setTimeout(() => {
      if (loc === axolotls) toast('¡Bienvenidos al Ajolotario! The tanks are inside and the coin press is on the plaza.', 5200);
    }, 500);
  }
  if (loc === castle && !castle.visited) {
    castle.visited = true;
    setTimeout(() => {
      if (loc === castle) toast('¡Bienvenidos al Castillo de Chapultepec! Explore the garden, then take the stairs behind the tower to the galleries.', 6000);
    }, 500);
  }
  if (loc === bandera && !bandera.visited) {
    bandera.visited = true;
    setTimeout(() => loc === bandera && toast('¡Bienvenidos a la Bandera Monumental! Look up at the giant flag, find its shadow on the plaza, and visit the toy stalls on the left.', 5600), 500);
  }
  if (loc === xochimilco && !xochimilco.visited) {
    xochimilco.visited = true;
    setTimeout(() => loc === xochimilco && toast('Find Rafael by the left row of boats to book a canal trip.', 5000), 500);
  }
  if (loc === atmPlace && !atmPlace.visited) {
    atmPlace.visited = true;
    setTimeout(() => loc === atmPlace && toast('This ATM trades a $20 peso bill for four $5 coins. The one on the left works; the other is out of service.', 5200), 500);
  }
  if (loc === tropical && !tropical.visited) {
    tropical.visited = true;
    setTimeout(() => loc === tropical && toast('¡Bienvenidos al Bosque Tropical! Follow the jungle paths to the big cats, monkeys, bats and more.', 5200), 500);
  }
  if (loc === forest && !forest.visited) {
    forest.visited = true;
    setTimeout(() => {
      if (loc === forest) toast('¡Bienvenidos al Bosque Templado! Follow the loop to the Nocturnario, then return past the snow leopard and the deer.', 5700);
    }, 500);
  }
}
// Swap the world over to another place (while the screen is faded out).
function arrive(dest, later = false) {
  loc.saved = { x: player.pos.x, z: player.pos.z, yaw: player.yaw, pitch: player.pitch };
  loc.exit();
  dest.enter();
  loc = dest;
  player.colliders = loc.colliders;
  player.floorAt = loc.floorAt;
  player.limit = loc.limit || null;
  player.place(loc.saved || loc.spawn);
  sound.setScene(loc.id);
  syncPlaceUI();
  arenaWorld.dirty = true;
  aviaryWorld.dirty = true;
  pandaWorld.dirty = true;
  coastalWorld.dirty = true;
  room.dirty = true;
  // Build the new place's shaders while the screen is still dark (travel
  // does it in the background instead).
  updateLightPool();
  if (later) return;
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
}

// ---------- interaction focus ----------
const ray = new THREE.Raycaster();
ray.far = 2.5;
const birdRay = new THREE.Raycaster();
birdRay.far = 200;
const center = new THREE.Vector2(0, 0);
let focus = null;
let focusHit = null;
const promptEl = $('#prompt');
const promptText = $('#prompt .text');
const useBtn = $('#useBtn');
let lastPrompt = '';
function updateFocus() {
  focus = null;
  focusHit = null;
  let text = '';
  if (player.seat && player.seat.binoculars) {
    text = touch ? 'Point at a bird and tap · Move to step away' : 'Point at a bird and press E · Move to step away';
    if (player.blend >= 1 && loc === aviary) {
      camera.updateMatrixWorld();
      birdRay.setFromCamera(center, camera);
      const hit = birdRay.intersectObject(aviaryWorld.birds, true)[0];
      const key = hit && hit.object.userData.species;
      if (key) {
        focus = { act: () => aviaryWorld.identify(key) };
        focusHit = hit;
        text = `${BIRDS[key].name} · ${BIRDS[key].es}`;
      }
    }
  } else if (player.seat && player.seat.photo) {
    text = '¡Sonríe! Say “queso”…';
  } else if (loc === xochimilco && xochimilcoWorld.aboard) {
    focus = xochimilcoWorld.serviceOffer();
    text = focus?.label || (xochimilcoWorld.cruising ? 'Walk around Carmen during the canal trip' : (touch ? 'Tap to step back to the boat row' : 'Press E to step back to the boat row'));
  } else if (player.seat) {
    text = player.seat.arc ? (touch ? 'Move the joystick to jump' : 'Move or press E to jump!') : touch ? 'Move the joystick to get up' : 'Move or press E to get up';
  } else if (player.blend >= 1) {
    camera.updateMatrixWorld();
    ray.setFromCamera(center, camera);
    const hit = ray.intersectObject(loc.root, true)[0];
    let o = hit && hit.object;
    while (o && !o.userData.interact) o = o.parent;
    if (o) {
      const label = o.userData.interact.label(hit);
      if (label) {
        focus = o.userData.interact;
        focusHit = hit;
        text = label;
      }
    }
  }
  if (text !== lastPrompt) {
    lastPrompt = text;
    promptText.textContent = text;
    promptEl.classList.toggle('show', !!text);
    promptEl.classList.toggle('seated', !!player.seat);
    useBtn.classList.toggle('ready', !!focus || (!!player.seat && !player.seat.binoculars) ||
      (loc === xochimilco && xochimilcoWorld.aboard && !xochimilcoWorld.cruising));
    document.body.classList.toggle('has-focus', !!focus);
  }
}

// ---------- loop ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = fovFor(camera.aspect);
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let idleT = 0;
let simT = 0;
renderer.setAnimationLoop(() => frame(Math.min(clock.getDelta(), 0.05)));

function frame(dt, draw = true) {
  simT += dt;
  const t = simT;

  // Limit a burst of mouse deltas to one frame of turning, then drop
  // the excess so the view stops moving as soon as the player stops looking.
  if ((pendingYaw !== 0 || pendingPitch !== 0) && canLook()) {
    const maxYawStep = Math.min(dt * 4.5, 0.11);
    const maxPitchStep = Math.min(dt * 2.5, 0.07);
    player.look(
      THREE.MathUtils.clamp(pendingYaw, -maxYawStep, maxYawStep),
      THREE.MathUtils.clamp(pendingPitch, -maxPitchStep, maxPitchStep),
    );
  }
  pendingYaw = 0;
  pendingPitch = 0;

  if (state.playing && !state.traveling && !hudPlaces.open && !zooMap.open && !boatFare.open) {
    const f = (has('KeyW') || has('ArrowUp') ? 1 : 0) - (has('KeyS') || has('ArrowDown') ? 1 : 0);
    const s = (has('KeyD') || has('ArrowRight') ? 1 : 0) - (has('KeyA') || has('ArrowLeft') ? 1 : 0);
    player.move.x = s + joy.x;
    player.move.y = f + joy.y;
    player.run = !xochimilcoWorld.aboard && (has('ShiftLeft') || has('ShiftRight') || Math.hypot(joy.x, joy.y) > 0.97);
  } else {
    player.move.x = player.move.y = 0;
    if (!state.started) {
      // Gentle look-around behind the title card.
      idleT += dt;
      player.yaw = hotel.spawn.yaw + Math.sin(idleT * 0.15) * 0.35;
      player.pitch = -0.04 + Math.sin(idleT * 0.11) * 0.05;
    }
  }
  if (loc === xochimilco && state.playing && !state.modal && !state.traveling && !zooMap.open) xochimilcoWorld.updateTrip(dt);
  if (!hudPlaces.open && !zooMap.open) player.update(dt);
  if (loc !== hotel && loc !== atmPlace && !xochimilcoWorld.aboard) pesos.update(loc, player.pos, t);
  avatar.visible = !player.seat && loc === hotel;
  avatar.position.set(player.pos.x, 0, player.pos.z);
  avatar.rotation.y = player.yaw;

  if (state.playing && !hudPlaces.open && !zooMap.open && !boatFare.open) updateFocus();
  night += THREE.MathUtils.clamp(nightTarget - night, -dt * 0.45, dt * 0.45);

  if (loc === hotel) {
    room.update(dt);
    atrium.update(dt);
    world.update(dt, t);
    world.setNight(night);
    if (night > 0.97) complete('night');
    if (camera.position.z < -5.4 && atrium.state.level === 6) complete('balcony');
    const st = room.state;
    sound.set({
      open: st.balconyDoor.k,
      outside: THREE.MathUtils.clamp((-5 - camera.position.z) / 1.4, 0, 1),
      water: st.water.reduce((a, w) => a + (w.on() ? w.gain * Math.max(0, 1 - camera.position.distanceTo(w.pos) / w.range) : 0), 0),
      night,
    });
    // Shadows are baked on demand: only when a door or curtain moves.
    if (room.dirty) {
      room.dirty = false;
      world.sun.shadow.needsUpdate = true;
      room.shadowLights[0].shadow.needsUpdate = true;
    }
  } else if (loc === arena) {
    arenaWorld.update(dt, t);
    sound.arena(arenaWorld.state);
    if (arenaWorld.dirty) {
      arenaWorld.dirty = false;
      for (const l of arenaWorld.shadowLights) l.shadow.needsUpdate = true;
    }
  } else if (loc === pandas) {
    pandaWorld.update(dt, t);
    sound.aviary(pandaWorld.state);
    if (pandaWorld.dirty) {
      pandaWorld.dirty = false;
      for (const l of pandaWorld.shadowLights) l.shadow.needsUpdate = true;
    }
  } else if (loc === coastal) {
    coastalWorld.update(dt);
    sound.aviary(coastalWorld.state);
    if (coastalWorld.dirty) {
      coastalWorld.dirty = false;
      for (const light of coastalWorld.shadowLights) light.shadow.needsUpdate = true;
    }
  } else if (loc === axolotls) {
    axolotlWorld.update(dt);
    sound.aviary(axolotlWorld.state);
  } else if (loc === castle) {
    castleWorld.update(dt);
    sound.aviary(castleWorld.state);
  } else if (loc === atmPlace) {
    atmWorld.update(dt);
  } else if (loc === bandera) {
    banderaWorld.update(dt);
  } else if (loc === xochimilco) {
    xochimilcoWorld.update(dt, state.playing && !state.modal && !zooMap.open);
    sound.aviary({ water: 0.13, calm: 0.6 });
  } else if (loc === park) {
    parkWorld.update(dt);
    sound.aviary({ water: 0.2, calm: 0.65 });
  } else if (loc === tropical) {
    tropicalWorld.update(dt);
    sound.aviary(tropicalWorld.state);
    if (tropicalWorld.dirty) {
      tropicalWorld.dirty = false;
      for (const l of tropicalWorld.shadowLights) l.shadow.needsUpdate = true;
    }
  } else if (loc === forest) {
    forestWorld.update(dt);
    sound.aviary(forestWorld.state);
  } else {
    aviaryWorld.update(dt, t);
    sound.aviary(aviaryWorld.state);
    if (aviaryWorld.dirty) {
      aviaryWorld.dirty = false;
      for (const l of aviaryWorld.shadowLights) l.shadow.needsUpdate = true;
    }
  }

  // Binoculars zoom the camera in.
  const binoc = !!(player.seat && player.seat.binoculars);
  // Sprinting and dashing widen the view a little, for a sense of speed.
  const rush = Math.max(player.sprint * Math.min(1, Math.hypot(player.vel.x, player.vel.y) / 4), Math.min(1, player.push.length() / 6));
  const wantFov = binoc && player.blend > 0.5 ? 16 : fovFor(camera.aspect) + 9 * rush;
  if (Math.abs(camera.fov - wantFov) > 0.01) {
    camera.fov += (wantFov - camera.fov) * (1 - Math.exp(-dt * 8));
    camera.updateProjectionMatrix();
  }
  document.body.classList.toggle('binoc', binoc && player.blend > 0.5);
  // The photo spot: once the camera has settled, snap the picture.
  if (player.seat && player.seat.photo && player.blend >= 1 && !player.seat.shot) {
    player.seat.shot = true;
    takePhoto();
    setTimeout(() => {
      if (player.seat && player.seat.photo) player.stand();
    }, 1600);
  }

  if (draw && !compiling) {
    updateLightPool();
    renderer.render(scene, camera);
  }
}

// Show the souvenir coin you just pressed.
function showCoin(url, caption) {
  $('#coinImg').src = url;
  $('#coinCard figcaption').textContent = caption;
  $('#coinCard').classList.remove('show');
  void $('#coinCard').offsetWidth;
  $('#coinCard').classList.add('show');
  clearTimeout(showCoin.timer);
  showCoin.timer = setTimeout(() => $('#coinCard').classList.remove('show'), 5500);
}

// Snap the current view (without the HUD) into a little polaroid.
function takePhoto() {
  const seat = player.seat || {};
  renderer.render(scene, camera);
  const url = canvas.toDataURL('image/jpeg', 0.85);
  const caption = seat.caption || 'Aviario · Chapultepec';
  showPolaroid(url, caption);
  $('#flash').classList.remove('go');
  void $('#flash').offsetWidth;
  $('#flash').classList.add('go');
  sound.shutter();
  complete(seat.task || 'photo');
  addSouvenir('photo', { url, caption });
}
function showPolaroid(url, caption) {
  $('#photoImg').src = url;
  $('#photoCard figcaption').textContent = caption;
  $('#photoCard').classList.remove('show');
  void $('#photoCard').offsetWidth;
  $('#photoCard').classList.add('show');
  clearTimeout(showPolaroid.timer);
  showPolaroid.timer = setTimeout(() => $('#photoCard').classList.remove('show'), 5500);
}

// Open with ?debug to poke at the game from the browser console.
if (new URLSearchParams(location.search).has('debug')) {
  window.hotel = {
    player, room, world, arena: arenaWorld, aviary: aviaryWorld, pandas: pandaWorld, coastal: coastalWorld, axolotls: axolotlWorld, castle: castleWorld, forest: forestWorld, tropical: tropicalWorld, atm: atmWorld, atrium, bandera: banderaWorld, camera, renderer, scene, toggleNight, toggleMask, travel, complete, useAction, state, bag, wallet, pesos, openBag, closeBag, addSouvenir,
    get loc() { return loc.id; },
    // Go somewhere instantly, without the fade (handy when timers are slow).
    jump(id) { if (id !== loc.id) arrive(PLACES.find((p) => p.id === id)); },
    get focus() { return focus; },
    // Advance the game by `seconds` without waiting for the browser to draw.
    step(seconds = 0.5) {
      const n = Math.ceil(seconds * 60);
      for (let i = 0; i < n; i++) frame(1 / 60, i === n - 1);
    },
  };
}

// ---------- light pool ----------
// Every lamp in the game (point lights and spotlights without shadows) is
// taken out of the scene, and a small, fixed set of lights stands in for the
// ones nearest you each frame. A shader has to loop over every light, so a
// place with dozens of lamps made huge shaders that took seconds to build on
// some graphics cards (long enough for the browser to reset the GPU and
// then block WebGL); and because the number never changes, travelling
// doesn't force them all to be rebuilt either.
const POOL = { point: 4, spot: 2 };
const pooled = [];
scene.traverse((o) => {
  if ((o.isPointLight || o.isSpotLight) && !o.castShadow && o.parent) pooled.push(o);
});
for (const l of pooled) {
  l.userData.home = l.parent;
  l.parent.remove(l);
}
const poolPoint = Array.from({ length: POOL.point }, () => {
  const l = new THREE.PointLight(0xffffff, 0);
  scene.add(l);
  return l;
});
const poolSpot = Array.from({ length: POOL.spot }, () => {
  const l = new THREE.SpotLight(0xffffff, 0);
  scene.add(l, l.target);
  return l;
});
const lampPos = new THREE.Vector3();
const eyePos = new THREE.Vector3();
function lampShown(l) {
  if (!l.visible || l.intensity <= 0) return false;
  let o = l.userData.home;
  for (; o; o = o.parent) {
    if (!o.visible) return false;
    if (o === scene) return true;
  }
  return false;
}
function updateLightPool() {
  camera.getWorldPosition(eyePos);
  const near = { point: [], spot: [] };
  for (const l of pooled) {
    if (!lampShown(l)) continue;
    const home = l.userData.home;
    home.updateWorldMatrix(true, false);
    lampPos.copy(l.position).applyMatrix4(home.matrixWorld);
    const d = lampPos.distanceTo(eyePos) - (l.distance || 0) * 0.15;
    near[l.isSpotLight ? 'spot' : 'point'].push({ l, d, x: lampPos.x, y: lampPos.y, z: lampPos.z });
  }
  for (const kind of ['point', 'spot']) {
    const list = near[kind].sort((a, b) => a.d - b.d);
    const stand = kind === 'point' ? poolPoint : poolSpot;
    stand.forEach((p, i) => {
      const c = list[i];
      if (!c) {
        p.intensity = 0;
        return;
      }
      const l = c.l;
      p.position.set(c.x, c.y, c.z);
      p.color.copy(l.color);
      p.intensity = l.intensity;
      p.distance = l.distance;
      p.decay = l.decay;
      if (kind === 'spot') {
        p.angle = l.angle;
        p.penumbra = l.penumbra;
        l.target.getWorldPosition(p.target.position);
      }
    });
  }
}
updateLightPool();

syncPlaceUI();
await compileInBackground();
$('#startBtn').disabled = false;
$('#startBtn').textContent = 'Enter suite 602';
document.body.classList.add('ready');
