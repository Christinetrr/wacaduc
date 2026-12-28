import * as THREE from "three";
import { HEALTH } from "../systems/combat.js";
import { ease } from "../utils/math.js";

const WIDTH = 1.3;
const GREEN = new THREE.Color(0x7fcf5f),
  YELLOW = new THREE.Color(0xffd046),
  RED = new THREE.Color(0xff5a4d);

// The name and health bar above a duck
export function createNameplate() {
  const group = new THREE.Group(),
    bar = new THREE.Group(),
    fill = createPill(WIDTH, 0.13, GREEN),
    tag = createNameTag();
  fill.position.z = 0.01;
  tag.mesh.position.y = 0.33;
  bar.add(createPill(WIDTH + 0.09, 0.22, 0xfffdf6), fill);
  group.add(bar, tag.mesh);
  let shown = 1; // 0 empty, 1 full

  // health is null for ducks that don't need a label
  function show(health, showHealth, dt) {
    group.visible = health !== null;
    bar.visible = showHealth;
    shown += (health / HEALTH - shown) * ease(12, dt);
    fill.scale.x = THREE.MathUtils.clamp(shown, 0.001, 1);
    fill.position.x = ((fill.scale.x - 1) * WIDTH) / 2; // empties from the right
    if (shown > 0.5)
      fill.material.color.lerpColors(YELLOW, GREEN, Math.min(1, shown * 2 - 1));
    else
      fill.material.color.lerpColors(
        RED,
        YELLOW,
        Math.max(0, (shown - 0.2) / 0.3),
      ); // fully red on the last hit
  }

  function dispose() {
    group.traverse(({ geometry, material }) => {
      geometry?.dispose();
      material?.map?.dispose();
      material?.dispose();
    });
  }

  return { group, show, setName: tag.setName, dispose };
}

function createPill(width, height, color) {
  const r = height / 2,
    x = width / 2 - r,
    shape = new THREE.Shape();
  shape
    .absarc(x, 0, r, -Math.PI / 2, Math.PI / 2)
    .absarc(-x, 0, r, Math.PI / 2, Math.PI * 1.5);
  return new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color }),
  );
}

function createNameTag() {
  const canvas = Object.assign(document.createElement("canvas"), {
    width: 640,
    height: 96,
  });
  const pen = canvas.getContext("2d"),
    map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.36),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.visible = false;
  let shown;

  function setName(name) {
    if (name === shown) return;
    shown = name;
    mesh.visible = Boolean(name);
    if (!name) return;
    Object.assign(pen, {
      font: '64px "Cherry Bomb One", system-ui',
      textAlign: "center",
      textBaseline: "middle",
      lineJoin: "round",
      lineWidth: 14,
      strokeStyle: "#fffdf6",
      fillStyle: "#80603a",
    });
    pen.clearRect(0, 0, 640, 96);
    pen.strokeText(name, 320, 48, 610);
    pen.fillText(name, 320, 48, 610);
    map.needsUpdate = true;
  }

  return { mesh, setName };
}
