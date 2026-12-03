// The car. One mesh builder used by the player and all seven rivals: a low
// wedge with a real rear wing, four wheels, numbered doors, a plate, lit
// headlights and a tail bar — plus a coloured underglow so each car is
// identifiable from behind at night.

import { makeGlowTexture, makeNumberTexture, makePlateTexture } from './textures.js';

// A box whose front face is shorter than its back — the basic wedge that
// makes a brick read as a car.
function wedgeGeometry(THREE, w, h, l, frontScale, topDrop) {
  const hw = w / 2;
  const hl = l / 2;
  const geo = new THREE.BufferGeometry();
  const v = [];
  const fw = hw * frontScale;
  const fy = -topDrop;
  // bottom back, top back, top front, bottom front (left side), mirrored right
  const L = [
    [-hw, -h / 2, -hl], [-hw, h / 2, -hl], [-fw, h / 2 + fy, hl], [-fw, -h / 2, hl],
  ];
  const R = L.map(([x, y, z]) => [-x, y, z]);
  const quad = (a, b, c, d) => {
    v.push(...a, ...b, ...c, ...a, ...c, ...d);
  };
  quad(L[0], L[1], L[2], L[3]); // left
  quad(R[3], R[2], R[1], R[0]); // right
  quad(L[3], L[2], R[2], R[3]); // front
  quad(R[0], R[1], L[1], L[0]); // back
  quad(L[1], R[1], R[2], L[2]); // top
  quad(L[0], L[3], R[3], R[0]); // bottom
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.computeVertexNormals();
  return geo;
}

export function makeCar({ color, accent, number, shape = 'wedge', circuit = 'coast' }) {
  const THREE = window.THREE;
  const group = new THREE.Group();
  const paint = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.18 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x14101e });
  const glass = new THREE.MeshLambertMaterial({ color: 0x0b1220, emissive: 0x1b3550, emissiveIntensity: 0.5 });
  const chrome = new THREE.MeshLambertMaterial({ color: 0xcfd8e6, emissive: 0x404a5a, emissiveIntensity: 0.4 });
  const accentMat = new THREE.MeshBasicMaterial({ color: accent });

  const long = shape === 'longnose';
  const hatch = shape === 'hatch';
  const bodyLen = long ? 4.5 : hatch ? 3.7 : 4.2;
  const bodyW = hatch ? 1.72 : 1.86;

  // Chassis + wedge nose.
  const chassis = new THREE.Mesh(wedgeGeometry(THREE, bodyW, 0.46, bodyLen, 0.9, 0.06), paint);
  chassis.position.y = 0.52;
  group.add(chassis);
  const nose = new THREE.Mesh(wedgeGeometry(THREE, bodyW * 0.86, 0.3, bodyLen * 0.46, 0.58, 0.12), paint);
  nose.position.set(0, 0.62, bodyLen * 0.3);
  group.add(nose);

  // Cabin: dark glass with a painted roof strip.
  const cabin = new THREE.Mesh(wedgeGeometry(THREE, bodyW * 0.74, 0.4, bodyLen * 0.4, 0.72, 0.14), glass);
  cabin.position.set(0, 0.9, -bodyLen * 0.04);
  group.add(cabin);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.5, 0.06, bodyLen * 0.22), paint);
  roof.position.set(0, 1.11, -bodyLen * 0.04);
  group.add(roof);

  // Splitter and diffuser.
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 1.02, 0.06, 0.5), dark);
  splitter.position.set(0, 0.3, bodyLen * 0.48);
  group.add(splitter);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.94, 0.16, 0.5), dark);
  diffuser.position.set(0, 0.36, -bodyLen * 0.48);
  group.add(diffuser);

  // Rear wing: two stalks, a body-coloured blade with a lit trailing edge — a
  // pale accent blade read as a plank of wood from the chase camera.
  const wingY = hatch ? 1.02 : 1.16;
  for (const x of [-0.62, 0.62]) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.12), dark);
    stalk.position.set(x, wingY - 0.2, -bodyLen * 0.44);
    group.add(stalk);
  }
  const blade = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 1.06, 0.07, 0.46), paint);
  blade.position.set(0, wingY, -bodyLen * 0.46);
  blade.rotation.x = -0.14;
  group.add(blade);
  const wingEdge = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 1.06, 0.03, 0.07), accentMat);
  wingEdge.position.set(0, wingY + 0.05, -bodyLen * 0.46 - 0.23);
  group.add(wingEdge);
  for (const x of [-bodyW * 0.54, bodyW * 0.54]) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.5), dark);
    plate.position.set(x, wingY - 0.02, -bodyLen * 0.46);
    group.add(plate);
  }

  // Side skirts in the accent colour: a bright line down a dark car.
  for (const x of [-bodyW * 0.51, bodyW * 0.51]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, bodyLen * 0.66), accentMat);
    skirt.position.set(x, 0.36, 0);
    group.add(skirt);
  }

  // Wheels.
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.28, 8);
  hubGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  const axleZ = bodyLen * 0.31;
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const w = new THREE.Mesh(wheelGeo, dark);
    w.position.set(x * (bodyW * 0.5 + 0.06), 0.34, z * axleZ);
    group.add(w);
    const hub = new THREE.Mesh(hubGeo, chrome);
    hub.position.copy(w.position);
    group.add(hub);
    wheels.push(w);
  }

  // Headlights: cyan-white bar plus bloom sprites.
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff });
  for (const x of [-0.55, 0.55]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.06), lampMat);
    lamp.position.set(x, 0.62, bodyLen * 0.49);
    group.add(lamp);
  }
  const glowTex = makeGlowTexture(THREE);
  const beamMat = new THREE.SpriteMaterial({
    map: glowTex, color: 0xbfeaff, transparent: true, opacity: 0.75,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  for (const x of [-0.55, 0.55]) {
    const s = new THREE.Sprite(beamMat.clone());
    s.scale.set(1.5, 1.5, 1);
    s.position.set(x, 0.62, bodyLen * 0.52);
    group.add(s);
  }

  // Tail bar: one red strip across the back, unmistakable from the chase cam.
  const tail = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.8, 0.09, 0.05), new THREE.MeshBasicMaterial({ color: 0xff2040 }));
  tail.position.set(0, 0.66, -bodyLen * 0.505);
  group.add(tail);
  const tailGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xff2244, transparent: true, opacity: 0.8,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  tailGlow.scale.set(2.4, 1.2, 1);
  tailGlow.position.set(0, 0.66, -bodyLen * 0.53);
  group.add(tailGlow);

  // Underglow puddle, tinted to the car — the strongest car identity cue at
  // night, and readable even in a 1280 px screenshot.
  const under = new THREE.Mesh(
    new THREE.PlaneGeometry(bodyW * 1.9, bodyLen * 1.35),
    new THREE.MeshBasicMaterial({
      map: glowTex, color, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  under.rotation.x = -Math.PI / 2;
  under.position.y = 0.04;
  group.add(under);

  // Number roundels on both doors.
  const numTex = makeNumberTexture(THREE, number, accent);
  for (const side of [-1, 1]) {
    const roundel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.62),
      new THREE.MeshBasicMaterial({ map: numTex, transparent: true, depthWrite: false }),
    );
    roundel.position.set(side * (bodyW * 0.52 + 0.01), 0.62, -bodyLen * 0.06);
    roundel.rotation.y = side * Math.PI / 2;
    group.add(roundel);
  }

  // License plate on the tail.
  const plateTex = makePlateTexture(THREE, number, circuit);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.27),
    new THREE.MeshBasicMaterial({ map: plateTex }),
  );
  plate.position.set(0, 0.42, -bodyLen * 0.512);
  plate.rotation.y = Math.PI;
  group.add(plate);

  group.userData = { wheels, bodyLen, bodyW, tailGlow, beamMat };
  return group;
}
