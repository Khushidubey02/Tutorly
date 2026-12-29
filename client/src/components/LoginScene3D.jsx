import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* ---------------- Procedural PBR Canvas Textures ---------------- */

function createWalnutTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#3a261b";
  ctx.fillRect(0, 0, 512, 512);

  // Layered organic wood grain streaks
  for (let i = 0; i < 420; i++) {
    const y = (i / 420) * 512;
    const tone = 38 + Math.sin(i * 0.19) * 14 + Math.cos(i * 0.043) * 10;
    ctx.strokeStyle = `rgba(${tone + 30}, ${tone + 6}, ${Math.max(8, tone - 8)}, 0.42)`;
    ctx.lineWidth = 1.2 + (i % 3) * 0.6;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const wave =
        Math.sin(x * 0.014 + i * 0.08) * 3.5 +
        Math.cos(x * 0.006 - i * 0.03) * 2.2;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Subtle dark plank seam
  ctx.fillStyle = "rgba(18, 10, 6, 0.25)";
  ctx.fillRect(0, 255, 512, 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

function createLinenTexture(baseHex, grainAlpha = 0.06) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 256; i += 3) {
    ctx.fillStyle = `rgba(255,255,255,${grainAlpha})`;
    ctx.fillRect(0, i, 256, 1);
    ctx.fillStyle = `rgba(0,0,0,${grainAlpha * 0.9})`;
    ctx.fillRect(i, 0, 1, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPageEdgeTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#efe8da";
  ctx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(95,78,56,0.2)" : "rgba(95,78,56,0.08)";
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPrintedPageTexture(isLeft = true) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f4efe4";
  ctx.fillRect(0, 0, 512, 640);

  // Subtle gutter shadow near binding
  const g = isLeft
    ? ctx.createLinearGradient(420, 0, 512, 0)
    : ctx.createLinearGradient(0, 0, 92, 0);
  g.addColorStop(0, isLeft ? "rgba(40,30,20,0)" : "rgba(40,30,20,0.22)");
  g.addColorStop(1, isLeft ? "rgba(40,30,20,0.22)" : "rgba(40,30,20,0)");
  ctx.fillStyle = g;
  ctx.fillRect(isLeft ? 420 : 0, 0, 92, 640);

  // Crisp editorial typography lines
  ctx.fillStyle = "rgba(38, 34, 48, 0.72)";
  if (isLeft) {
    ctx.fillRect(58, 74, 150, 12);
    ctx.fillStyle = "rgba(79, 70, 229, 0.5)";
    ctx.fillRect(58, 98, 72, 3);
  } else {
    ctx.fillRect(68, 74, 110, 10);
  }

  ctx.fillStyle = "rgba(46, 42, 54, 0.42)";
  const startY = isLeft ? 132 : 112;
  for (let y = startY; y < 560; y += 22) {
    if (y === 286 || y === 440) continue; // paragraph break
    const lineW = y % 66 === 0 ? 290 : 375 + ((y * 7) % 28);
    ctx.fillRect(isLeft ? 58 : 68, y, Math.min(lineW, 385), 5);
  }

  // Subtle geometric diagram on right page
  if (!isLeft) {
    ctx.strokeStyle = "rgba(79, 70, 229, 0.48)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(255, 365, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(190, 365);
    ctx.lineTo(320, 365);
    ctx.moveTo(255, 300);
    ctx.lineTo(255, 430);
    ctx.stroke();
  }

  // Page number
  ctx.fillStyle = "rgba(46, 42, 54, 0.35)";
  ctx.fillRect(isLeft ? 240 : 252, 594, 18, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlobeTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");

  // Deep slate-indigo ocean
  ctx.fillStyle = "#1f2a4d";
  ctx.fillRect(0, 0, 512, 256);

  // Subtle graticule lines
  ctx.strokeStyle = "rgba(212, 180, 120, 0.18)";
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Stylized muted parchment continents
  ctx.fillStyle = "#c9b58f";
  const blobs = [
    [95, 76, 46, 30],
    [130, 148, 28, 42],
    [255, 78, 52, 28],
    [275, 134, 34, 42],
    [352, 86, 62, 34],
    [418, 168, 30, 20],
  ];
  for (const [cx, cy, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------------- Architectural 3D Objects ---------------- */

function buildClosedBook(color, width, height, depth, edgeTex) {
  const g = new THREE.Group();
  const linenMat = new THREE.MeshStandardMaterial({
    map: createLinenTexture(color),
    roughness: 0.72,
    metalness: 0.04,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    map: edgeTex,
    roughness: 0.88,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: "#c9a45c",
    roughness: 0.3,
    metalness: 0.78,
  });

  const boardT = 0.045;
  const topBoard = new THREE.Mesh(
    new THREE.BoxGeometry(width, boardT, depth),
    linenMat,
  );
  topBoard.position.y = height / 2 - boardT / 2;
  topBoard.castShadow = true;
  topBoard.receiveShadow = true;

  const botBoard = topBoard.clone();
  botBoard.position.y = -height / 2 + boardT / 2;

  const spine = new THREE.Mesh(
    new THREE.CylinderGeometry(height / 2, height / 2, depth, 20),
    linenMat,
  );
  spine.rotation.x = Math.PI / 2;
  spine.scale.set(0.32, 1, 1);
  spine.position.x = -width / 2;
  spine.castShadow = true;

  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.09, height - boardT * 2, depth - 0.08),
    edgeMat,
  );
  pages.position.x = 0.03;
  pages.castShadow = true;
  pages.receiveShadow = true;

  // Gold foil spine bands
  for (const z of [-depth * 0.28, depth * 0.28]) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, height - 0.02, 0.045),
      goldMat,
    );
    band.position.set(-width / 2 - 0.02, 0, z);
    g.add(band);
  }

  g.add(topBoard, botBoard, spine, pages);
  return g;
}

function buildOpenBook() {
  const g = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({
    map: createLinenTexture("#252a4a"),
    roughness: 0.72,
    metalness: 0.05,
  });

  // Left & right hardcover boards
  const boardGeo = new THREE.BoxGeometry(1.18, 0.04, 1.56);
  const leftBoard = new THREE.Mesh(boardGeo, coverMat);
  leftBoard.position.set(-0.6, 0.02, 0);
  leftBoard.rotation.z = -0.025;
  leftBoard.castShadow = true;
  leftBoard.receiveShadow = true;

  const rightBoard = new THREE.Mesh(boardGeo, coverMat);
  rightBoard.position.set(0.6, 0.02, 0);
  rightBoard.rotation.z = 0.025;
  rightBoard.castShadow = true;
  rightBoard.receiveShadow = true;

  g.add(leftBoard, rightBoard);

  // Curved open pages built via PlaneGeometry vertex displacement
  const makeCurvedPage = (isLeft) => {
    const geo = new THREE.PlaneGeometry(1.08, 1.44, 24, 2);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); // -0.54 .. +0.54
      const t = isLeft ? (0.54 - x) / 1.08 : (x + 0.54) / 1.08; // 0 at spine -> 1 at outer edge
      const arch = Math.sin(t * Math.PI) * 0.11 + (1 - t) * 0.02;
      pos.setY(i, arch);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      map: createPrintedPageTexture(isLeft),
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(isLeft ? -0.55 : 0.55, 0.085, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Cream page stack thickness blocks underneath
  const stackGeo = new THREE.BoxGeometry(1.08, 0.06, 1.44);
  const stackMat = new THREE.MeshStandardMaterial({
    color: "#e6dece",
    roughness: 0.9,
  });
  const lStack = new THREE.Mesh(stackGeo, stackMat);
  lStack.position.set(-0.55, 0.058, 0);
  const rStack = lStack.clone();
  rStack.position.x = 0.55;

  // Silk indigo bookmark ribbon
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.012, 0.65),
    new THREE.MeshStandardMaterial({ color: "#f97352", roughness: 0.55 }),
  );
  ribbon.position.set(0.02, 0.095, 0.62);
  ribbon.rotation.y = 0.08;

  g.add(lStack, rStack, makeCurvedPage(true), makeCurvedPage(false), ribbon);
  return g;
}

function buildArchitectLamp() {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: "#c9a45c",
    roughness: 0.24,
    metalness: 0.88,
  });
  const shadeMat = new THREE.MeshStandardMaterial({
    color: "#1f2445",
    roughness: 0.36,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });
  const innerShadeMat = new THREE.MeshStandardMaterial({
    color: "#fff2cf",
    roughness: 0.5,
    emissive: "#ffb85c",
    emissiveIntensity: 0.55,
    side: THREE.DoubleSide,
  });

  // Lathed weighted base
  const baseProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.46, 0),
    new THREE.Vector2(0.46, 0.045),
    new THREE.Vector2(0.36, 0.11),
    new THREE.Vector2(0.12, 0.14),
    new THREE.Vector2(0.07, 0.22),
    new THREE.Vector2(0, 0.22),
  ];
  const base = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 36), brassMat);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Lower articulated arm
  const arm1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.034, 1.38, 16),
    brassMat,
  );
  arm1.position.set(-0.26, 0.82, 0);
  arm1.rotation.z = 0.38;
  arm1.castShadow = true;
  g.add(arm1);

  // Brass elbow joint
  const elbow = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 20, 20),
    brassMat,
  );
  elbow.position.set(-0.52, 1.44, 0);
  g.add(elbow);

  // Upper articulated arm reaching toward center
  const arm2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.028, 1.24, 16),
    brassMat,
  );
  arm2.position.set(0.02, 1.72, 0);
  arm2.rotation.z = -1.08;
  arm2.castShadow = true;
  g.add(arm2);

  // Conical lamp shade tilted down onto the open book
  const shadeGroup = new THREE.Group();
  shadeGroup.position.set(0.56, 1.92, 0.04);
  shadeGroup.rotation.z = -0.52;

  const shadePts = [
    new THREE.Vector2(0.08, 0.22),
    new THREE.Vector2(0.18, 0.15),
    new THREE.Vector2(0.38, -0.24),
  ];
  const shade = new THREE.Mesh(
    new THREE.LatheGeometry(shadePts, 36),
    shadeMat,
  );
  shade.castShadow = true;
  shadeGroup.add(shade);

  const innerShade = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.075, 0.2),
        new THREE.Vector2(0.365, -0.23),
      ],
      32,
    ),
    innerShadeMat,
  );
  shadeGroup.add(innerShade);

  // Warm glowing tungsten bulb
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 20, 20),
    new THREE.MeshBasicMaterial({ color: "#fff6dc" }),
  );
  bulb.position.y = -0.05;
  shadeGroup.add(bulb);

  g.add(shadeGroup);
  return { group: g, bulbPos: new THREE.Vector3(0.56, 1.78, 0.04) };
}

function buildDeskGlobe() {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: "#c9a45c",
    roughness: 0.25,
    metalness: 0.86,
  });

  // Lathed walnut + brass pedestal base
  const standProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.36, 0),
    new THREE.Vector2(0.34, 0.06),
    new THREE.Vector2(0.22, 0.11),
    new THREE.Vector2(0.06, 0.22),
    new THREE.Vector2(0.045, 0.34),
    new THREE.Vector2(0, 0.34),
  ];
  const stand = new THREE.Mesh(new THREE.LatheGeometry(standProfile, 32), brassMat);
  stand.castShadow = true;
  stand.receiveShadow = true;
  g.add(stand);

  // Tilted meridian ring
  const meridian = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.02, 14, 48, Math.PI * 1.18),
    brassMat,
  );
  meridian.position.set(0, 0.94, 0);
  meridian.rotation.z = -1.2;
  meridian.castShadow = true;
  g.add(meridian);

  // Globe sphere
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 40, 40),
    new THREE.MeshStandardMaterial({
      map: createGlobeTexture(),
      roughness: 0.32,
      metalness: 0.08,
    }),
  );
  sphere.position.set(0, 0.94, 0);
  sphere.rotation.z = 0.41; // 23.5 deg axial tilt
  sphere.castShadow = true;
  sphere.receiveShadow = true;
  sphere.name = "globeSphere";
  g.add(sphere);

  return g;
}

function buildFountainPen() {
  const g = new THREE.Group();
  const barrelMat = new THREE.MeshStandardMaterial({
    color: "#161938",
    roughness: 0.18,
    metalness: 0.42,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: "#d4af66",
    roughness: 0.2,
    metalness: 0.9,
  });

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.022, 0.72, 18),
    barrelMat,
  );
  body.rotation.z = Math.PI / 2;
  body.castShadow = true;

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.04, 18),
    goldMat,
  );
  ring.rotation.z = Math.PI / 2;
  ring.position.x = 0.14;

  const nib = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.13, 12), goldMat);
  nib.rotation.z = -Math.PI / 2;
  nib.position.x = 0.42;

  g.add(body, ring, nib);
  return g;
}

function buildCeramicMug() {
  const g = new THREE.Group();
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: "#f4f1ea",
    roughness: 0.24,
    metalness: 0.05,
  });

  const mugProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.19, 0),
    new THREE.Vector2(0.22, 0.04),
    new THREE.Vector2(0.22, 0.46),
    new THREE.Vector2(0.195, 0.46),
    new THREE.Vector2(0.185, 0.06),
    new THREE.Vector2(0, 0.06),
  ];
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(mugProfile, 32),
    ceramicMat,
  );
  body.castShadow = true;
  body.receiveShadow = true;

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.026, 12, 24, Math.PI),
    ceramicMat,
  );
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.21, 0.24, 0);
  handle.castShadow = true;

  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.19, 28),
    new THREE.MeshStandardMaterial({
      color: "#2b170e",
      roughness: 0.12,
      metalness: 0.08,
    }),
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.41;

  g.add(body, handle, coffee);
  return g;
}

function createLaptopScreenTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d");

  // Midnight indigo app screen background
  ctx.fillStyle = "#161a38";
  ctx.fillRect(0, 0, 512, 320);

  // Top bar
  ctx.fillStyle = "#242b5c";
  ctx.fillRect(0, 0, 512, 36);
  ctx.fillStyle = "#818cf8";
  ctx.beginPath();
  ctx.arc(22, 18, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#eef1fb";
  ctx.font = "700 13px sans-serif";
  ctx.fillText("Tutorly Live", 38, 22);

  // Main lesson video panel
  ctx.fillStyle = "#1e2550";
  ctx.fillRect(18, 52, 322, 208);
  // Subtle geometric whiteboard diagram inside lesson
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(85, 205);
  ctx.lineTo(195, 95);
  ctx.lineTo(255, 205);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(195, 162, 28, 0, Math.PI * 2);
  ctx.stroke();

  // Right chat / notes sidebar
  ctx.fillStyle = "#1d2247";
  ctx.fillRect(356, 52, 138, 208);
  ctx.fillStyle = "#4f46e5";
  ctx.fillRect(368, 70, 96, 22);
  ctx.fillStyle = "#2c3468";
  ctx.fillRect(368, 104, 114, 22);
  ctx.fillStyle = "#4f46e5";
  ctx.fillRect(368, 138, 84, 22);

  // Bottom control bar
  ctx.fillStyle = "#0f1328";
  ctx.fillRect(0, 276, 512, 44);
  ["#ef4444", "#4f46e5", "#22c55e"].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(224 + i * 32, 298, 9, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function buildLaptop() {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: "#cfd5e2",
    roughness: 0.28,
    metalness: 0.78,
  });
  const keyMat = new THREE.MeshStandardMaterial({
    color: "#1a1e30",
    roughness: 0.65,
    metalness: 0.1,
  });

  // Slim aluminum base
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.036, 0.72), metalMat);
  base.position.y = 0.018;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Recessed dark keyboard panel
  const keys = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.008, 0.36), keyMat);
  keys.position.set(0, 0.038, -0.08);
  g.add(keys);

  // Subtle trackpad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.006, 0.2),
    new THREE.MeshStandardMaterial({ color: "#b6becf", roughness: 0.35, metalness: 0.5 }),
  );
  pad.position.set(0, 0.037, 0.2);
  g.add(pad);

  // Hinged display lid angled open
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.036, -0.35);
  lidGroup.rotation.x = -0.26;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.68, 0.028), metalMat);
  lid.position.set(0, 0.34, 0);
  lid.castShadow = true;
  lidGroup.add(lid);

  const screenTex = createLaptopScreenTexture();
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: "#a5b4fc",
    emissiveMap: screenTex,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.05,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.6), screenMat);
  screen.position.set(0, 0.34, 0.016);
  screen.name = "laptopScreen";
  lidGroup.add(screen);

  g.add(lidGroup);
  return g;
}

function buildPenHolder() {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: "#c9a45c",
    roughness: 0.25,
    metalness: 0.85,
  });
  const cupProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.16, 0),
    new THREE.Vector2(0.18, 0.34),
    new THREE.Vector2(0.16, 0.34),
    new THREE.Vector2(0.145, 0.04),
    new THREE.Vector2(0, 0.04),
  ];
  const cup = new THREE.Mesh(
    new THREE.LatheGeometry(cupProfile, 28),
    new THREE.MeshStandardMaterial({
      color: "#222645",
      roughness: 0.35,
      metalness: 0.3,
    }),
  );
  cup.castShadow = true;
  g.add(cup);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 10, 28), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.34;
  g.add(rim);

  // Colored pens/pencils angled neatly inside
  const colors = ["#9e3326", "#4f46e5", "#d4af66"];
  colors.forEach((col, i) => {
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.56, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 }),
    );
    p.position.set((i - 1) * 0.045, 0.34, (i % 2) * 0.03 - 0.015);
    p.rotation.z = (i - 1) * 0.16;
    p.rotation.x = 0.08 * (i - 1);
    p.castShadow = true;
    g.add(p);
  });
  return g;
}

function buildSucculent() {
  const g = new THREE.Group();
  const potProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.16, 0),
    new THREE.Vector2(0.22, 0.28),
    new THREE.Vector2(0.19, 0.28),
    new THREE.Vector2(0.14, 0.04),
    new THREE.Vector2(0, 0.04),
  ];
  const pot = new THREE.Mesh(
    new THREE.LatheGeometry(potProfile, 24),
    new THREE.MeshStandardMaterial({ color: "#a4553d", roughness: 0.85 }),
  );
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.19, 20),
    new THREE.MeshStandardMaterial({ color: "#2b1e16", roughness: 0.95 }),
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.24;
  g.add(soil);

  const leafMat = new THREE.MeshStandardMaterial({
    color: "#3f6e54",
    roughness: 0.62,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.22, 8),
      leafMat,
    );
    leaf.position.set(Math.cos(a) * 0.08, 0.31, Math.sin(a) * 0.08);
    leaf.rotation.z = -Math.cos(a) * 0.72;
    leaf.rotation.x = Math.sin(a) * 0.72;
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

function buildGlasses() {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: "#c9a45c",
    roughness: 0.22,
    metalness: 0.9,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.6,
    transparent: true,
    opacity: 0.35,
  });
  for (const x of [-0.14, 0.14]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.012, 10, 28),
      frameMat,
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.x = x;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24), lensMat);
    lens.rotation.x = -Math.PI / 2;
    lens.position.set(x, 0.002, 0);
    g.add(ring, lens);
  }
  const bridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, 0.08, 8),
    frameMat,
  );
  bridge.rotation.z = Math.PI / 2;
  bridge.position.y = 0.01;
  g.add(bridge);
  return g;
}

/**
 * Photorealistic 3D Midnight Study Desk vignette for the Login page.
 * Uses PMREM RoomEnvironment reflections, procedural PBR wood/linen/page
 * textures, brass architect lamp lighting, and subtle cursor camera parallax.
 */
export default function LoginScene3D({ lampOn = false }) {
  const containerRef = useRef(null);
  const [fallback, setFallback] = useState(false);
  const lampOnRef = useRef(lampOn);

  useEffect(() => {
    lampOnRef.current = lampOn;
  }, [lampOn]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Physically based studio reflections via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.45;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    const baseCamPos = new THREE.Vector3(1.15, 2.55, 5.85);
    camera.position.copy(baseCamPos);
    camera.lookAt(0, 0.55, 0);

    // Cinematic warm desk lamp vs cool twilight window rim
    const hemi = new THREE.HemisphereLight("#c7d2fe", "#1b1412", 0.11);
    scene.add(hemi);

    const coolKey = new THREE.DirectionalLight("#a5b4fc", 0.2);
    coolKey.position.set(4.5, 4.2, -2.5);
    scene.add(coolKey);

    const root = new THREE.Group();
    scene.add(root);

    // Walnut study desk surface
    const deskMat = new THREE.MeshStandardMaterial({
      map: createWalnutTexture(),
      roughness: 0.46,
      metalness: 0.06,
    });
    const desk = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 4.2), deskMat);
    desk.position.set(0, -0.09, 0.1);
    desk.receiveShadow = true;
    root.add(desk);

    // Soft charcoal leather desk blotter mat
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.85, 0.018, 1.85),
      new THREE.MeshStandardMaterial({
        color: "#1c2036",
        roughness: 0.82,
        metalness: 0.04,
      }),
    );
    matMesh.position.set(0.05, 0.009, 0.35);
    matMesh.receiveShadow = true;
    root.add(matMesh);

    // 1. Open hardcover textbook centered on the desk mat
    const openBook = buildOpenBook();
    openBook.position.set(0.08, 0.018, 0.42);
    openBook.rotation.y = -0.14;
    root.add(openBook);

    // 2. Fountain pen resting angled beside the open book
    const pen = buildFountainPen();
    pen.position.set(0.95, 0.05, 0.78);
    pen.rotation.y = -0.82;
    root.add(pen);

    // 3. Stacked linen hardcover reference books on the right
    const edgeTex = createPageEdgeTexture();
    const stackGroup = new THREE.Group();
    const s1 = buildClosedBook("#2c3468", 1.38, 0.24, 1.0, edgeTex);
    s1.position.y = 0.12;
    s1.rotation.y = 0.22;
    const s2 = buildClosedBook("#6e3136", 1.24, 0.22, 0.92, edgeTex);
    s2.position.set(0.04, 0.35, -0.02);
    s2.rotation.y = -0.12;
    const s3 = buildClosedBook("#235048", 1.12, 0.19, 0.82, edgeTex);
    s3.position.set(-0.02, 0.555, 0.02);
    s3.rotation.y = 0.09;
    stackGroup.add(s1, s2, s3);
    stackGroup.position.set(1.52, 0, -0.58);
    root.add(stackGroup);

    // 4. Articulated brushed-brass architect desk lamp on the left
    const lamp = buildArchitectLamp();
    lamp.group.position.set(-1.55, 0, -0.52);
    lamp.group.rotation.y = -0.25;
    root.add(lamp.group);

    // Real warm light pool cast from the lamp shade onto the open book
    const lampSpot = new THREE.SpotLight("#ffd494", 0, 8.5, Math.PI / 3.1, 0.65, 1.6);
    lampSpot.position.set(-0.98, 1.72, -0.32);
    lampSpot.target.position.set(0.12, 0.0, 0.42);
    lampSpot.castShadow = true;
    lampSpot.shadow.mapSize.set(1024, 1024);
    lampSpot.shadow.bias = -0.0005;
    root.add(lampSpot, lampSpot.target);

    const lampGlow = new THREE.PointLight("#ffbe6b", 0, 3.6, 2);
    lampGlow.position.set(-0.98, 1.68, -0.3);
    root.add(lampGlow);

    // 5. Minimalist brass & slate desk globe behind the open book
    const globe = buildDeskGlobe();
    globe.position.set(0.28, 0, -0.98);
    globe.rotation.y = -0.4;
    root.add(globe);

    // 6. Matte ceramic espresso mug on the front left
    const mug = buildCeramicMug();
    mug.position.set(-1.12, 0, 0.85);
    mug.rotation.y = 0.5;
    root.add(mug);

    // 7. Brass-rimmed pen holder beside the lamp
    const holder = buildPenHolder();
    holder.position.set(-0.62, 0, -0.95);
    root.add(holder);

    // 8. Potted succulent plant for organic warmth
    const plant = buildSucculent();
    plant.position.set(1.12, 0, -1.05);
    root.add(plant);

    // 9. Gold-rimmed reading glasses resting beside the open book
    const glasses = buildGlasses();
    glasses.position.set(-0.95, 0.025, 0.15);
    glasses.rotation.y = 0.45;
    root.add(glasses);

    // 10. Small cream sticky notepad tucked near the right front edge
    const notePad = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.06, 0.42),
      new THREE.MeshStandardMaterial({ color: "#fae6a2", roughness: 0.92 }),
    );
    notePad.position.set(1.42, 0.03, 0.58);
    notePad.rotation.y = 0.28;
    notePad.castShadow = true;
    notePad.receiveShadow = true;
    root.add(notePad);

    // 11. Sleek 3D Tutorly laptop angled on the left side of the desk
    const laptop = buildLaptop();
    laptop.position.set(-1.72, 0, 0.38);
    laptop.rotation.y = 0.62;
    root.add(laptop);

    const laptopScreen = laptop.getObjectByName("laptopScreen");
    const bulbLightMeshes = [];
    lamp.group.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.emissiveIntensity > 0) {
        bulbLightMeshes.push(obj);
      }
    });

    // Subtle pointer camera parallax
    let px = 0;
    let py = 0;
    const onMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      px = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      py = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const resize = () => {
      const w = Math.max(container.clientWidth, 10);
      const h = Math.max(container.clientHeight, 10);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w < 420 ? 37 : 32;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const globeSphere = globe.getObjectByName("globeSphere");
    const clock = new THREE.Clock();
    let raf = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = prefersReduced ? 0 : clock.getElapsedTime();

      if (globeSphere && !prefersReduced) {
        globeSphere.rotation.y = t * 0.14;
      }

      // Smoothly light up the desk ONLY when the user types; dim in the dark when empty
      const on = lampOnRef.current;
      const targetSpot = on ? 22 : 0;
      const targetGlow = on ? 2.6 : 0;
      const targetHemi = on ? 0.52 : 0.11;
      const targetCool = on ? 0.9 : 0.2;
      const targetEnv = on ? 0.45 : 0.08;
      const targetEmissive = on ? 0.65 : 0;
      const targetScreen = on ? 0.85 : 0.06;

      lampSpot.intensity += (targetSpot - lampSpot.intensity) * 0.1;
      lampGlow.intensity += (targetGlow - lampGlow.intensity) * 0.1;
      hemi.intensity += (targetHemi - hemi.intensity) * 0.08;
      coolKey.intensity += (targetCool - coolKey.intensity) * 0.08;
      scene.environmentIntensity +=
        (targetEnv - scene.environmentIntensity) * 0.08;
      for (const m of bulbLightMeshes) {
        m.material.emissiveIntensity +=
          (targetEmissive - m.material.emissiveIntensity) * 0.1;
      }
      if (laptopScreen) {
        laptopScreen.material.emissiveIntensity +=
          (targetScreen - laptopScreen.material.emissiveIntensity) * 0.1;
      }

      // Smooth damped camera parallax around the study desk
      const targetX = baseCamPos.x + px * 0.42 + Math.sin(t * 0.35) * 0.08;
      const targetY = baseCamPos.y - py * 0.18;
      camera.position.x += (targetX - camera.position.x) * 0.05;
      camera.position.y += (targetY - camera.position.y) * 0.05;
      camera.lookAt(0.05, 0.52, -0.05);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      envTex.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material)
            ? obj.material
            : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div className="login-3d-fallback" aria-hidden="true">
        <span>Tutorly Study</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="login-3d-canvas"
      role="img"
      aria-label="Realistic 3D study desk that lights up automatically when you start typing"
    />
  );
}
