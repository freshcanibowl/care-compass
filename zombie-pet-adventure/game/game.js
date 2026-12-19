/* 主人与宠物：末日冒险 — Three.js low-poly POC */
/* global THREE */
(function () {
'use strict';

// ---------- boot ----------
var canvas = document.getElementById('c');
var renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
} catch (e) {
  document.getElementById('webglfail').style.display = 'flex';
  return;
}
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

var scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe3ff);
var camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 300);
window.addEventListener('resize', function () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- state ----------
var DAY_LEN = 60, NIGHT_LEN = 40;
var state;
function freshState() {
  return {
    wood: 0, food: 0, night: 0, phase: 'day', phaseTimer: DAY_LEN,
    ownerHp: 100, gameOver: false,
    campRescued: false, kills: 0, woodGathered: 0, foodGathered: 0,
    walls: [], zombies: [], trees: [], crates: []
  };
}
state = freshState();

// ---------- lights & sky ----------
var hemi = new THREE.HemisphereLight(0xbfe3ff, 0x8a9a5b, 0.9);
scene.add(hemi);
var sun = new THREE.DirectionalLight(0xfff2cc, 1.1);
sun.position.set(20, 40, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -40; sun.shadow.camera.right = 40;
sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -40;
scene.add(sun);
// cool cyan rim/back fill to sharpen silhouettes against the ground
var rim = new THREE.DirectionalLight(0x67e8f9, 0.45);
rim.position.set(-14, 12, -18);
scene.add(rim);
scene.fog = new THREE.Fog(0xbfe3ff, 60, 160);

// ---------- ground & world ----------
// procedural wasteland ground texture: dark grass w/ subtle grid + worn patches
var gc = document.createElement('canvas'); gc.width = 256; gc.height = 256;
var gx = gc.getContext('2d');
gx.fillStyle = '#5e7a44'; gx.fillRect(0, 0, 256, 256);
gx.strokeStyle = 'rgba(30,41,59,0.25)'; gx.lineWidth = 1;
for (var gy = 0; gy < 256; gy += 32) {
  gx.beginPath(); gx.moveTo(0, gy); gx.lineTo(256, gy); gx.stroke();
  gx.beginPath(); gx.moveTo(gy, 0); gx.lineTo(gy, 256); gx.stroke();
}
for (var gi = 0; gi < 90; gi++) {
  gx.fillStyle = 'rgba(25,32,20,' + (Math.random() * 0.18 + 0.05) + ')';
  gx.beginPath();
  gx.arc(Math.random() * 256, Math.random() * 256, Math.random() * 14 + 4, 0, Math.PI * 2);
  gx.fill();
}
var groundTex = new THREE.CanvasTexture(gc);
groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
groundTex.repeat.set(24, 24);
var ground = new THREE.Mesh(
  new THREE.PlaneGeometry(240, 240, 1, 1),
  new THREE.MeshLambertMaterial({ map: groundTex, color: 0x8ba36b })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// dirt patch under the base
var base = new THREE.Mesh(new THREE.CircleGeometry(16, 24), new THREE.MeshLambertMaterial({ color: 0x9c8352 }));
base.rotation.x = -Math.PI / 2; base.position.y = 0.02;
scene.add(base);

var BASE_R = 14;               // wall ring radius
var SLOT_N = 12;
var slotGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.2, 10);
var slotMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
var wallGeo = new THREE.BoxGeometry(6, 3.4, 0.7);
for (var i = 0; i < SLOT_N; i++) {
  var a = (i / SLOT_N) * Math.PI * 2;
  var px = Math.cos(a) * BASE_R, pz = Math.sin(a) * BASE_R;
  var marker = new THREE.Mesh(slotGeo, slotMat.clone());
  marker.position.set(px, 0.1, pz);
  scene.add(marker);
  state.walls.push({
    built: false, hp: 0, pos: new THREE.Vector3(px, 0, pz),
    angle: a, mesh: null, marker: marker
  });
}

// helper to make a low-poly tree
function makeTree(x, z) {
  var g = new THREE.Group();
  var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 2.4, 6), new THREE.MeshLambertMaterial({ color: 0x7a5230 }));
  trunk.position.y = 1.2;
  var crown = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.6, 7), new THREE.MeshLambertMaterial({ color: 0x3f8f3f }));
  crown.position.y = 4.0;
  g.add(trunk, crown);
  g.position.set(x, 0, z);
  scene.add(g);
  return { group: g, alive: true, respawn: 0 };
}
var treeSpots = [[24, -6], [30, 4], [20, 14], [-24, -8], [-28, 6], [-18, 16], [34, 34], [-34, 34], [0, 46], [26, 44], [-26, 44]];
treeSpots.forEach(function (s) { state.trees.push(makeTree(s[0], s[1])); });

// food crates
function makeCrate(x, z) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.MeshLambertMaterial({ color: 0xb9793b }));
  m.position.set(x, 0.8, z);
  m.rotation.y = Math.random() * Math.PI;
  scene.add(m);
  return { mesh: m, alive: true, respawn: 0 };
}
[[18, -2], [-18, 2], [4, 22], [-6, 22]].forEach(function (s) { state.crates.push(makeCrate(s[0], s[1])); });

// camp beacon (far north)
var campPos = new THREE.Vector3(0, 0, 52);
var campFlag = new THREE.Group();
var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5, 6), new THREE.MeshLambertMaterial({ color: 0xdddddd }));
pole.position.y = 2.5;
var flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), new THREE.MeshLambertMaterial({ color: 0xe74c3c, side: THREE.DoubleSide }));
flag.position.set(1.1, 4.3, 0);
campFlag.add(pole, flag);
campFlag.position.copy(campPos);
scene.add(campFlag);
// camp pad (visible but locked until rescued)
var campPad = new THREE.Mesh(new THREE.CircleGeometry(8, 20), new THREE.MeshLambertMaterial({ color: 0x6b6f5a }));
campPad.rotation.x = -Math.PI / 2; campPad.position.set(0, 0.02, 52);
scene.add(campPad);

// expansion zone: lighter grass strip beyond the camp
var expGround = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), new THREE.MeshLambertMaterial({ color: 0x8fbc6a }));
expGround.rotation.x = -Math.PI / 2; expGround.position.set(0, 0.01, 92);
scene.add(expGround);

// ---------- helipad extraction zone (deepest north; unlocked when camp rescued) ----------
var helipadPos = new THREE.Vector3(0, 0, 96);
var helipad = new THREE.Mesh(new THREE.CircleGeometry(5, 20), new THREE.MeshLambertMaterial({ color: 0x2e7d55 }));
helipad.rotation.x = -Math.PI / 2; helipad.position.set(0, 0.03, 96);
helipad.visible = false;
scene.add(helipad);
var heliH = new THREE.Group();
var padH1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 4.5), new THREE.MeshLambertMaterial({ color: 0xf5f5dc }));
padH1.position.y = 0.08;
var padH2 = padH1.clone(); padH2.rotation.y = Math.PI / 2;
heliH.add(padH1, padH2);
heliH.position.set(0, 0.05, 96);
heliH.visible = false;
scene.add(heliH);

// ---------- owner (蓝卫衣程序员男主: messy dark hair, blue hoodie, black tee, dark jeans, sneakers) ----------

// ---------- faction base rings (敌我 0.1 秒识别) ----------
function makeRing(radius, color, opacity) {
  var ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.75, radius, 28),
    new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide, transparent: true, opacity: opacity || 0.75 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  scene.add(ring);
  return ring;
}

// ---------- owner (末日战术装男主/女主, 按三视图: 战术背心+背包+背枪+护膝军靴) ----------
function makeOwner(sex) {
  var g = new THREE.Group();
  var fatigues = new THREE.MeshLambertMaterial({ color: 0x5a5748 });   // olive-grey combat pants
  var vestM = new THREE.MeshLambertMaterial({ color: 0x4a4638 });      // tactical vest
  var packM = new THREE.MeshLambertMaterial({ color: 0x57503f });      // backpack
  var skin = new THREE.MeshLambertMaterial({ color: 0xe8b88f });
  var bootM = new THREE.MeshLambertMaterial({ color: 0x2c2820 });      // combat boots
  var hairM = new THREE.MeshLambertMaterial({ color: 0x241a12 });
  var female = sex === 'f';
  var skinTone = female ? 0xeab892 : 0xe0a882;
  var shirtM = female
    ? new THREE.MeshLambertMaterial({ color: 0x3c382e })               // 女主: 黑色短上衣+肩甲
    : new THREE.MeshLambertMaterial({ color: 0x494539 });              // 男主: 卷袖战术衬衫
  var hairColor = female ? 0x1d1410 : 0x2e2117;
  var hairM2 = new THREE.MeshLambertMaterial({ color: hairColor });
  // legs (combat pants) + knee pads + boots
  var legL = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.8, 6), fatigues);
  legL.position.set(-0.18, 0.62, 0);
  var legR = legL.clone(); legR.position.x = 0.18;
  var kneeGeo = new THREE.SphereGeometry(0.13, 8, 6);
  var kneeL = new THREE.Mesh(kneeGeo, vestM); kneeL.position.set(-0.18, 0.52, 0.08); kneeL.scale.set(1, 0.8, 0.7);
  var kneeR = kneeL.clone(); kneeR.position.x = 0.18;
  var bootL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.36), bootM);
  bootL.position.set(-0.18, 0.13, 0.04);
  var bootR = bootL.clone(); bootR.position.x = 0.18;
  // torso: shirt + tactical vest + belt pouches
  var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.36, 0.9, 8), shirtM);
  torso.position.y = 1.5;
  var vest = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.34, 0.55, 8), vestM);
  vest.position.y = 1.62;
  var belt = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.12, 8), vestM);
  belt.position.y = 1.06;
  var pouchL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.1), packM);
  pouchL.position.set(-0.24, 0.96, 0.28);
  var pouchR = pouchL.clone(); pouchR.position.x = 0.24;
  // backpack + rifle slung across the back
  var pack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.5, 0.24), packM);
  pack.position.set(0, 1.62, -0.3);
  var rifle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.1, 0.12), new THREE.MeshLambertMaterial({ color: 0x1e1e22 }));
  rifle.position.set(-0.16, 1.7, -0.42);
  rifle.rotation.z = 0.55;
  var rifleStock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.1), new THREE.MeshLambertMaterial({ color: 0x33333a }));
  rifleStock.position.set(-0.34, 2.06, -0.42);
  rifleStock.rotation.z = 0.55;
  // arms: female bare with armwraps, male rolled sleeves
  var armSkin = new THREE.MeshLambertMaterial({ color: skinTone });
  var armL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.62, 6), female ? armSkin : shirtM);
  armL.position.set(-0.46, 1.44, 0);
  armL.rotation.z = 0.18;
  var armR = armL.clone(); armR.position.x = 0.48; armR.rotation.z = -0.18;
  var wrapL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 6), vestM);
  wrapL.position.set(-0.53, 1.16, 0);
  var wrapR = wrapL.clone(); wrapR.position.x = 0.53;
  // head + hair: female ponytail, male short messy
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshLambertMaterial({ color: skinTone }));
  head.position.y = 2.14;
  var hair = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), hairM2);
  hair.position.set(0, 2.2, -0.03);
  hair.scale.set(1, 0.85, 1);
  var hairParts = [hair];
  if (female) {
    var ponytail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), hairM2);
    ponytail.position.set(0, 2.06, -0.4);
    ponytail.scale.set(1, 2.0, 1);
    hairParts.push(ponytail);
  } else {
    var stubble = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6, 0, Math.PI * 2, 0, 0.5), hairM2);
    stubble.position.set(0, 2.06, 0.04);
    stubble.scale.set(1, 0.5, 1);
    hairParts.push(stubble);
  }
  // scarf/neckwrap
  var scarfM = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.16, 8), new THREE.MeshLambertMaterial({ color: 0x4e4638 }));
  scarfM.position.y = 1.9;
  // melee weapon on hand (replaces visible bat — kept as userData for swing anim)
  var bat = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.2, 6), new THREE.MeshLambertMaterial({ color: 0x1e1e22 }));
  bat.position.set(0.6, 1.3, 0.3);
  bat.rotation.z = 0.5;
  g.add(legL, legR, kneeL, kneeR, bootL, bootR, torso, vest, belt, pouchL, pouchR,
        pack, rifle, rifleStock, armL, armR, wrapL, wrapR, head);
  hairParts.forEach(function (h) { g.add(h); });
  g.add(scarfM, bat);
  g.userData.bat = bat;
  scene.add(g);
  return g;
}
var owner = makeOwner('m');
owner.position.set(0, 0, 4);
var ownerRing = makeRing(0.9, 0x38bdf8, 0.8);
var ownerAngle = 0;
// 性别切换: 按 V 换装 (V = variant)
window.addEventListener('keydown', function (e) {
  if (e.key.toLowerCase() !== 'v' || state.gameOver) return;
  ownerSex = ownerSex === 'm' ? 'f' : 'm';
  var px = owner.position.x, pz = owner.position.z, pa = ownerAngle;
  scene.remove(owner);
  owner = makeOwner(ownerSex);
  owner.position.set(px, 0, pz);
  ownerAngle = pa;
  showBanner(ownerSex === 'f' ? '👩 女主登场！' : '👨 男主登场！', '#a0d6ff');
});
var ownerSex = 'm';

// ---------- dog (奶油色博美 Alpha Pom: fluffy cream fur, curled tail, cyan glowing harness) ----------
function makeDog() {
  var g = new THREE.Group();
  var cream = new THREE.MeshLambertMaterial({ color: 0xf2e3c8 });
  var creamDark = new THREE.MeshLambertMaterial({ color: 0xdfc9a3 });
  // fluffy double-sphere body
  var body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), cream);
  body.position.y = 0.72;
  body.scale.set(1.25, 1, 0.95);
  var rump = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), cream);
  rump.position.set(-0.42, 0.78, 0);
  // legs (short, fluffy) + tan wraps + tiny boots per reference
  var legGeo = new THREE.CylinderGeometry(0.1, 0.09, 0.42, 6);
  var legFL = new THREE.Mesh(legGeo, creamDark); legFL.position.set(0.32, 0.24, 0.2);
  var legFR = legFL.clone(); legFR.position.z = -0.2;
  var legBL = legFL.clone(); legBL.position.x = -0.5;
  var legBR = legBL.clone(); legBR.position.z = -0.2;
  var bootGeo = new THREE.BoxGeometry(0.16, 0.12, 0.16);
  var bootM = new THREE.MeshLambertMaterial({ color: 0x4a3d2e });
  var bootFL = new THREE.Mesh(bootGeo, bootM); bootFL.position.set(0.32, 0.08, 0.22);
  var bootFR = bootFL.clone(); bootFR.position.z = -0.22;
  var bootBL = bootFL.clone(); bootBL.position.x = -0.5;
  var bootBR = bootBL.clone(); bootBR.position.z = -0.22;
  // head: sphere + tiny muzzle + ears
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), cream);
  head.position.set(0.58, 1.02, 0);
  var muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), creamDark);
  muzzle.position.set(0.9, 0.94, 0);
  var nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshLambertMaterial({ color: 0x1c1c1c }));
  nose.position.set(1.0, 0.96, 0);
  var earGeo = new THREE.ConeGeometry(0.1, 0.22, 5);
  var earL = new THREE.Mesh(earGeo, creamDark); earL.position.set(0.5, 1.34, 0.16);
  var earR = earL.clone(); earR.position.z = -0.16;
  // combat goggles pushed up on the head (per reference)
  var goggleBand = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 6, 14), new THREE.MeshLambertMaterial({ color: 0x3a332a }));
  goggleBand.position.set(0.56, 1.18, 0);
  goggleBand.rotation.y = Math.PI / 2;
  goggleBand.rotation.x = 0.15;
  var lensGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10);
  var lensL = new THREE.Mesh(lensGeo, new THREE.MeshLambertMaterial({ color: 0x6fa8c9 }));
  lensL.position.set(0.56, 1.2, 0.17); lensL.rotation.x = Math.PI / 2;
  var lensR = lensL.clone(); lensR.position.z = -0.17;
  // signature curled pom tail over the back
  var tail = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.09, 6, 12, Math.PI * 1.4), cream);
  tail.position.set(-0.78, 1.06, 0);
  tail.rotation.y = Math.PI / 2;
  tail.rotation.x = 0.3;
  // tactical saddle harness: chest strap + side pouch + radio antenna
  var harness = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 14, Math.PI), new THREE.MeshLambertMaterial({ color: 0x5a5140 }));
  harness.position.set(0.1, 0.82, 0);
  harness.rotation.y = Math.PI / 2;
  harness.rotation.z = -Math.PI / 2;
  var pouch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.3), new THREE.MeshLambertMaterial({ color: 0x5a5140 }));
  pouch.position.set(-0.3, 0.85, 0);
  var radio = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.06), new THREE.MeshLambertMaterial({ color: 0x2e3238 }));
  radio.position.set(-0.3, 1.02, -0.12);
  var antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), new THREE.MeshLambertMaterial({ color: 0x111114 }));
  antenna.position.set(-0.3, 1.24, -0.12);
  // dog tags
  var tag = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 8), new THREE.MeshLambertMaterial({ color: 0xb8b8c0 }));
  tag.position.set(0.32, 0.72, 0.38); tag.rotation.x = Math.PI / 2;
  g.add(body, rump, legFL, legFR, legBL, legBR, bootFL, bootFR, bootBL, bootBR,
        head, muzzle, nose, earL, earR, goggleBand, lensL, lensR, tail,
        harness, pouch, radio, antenna, tag);
  g.userData.tail = tail;
  scene.add(g);
  return g;
}
var dog = makeDog();
var dogAngle = 0;
var dogRing = makeRing(0.7, 0x22d3ee, 0.7);

// ---------- orange cat (Degen Cat · 混沌刺客): joins after camp rescue ----------
function makeCat() {
  var g = new THREE.Group();
  var white = new THREE.MeshLambertMaterial({ color: 0xf2efe6 });     // 白色波斯长毛
  var whiteDark = new THREE.MeshLambertMaterial({ color: 0xded8c8 });
  var strapM = new THREE.MeshLambertMaterial({ color: 0x5a5140 });    // 军绿胸带
  // fluffy long-fur body (flat Persian silhouette)
  var body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), white);
  body.position.y = 0.62;
  body.scale.set(1.4, 1, 0.92);
  var chestFur = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), whiteDark);
  chestFur.position.set(0.3, 0.5, 0);
  chestFur.scale.set(1, 0.8, 0.9);
  // flat face head
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), white);
  head.position.set(0.52, 0.94, 0);
  var muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), whiteDark);
  muzzle.position.set(0.78, 0.86, 0);
  var nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshLambertMaterial({ color: 0xc99a8a }));
  nose.position.set(0.85, 0.88, 0);
  // small round Persian ears
  var earGeo = new THREE.ConeGeometry(0.08, 0.14, 5);
  var earL = new THREE.Mesh(earGeo, whiteDark); earL.position.set(0.42, 1.18, 0.12);
  var earR = earL.clone(); earR.position.z = -0.12;
  // aviator flight goggles up on the forehead (per reference)
  var goggleBand = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 6, 14), new THREE.MeshLambertMaterial({ color: 0x3a332a }));
  goggleBand.position.set(0.5, 1.1, 0);
  goggleBand.rotation.y = Math.PI / 2;
  goggleBand.rotation.x = 0.12;
  var lensGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.04, 10);
  var lensL = new THREE.Mesh(lensGeo, new THREE.MeshLambertMaterial({ color: 0x7a6a45 }));
  lensL.position.set(0.5, 1.12, 0.15); lensL.rotation.x = Math.PI / 2;
  var lensR = lensL.clone(); lensR.position.z = -0.15;
  // plume tail up and out
  var tail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.75, 6), white);
  tail.position.set(-0.6, 1.0, 0);
  tail.rotation.z = 1.0;
  // tactical harness: chest plate + radio + pouch
  var harness = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 6, 14, Math.PI), strapM);
  harness.position.set(0.08, 0.72, 0);
  harness.rotation.y = Math.PI / 2;
  harness.rotation.z = -Math.PI / 2;
  var chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.3), strapM);
  chestPlate.position.set(0.2, 0.68, 0);
  var radio = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.15, 0.05), new THREE.MeshLambertMaterial({ color: 0x2e3238 }));
  radio.position.set(0.2, 0.9, -0.14);
  var antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 4), new THREE.MeshLambertMaterial({ color: 0x111114 }));
  antenna.position.set(0.2, 1.12, -0.14);
  // bandaged foreleg (per reference)
  var legGeo = new THREE.CylinderGeometry(0.07, 0.06, 0.32, 5);
  var legFL = new THREE.Mesh(legGeo, whiteDark); legFL.position.set(0.28, 0.18, 0.14);
  var legFR = legFL.clone(); legFR.position.z = -0.14;
  var legBL = legFL.clone(); legBL.position.x = -0.36;
  var legBR = legBL.clone(); legBR.position.z = -0.14;
  var wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 6), new THREE.MeshLambertMaterial({ color: 0xd8d2c4 }));
  wrap.position.set(0.28, 0.3, 0.14);
  g.add(body, chestFur, head, muzzle, nose, earL, earR, goggleBand, lensL, lensR,
        tail, harness, chestPlate, radio, antenna, legFL, legFR, legBL, legBR, wrap);
  g.userData.tail = tail;
  g.visible = false; // hidden until camp rescue
  scene.add(g);
  return g;
}
var cat = makeCat();
var catAngle = 0;
var catState = { active: false }; // joins the team after camp rescue
var catRing = makeRing(0.6, 0xf97316, 0.7);
catRing.visible = false;

// floating marker above the dog's current fetch target
var dogMarker = new THREE.Mesh(
  new THREE.ConeGeometry(0.4, 0.8, 4),
  new THREE.MeshLambertMaterial({ color: 0xffd97a })
);
dogMarker.rotation.x = Math.PI; // point down
dogMarker.visible = false;
scene.add(dogMarker);

// ---------- dog FSM ----------
// modes: 'follow' | 'toTree' | 'toCrate' | 'chew' | 'return'
var dogState = { mode: 'follow', targetTree: -1, targetCrate: -1, carry: null, carryTimer: 0 };

function nearestResource(kind, pos) {
  var list = kind === 'tree' ? state.trees : state.crates;
  var best = -1, bd = 1e9;
  for (var i = 0; i < list.length; i++) {
    if (!list[i].alive) continue;
    var d = pos.distanceToSquared(list[i].group ? list[i].group.position : list[i].mesh.position);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

function sendDog(kind) {
  var idx = nearestResource(kind, owner.position);
  if (idx < 0) return;
  if (kind === 'tree') { dogState.mode = 'toTree'; dogState.targetTree = idx; }
  else { dogState.mode = 'toCrate'; dogState.targetCrate = idx; }
  dogState.carry = null;
}

// pop text feedback in HUD
function popRes(kind) {
  var chip = kind === 'wood' ? woodChip : foodChip;
  chip.style.transform = 'scale(1.25)';
  setTimeout(function () { chip.style.transform = ''; }, 150);
}

function stepDog(dt) {
  var speed = 11;
  var tp = null;
  var mode = dogState.mode;
  if (mode === 'follow') {
    var behind = owner.position.clone().add(new THREE.Vector3(-Math.sin(ownerAngle) * -2.2, 0, -Math.cos(ownerAngle) * -2.2));
    // stay 2.2 units behind owner
    behind = owner.position.clone().sub(new THREE.Vector3(Math.sin(ownerAngle), 0, Math.cos(ownerAngle)).multiplyScalar(2.2));
    if (dog.position.distanceTo(behind) > 0.6) tp = behind;
  } else if (mode === 'toTree') {
    var tree = state.trees[dogState.targetTree];
    if (!tree || !tree.alive) { dogState.mode = 'follow'; }
    else {
      tp = tree.group.position;
      if (dog.position.distanceTo(tp) < 2.2) { dogState.mode = 'chew'; dogState.carryTimer = 1.0; }
    }
  } else if (mode === 'toCrate') {
    var crate = state.crates[dogState.targetCrate];
    if (!crate || !crate.alive) { dogState.mode = 'follow'; }
    else {
      tp = crate.mesh.position;
      if (dog.position.distanceTo(tp) < 2.0) { dogState.mode = 'chew'; dogState.carryTimer = 1.0; }
    }
  } else if (mode === 'chew') {
    dogState.carryTimer -= dt;
    dog.rotation.y += dt * 12; // busy dig/chew spin
    if (dogState.carryTimer <= 0) {
      if (dogState.targetTree >= 0 && state.trees[dogState.targetTree] && state.trees[dogState.targetTree].alive) {
        var t = state.trees[dogState.targetTree];
        t.alive = false; t.group.visible = false; t.respawn = 20;
        state.wood += 3; state.woodGathered += 3; popRes('wood');
        dogState.targetTree = -1; dogState.mode = 'follow';
      } else if (dogState.targetCrate >= 0 && state.crates[dogState.targetCrate] && state.crates[dogState.targetCrate].alive) {
        var c = state.crates[dogState.targetCrate];
        c.alive = false; c.mesh.visible = false; c.respawn = 25;
        state.food += 3; state.foodGathered += 3; popRes('food');
        dogState.targetCrate = -1; dogState.mode = 'follow';
      }
    }
    tp = null;
  }
  // dog target marker: floats above the resource the dog is heading to / chewing
  var markerTarget = null;
  if (dogState.mode === 'toTree' && state.trees[dogState.targetTree]) markerTarget = state.trees[dogState.targetTree].group.position;
  else if (dogState.mode === 'toCrate' && state.crates[dogState.targetCrate]) markerTarget = state.crates[dogState.targetCrate].mesh.position;
  else if (dogState.mode === 'chew') {
    if (dogState.targetTree >= 0 && state.trees[dogState.targetTree]) markerTarget = state.trees[dogState.targetTree].group.position;
    else if (dogState.targetCrate >= 0 && state.crates[dogState.targetCrate]) markerTarget = state.crates[dogState.targetCrate].mesh.position;
  }
  if (markerTarget) {
    dogMarker.visible = true;
    dogMarker.position.set(markerTarget.x, 6.4 + Math.sin(elapsed * 5) * 0.3, markerTarget.z);
    dogMarker.rotation.y = elapsed * 2;
  } else {
    dogMarker.visible = false;
  }
  if (tp) {
    var dir = tp.clone().sub(dog.position); dir.y = 0;
    var dist = dir.length();
    if (dist > 0.05) {
      dir.normalize().multiplyScalar(Math.min(speed * dt, dist));
      dog.position.add(dir);
      dogAngle = Math.atan2(dir.x, dir.z);
    }
    dog.rotation.y = dogAngle;
    if (dog.userData.tail) dog.userData.tail.rotation.z = Math.sin(elapsed * 14) * 0.5;
  }
  // respawn resources
  state.trees.forEach(function (t) {
    if (!t.alive) { t.respawn -= dt; if (t.respawn <= 0) { t.alive = true; t.group.visible = true; } }
  });
  state.crates.forEach(function (c) {
    if (!c.alive) { c.respawn -= dt; if (c.respawn <= 0) { c.alive = true; c.mesh.visible = true; } }
  });
}

// ---------- mouse picking ----------
var raycaster = new THREE.Raycaster();
var mouseNDC = new THREE.Vector2();
function handlePointerDown(ev) {
  mouseNDC.x = (ev.clientX / window.innerWidth) * 2 - 1;
  mouseNDC.y = -(ev.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouseNDC, camera);
  // trees & crates first
  var treeMeshes = state.trees.filter(function (t) { return t.alive; }).map(function (t) { return t.group; });
  var crateMeshes = state.crates.filter(function (c) { return c.alive; }).map(function (c) { return c.mesh; });
  var hits = raycaster.intersectObjects(treeMeshes.concat(crateMeshes), true);
  if (hits.length) {
    var obj = hits[0].object;
    while (obj.parent && obj.parent !== scene) obj = obj.parent;
    for (var i = 0; i < state.trees.length; i++) if (state.trees[i].group === obj) { sendDog('tree'); return; }
    for (var j = 0; j < state.crates.length; j++) if (state.crates[j].mesh === obj) { sendDog('crate'); return; }
  }
  onWorldClick && onWorldClick(ev); // later slices hook here
}
canvas.addEventListener('pointerdown', handlePointerDown);

// ---------- input ----------
var keys = {};
window.addEventListener('keydown', function (e) { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
var onWorldClick = null; // assigned by later slices

// ---------- wall building ----------
var WALL_COST = 3, WALL_HP = 100;
function buildWall(slot) {
  if (slot.built) { // repair
    if (state.wood < WALL_COST || slot.hp >= WALL_HP) return;
    state.wood -= WALL_COST;
    slot.hp = WALL_HP;
    slot.mesh.material.color.setHex(0x8a5a2b);
    popRes('wood');
    return;
  }
  if (state.wood < WALL_COST) return;
  state.wood -= WALL_COST;
  popRes('wood');
  slot.built = true; slot.hp = WALL_HP;
  var mat = new THREE.MeshLambertMaterial({ color: 0x8a5a2b });
  var m = new THREE.Mesh(wallGeo, mat);
  m.position.set(slot.pos.x, 1.7, slot.pos.z);
  m.rotation.y = -slot.angle + Math.PI / 2;
  m.scale.set(1, 0.05, 1); // bouncy scale-in
  slot.mesh = m;
  scene.add(m);
  slot.userData = { popT: 0 };
}
// per-frame wall scale-in animation
function stepWalls(dt) {
  state.walls.forEach(function (s) {
    if (s.built && s.mesh && s.mesh.scale.y < 1) {
      s.mesh.scale.y = Math.min(1, s.mesh.scale.y + dt * 3);
      s.mesh.scale.x = s.mesh.scale.z = 1 + Math.sin(s.mesh.scale.y * Math.PI) * 0.15;
    }
  });
}

// ---------- day/night ----------
var daySky = new THREE.Color(0xbfe3ff), nightSky = new THREE.Color(0x1a1636);
var dayHemi = new THREE.Color(0xbfe3ff), nightHemi = new THREE.Color(0x33406e);
var daySun = new THREE.Color(0xfff2cc), nightSun = new THREE.Color(0x4a5a9e);
function lerpColor(c, a, b, t) { c.copy(a).lerp(b, t); }
function setNight(t) { // t: 0 = full day, 1 = full night
  lerpColor(scene.background, daySky, nightSky, t);
  lerpColor(hemi.color, dayHemi, nightHemi, t);
  lerpColor(sun.color, daySun, nightSun, t);
  sun.intensity = 1.0 - t * 0.55;
  scene.fog.color.copy(scene.background);
}
function togglePhase() {
  if (state.phase === 'day') {
    state.phase = 'night';
    state.phaseTimer = NIGHT_LEN;
    state.night += 1;
    showBanner('🌙 第 ' + state.night + ' 夜 — 僵尸来袭！', '#ff9a9a');
    spawnWave(state.night);
  } else {
    state.phase = 'day';
    state.phaseTimer = DAY_LEN;
    showBanner('🌞 天亮了 — 继续收集与建造', '#fff3b0');
    if (window.CloudSave) CloudSave.backup(state); // 云端备份：存活一夜
    // clear surviving zombies at dawn
    state.zombies.forEach(function (z) { z.hp = 0; });
  }
}

// ---------- zombies ----------
var ZOMBIE_MAX = 24;
// zombie tiers (对应设定): 1=FUD毒液社畜(绿), 2=Gas防毒面具爆破兵(橙黄), 3=Rug Pull死神领主Boss(紫黑大只)
var ZOMBIE_TIERS = {
  1: { hp: 30, speed: 1.9, color: 0x6fae4e, scale: 1.0, dmg: 8,  reward: 1, name: 'FUD社畜' },
  2: { hp: 60, speed: 1.6, color: 0xd89a2b, scale: 1.15, dmg: 14, reward: 3, name: '防毒面具兵' },
  3: { hp: 160, speed: 1.3, color: 0x5a3a8a, scale: 1.5, dmg: 22, reward: 10, name: '死神领主' }
};
function makeZombie() {
  var g = new THREE.Group();
  // tier 1 base: 末日社畜丧尸 (破西装+领带, 绿色粘液手, per reference)
  var suitM = new THREE.MeshLambertMaterial({ color: 0x3a4148 });     // torn navy suit
  var shirtM = new THREE.MeshLambertMaterial({ color: 0xd8d8d0 });    // white shirt
  var tieM = new THREE.MeshLambertMaterial({ color: 0x2e5e3a });      // green-tinted tie
  var skinM = new THREE.MeshLambertMaterial({ color: 0xa8b8a0 });     // sickly green-grey skin
  var dripM = new THREE.MeshLambertMaterial({ color: 0x7ee84a });     // glowing green drip
  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.5, 1.55, 7), suitM);
  body.position.y = 1.1;
  var shirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 6), shirtM);
  shirt.position.set(0, 1.55, 0.22);
  var tie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.04), tieM);
  tie.position.set(0, 1.5, 0.33);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 9, 7), skinM);
  head.position.y = 2.12;
  var hairM = new THREE.MeshLambertMaterial({ color: 0x1a1410 });
  var hair = new THREE.Mesh(new THREE.SphereGeometry(0.37, 9, 7), hairM);
  hair.position.set(0, 2.2, -0.05);
  hair.scale.set(1, 0.75, 1);
  // arms with drippy green hands (per reference: glowing fingertips)
  var armL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.85, 6), suitM);
  armL.position.set(-0.52, 1.5, 0.25); armL.rotation.x = -1.1;
  var armR = armL.clone(); armR.position.x = 0.52;
  var handGeo = new THREE.SphereGeometry(0.1, 6, 5);
  var handL = new THREE.Mesh(handGeo, dripM);
  handL.position.set(-0.52, 1.02, 0.55);
  var handR = handL.clone(); handR.position.x = 0.52;
  // drip strands hanging from hands
  var dripGeo = new THREE.CylinderGeometry(0.025, 0.012, 0.3, 4);
  var dripL = new THREE.Mesh(dripGeo, dripM);
  dripL.position.set(-0.52, 0.85, 0.6);
  var dripR = dripL.clone(); dripR.position.x = 0.52;
  // legs
  var legL = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.75, 6), suitM);
  legL.position.set(-0.17, 0.5, 0);
  var legR = legL.clone(); legR.position.x = 0.17;
  var shoeM = new THREE.MeshLambertMaterial({ color: 0x191919 });
  var shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.32), shoeM);
  shoeL.position.set(-0.17, 0.08, 0.05);
  var shoeR = shoeL.clone(); shoeR.position.x = 0.17;
  // tier accessories (toggled on spawn)
  // tier 2: Gas 爆破兵 — 圆滚黄色防化服体型 + 背后发光橙红燃气罐 (silhouette coding)
  var hazmatM = new THREE.MeshLambertMaterial({ color: 0xd6a516 });
  var hazmatBelly = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), hazmatM);
  hazmatBelly.position.set(0, 1.15, 0);
  hazmatBelly.scale.set(1, 1.1, 0.95);
  var tankM = new THREE.MeshLambertMaterial({ color: 0xf97316 });
  var tankGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.7, 8);
  var tankL = new THREE.Mesh(tankGeo, tankM);
  tankL.position.set(-0.24, 1.5, -0.42);
  var tankR = tankL.clone(); tankR.position.x = 0.24;
  // purple accents kept for identity
  var purpleM = new THREE.MeshLambertMaterial({ color: 0x9a4adf });
  var mohawk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.34), purpleM);
  mohawk.position.set(0, 2.48, -0.05);
  var jacketStripe = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.04), purpleM);
  jacketStripe.position.set(0, 1.62, 0.38);
  // tier 3: cyber reaper — skull face + tattered cape + glowing red scythe (replaces old scythe)
  var skullM = new THREE.MeshLambertMaterial({ color: 0xe8e2d4 });
  var capeM = new THREE.MeshLambertMaterial({ color: 0x2a1e28, side: THREE.DoubleSide });
  var cape = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.7, 8, 1, true), capeM);
  cape.position.set(0, 1.5, -0.25);
  var capeTrim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 5, 14, Math.PI), new THREE.MeshLambertMaterial({ color: 0xd02a3a }));
  capeTrim.position.set(0, 1.9, -0.3);
  capeTrim.rotation.z = Math.PI;
  var scytheHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 5), new THREE.MeshLambertMaterial({ color: 0x1a1a1e }));
  scytheHandle.position.set(0.85, 1.5, 0.12);
  scytheHandle.rotation.z = 0.3;
  var scytheBlade = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 5, 12, Math.PI * 0.8), new THREE.MeshLambertMaterial({ color: 0xe8333f }));
  scytheBlade.position.set(1.12, 2.35, 0.12);
  scytheBlade.rotation.z = 0.9;
  g.add(body, shirt, tie, head, hair, armL, armR, handL, handR, dripL, dripR, legL, legR, shoeL, shoeR,
        mohawk, jacketStripe, cape, capeTrim, scytheHandle, scytheBlade);
  var zRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 24),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  zRing.rotation.x = -Math.PI / 2;
  zRing.position.y = 0.06;
  g.add(zRing);
  g.userData.zRing = zRing;
  g.userData.tier2Parts = [mohawk, jacketStripe, hazmatBelly, tankL, tankR];
  g.userData.tier3Parts = [cape, capeTrim, scytheHandle, scytheBlade];
  g.visible = false;
  scene.add(g);
  return { group: g, mat: suitM, hp: 0, active: false, target: null, speed: 2.2, wob: Math.random() * 10, attackCd: 0, tier: 1, maxScale: 1 };
}
var zombiePool = [];
for (var zi = 0; zi < ZOMBIE_MAX; zi++) zombiePool.push(makeZombie());

function spawnWave(night) {
  var count = Math.min(4 + night * 2, ZOMBIE_MAX);
  var spawned = 0;
  // boss on every 3rd night
  var bossNight = night > 0 && night % 3 === 0;
  for (var i = 0; i < zombiePool.length && spawned < count; i++) {
    var z = zombiePool[i];
    if (z.active) continue;
    var a = Math.random() * Math.PI * 2;
    z.group.position.set(Math.cos(a) * 45, 0, Math.sin(a) * 45);
    // tier roll: tier2 appears from night 2, tier3 boss every 3rd night
    var tier = 1;
    if (bossNight && spawned === 0) tier = 3;
    else if (night >= 2 && Math.random() < 0.25) tier = 2;
    var T = ZOMBIE_TIERS[tier];
    z.tier = tier;
    z.hp = T.hp + Math.floor(night * 4 * tier * 0.5);
    z.active = true;
    z.group.visible = true;
    z.speed = T.speed;
    z.mat.color.setHex(T.color);
    z.group.scale.setScalar(T.scale);
    z.group.userData.tier2Parts.forEach(function (m) { m.visible = (tier === 2); });
    z.group.userData.tier3Parts.forEach(function (m) { m.visible = (tier === 3); });
    if (tier === 3) showBanner('☠️ 死神领主现身！', '#d0a0ff');
    z.target = null;
    spawned++;
  }
}

function nearestBuiltWall(pos) {
  var best = null, bd = 1e9;
  state.walls.forEach(function (s) {
    if (!s.built) return;
    var d = pos.distanceToSquared(s.pos);
    if (d < bd) { bd = d; best = s; }
  });
  return best;
}

function killZombie(z) {
  z.active = false; z.hp = 0; z.group.visible = false;
  state.kills += 1; state.food += ZOMBIE_TIERS[z.tier].reward; // tiered kill reward
  if (z.tier === 3) showBanner('🏆 死神领主被击倒！+' + ZOMBIE_TIERS[3].reward + ' 🍖', '#ffd97a');
  popRes('food');
}

function stepZombies(dt) {
  zombiePool.forEach(function (z) {
    if (!z.active) return;
    z.wob += dt * 8;
    z.mat.color.setHex(0x6fae4e);
    // choose target: nearest built wall (any distance) if one exists, else owner.
    // Re-evaluate when the target wall gets destroyed.
    if (!z.target || (z.target !== 'owner' && !z.target.built)) {
      var w = nearestBuiltWall(z.group.position);
      z.target = w || 'owner';
    }
    var tp = z.target === 'owner' ? owner.position : z.target.pos;
    var dir = tp.clone().sub(z.group.position); dir.y = 0;
    var dist = dir.length();
    var reach = z.target === 'owner' ? 1.2 : 3.2;
    if (dist > reach) {
      dir.normalize().multiplyScalar(z.speed * dt);
      z.group.position.add(dir);
      z.group.rotation.y = Math.atan2(dir.x, dir.z);
      z.group.position.y = Math.abs(Math.sin(z.wob)) * 0.1;
      z.group.rotation.z = Math.sin(z.wob) * 0.08;
    } else {
      // attack
      z.attackCd -= dt;
      if (z.attackCd <= 0) {
        z.attackCd = 1.0;
        if (z.target === 'owner') {
          state.ownerHp -= ZOMBIE_TIERS[z.tier].dmg;
          z.mat.color.setHex(0xffffff);
          if (state.ownerHp <= 0 && !state.gameOver) endGame();
        } else {
          z.target.hp -= 12;
          z.mat.color.setHex(0xffffff);
          var ratio = z.target.hp / WALL_HP;
          z.target.mesh.material.color.setRGB(0.54 + (1 - ratio) * 0.4, 0.35 * ratio, 0.17 * ratio);
          if (z.target.hp <= 0) {
            scene.remove(z.target.mesh);
            z.target.built = false; z.target.mesh = null;
            z.target = null;
          }
        }
      }
    }
  });
}

// ---------- combat ----------
var attackCd = 0;
function ownerAttack() {
  if (attackCd > 0) return;
  attackCd = 0.6;
  // bat swing animation
  owner.userData.bat.rotation.x = -2.0;
  setTimeout(function () { owner.userData.bat.rotation.x = 0; }, 150);
  var hit = false;
  zombiePool.forEach(function (z) {
    if (z.active && z.group.position.distanceTo(owner.position) < 2.6) {
      z.hp -= 25;
      z.mat.color.setHex(0xffffff);
      hit = true;
      if (z.hp <= 0) killZombie(z);
    }
  });
  if (hit) showBanner('💥 命中！', '#ffd97a');
}
window.addEventListener('keydown', function (e) {
  if (e.key === ' ') { e.preventDefault(); ownerAttack(); }
});
canvas.addEventListener('pointerdown', function (ev) {
  // attack if a zombie is near the click ray / owner
  ownerAttack();
});
// note: dog auto-defends in stepDog

function stepDogCombat(dt) {
  // pom (front guard): attacks zombies near owner
  zombiePool.forEach(function (z) {
    if (z.active && z.group.position.distanceTo(owner.position) < 3.0) {
      z.hp -= 10 * dt * 3;
      if (z.hp <= 0) killZombie(z);
    }
  });
}

// cat movement: flank slot (right side of nearest zombie) in combat, follow at owner's right side otherwise
function stepCat(dt) {
  if (!catState.active) return;
  var speed = 12;
  var tp = null;
  // find nearest active zombie within 14 units
  var nearestZ = null, bd = 1e9;
  zombiePool.forEach(function (z) {
    if (!z.active) return;
    var d = z.group.position.distanceToSquared(owner.position);
    if (d < bd && d < 196) { bd = d; nearestZ = z; }
  });
  if (nearestZ) {
    // flank: zombie pos + right-of-approach vector, 1.6 units off the side
    var toZ = nearestZ.group.position.clone().sub(owner.position); toZ.y = 0;
    var fwd = toZ.lengthSq() > 0.01 ? toZ.normalize() : new THREE.Vector3(0, 0, 1);
    var right = new THREE.Vector3(fwd.z, 0, -fwd.x);
    tp = nearestZ.group.position.clone().add(right.multiplyScalar(1.6)).sub(fwd.clone().multiplyScalar(0.5));
    tp.y = 0;
    cat.rotation.y = Math.atan2(nearestZ.group.position.x - cat.position.x, nearestZ.group.position.z - cat.position.z);
  } else {
    // follow owner's right flank
    tp = owner.position.clone().sub(new THREE.Vector3(Math.cos(ownerAngle), 0, -Math.sin(ownerAngle)).multiplyScalar(1.8));
    tp.y = 0;
  }
  var dir = tp.clone().sub(cat.position); dir.y = 0;
  var dist = dir.length();
  if (dist > 0.4) {
    dir.normalize().multiplyScalar(Math.min(speed * dt, dist));
    cat.position.add(dir);
    if (!nearestZ) catAngle = Math.atan2(dir.x, dir.z);
    cat.rotation.y = nearestZ ? cat.rotation.y : catAngle;
  }
  if (cat.userData.tail) cat.userData.tail.rotation.x = Math.sin(elapsed * 10) * 0.3;
}

function stepCatCombat(dt) {
  if (!catState.active) return;
  // cat (assassin): higher single-target DPS from the flank
  zombiePool.forEach(function (z) {
    if (z.active && z.group.position.distanceTo(cat.position) < 2.2) {
      z.hp -= 16 * dt * 3;
      if (z.hp <= 0) killZombie(z);
    }
  });
}

// ---------- game over ----------
function endGame() {
  state.gameOver = true;
  showReceipt(false);
}

// ---------- thermal receipt (撤离胜利 / 阵亡结算) ----------
function memeEpitaph(victory) {
  if (victory) return state.kills > 15
    ? '撤离成功！这位铲屎官杀疯了，' + state.kills + ' 只丧尸倒在了人与宠物的铁壁之前。'
    : '撤离成功！带着狗狗和 ' + state.woodGathered + ' 块木头，铲屎官安全登上直升机。';
  return state.campRescued
    ? '死因：救完营地太贪心，想多搬两个罐头被尸潮围了。狗狗已先行撤离。'
    : '死因：家园防线告破，主人倒在了第 ' + state.night + ' 夜的月光下。狗狗守在旁边不肯走。';
}
function showReceipt(victory) {
  state.gameOver = true;
  var el = document.getElementById('gameover');
  var title = victory ? '🚁 撤离成功！' : '💀 末日降临';
  el.innerHTML =
    '<div class="receipt">' +
    '<h1>' + title + '</h1>' +
    '<div class="rline">' + new Date().toLocaleDateString('zh-CN') + ' · PAW & SURVIVE 便利店</div>' +
    '<hr>' +
    '<div class="rrow"><span>存活夜数</span><span>第 ' + state.night + ' 夜</span></div>' +
    '<div class="rrow"><span>击杀丧尸</span><span>' + state.kills + ' 只</span></div>' +
    '<div class="rrow"><span>收集木头</span><span>' + state.woodGathered + ' 🪵</span></div>' +
    '<div class="rrow"><span>收集食物</span><span>' + state.foodGathered + ' 🍖</span></div>' +
    '<div class="rrow"><span>营地救援</span><span>' + (state.campRescued ? '✅ 完成' : '—') + '</span></div>' +
    '<div class="rrow"><span>主人 HP</span><span>' + Math.max(0, Math.round(state.ownerHp)) + '</span></div>' +
    '<hr><div class="rline">“' + memeEpitaph(victory) + '”</div>' +
    '<div class="rline">谢谢惠顾 · 狗狗是最好的搭档 🐾</div>' +
    '<button id="restart">再来一次</button>' +
    '</div>';
  el.style.display = 'flex';
  document.getElementById('restart').addEventListener('click', function () { location.reload(); });
  if (window.CloudSave) CloudSave.backup(state);
}
document.getElementById('btnWood').addEventListener('click', function () { sendDog('tree'); });
document.getElementById('btnFood').addEventListener('click', function () { sendDog('crate'); });
document.addEventListener('click', function (e) {
  if (e.target && e.target.id === 'restart') location.reload(); // restart button is created dynamically inside the receipt
});

// ---------- phase timer ----------
function stepPhase(dt) {
  if (state.gameOver) return;
  // extraction: owner standing on unlocked helipad; needs 20 food of supplies to take off
  var EXTRACT_COST = 20;
  if (state.campRescued && helipad.visible && owner.position.distanceTo(helipadPos) < 5.2) {
    if (state.food >= EXTRACT_COST) {
      state.food -= EXTRACT_COST; // supplies loaded onto the chopper
      showReceipt(true);
      return;
    } else if (state.phaseTimer > 1) { // throttle hint to ~1/sec via timer decay
      state.phaseTimer -= dt * 0; // no phase change; just show hint below
      if (!state._extractHintCd || state._extractHintCd <= 0) {
        state._extractHintCd = 2;
        showBanner('🚁 补给不足！带够 ' + EXTRACT_COST + ' 🍖 才能起飞（现有 ' + state.food + '）', '#ffd97a');
      }
      state._extractHintCd -= dt;
    }
  }
  state.phaseTimer -= dt;
  if (state.phaseTimer <= 0) togglePhase();
  // ambient transition while night approaches (last 10s of day, first 5s of night)
  var t = 0;
  if (state.phase === 'day') t = state.phaseTimer < 10 ? (10 - state.phaseTimer) / 10 * 0.6 : 0;
  else t = Math.min(1, 0.6 + (NIGHT_LEN - state.phaseTimer) / 5 * 0.4);
  setNight(t);
}
onWorldClick = function (ev) {
  // camp rescue first
  var campHits = raycaster.intersectObjects([campFlag, campPad], true);
  if (campHits.length) { rescueCamp(); return; }
  // wall slot click: raycast markers
  mouseNDC.x = (ev.clientX / window.innerWidth) * 2 - 1;
  mouseNDC.y = -(ev.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouseNDC, camera);
  var markers = state.walls.map(function (s) { return s.marker; }).concat(state.walls.filter(function (s) { return s.built; }).map(function (s) { return s.mesh; }));
  var hits = raycaster.intersectObjects(markers, false);
  if (hits.length) {
    for (var i = 0; i < state.walls.length; i++) {
      var s = state.walls[i];
      if (s.marker === hits[0].object || s.mesh === hits[0].object) { buildWall(s); return; }
    }
  }
};

// ---------- camp rescue & expansion ----------
var RESCUE_COST = 10;
function rescueCamp() {
  if (state.campRescued) return;
  if (state.food < RESCUE_COST) { showBanner('🍖 食物不足 (' + state.food + '/' + RESCUE_COST + ')', '#ffb0b0'); return; }
  state.food -= RESCUE_COST;
  state.campRescued = true;
  showBanner('🏕️ 营地救援成功！新园区解锁！橘猫加入队伍！🐱', '#a0ffb0');
  catState.active = true;
  cat.visible = true;
  cat.position.set(owner.position.x + 1.5, 0, owner.position.z + 1);
  if (window.CloudSave) CloudSave.backup(state); // 云端备份：园区扩张
  // unlock expansion zone: new trees & crates there
  [[34, 74], [-34, 74], [0, 82], [22, 88], [-22, 88]].forEach(function (s) { state.trees.push(makeTree(s[0], s[1])); });
  [[12, 70], [-12, 70], [0, 92]].forEach(function (s) { state.crates.push(makeCrate(s[0], s[1])); });
  // campfire at camp: heal aura
  var fire = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.4, 6), new THREE.MeshLambertMaterial({ color: 0xff7733 }));
  fire.position.set(0, 0.7, 52);
  scene.add(fire);
  // unlock extraction helipad at the far north
  helipad.visible = true;
  heliH.visible = true;
  showBanner('🚁 直升机撤离坪已解锁 — 走到最北端即可撤离！', '#a0d6ff');
}

// camera follow
function updateCamera() {
  var t = new THREE.Vector3(owner.position.x, 0, owner.position.z);
  var off = new THREE.Vector3(0, 14, -16);
  camera.position.lerp(t.clone().add(off), 0.08);
  camera.lookAt(t.x, 1.5, t.z);
}

// ---------- HUD ----------
var woodChip = document.getElementById('woodChip');
var foodChip = document.getElementById('foodChip');
var nightChip = document.getElementById('nightChip');
var banner = document.getElementById('banner');
var hpfill = document.getElementById('hpfill');
var hplabel = document.getElementById('hplabel');
var gameoverEl = document.getElementById('gameover');

function updateHUD() {
  woodChip.textContent = '🪵 木头 ' + state.wood;
  foodChip.textContent = '🍖 食物 ' + state.food;
  nightChip.textContent = state.phase === 'day' ? '🌞 第 ' + (state.night + 1) + ' 天' : '🌙 第 ' + state.night + ' 夜';
  hpfill.style.width = Math.max(0, state.ownerHp) + '%';
  hpfill.style.background = state.ownerHp > 50 ? '#4cd964' : state.ownerHp > 25 ? '#f5a623' : '#e74c3c';
  hplabel.textContent = '主人 HP ' + Math.max(0, Math.round(state.ownerHp));
}
function showBanner(text, color) {
  banner.textContent = text;
  banner.style.color = color || '#fff';
  banner.style.opacity = 1;
  setTimeout(function () { banner.style.opacity = 0; }, 1600);
}

// ---------- main loop ----------
var clock = new THREE.Clock();
var elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  var dt = Math.min(clock.getDelta(), 0.1);
  elapsed += dt;
  step(dt);
  renderer.render(scene, camera);
}

function step(dt) {
  // owner movement (camera looks down +z from behind, so screen-right = world -x)
  var mv = new THREE.Vector3();
  if (keys['w']) mv.z += 1;
  if (keys['s']) mv.z -= 1;
  if (keys['a']) mv.x += 1;
  if (keys['d']) mv.x -= 1;
  if (mv.lengthSq() > 0) {
    mv.normalize().multiplyScalar(9 * dt);
    owner.position.add(mv);
    ownerAngle = Math.atan2(mv.x, mv.z);
  }
  owner.rotation.y = ownerAngle;
  owner.position.y = Math.abs(Math.sin(elapsed * 10)) * 0.12 * (mv.lengthSq() > 0 ? 1 : 0);
  attackCd = Math.max(0, attackCd - dt);
  ownerRing.position.set(owner.position.x, 0.06, owner.position.z);
  dogRing.position.set(dog.position.x, 0.06, dog.position.z);
  catRing.visible = catState.active;
  if (catState.active) catRing.position.set(cat.position.x, 0.06, cat.position.z);
  zombiePool.forEach(function (z) {
    if (!z.active) return;
    var pulse = 1 + Math.sin(elapsed * 5 + z.wob) * 0.12;
    z.group.userData.zRing.scale.set(pulse * (1 + (z.tier - 1) * 0.3), pulse * (1 + (z.tier - 1) * 0.3), 1);
    z.group.userData.zRing.position.set(0, 0.06 / z.group.scale.x, 0);
  });
  stepDog(dt);
  stepWalls(dt);
  stepPhase(dt);
  stepZombies(dt);
  stepDogCombat(dt);
  stepCat(dt);
  stepCatCombat(dt);
  // campfire heal aura after rescue
  if (state.campRescued && owner.position.distanceTo(campPos) < 8 && state.ownerHp < 100) {
    state.ownerHp = Math.min(100, state.ownerHp + dt * 2);
  }
  updateCamera();
  updateHUD();
}

// ---------- cloud save restore (resumes last progress if exists) ----------
if (window.CloudSave && !location.search.includes('fresh=1')) {
  CloudSave.load().then(function (row) {
    if (!row || state.gameOver) return;
    if (row.night > 0 || row.wood > 0 || row.food > 0) {
      state.wood = row.wood;
      state.food = row.food;
      state.night = row.night;
      state.ownerHp = Math.max(20, row.owner_hp); // restore with a floor so you don't wake up at 1 HP
      state.phase = 'day'; state.phaseTimer = DAY_LEN; // always resume at dawn
      if (row.camp_rescued && !state.campRescued) rescueCamp();
      if (row.night > 0) setNight(0);
      showBanner('☁️ 已恢复云端存档（第 ' + row.night + ' 夜后）', '#9ad6ff');
      updateHUD();
    }
  });
}

animate();

// ---------- dirtest mode (?dirtest=1): verify left/right key mapping ----------
if (location.search.indexOf('dirtest') >= 0) {
  var outD = document.createElement('pre');
  outD.id = 'dirtest-out';
  outD.style.cssText = 'position:fixed;top:120px;left:12px;color:#0f0;font-size:12px;z-index:20;white-space:pre-wrap';
  document.body.appendChild(outD);
  var x0 = owner.position.x;
  keys['d'] = true;
  for (var di = 0; di < 60; di++) step(1 / 60);
  keys['d'] = false;
  var xAfterD = owner.position.x;
  keys['a'] = true;
  for (var ai = 0; ai < 120; ai++) step(1 / 60);
  keys['a'] = false;
  var xAfterA = owner.position.x;
  // camera looks from behind (z<0) toward +z: screen-right maps to world -x, so 'd' (right) must DECREASE x
  outD.textContent = JSON.stringify({
    dMovesScreenRight: xAfterD < x0,
    x0: +x0.toFixed(2), xAfterD: +xAfterD.toFixed(2), xAfterA: +xAfterA.toFixed(2),
    aMovesScreenLeft: xAfterA > xAfterD
  });
}

// ---------- autotest mode (?autotest=1): scripted scenario, results written to DOM ----------
if (location.search.indexOf('autotest') >= 0) {
  var out = document.createElement('pre');
  out.id = 'autotest-out';
  out.style.cssText = 'position:fixed;top:90px;left:12px;color:#0f0;font-size:12px;z-index:20;white-space:pre-wrap';
  document.body.appendChild(out);
  var lines = [];
  function log(s) { lines.push(s); out.textContent = lines.join('\n'); }
  log('starting v5');
  // synchronous fixed-step sim, independent of throttled rAF/intervals
  var results = {};
  // --- test 1: fetch ---
  sendDog('tree');
  var treeIdx = dogState.targetTree;
  var tree = state.trees[treeIdx];
  var markerFrames = 0;
  for (var fi = 0; fi < 60 * 8; fi++) { step(1 / 60); if (dogMarker.visible) markerFrames++; }
  results.fetch = {
    wood: state.wood,
    treeConsumed: tree && !tree.alive,
    dogReturned: dog.position.distanceTo(owner.position) < 4,
    markerFrames: markerFrames
  };
  // --- test 2: wall build ---
  state.wood = 10;
  buildWall(state.walls[0]);
  var wallBuilt = state.walls[0].built && state.walls[0].hp === WALL_HP && state.wood === 7;
  // --- test 3: night siege (mute banner timers not needed; run to night) ---
  var wallHpAtMidNight = null;
  for (var fi2 = 0; fi2 < 60 * 130; fi2++) {
    step(1 / 60);
    if (fi2 === 60 * 90) wallHpAtMidNight = { night: state.night, phase: state.phase, hp: state.walls[0].hp, built: state.walls[0].built, zActive: zombiePool.filter(function (z) { return z.active; }).length };
  } // day 60 ends, night 40: zombies travel + chew
  var zombiesActive = zombiePool.filter(function (z) { return z.active; }).length;
  var wallDamaged = state.walls[0].hp < WALL_HP || !state.walls[0].built;
  // --- test 4: owner combat ---
  var activeBefore = zombiePool.filter(function (z) { return z.active; }).length;
  for (var swings = 0; swings < 12; swings++) { ownerAttack(); for (var f3 = 0; f3 < 30; f3++) step(1 / 60); }
  var activeAfter = zombiePool.filter(function (z) { return z.active; }).length;
  results.siege = { night: state.night, phase: state.phase, zombiesActive: zombiesActive, wallDamaged: wallDamaged, wallBuilt: wallBuilt, kills: activeBefore - activeAfter, midNight: wallHpAtMidNight };
  log(JSON.stringify(results));
}

// exposed for headless testing
window.__game = { state: state, zombies: zombiePool, dogMarker: dogMarker, dogState: dogState, keys: keys, sendDog: sendDog, click: handlePointerDown, buildWall: buildWall, ownerAttack: ownerAttack, rescueCamp: rescueCamp, helipadVisible: function () { return helipad.visible; }, catActive: function () { return catState.active; }, catPos: function () { return cat.position; }, step: function (s) { for (var i = 0; i < s * 60; i++) step(1 / 60); } };

// autotest results attach after __game exists
if (typeof results !== 'undefined') window.__game.testResults = results;
window.__diag = function () {
  return JSON.stringify({ mode: dogState.mode, tree: dogState.targetTree, marker: dogMarker.visible, dogX: +dog.position.x.toFixed(1), dogZ: +dog.position.z.toFixed(1), ownerX: +owner.position.x.toFixed(1), ownerZ: +owner.position.z.toFixed(1) });
};
})();
