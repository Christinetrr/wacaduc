import * as THREE from 'three';
import { clay, curve, lathe, mesh, pivot } from '../utils/geometry.js';

export const SIDES = [-1, 1];   // the duck's right, then its left

const BODY = curve([[0,.16],[.45,.19],[.82,.44],[.93,.82],[.83,1.2],[.68,1.52],[.56,1.82],[.35,2.07],[0,2.17]]).getPoints(70);
const BAT = curve([[0,-.17],[.075,-.16],[.075,-.12],[.045,-.08],[.045,.2],[.075,.5],[.125,.8],[.135,1],[.09,1.09],[0,1.11]]).getPoints(32);
const STEM = curve([[0,0],[.01,.15],[-.03,.3],[-.12,.4]]);

// Shapes and materials are made once and shared by every duck
const BALL = new THREE.SphereGeometry(1, 28, 20), SMALL_BALL = new THREE.SphereGeometry(1, 16, 12);
const BODY_SHAPE = createBody(), LEAF = createLeaf(), STEM_SHAPE = new THREE.TubeGeometry(STEM, 16, .05, 10);
const BAT_SHAPE = lathe(BAT, 24), GRIP = new THREE.CylinderGeometry(.056, .052, .3, 20);

const YELLOW = clay(0xffffff, { vertexColors: true }), WING = clay(0xf9da7c), BLUSH = clay(0xf9a98a);
const ORANGE = clay(0xf8b06c), DARK_ORANGE = clay(0xec9850);
const EYE = clay(0xfffdf6, { roughness: .35 }), PUPIL = clay(0x3a2a22, { roughness: .2, sheen: 0 });
const GLINT = new THREE.MeshBasicMaterial({ color: 0xffffff });
const GREEN = clay(0x86c46a), STEM_GREEN = clay(0x6fae58), WOOD = clay(0xd9a873), PINK = clay(0xf4a9a0);

// Builds a duck and returns the parts that move
export function createDuckModel() {
  const group = new THREE.Group();
  const torso = pivot(group);                   // everything except the feet
  mesh(torso, BODY_SHAPE, YELLOW);

  const eyes = SIDES.map(side => {
    const eye = onBody(torso, 1.73, side*.66);
    mesh(eye, BALL, EYE, [0,0,0], [.15,.165,.07]);
    mesh(eye, SMALL_BALL, PUPIL, [-side*.025,0,.05], [.078,.09,.035]);
    mesh(eye, SMALL_BALL, GLINT, [.012,.04,.083], [.024,.024,.01]);
    return eye;
  });
  for (const side of SIDES) {
    mesh(onBody(torso, 1.46, side*.8), SMALL_BALL, BLUSH, [0,0,-.005], [.12,.075,.022]);
  }

  const bill = pivot(torso, 0, 1.5, .62);
  mesh(bill, BALL, ORANGE, [0,.02,.08], [.31,.085,.27]);
  mesh(bill, BALL, ORANGE, [0,.07,.03], [.15,.11,.2]);
  mesh(bill, BALL, DARK_ORANGE, [0,-.055,.04], [.22,.06,.21]);

  const [batWing, freeWing] = SIDES.map(side => {
    const wing = pivot(torso, side*.76, 1.24);
    mesh(wing, BALL, WING, [side*.1,-.33,0], [.13,.42,.27]).rotation.z = side*.22;
    return wing;
  });
  batWing.rotation.order = 'YXZ';               // raise the wing first, then sweep it around

  const bat = pivot(batWing, -.19, -.68, .02);
  mesh(bat, BAT_SHAPE, WOOD);
  mesh(bat, GRIP, PINK, [0,.06,0]);

  const tail = pivot(torso, 0, .62, -.86);
  mesh(tail, BALL, WING, [0,.06,-.08], [.2,.13,.25]).rotation.x = .6;

  const sprout = pivot(torso, 0, 2.13);
  mesh(sprout, STEM_SHAPE, STEM_GREEN);
  mesh(sprout, SMALL_BALL, STEM_GREEN, [-.12,.4,0], [.062,.062,.062]);
  const leaves = [0, Math.PI].map(angle => {
    const leaf = pivot(sprout);
    leaf.rotation.y = angle;
    mesh(leaf, LEAF, GREEN, [-.06,.02,0]);
    return leaf;
  });

  const feet = SIDES.map(side => {
    const foot = pivot(group, side*.36, .07, .12);
    mesh(foot, BALL, ORANGE, [0,.01,.1], [.19,.075,.25]);
    mesh(foot, BALL, ORANGE, [0,.12,-.03], [.085,.17,.085]);
    for (const toe of [-1, 0, 1]) mesh(foot, SMALL_BALL, ORANGE, [toe*.12,0,.27-Math.abs(toe)*.03], [.078,.065,.12]);
    return foot;
  });

  return { group, torso, eyes, batWing, freeWing, bat, tail, sprout, leaves, feet };
}

// Pear-shaped, and paler toward the belly
function createBody() {
  const geometry = lathe(BODY, 56), points = geometry.attributes.position, colors = [];
  const back = new THREE.Color(0xfae08a), belly = new THREE.Color(0xfff6cf), color = new THREE.Color();
  for (let i = 0; i < points.count; i++) {
    const fromBelly = Math.hypot(points.getX(i)/.75, (points.getY(i)-.8)/.65, (points.getZ(i)-.9)/.7);
    color.lerpColors(belly, back, THREE.MathUtils.smoothstep(fromBelly, .2, 1.15));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

// A flattened ball, pointed at the tip and drooping
function createLeaf() {
  const geometry = new THREE.SphereGeometry(1, 28, 16), points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const t = (points.getX(i) + 1)/2, droop = .1*Math.sin(t*2.2) - .2*t*t;
    points.setXYZ(i, t*.66, points.getY(i)*.045 + droop, points.getZ(i)*(1-t)**.25*.252);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// How wide the body is at a height
export const bodyRadius = height => BODY.find(({ x, y }) => y >= height && x > .1)?.x ?? 0;

// A pivot on the surface of the body, facing outward
function onBody(torso, height, angle) {
  const i = BODY.findIndex(({ y }) => y >= height), below = BODY[i-1], here = BODY[i];
  const sin = Math.sin(angle), cos = Math.cos(angle), spot = pivot(torso, sin*here.x, height, cos*here.x);
  const out = new THREE.Vector2(here.y - below.y, below.x - here.x).normalize();
  spot.lookAt(spot.position.x + sin*out.x, height + out.y, spot.position.z + cos*out.x);
  return spot;
}
