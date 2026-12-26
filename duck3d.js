// The duck model and its animation. Stands on y = 0, about 2.6 units tall.
//   const duck = createDuck();
//   scene.add(duck.group);
//   duck.show(player, dt, otherDucks);   // every frame, with a player from rules.js
import * as THREE from 'three';
import { quack } from './quack.js';
import { HEALTH, SWING_TIME } from './rules.js';

export function createDuck() {
  const mat = (color, extra) => new THREE.MeshPhysicalMaterial({
    color, roughness: .85, sheen: .5, sheenRoughness: .6, sheenColor: 0xfff1d0, ...extra });
  const orange = mat(0xf8b06c), wingMat = mat(0xf9da7c), green = mat(0x86c46a), stemMat = mat(0x6fae58);
  const ball = new THREE.SphereGeometry(1, 40, 28);

  function mesh(geo, material, parent, pos = [0,0,0], scale = [1,1,1]) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(...pos); m.scale.set(...scale);
    m.castShadow = m.receiveShadow = true;
    parent.add(m); return m;
  }
  function pivot(parent, x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g;
  }

  const group = new THREE.Group();
  const torso = pivot(group, 0, 0, 0);          // everything except the feet

  // Pear-shaped body, spun from a smooth outline, paler toward the belly
  const outline = new THREE.CatmullRomCurve3([[0,.16],[.45,.19],[.82,.44],[.93,.82],[.83,1.2],[.68,1.52],[.56,1.82],[.35,2.07],[0,2.17]]
    .map(([r, y]) => new THREE.Vector3(r, y, 0))).getPoints(70);
  const bodyGeo = new THREE.LatheGeometry(outline.map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), 72);
  const P = bodyGeo.attributes.position, colors = [];
  const top = new THREE.Color(0xfae08a), belly = new THREE.Color(0xfff6cf), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const d = Math.hypot(P.getX(i)/.75, (P.getY(i)-.8)/.65, (P.getZ(i)-.9)/.7);
    c.copy(belly).lerp(top, THREE.MathUtils.smoothstep(d, .2, 1.15));
    colors.push(c.r, c.g, c.b);
  }
  bodyGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  mesh(bodyGeo, mat(0xffffff, { vertexColors: true }), torso);

  // Put a part on the body's surface, facing outward
  function onBody(y, angle) {
    let i = outline.findIndex(p => p.y >= y && p.x > .1); i = Math.max(1, i);
    const a = outline[i-1], b = outline[i], r = b.x;
    const n = new THREE.Vector3(b.y-a.y, a.x-b.x, 0).normalize();
    const g = pivot(torso, Math.sin(angle)*r, y, Math.cos(angle)*r);
    g.lookAt(g.position.clone().add(new THREE.Vector3(Math.sin(angle)*n.x, n.y, Math.cos(angle)*n.x)));
    return g;
  }

  const eyes = [-1, 1].map(s => {
    const e = onBody(1.73, s*.66);
    mesh(ball, mat(0xfffdf6, { roughness: .35 }), e, [0,0,0], [.15,.165,.07]);
    mesh(ball, mat(0x3a2a22, { roughness: .2, sheen: 0 }), e, [-s*.025,0,.05], [.078,.09,.035]);
    mesh(ball, new THREE.MeshBasicMaterial({ color: 0xffffff }), e, [.012,.04,.083], [.024,.024,.01]);
    return e;
  });
  for (const s of [-1, 1])
    mesh(ball, mat(0xf9a98a), onBody(1.46, s*.8), [0,0,-.005], [.12,.075,.022]);

  const bill = pivot(torso, 0, 1.5, .62);
  mesh(ball, orange, bill, [0,.02,.08], [.31,.085,.27]);
  mesh(ball, orange, bill, [0,.07,.03], [.15,.11,.2]);
  mesh(ball, mat(0xec9850), bill, [0,-.055,.04], [.22,.06,.21]);

  const wings = [-1, 1].map(s => {
    const w = pivot(torso, s*.76, 1.24, 0);
    mesh(ball, wingMat, w, [s*.1,-.33,0], [.13,.42,.27]).rotation.z = s*.22;
    return w;
  });

  // Wooden bat in the right wing, built upward from the grip
  wings[0].rotation.order = 'YXZ';              // raise the wing first, then sweep it around
  const bat = pivot(wings[0], -.19, -.68, .02);
  const batOutline = new THREE.CatmullRomCurve3([[0,-.17],[.075,-.16],[.075,-.12],[.045,-.08],[.045,.2],[.075,.5],[.125,.8],[.135,1],[.09,1.09],[0,1.11]]
    .map(([r, y]) => new THREE.Vector3(r, y, 0))).getPoints(50).map(p => new THREE.Vector2(Math.max(0, p.x), p.y));
  mesh(new THREE.LatheGeometry(batOutline, 28), mat(0xd9a873), bat);
  mesh(new THREE.CylinderGeometry(.056, .052, .3, 20), mat(0xf4a9a0), bat, [0,.06,0]);

  const tail = pivot(torso, 0, .62, -.86);
  mesh(ball, wingMat, tail, [0,.06,-.08], [.2,.13,.25]).rotation.x = .6;

  // Leaf sprout: a ball flattened, pointed at the tip and drooped
  const leafGeo = new THREE.SphereGeometry(1, 40, 24), L = leafGeo.attributes.position;
  for (let i = 0; i < L.count; i++) {
    const t = (L.getX(i)+1)/2, w = Math.pow(1-t, .25)*1.05;
    L.setXYZ(i, t*.66, L.getY(i)*.045 + .1*Math.sin(t*2.2) - .2*t*t, L.getZ(i)*w*.24);
  }
  leafGeo.computeVertexNormals();
  const sprout = pivot(torso, 0, 2.13, 0);
  const leaves = [0, Math.PI].map(a => {
    const l = pivot(sprout, 0, 0, 0); l.rotation.y = a;
    mesh(leafGeo, green, l, [-.06,.02,0]); return l;
  });
  const stem = new THREE.CatmullRomCurve3([[0,0,0],[.01,.15,0],[-.03,.3,0],[-.12,.4,0]].map(p => new THREE.Vector3(...p)));
  mesh(new THREE.TubeGeometry(stem, 20, .05, 12), stemMat, sprout);
  mesh(ball, stemMat, sprout, [-.12,.4,0], [.062,.062,.062]);

  const feet = [-1, 1].map(s => {
    const f = pivot(group, s*.36, .07, .12);
    mesh(ball, orange, f, [0,.01,.1], [.19,.075,.25]);
    for (const k of [-1, 0, 1]) mesh(ball, orange, f, [k*.12,0,.27-Math.abs(k)*.03], [.078,.065,.12]);
    mesh(ball, orange, f, [0,.12,-.03], [.085,.17,.085]);
    return f;
  });

  // Swing poses: time, how far the swing takes over from walking, wing raise,
  // wing sweep, bat angle, body twist, forward lean
  const REST = .55, SWING = [
    [0,   0, 0,    0,    REST,           0,   0],
    [.14, 1, 1.35, -1,   -2,             -.6, -.06],     // wind up
    [.27, 1, 1.4,  1.45, -3.1,           .6,  .14],      // whack
    [.35, 1, 1.5,  1.7,  -3.4,           .75, .1],       // follow through
    [SWING_TIME, 0, 0, 0, REST,      0,   0],
  ];
  function swingPose(t) {
    let i = 1; while (i < SWING.length-1 && t > SWING[i][0]) i++;
    const a = SWING[i-1], b = SWING[i], k = THREE.MathUtils.smoothstep(t, a[0], b[0]);
    return a.map((v, j) => v + (b[j]-v)*k);
  }
  // Points along the bat, for keeping it out of other ducks and their bats
  const BAT_RADIUS = .14, batLine = Array.from({ length: 7 }, () => new THREE.Vector3());
  const bodyRadius = y => (outline.find(p => p.y >= y && p.x > .1) ?? { x: 0 }).x;
  function placeBatLine() {
    bat.updateWorldMatrix(true, false);
    batLine.forEach((p, i) => bat.localToWorld(p.set(0, i/6*.98, 0)));
  }
  const batTouches = other => batLine.some(p =>
    Math.hypot(p.x-other.group.position.x, p.z-other.group.position.z) < bodyRadius(p.y) + BAT_RADIUS
    || other.batLine.some(q => p.distanceTo(q) < BAT_RADIUS*2));

  // Chubby little drops that pop out around the head after being hit
  const HURT_TIME = .5, JUMP = .7;               // seconds, and how high it hops
  const dropGeo = new THREE.SphereGeometry(1, 20, 16), G = dropGeo.attributes.position;
  for (let i = 0; i < G.count; i++) {           // slimmer toward the duck
    const slim = .7 + G.getY(i)*.3;
    G.setXYZ(i, G.getX(i)*slim, G.getY(i), G.getZ(i)*slim);
  }
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xff9c8c });
  const burst = pivot(group, 0, 1.5, 0);
  burst.rotation.order = 'YXZ';
  const drops = [-1.1, -.55, 0, .55, 1.1].map((angle, i) => {
    const spoke = pivot(burst, 0, 0, 0); spoke.rotation.z = angle;
    const drop = new THREE.Mesh(dropGeo, dropMat);
    spoke.add(drop); return { drop, length: i%2 ? .13 : .2 };
  });
  // Health bar above the head
  const bar = pivot(group, 0, 2.95, 0);
  bar.rotation.order = 'YXZ';
  function pill(width, height, color) {
    const w = width/2, r = height/2, shape = new THREE.Shape();
    shape.absarc(w-r, 0, r, -Math.PI/2, Math.PI/2).absarc(r-w, 0, r, Math.PI/2, Math.PI*1.5);
    return new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color }));
  }
  const BAR_WIDTH = 1.3, fill = pill(BAR_WIDTH, .13, 0xffffff);
  const GREEN = new THREE.Color(0x7fcf5f), YELLOW = new THREE.Color(0xffd046), RED = new THREE.Color(0xff5a4d);
  fill.position.z = .01;
  bar.add(pill(BAR_WIDTH+.09, .22, 0xfffdf6), fill);
  let shownHealth = 1;                          // 0 empty, 1 full

  let hurt = 0;                                 // seconds of the burst left
  function hit() { hurt = HURT_TIME; quack(); }

  let time = 0, step = 0;
  let reach = 1;                                // how far the bat can move from rest before touching someone
  function show({ x, z, heading, walk, swingTime, health }, dt, otherDucks = []) {
    group.position.set(x, 0, z);
    group.rotation.y = heading;
    time += dt; step += dt*11*walk;
    hurt = Math.max(0, hurt-dt);
    const t = 1 - hurt/HURT_TIME;                            // 0 to 1 through the burst
    const pop = Math.sin(Math.min(1, t*1.5)*Math.PI*.7)/Math.sin(Math.PI*.7);   // overshoots, then settles
    const size = pop*Math.min(1, (1-t)*4);                   // shrinks away at the end
    group.position.y = Math.sin(t*Math.PI)*JUMP;
    shownHealth += (health/HEALTH - shownHealth)*(1 - Math.exp(-dt*12));
    fill.scale.x = Math.max(.001, Math.min(1, shownHealth));
    fill.position.x = (fill.scale.x-1)*BAR_WIDTH/2;          // empties from the right
    if (shownHealth > .5) fill.material.color.lerpColors(YELLOW, GREEN, Math.min(1, (shownHealth-.5)/.5));
    else fill.material.color.lerpColors(RED, YELLOW, Math.max(0, (shownHealth-.2)/.3));   // fully red on the last hit
    bar.rotation.set(-.73, -heading, 0);
    bar.visible = health !== null;
    burst.visible = hurt > 0;
    burst.rotation.set(-.73, -heading, 0);                   // face the camera
    drops.forEach(({ drop, length }) => {
      drop.position.y = 1.1 + pop*.3;
      drop.scale.set(.085*size, length*size, .085*size);
    });
    const s = Math.sin(step), breathe = Math.sin(time*2.4)*(1-walk);
    torso.position.y = Math.abs(Math.cos(step))*.07*walk;
    torso.rotation.set(.07*walk, s*.06*walk, -s*.11*walk);
    torso.scale.set(1-breathe*.006, 1+breathe*.014, 1-breathe*.006);
    feet.forEach((f, i) => {
      const side = i ? 1 : -1;
      f.position.z = .12 + Math.cos(step)*side*.2*walk;
      f.position.y = .07 + Math.max(0, -s*side)*.2*walk;
      f.rotation.x = Math.max(0, -s*side)*.4*walk;
    });
    const flap = .05 + breathe*.03 + (.3 + Math.sin(step*2)*.16)*walk;
    const [, w, raise, sweep, batAngle, twist, lean] = swingPose(swingTime ?? 0);
    wings[1].rotation.z = flap*(1-w) + .75*w;    // other wing sticks out for balance
    const near = otherDucks.filter(other => group.position.distanceTo(other.group.position) < 5);
    const tilt = torso.rotation.x, turn = torso.rotation.y;
    for (reach = Math.min(1, reach + dt*8); ; reach = Math.max(0, reach-.05)) {
      torso.rotation.x = tilt + lean*reach; torso.rotation.y = turn + twist*reach;
      wings[0].rotation.set(0, sweep*reach, -(.05 + (flap*(1-w) + raise - .05)*reach));
      bat.rotation.set(REST + (batAngle-REST)*reach, 0, .18*(1-w*reach));
      placeBatLine();
      if (reach === 0 || !near.some(batTouches)) break;
    }
    leaves.forEach(l => l.rotation.z = Math.sin(step*2)*.13*walk + breathe*.03);
    sprout.rotation.z = s*.1*walk;
    tail.rotation.y = s*.35*walk;
    const blink = time%3.4 > 3.28 ? .1 : 1;
    eyes.forEach(e => e.scale.y = blink);
  }
  function remove() {
    group.removeFromParent();
    group.traverse(part => { part.geometry?.dispose(); part.material?.dispose(); });
  }
  return { group, batLine, show, hit, remove };
}
