import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

// Gravity drop with a crisp, subtle settle bounce at the end
function easeDropBounce(t) {
  const x = clamp(t);
  if (x === 0 || x === 1) return x;
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) {
    return n1 * x * x;
  } else if (x < 2 / d1) {
    const p = x - 1.5 / d1;
    return n1 * p * p + 0.75;
  } else if (x < 2.5 / d1) {
    const p = x - 2.25 / d1;
    return n1 * p * p + 0.9375;
  }
  const p = x - 2.625 / d1;
  return n1 * p * p + 0.984375;
}

function easeOutCubic(t) {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

// 2D black-and-white architectural & editorial sketch texture for the backdrop circle
function createEducationSketchTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d");

  // Crisp white paper circle backdrop
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle paper grain dots (very light B&W sketch feel)
  ctx.fillStyle = "rgba(0,0,0,0.03)";
  for (let i = 0; i < 650; i++) {
    const px = (i * 197) % 1024;
    const py = (i * 353) % 1024;
    ctx.fillRect(px, py, 2, 2);
  }

  ctx.strokeStyle = "#18181b";
  ctx.fillStyle = "#ffffff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Subtle hand-drawn circular ink frame
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(512, 512, 496, 0, Math.PI * 2);
  ctx.stroke();

  // Light horizon / ground sketch lines (kept upper half visible above books)
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(60, 470);
  ctx.quadraticCurveTo(320, 456, 512, 466);
  ctx.quadraticCurveTo(720, 476, 964, 462);
  ctx.stroke();

  // Soft sketched clouds
  const drawCloud = (cx, cy, s) => {
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx - 26 * s, cy, 18 * s, Math.PI * 0.7, Math.PI * 1.9);
    ctx.arc(cx, cy - 10 * s, 24 * s, Math.PI * 1.0, Math.PI * 1.95);
    ctx.arc(cx + 28 * s, cy + 2 * s, 16 * s, Math.PI * 1.2, Math.PI * 0.25);
    ctx.stroke();
  };
  drawCloud(250, 185, 1.05);
  drawCloud(760, 175, 0.9);
  drawCloud(520, 128, 0.7);

  // ---- 1. SCHOOLHOUSE (left, upper-middle) ----
  const drawSchool = (x, y) => {
    ctx.lineWidth = 3;
    // Main building body
    ctx.strokeRect(x, y, 180, 118);
    // Pitched roof
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.lineTo(x + 90, y - 58);
    ctx.lineTo(x + 196, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hatching on roof
    ctx.lineWidth = 1.4;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 90 + i * 18, y - 50 + Math.abs(i) * 9);
      ctx.lineTo(x + 90 + i * 21, y - 4);
      ctx.stroke();
    }

    // Bell / clock tower
    ctx.lineWidth = 3;
    ctx.fillRect(x + 62, y - 108, 56, 56);
    ctx.strokeRect(x + 62, y - 108, 56, 56);
    // Spire
    ctx.beginPath();
    ctx.moveTo(x + 56, y - 108);
    ctx.lineTo(x + 90, y - 146);
    ctx.lineTo(x + 124, y - 108);
    ctx.closePath();
    ctx.stroke();
    // Flag
    ctx.beginPath();
    ctx.moveTo(x + 90, y - 146);
    ctx.lineTo(x + 90, y - 182);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 90, y - 182);
    ctx.lineTo(x + 122, y - 172);
    ctx.lineTo(x + 90, y - 162);
    ctx.stroke();

    // Clock circle
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x + 90, y - 80, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 90, y - 80);
    ctx.lineTo(x + 90, y - 89);
    ctx.moveTo(x + 90, y - 80);
    ctx.lineTo(x + 97, y - 78);
    ctx.stroke();

    // Arched entrance door
    ctx.beginPath();
    ctx.moveTo(x + 70, y + 118);
    ctx.lineTo(x + 70, y + 76);
    ctx.arc(x + 90, y + 76, 20, Math.PI, 0);
    ctx.lineTo(x + 110, y + 118);
    ctx.stroke();

    // Windows (4 panes each)
    for (const wx of [x + 20, x + 128]) {
      ctx.strokeRect(wx, y + 26, 32, 36);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wx + 16, y + 26);
      ctx.lineTo(wx + 16, y + 62);
      ctx.moveTo(wx, y + 44);
      ctx.lineTo(wx + 32, y + 44);
      ctx.stroke();
      ctx.lineWidth = 2.4;
    }

    // Label
    ctx.font = "700 18px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#18181b";
    ctx.textAlign = "center";
    ctx.fillText("SCHOOL", x + 90, y + 144);
    ctx.fillStyle = "#ffffff";
  };
  drawSchool(175, 315);

  // ---- 2. COLLEGE / UNIVERSITY (right, upper-middle) ----
  const drawCollege = (x, y) => {
    ctx.lineWidth = 3;
    // Steps
    ctx.strokeRect(x - 14, y + 118, 268, 12);
    ctx.strokeRect(x - 6, y + 106, 252, 12);

    // Main facade
    ctx.strokeRect(x, y + 22, 240, 84);

    // Triangular pediment
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 22);
    ctx.lineTo(x + 120, y - 34);
    ctx.lineTo(x + 256, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dome behind pediment
    ctx.beginPath();
    ctx.arc(x + 120, y - 22, 48, Math.PI, 0);
    ctx.stroke();
    // Dome lantern
    ctx.strokeRect(x + 110, y - 82, 20, 14);
    ctx.beginPath();
    ctx.moveTo(x + 120, y - 82);
    ctx.lineTo(x + 120, y - 102);
    ctx.stroke();

    // Inner pediment emblem circle
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 120, y + 2, 10, 0, Math.PI * 2);
    ctx.stroke();

    // 5 classical columns
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 5; i++) {
      const cx = x + 20 + i * 47;
      ctx.fillRect(cx, y + 26, 14, 78);
      ctx.strokeRect(cx, y + 26, 14, 78);
    }

    // Label
    ctx.font = "700 18px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = "#18181b";
    ctx.textAlign = "center";
    ctx.fillText("COLLEGE", x + 120, y + 154);
    ctx.fillStyle = "#ffffff";
  };
  drawCollege(612, 305);

  // ---- 3. CHILDREN / STUDENTS (left-center & center path) ----
  const drawChild = (cx, cy, s = 1, facingRight = true) => {
    ctx.lineWidth = 2.6;
    // Head
    ctx.beginPath();
    ctx.arc(cx, cy - 42 * s, 14 * s, 0, Math.PI * 2);
    ctx.stroke();
    // Smile dot eyes
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.arc(cx + (facingRight ? 4 : -4) * s, cy - 44 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    // Body / tunic
    ctx.beginPath();
    ctx.moveTo(cx, cy - 28 * s);
    ctx.lineTo(cx, cy + 4 * s);
    ctx.stroke();
    // Backpack outline
    const bx = facingRight ? cx - 15 * s : cx + 5 * s;
    ctx.strokeRect(bx, cy - 26 * s, 10 * s, 20 * s);
    // Arms holding notebook
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22 * s);
    ctx.lineTo(cx + (facingRight ? 16 : -16) * s, cy - 10 * s);
    ctx.moveTo(cx, cy - 22 * s);
    ctx.lineTo(cx + (facingRight ? -10 : 10) * s, cy - 8 * s);
    ctx.stroke();
    // Walking legs
    ctx.beginPath();
    ctx.moveTo(cx, cy + 4 * s);
    ctx.lineTo(cx - 10 * s, cy + 32 * s);
    ctx.moveTo(cx, cy + 4 * s);
    ctx.lineTo(cx + 10 * s, cy + 32 * s);
    ctx.stroke();
  };
  drawChild(425, 434, 0.92, true);
  drawChild(478, 438, 0.82, false);

  // ---- 4. TEACHER + CHALKBOARD (top center-between buildings) ----
  const drawTeacher = (x, y) => {
    // Chalkboard on tripod
    ctx.lineWidth = 2.6;
    ctx.fillRect(x + 28, y - 48, 86, 54);
    ctx.strokeRect(x + 28, y - 48, 86, 54);
    // Mini math sketch lines on board
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 38, y - 34);
    ctx.lineTo(x + 76, y - 34);
    ctx.moveTo(x + 38, y - 22);
    ctx.lineTo(x + 98, y - 22);
    ctx.arc(x + 88, y - 8, 7, 0, Math.PI * 2);
    ctx.stroke();
    // Tripod legs
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + 42, y + 6);
    ctx.lineTo(x + 32, y + 34);
    ctx.moveTo(x + 100, y + 6);
    ctx.lineTo(x + 110, y + 34);
    ctx.stroke();

    // Teacher standing figure
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(x, y - 40, 14, 0, Math.PI * 2);
    ctx.stroke();
    // Glasses line
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x - 4, y - 41, 4, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 41, 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.6;
    // Jacket/body
    ctx.beginPath();
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x, y + 10);
    // Legs
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x - 9, y + 38);
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x + 9, y + 38);
    // Arm pointing with wand to board
    ctx.moveTo(x, y - 18);
    ctx.lineTo(x + 26, y - 24);
    ctx.moveTo(x, y - 18);
    ctx.lineTo(x - 14, y - 4);
    ctx.stroke();

    // Wand
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x + 26, y - 24);
    ctx.lineTo(x + 56, y - 34);
    ctx.stroke();
  };
  drawTeacher(462, 232);

  // Subtle sketched birds in sky
  ctx.lineWidth = 2;
  const drawBird = (bx, by, s = 1) => {
    ctx.beginPath();
    ctx.moveTo(bx - 12 * s, by);
    ctx.quadraticCurveTo(bx - 5 * s, by - 8 * s, bx, by);
    ctx.quadraticCurveTo(bx + 5 * s, by - 8 * s, bx + 12 * s, by);
    ctx.stroke();
  };
  drawBird(390, 145, 0.9);
  drawBird(630, 140, 0.8);
  drawBird(658, 128, 0.6);

  // Fine sketched diagonal shading ticks near bottom left/right
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "rgba(24,24,27,0.35)";
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(110 + i * 16, 480);
    ctx.lineTo(100 + i * 16, 496);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// High-res razor-sharp paper-edge texture with crisp printed title
function createPagesTexture(label = "") {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f4efe2";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Fine stacked paper leaf striations
  for (let y = 4; y < canvas.height; y += 5) {
    ctx.fillStyle =
      y % 10 === 0 ? "rgba(70,56,42,0.16)" : "rgba(70,56,42,0.06)";
    ctx.fillRect(0, y, canvas.width, 1.5);
  }
  // Ambient occlusion darkening near top and bottom hardcover boards
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "rgba(42,32,24,0.24)");
  grad.addColorStop(0.16, "rgba(244,239,226,0)");
  grad.addColorStop(0.84, "rgba(244,239,226,0)");
  grad.addColorStop(1, "rgba(42,32,24,0.28)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (label) {
    ctx.font = "800 84px 'Plus Jakarta Sans', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(22, 25, 48, 0.86)";
    ctx.fillText(label.toUpperCase(), canvas.width / 2, canvas.height / 2 + 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// Seamless wrap texture for the hexagonal pencil body with sharp printed label
function createPencilWrapTexture(label) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  // Subtle wood-lacquer painted coral base
  ctx.fillStyle = "#e06d53";
  ctx.fillRect(0, 0, 512, 512);
  // Fine horizontal sheen striations
  for (let i = 0; i < 6; i++) {
    const y0 = (i * 512) / 6;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(0, y0, 512, 512 / 6);
  }
  // Crisp embossed foil label centered on front-facing facet
  ctx.save();
  ctx.translate(256, 256);
  ctx.font = "800 48px 'Plus Jakarta Sans', 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f9f1df";
  ctx.fillText(label.toUpperCase(), 0, -170);
  ctx.fillText(label.toUpperCase(), 0, 0);
  ctx.fillText(label.toUpperCase(), 0, 170);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Soft realistic radial contact shadow texture
function createSoftShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(256, 128, 20, 256, 128, 220);
  g.addColorStop(0, "rgba(18, 20, 44, 0.34)");
  g.addColorStop(0.55, "rgba(18, 20, 44, 0.14)");
  g.addColorStop(1, "rgba(18, 20, 44, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Subtle linen hardcover grain texture
function createCoverTexture(hex) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 256, 256);

  // Deterministic subtle woven linen lines
  ctx.fillStyle = "rgba(255,255,255,0.045)";
  for (let i = 0; i < 256; i += 4) {
    ctx.fillRect(0, i, 256, 1);
  }
  ctx.fillStyle = "rgba(21,62,56,0.05)";
  for (let i = 0; i < 256; i += 6) {
    ctx.fillRect(i, 0, 1, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * Builds a stylized hardcover 3D book matching the Tutorly SVG illustration.
 * @param {object} opts
 * @param {string} opts.color - Cover hex color
 * @param {number} opts.width - Book width (X)
 * @param {number} opts.height - Book thickness (Y)
 * @param {number} opts.depth - Book depth (Z)
 * @param {'left'|'right'} opts.spineSide - Which side has the rounded spine
 * @param {boolean} opts.goldBands - Add golden spine bands (teal book)
 * @param {boolean} opts.bookmark - Add hanging emerald bookmark (coral book)
 * @param {THREE.Texture} opts.pagesTex - Shared page texture
 */
function buildBook({
  color,
  width,
  height,
  depth,
  spineSide = "left",
  goldBands = false,
  bookmark = false,
  pagesTex,
  frontLabelTex,
}) {
  const group = new THREE.Group();
  const coverTex = createCoverTexture(color);

  const coverMat = new THREE.MeshStandardMaterial({
    map: coverTex,
    roughness: 0.68,
    metalness: 0.06,
  });
  const pagesMat = new THREE.MeshStandardMaterial({
    map: pagesTex,
    roughness: 0.9,
    metalness: 0.0,
  });

  const boardT = 0.095;
  const pageH = height - boardT * 2;
  const pageW = width - 0.16;
  const pageD = depth - 0.14;

  // Bottom and top hardcover boards (extruded rounded rectangles rotated flat)
  const boardGeo = new THREE.ExtrudeGeometry(
    createRoundedRectShape(width, depth, 0.12),
    {
      depth: boardT,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    },
  );
  boardGeo.rotateX(Math.PI / 2);

  const topBoard = new THREE.Mesh(boardGeo, coverMat);
  topBoard.position.y = height / 2;
  topBoard.castShadow = true;
  topBoard.receiveShadow = true;
  group.add(topBoard);

  const bottomBoard = new THREE.Mesh(boardGeo, coverMat);
  bottomBoard.position.y = -height / 2 + boardT;
  bottomBoard.castShadow = true;
  bottomBoard.receiveShadow = true;
  group.add(bottomBoard);

  // Subtle decorative embossed stripe on top cover
  const stripeGeo = new THREE.BoxGeometry(width * 0.56, 0.018, 0.14);
  const stripe = new THREE.Mesh(
    stripeGeo,
    new THREE.MeshStandardMaterial({
      color: "#fff9ed",
      roughness: 0.7,
      transparent: true,
      opacity: 0.45,
    }),
  );
  stripe.position.set(spineSide === "left" ? 0.18 : -0.18, height / 2 + 0.02, 0);
  group.add(stripe);

  // Inner cream page block (with crisp front label printed on +Z face)
  const pagesGeo = new THREE.BoxGeometry(pageW, pageH, pageD);
  const pageEdgeMaterials = frontLabelTex
    ? [
        pagesMat,
        pagesMat,
        pagesMat,
        pagesMat,
        new THREE.MeshStandardMaterial({
          map: frontLabelTex,
          roughness: 0.85,
          metalness: 0.0,
        }),
        pagesMat,
      ]
    : pagesMat;
  const pagesMesh = new THREE.Mesh(pagesGeo, pageEdgeMaterials);
  pagesMesh.position.x = spineSide === "left" ? 0.08 : -0.08;
  pagesMesh.castShadow = true;
  pagesMesh.receiveShadow = true;
  group.add(pagesMesh);

  // Rounded spine cylinder along the book edge
  const spineR = height / 2 + 0.02;
  const spineGeo = new THREE.CylinderGeometry(
    spineR,
    spineR,
    depth + 0.02,
    24,
    1,
    false,
    0,
    Math.PI * 2,
  );
  spineGeo.rotateX(Math.PI / 2);
  const spineMesh = new THREE.Mesh(spineGeo, coverMat);
  spineMesh.scale.set(0.55, 1, 1);
  spineMesh.position.x = spineSide === "left" ? -width / 2 + 0.02 : width / 2 - 0.02;
  spineMesh.castShadow = true;
  spineMesh.receiveShadow = true;
  group.add(spineMesh);

  // Crisp ink trim ring lines on the spine for illustrated polish
  if (goldBands) {
    const bandMat = new THREE.MeshStandardMaterial({
      color: "#d4af66",
      roughness: 0.24,
      metalness: 0.88,
    });
    for (const zOff of [-0.56, 0.56]) {
      const bandGeo = new THREE.BoxGeometry(0.16, height + 0.06, 0.14);
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.set(
        spineSide === "left" ? -width / 2 + 0.06 : width / 2 - 0.06,
        0,
        zOff,
      );
      group.add(band);
    }
  }

  // Hanging emerald ribbon bookmark (on the bottom coral book)
  if (bookmark) {
    const bmShape = new THREE.Shape();
    bmShape.moveTo(-0.18, 0);
    bmShape.lineTo(0.18, 0);
    bmShape.lineTo(0.18, -0.78);
    bmShape.lineTo(0, -0.58);
    bmShape.lineTo(-0.18, -0.78);
    bmShape.closePath();

    const bmGeo = new THREE.ExtrudeGeometry(bmShape, {
      depth: 0.035,
      bevelEnabled: false,
    });
    const bmMesh = new THREE.Mesh(
      bmGeo,
      new THREE.MeshStandardMaterial({
        color: "#0b5244",
        roughness: 0.55,
      }),
    );
    bmMesh.position.set(-1.18, 0.08, depth / 2 + 0.02);
    bmMesh.rotation.x = -0.14;
    bmMesh.castShadow = true;
    bmMesh.name = "bookmark";
    group.add(bmMesh);
  }

  return group;
}

/**
 * Builds a realistic painted-lacquer hexagonal pencil with seamless label.
 */
function buildPencil() {
  const group = new THREE.Group();
  const radius = 0.19;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: "#8f2d22",
    roughness: 0.32,
    metalness: 0.1,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: "#e9d4b4",
    roughness: 0.82,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: "#1f2433",
    roughness: 0.38,
    metalness: 0.25,
  });
  const ferruleMat = new THREE.MeshStandardMaterial({
    color: "#d4af66",
    roughness: 0.2,
    metalness: 0.92,
  });
  const eraserMat = new THREE.MeshStandardMaterial({
    color: "#cf7d7a",
    roughness: 0.92,
  });

  // Hexagonal pencil body (aligned along X axis)
  const bodyGeo = new THREE.CylinderGeometry(radius, radius, 2.45, 6);
  bodyGeo.rotateZ(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Subtle printed "MASTERY" text mapped flush on the front hex facet
  const labelTex = createPencilWrapTexture("Mastery");
  const labelPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.18),
    new THREE.MeshStandardMaterial({
      color: "#8f2d22",
      roughness: 0.32,
      metalness: 0.1,
      map: (() => {
        const c = document.createElement("canvas");
        c.width = 512;
        c.height = 64;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#8f2d22";
        ctx.fillRect(0, 0, 512, 64);
        ctx.font = "800 38px 'Plus Jakarta Sans', 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#fff5e0";
        ctx.fillText("MASTERY", 256, 34);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      })(),
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  labelPlane.position.set(0.0, 0.0, radius * 0.875);
  group.add(labelPlane);
  labelTex.dispose();

  // Sharpened cedar wood cone
  const woodGeo = new THREE.ConeGeometry(radius, 0.58, 16);
  woodGeo.rotateZ(Math.PI / 2);
  const wood = new THREE.Mesh(woodGeo, woodMat);
  wood.position.x = -1.225 - 0.29;
  wood.castShadow = true;
  group.add(wood);

  // Graphite tip
  const tipGeo = new THREE.ConeGeometry(0.072, 0.21, 16);
  tipGeo.rotateZ(Math.PI / 2);
  const tip = new THREE.Mesh(tipGeo, tipMat);
  tip.position.x = -1.225 - 0.5;
  group.add(tip);

  // Brushed brass ferrule with subtle ribs
  const ferruleGeo = new THREE.CylinderGeometry(
    radius + 0.008,
    radius + 0.008,
    0.26,
    24,
  );
  ferruleGeo.rotateZ(Math.PI / 2);
  const ferrule = new THREE.Mesh(ferruleGeo, ferruleMat);
  ferrule.position.x = 1.225 + 0.13;
  ferrule.castShadow = true;
  group.add(ferrule);

  // Matte rubber eraser cap
  const eraserGeo = new THREE.CylinderGeometry(
    radius - 0.006,
    radius - 0.006,
    0.22,
    24,
  );
  eraserGeo.rotateZ(Math.PI / 2);
  const eraser = new THREE.Mesh(eraserGeo, eraserMat);
  eraser.position.x = 1.225 + 0.36;
  eraser.castShadow = true;
  group.add(eraser);

  return group;
}

/**
 * Builds a 4-point cream sparkle star matching the SVG illustration.
 */
function buildSparkle(scale = 1) {
  const s = new THREE.Shape();
  const outer = 0.38 * scale;
  const inner = 0.09 * scale;
  s.moveTo(0, outer);
  s.quadraticCurveTo(inner, inner, outer, 0);
  s.quadraticCurveTo(inner, -inner, 0, -outer);
  s.quadraticCurveTo(-inner, -inner, -outer, 0);
  s.quadraticCurveTo(-inner, inner, 0, outer);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.05,
    bevelEnabled: false,
  });
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: "#fff9ed",
      roughness: 0.4,
      emissive: "#fff4cf",
      emissiveIntensity: 0.35,
    }),
  );
  return mesh;
}

function FallbackBooksSvg({ progress = 1 }) {
  const p = (idx) => {
    const start = idx * 0.22;
    const t = clamp((progress - start) / 0.28);
    return easeDropBounce(t);
  };
  const y1 = -210 * (1 - p(0));
  const y2 = -220 * (1 - p(1));
  const y3 = -230 * (1 - p(2));
  const y4 = -240 * (1 - p(3));
  return (
    <svg className="books-fallback" viewBox="0 0 460 400" aria-hidden="true">
      <circle cx="234" cy="205" r="172" fill="#ffcf67" />
      <g
        stroke="#153e38"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <ellipse cx="235" cy="346" rx="181" ry="14" fill="#153e38" />
        <g transform={`translate(0 ${y1}) rotate(-5 200 300)`} opacity={p(0) > 0.02 ? 1 : 0}>
          <path d="M100 271H367V333H100C55 333 55 271 100 271Z" fill="#ff8666" />
          <path d="M190 282H367Q353 302 367 322H190Q165 302 190 282Z" fill="#fff9ed" />
          <path d="M208 296H329M270 308H354" fill="none" strokeWidth="2" />
          <path d="M230 303h24v47l-12-10-12 10Z" fill="#168974" />
        </g>
        <g transform={`translate(0 ${y2})`} opacity={p(1) > 0.02 ? 1 : 0}>
          <path d="M99 209H337C379 209 379 274 337 274H99Z" fill="#11836d" />
          <path d="M99 220H270Q291 242 270 263H99Q111 242 99 220Z" fill="#fff9ed" />
          <path d="M119 234H232M108 246H188" strokeWidth="2" />
          <path d="M308 210V273M320 210V273" stroke="#ffcf67" />
        </g>
        <g transform={`translate(0 ${y3}) rotate(8 224 185)`} opacity={p(2) > 0.02 ? 1 : 0}>
          <path d="M132 143H343V206H132C91 206 91 143 132 143Z" fill="#a39ae3" />
          <path d="M184 153H343Q329 176 343 195H184Q163 175 184 153Z" fill="#fff9ed" />
          <path d="M211 167H317M230 180H334" strokeWidth="2" />
        </g>
        <g transform={`translate(0 ${y4}) rotate(-25 230 98)`} opacity={p(3) > 0.02 ? 1 : 0}>
          <path d="M139 81H333V115H139L92 98Z" fill="#fff9ed" />
          <path d="M139 81H309V115H139Z" fill="#ff8666" />
          <path d="M139 98H309M309 81V115" />
          <path d="M92 98L112 91V105Z" fill="#153e38" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Interactive Three.js 3D Books Stack that drops each book one-by-one as you scroll.
 * @param {{ progress: number }} props - Normalized scroll progress [0..1]
 */
export default function BooksScene3D({ progress = 0 }) {
  const containerRef = useRef(null);
  const targetProgressRef = useRef(progress);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    targetProgressRef.current = clamp(progress);
  }, [progress]);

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
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Physically based studio reflections via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.42;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.set(0, 2.0, 10.8);
    camera.lookAt(0, 0.12, 0);

    // Three-point editorial lighting
    const hemi = new THREE.HemisphereLight("#f5f7ff", "#2e283b", 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight("#fff5e6", 2.15);
    keyLight.position.set(4.5, 7.8, 6.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#c7d2fe", 0.85);
    rimLight.position.set(-5.2, 3.2, -3.5);
    scene.add(rimLight);

    const root = new THREE.Group();
    root.position.y = -0.18;
    scene.add(root);

    // Circular black-and-white architectural sketch poster with warm golden-yellow tint
    const loader = new THREE.TextureLoader();
    const posterTex = loader.load("/education-sketch.jpg");
    posterTex.colorSpace = THREE.SRGBColorSpace;
    posterTex.anisotropy = 8;

    // Soft faded golden-yellow / warm-coral halo glow radiating around the circle
    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = 512;
    haloCanvas.height = 512;
    const hctx = haloCanvas.getContext("2d");
    const hGrad = hctx.createRadialGradient(256, 256, 155, 256, 256, 256);
    hGrad.addColorStop(0, "rgba(251, 191, 36, 0.42)");
    hGrad.addColorStop(0.45, "rgba(249, 115, 82, 0.2)");
    hGrad.addColorStop(0.75, "rgba(251, 191, 36, 0.08)");
    hGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
    hctx.fillStyle = hGrad;
    hctx.fillRect(0, 0, 512, 512);
    const haloTex = new THREE.CanvasTexture(haloCanvas);
    haloTex.colorSpace = THREE.SRGBColorSpace;

    const posterHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 7.2),
      new THREE.MeshBasicMaterial({
        map: haloTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    posterHalo.position.set(0, 0.42, -2.22);
    root.add(posterHalo);

    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.62, 64),
      new THREE.MeshBasicMaterial({ map: posterTex, color: "#ffe7a3" }),
    );
    sunDisc.position.set(0, 0.42, -2.15);
    root.add(sunDisc);

    // Warm golden-amber circular ring border
    const posterRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 2.66, 64),
      new THREE.MeshBasicMaterial({ color: "#b45309", side: THREE.DoubleSide }),
    );
    posterRing.position.set(0, 0.42, -2.14);
    root.add(posterRing);

    // Soft realistic radial contact shadow underneath the stack
    const shadowTex = createSoftShadowTexture();
    const shadowPad = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.8),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
      }),
    );
    shadowPad.rotation.x = -Math.PI / 2;
    shadowPad.position.set(0, -1.6, 0);
    root.add(shadowPad);

    const pagesTex = createPagesTexture();

    // Subtle linen/leather book cover tone
    // 1. Bottom deep terracotta/burgundy book — "Foundation"
    const book1 = buildBook({
      color: "#9e3326",
      width: 3.72,
      height: 0.72,
      depth: 2.38,
      spineSide: "left",
      bookmark: true,
      pagesTex,
      frontLabelTex: createPagesTexture("Foundation"),
    });
    const book1RestY = -1.2;
    const book1RestRot = new THREE.Euler(0.02, -0.08, -0.075);

    // 2. Middle mid-blue book — "Subjects"
    const book2 = buildBook({
      color: "#1e4b9e",
      width: 3.45,
      height: 0.72,
      depth: 2.24,
      spineSide: "right",
      goldBands: true,
      pagesTex,
      frontLabelTex: createPagesTexture("Subjects"),
    });
    const book2RestY = -0.45;
    const book2RestRot = new THREE.Euler(0.01, 0.05, 0.018);

    // 3. Top deep royal-plum book — "Sessions"
    const book3 = buildBook({
      color: "#4a2e78",
      width: 3.05,
      height: 0.68,
      depth: 2.02,
      spineSide: "left",
      pagesTex,
      frontLabelTex: createPagesTexture("Sessions"),
    });
    const book3RestY = 0.28;
    const book3RestRot = new THREE.Euler(-0.02, -0.06, 0.11);

    // 4. Realistic painted pencil resting cleanly ON TOP of the lavender book
    const pencil = buildPencil();
    const pencilRestY = 1.02;
    const pencilRestRot = new THREE.Euler(0.04, 0.06, 0.11);

    root.add(book1, book2, book3, pencil);

    // Track pointer parallax gently
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const resize = () => {
      const w = Math.max(container.clientWidth, 10);
      const h = Math.max(container.clientHeight, 10);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Pull back smoothly on narrow mobile viewports so nothing crops
      camera.fov = w < 380 ? 37 : 32;
      camera.position.z = w < 380 ? 11.4 : 10.6;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let smoothP = prefersReduced ? 1 : targetProgressRef.current;
    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const targetP = prefersReduced ? 1 : targetProgressRef.current;
      smoothP += (targetP - smoothP) * (prefersReduced ? 1 : 0.14);

      // Map overall scroll progress [0..1] into 4 sequential book drops:
      // Stage 1: Coral book drops (0.00 -> 0.25)
      // Stage 2: Teal book drops  (0.22 -> 0.50)
      // Stage 3: Lavender book    (0.48 -> 0.76)
      // Stage 4: Coral pencil     (0.74 -> 1.00)
      const p1Raw = clamp((smoothP - 0.0) / 0.26);
      const p2Raw = clamp((smoothP - 0.22) / 0.28);
      const p3Raw = clamp((smoothP - 0.48) / 0.28);
      const p4Raw = clamp((smoothP - 0.74) / 0.24);

      const p1 = easeDropBounce(p1Raw);
      const p2 = easeDropBounce(p2Raw);
      const p3 = easeDropBounce(p3Raw);
      const p4 = easeDropBounce(p4Raw);

      // Book 1 (Coral)
      book1.visible = p1Raw > 0.001;
      book1.position.y = book1RestY + (1 - p1) * 5.2;
      book1.position.x = 0;
      book1.rotation.set(
        book1RestRot.x + (1 - easeOutCubic(p1Raw)) * -0.45,
        book1RestRot.y + (1 - easeOutCubic(p1Raw)) * 0.28,
        book1RestRot.z + (1 - easeOutCubic(p1Raw)) * 0.35,
      );
      const bm = book1.getObjectByName("bookmark");
      if (bm) {
        bm.rotation.x = -0.14;
      }

      // Book 2 (Teal)
      book2.visible = p2Raw > 0.001;
      book2.position.y = book2RestY + (1 - p2) * 5.6;
      book2.position.x = 0;
      book2.rotation.set(
        book2RestRot.x + (1 - easeOutCubic(p2Raw)) * 0.5,
        book2RestRot.y + (1 - easeOutCubic(p2Raw)) * -0.35,
        book2RestRot.z + (1 - easeOutCubic(p2Raw)) * -0.4,
      );

      // Book 3 (Lavender)
      book3.visible = p3Raw > 0.001;
      book3.position.y = book3RestY + (1 - p3) * 6.0;
      book3.position.x = 0;
      book3.rotation.set(
        book3RestRot.x + (1 - easeOutCubic(p3Raw)) * -0.52,
        book3RestRot.y + (1 - easeOutCubic(p3Raw)) * 0.42,
        book3RestRot.z + (1 - easeOutCubic(p3Raw)) * 0.45,
      );

      // Pencil rests gently above book3 without clipping
      pencil.visible = p4Raw > 0.001;
      pencil.position.y = pencilRestY + (1 - p4) * 5.2;
      pencil.position.x = 0;
      pencil.position.z = 0.14;
      pencil.rotation.set(
        pencilRestRot.x + (1 - easeOutCubic(p4Raw)) * 0.25,
        pencilRestRot.y + (1 - easeOutCubic(p4Raw)) * -0.22,
        pencilRestRot.z + (1 - easeOutCubic(p4Raw)) * 0.45,
      );

      // Soft contact shadow intensifies smoothly as the bottom book lands
      const shadowStrength = easeOutCubic(p1Raw);
      shadowPad.material.opacity = 0.12 + shadowStrength * 0.88;
      const sScale = 0.72 + shadowStrength * 0.28;
      shadowPad.scale.set(sScale, sScale, 1);

      // Keep the entire stack rock-steady and centered (no parallax or sway)
      root.rotation.set(0, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      envTex.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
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

  if (webglError) {
    return <FallbackBooksSvg progress={progress} />;
  }

  return (
    <div
      ref={containerRef}
      className="books-3d-canvas"
      role="img"
      aria-label="3D stack of tutoring books and a pencil dropping into place as you scroll"
    />
  );
}
