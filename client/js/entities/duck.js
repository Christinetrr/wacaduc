import * as THREE from "three";
import { createHitBurst } from "../effects/hitBurst.js";
import { createPuffCloud } from "../effects/puffCloud.js";
import { quack } from "../effects/quack.js";
import { SWING_TIME } from "../systems/combat.js";
import { createNameplate } from "../ui/nameplate.js";
import { pivot } from "../utils/geometry.js";
import { SIDES, bodyRadius, createDuckModel } from "./duckModel.js";

const HURT_TIME = 0.5; // seconds
const PUFF_TIME = 0.9; // seconds
const JUMP = 0.7; // how high it hops when hit
const FACE_CAMERA = -0.73; // tilt for the nameplate and burst

const BAT_REST = 0.55;
const BAT_RADIUS = 0.14;
const SWING = [
  // time, how far the swing takes over from walking, wing raise, wing sweep, bat angle, body twist, forward lean
  [0, 0, 0, 0, BAT_REST, 0, 0],
  [0.14, 1, 1.35, -1, -2, -0.6, -0.06], // wind up
  [0.27, 1, 1.4, 1.45, -3.1, 0.6, 0.14], // whack
  [0.35, 1, 1.5, 1.7, -3.4, 0.75, 0.1], // follow through
  [SWING_TIME, 0, 0, 0, BAT_REST, 0, 0],
];

// A duck that stands on y = 0, about 2.6 units tall. Call show every frame with a player from systems/movement.js.
export function createDuck() {
  const {
    group: model,
    torso,
    eyes,
    batWing,
    freeWing,
    bat,
    tail,
    sprout,
    leaves,
    feet,
  } = createDuckModel();
  const nameplate = createNameplate(),
    burst = createHitBurst(),
    cloud = createPuffCloud();
  const group = new THREE.Group();
  const signs = pivot(group); // turned back so they always face the camera
  group.add(model);
  signs.add(nameplate.group, burst.group, cloud.group);
  nameplate.group.position.y = 2.95;
  burst.group.position.y = 1.5;
  nameplate.group.rotation.x = burst.group.rotation.x = FACE_CAMERA;

  let time = 0,
    stride = 0;
  let hurt = 0; // seconds of the hop left
  let here = true; // false once it has puffed away
  let puffed = Infinity; // seconds since it last puffed away or back
  let reach = 1; // how far the bat can swing before touching someone
  const batLine = Array.from({ length: 7 }, () => new THREE.Vector3()); // points along the bat

  function hit() {
    hurt = HURT_TIME;
    quack();
  }

  function show(
    { x, z, heading, walk, swingTime, health },
    dt,
    otherDucks,
    showHealth = false,
  ) {
    time += dt;
    stride += dt * 11 * walk;
    hurt = Math.max(0, hurt - dt);
    const hop = 1 - hurt / HURT_TIME,
      puff = updatePuff(health !== 0, dt); // both go from 0 to 1

    group.position.set(x, Math.sin(hop * Math.PI) * JUMP, z);
    group.rotation.y = heading;
    signs.rotation.y = -heading;
    model.visible = here === puff > 0.1; // comes and goes while the cloud covers it
    nameplate.show(model.visible ? health : null, showHealth, dt);
    burst.show(hop);
    cloud.show(puff);

    const sway = Math.sin(stride) * walk,
      bounce = Math.sin(stride * 2) * walk,
      breath = Math.sin(time * 2.4) * (1 - walk);
    poseBody(walk, sway, bounce, breath);
    poseFeet(walk, sway);
    poseWings(
      0.05 + breath * 0.03 + 0.3 * walk + bounce * 0.16,
      swingPose(swingTime ?? 0),
      dt,
      otherDucks,
    );
  }

  // Starts a puff when the duck should come or go, once it has landed
  function updatePuff(alive, dt) {
    puffed += dt;
    if (here !== alive && !hurt) {
      here = alive;
      puffed = 0;
    }
    return Math.min(1, puffed / PUFF_TIME);
  }

  function poseBody(walk, sway, bounce, breath) {
    torso.position.y = Math.abs(Math.cos(stride)) * 0.07 * walk;
    torso.rotation.set(0.07 * walk, sway * 0.06, -sway * 0.11);
    torso.scale.set(1 - breath * 0.006, 1 + breath * 0.014, 1 - breath * 0.006);
    for (const leaf of leaves) leaf.rotation.z = bounce * 0.13 + breath * 0.03;
    sprout.rotation.z = sway * 0.1;
    tail.rotation.y = sway * 0.35;
    for (const eye of eyes) eye.scale.y = time % 3.4 > 3.28 ? 0.1 : 1; // blink
  }

  function poseFeet(walk, sway) {
    feet.forEach((foot, i) => {
      const lift = Math.max(0, -sway * SIDES[i]);
      foot.position.y = 0.07 + lift * 0.2;
      foot.position.z = 0.12 + Math.cos(stride) * SIDES[i] * 0.2 * walk;
      foot.rotation.x = lift * 0.4;
    });
  }

  // Swings as far as it can without the bat going into another duck
  function poseWings(
    flap,
    [, swing, raise, sweep, batAngle, twist, lean],
    dt,
    otherDucks,
  ) {
    const { x, y } = torso.rotation,
      near = otherDucks.filter(
        ({ group: other }) => group.position.distanceTo(other.position) < 5,
      );
    flap *= 1 - swing;
    freeWing.rotation.z = flap + 0.75 * swing; // sticks out for balance

    function poseBat(amount) {
      reach = amount;
      torso.rotation.x = x + lean * reach;
      torso.rotation.y = y + twist * reach;
      batWing.rotation.set(
        0,
        sweep * reach,
        -(0.05 + (flap + raise - 0.05) * reach),
      );
      bat.rotation.set(
        BAT_REST + (batAngle - BAT_REST) * reach,
        0,
        0.18 * (1 - swing * reach),
      );
      bat.updateWorldMatrix(true, false);
      batLine.forEach((point, i) =>
        bat.localToWorld(point.set(0, (i / 6) * 0.98, 0)),
      );
    }

    poseBat(Math.min(1, reach + dt * 8));
    while (reach > 0 && near.some(batTouches))
      poseBat(Math.max(0, reach - 0.05));
  }

  function batTouches({ group: { position }, batLine: otherBat }) {
    return batLine.some(
      (point) =>
        Math.hypot(point.x - position.x, point.z - position.z) <
          bodyRadius(point.y) + BAT_RADIUS ||
        otherBat.some((other) => point.distanceTo(other) < BAT_RADIUS * 2),
    );
  }

  function remove() {
    group.removeFromParent();
    nameplate.dispose();
  }

  return { group, batLine, show, hit, setName: nameplate.setName, remove };
}

function swingPose(time) {
  const next = Math.max(
      1,
      SWING.findIndex(([end]) => time <= end),
    ),
    from = SWING[next - 1],
    to = SWING[next];
  const amount = THREE.MathUtils.smoothstep(time, from[0], to[0]);
  return from.map((value, i) => THREE.MathUtils.lerp(value, to[i], amount));
}
