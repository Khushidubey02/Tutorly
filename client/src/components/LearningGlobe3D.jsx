import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

function createGlobeMapTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");

  // Deep midnight-indigo ocean
  ctx.fillStyle = "#191c42";
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle latitude/longitude grid lines
  ctx.strokeStyle = "rgba(165, 180, 252, 0.14)";
  ctx.lineWidth = 1.2;
  for (let x = 0; x < 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Stylized muted gold/sand continents
  ctx.fillStyle = "#d4b475";
  const continents = [
    [185, 152, 92, 58, -0.2],
    [255, 296, 56, 84, 0.15],
    [515, 154, 106, 56, 0.1],
    [555, 272, 68, 86, -0.08],
    [715, 174, 128, 68, 0.05],
    [835, 342, 64, 42, -0.15],
  ];
  for (const [cx, cy, rx, ry, rot] of continents) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle crisp outline highlight
  ctx.strokeStyle = "rgba(255, 244, 214, 0.45)";
  ctx.lineWidth = 2;
  for (const [cx, cy, rx, ry, rot] of continents) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function latLonToVec3(latDeg, lonDeg, radius) {
  const phi = ((90 - latDeg) * Math.PI) / 180;
  const theta = ((lonDeg + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

/**
 * Interactive 3D Connected Learning Globe with brass meridian ring,
 * glowing tutor/student pin beacons, and orbital connection arcs.
 */
export default function LearningGlobe3D() {
  const containerRef = useRef(null);
  const [fallback, setFallback] = useState(false);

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
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.48;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0.45, 5.4);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.HemisphereLight("#eef2ff", "#1e1b4b", 0.85));
    const key = new THREE.DirectionalLight("#fff5e6", 1.9);
    key.position.set(4.5, 4.2, 5.0);
    scene.add(key);
    const rim = new THREE.DirectionalLight("#a78bfa", 1.2);
    rim.position.set(-4.5, -1.5, -3.5);
    scene.add(rim);

    const root = new THREE.Group();
    scene.add(root);

    // Subtle brushed-brass meridian ring
    const brassMat = new THREE.MeshStandardMaterial({
      color: "#c9a45c",
      roughness: 0.25,
      metalness: 0.88,
    });
    const meridian = new THREE.Mesh(
      new THREE.TorusGeometry(1.74, 0.028, 16, 80),
      brassMat,
    );
    meridian.rotation.z = -0.35;
    meridian.rotation.y = 0.22;
    root.add(meridian);

    // Globe sphere with axial tilt
    const globeGroup = new THREE.Group();
    globeGroup.rotation.z = 0.35;
    root.add(globeGroup);

    const radius = 1.48;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 56, 56),
      new THREE.MeshStandardMaterial({
        map: createGlobeMapTexture(),
        roughness: 0.36,
        metalness: 0.12,
      }),
    );
    globeGroup.add(sphere);

    // Soft atmospheric rim shell
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.07, 40, 40),
      new THREE.MeshBasicMaterial({
        color: "#6366f1",
        transparent: true,
        opacity: 0.1,
        side: THREE.BackSide,
      }),
    );
    globeGroup.add(halo);

    // Glowing city tutor pin beacons & connecting orbital arcs
    const pins = [
      [28.6, 77.2, "#fbbf24"], // Delhi
      [19.0, 72.8, "#f97352"], // Mumbai
      [12.9, 77.6, "#38bdf8"], // Bengaluru
      [51.5, -0.1, "#a78bfa"], // London
      [40.7, -74.0, "#f97352"], // New York
      [1.3, 103.8, "#fbbf24"], // Singapore
      [35.7, 139.7, "#38bdf8"], // Tokyo
    ];

    const pinVecs = [];
    for (const [lat, lon, color] of pins) {
      const pos = latLonToVec3(lat, lon, radius + 0.015);
      pinVecs.push(pos);
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 16, 16),
        new THREE.MeshBasicMaterial({ color }),
      );
      dot.position.copy(pos);
      globeGroup.add(dot);

      const pulse = new THREE.Mesh(
        new THREE.RingGeometry(0.075, 0.105, 24),
        new THREE.MeshBasicMaterial({
          color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65,
        }),
      );
      pulse.position.copy(pos);
      pulse.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(pulse);
    }

    // Smooth curved connection arcs between tutor hubs
    const pairs = [
      [0, 3],
      [0, 5],
      [1, 2],
      [3, 4],
      [5, 6],
      [2, 5],
    ];
    for (const [a, b] of pairs) {
      const vA = pinVecs[a];
      const vB = pinVecs[b];
      const mid = vA
        .clone()
        .add(vB)
        .multiplyScalar(0.5)
        .normalize()
        .multiplyScalar(radius + 0.42);
      const curve = new THREE.QuadraticBezierCurve3(vA, mid, vB);
      const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.011, 8, false);
      const arc = new THREE.Mesh(
        tubeGeo,
        new THREE.MeshBasicMaterial({
          color: "#a5b4fc",
          transparent: true,
          opacity: 0.6,
        }),
      );
      globeGroup.add(arc);
    }

    // Gentle pointer tilt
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
      camera.fov = w < 360 ? 39 : 34;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const clock = new THREE.Clock();
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = prefersReduced ? 0 : clock.getElapsedTime();
      globeGroup.rotation.y = -1.6 + t * 0.22;
      root.rotation.x += (py * 0.14 - root.rotation.x) * 0.06;
      root.rotation.y += (px * 0.18 - root.rotation.y) * 0.06;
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
      <div className="globe-fallback" aria-hidden="true">
        <span>Global &amp; Nearby Tutors</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="globe-3d-canvas"
      role="img"
      aria-label="Interactive 3D globe connecting online and nearby tutors"
    />
  );
}
