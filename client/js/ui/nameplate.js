import * as THREE from "three";

// The name above a duck
export function createNameplate() {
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
  let shown;

  function setName(name) {
    if (name === shown) return;
    shown = name;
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

  // Guests don't have a name
  function show(visible) {
    mesh.visible = visible && Boolean(shown);
  }

  function dispose() {
    mesh.geometry.dispose();
    mesh.material.dispose();
    map.dispose();
  }

  return { mesh, show, setName, dispose };
}
