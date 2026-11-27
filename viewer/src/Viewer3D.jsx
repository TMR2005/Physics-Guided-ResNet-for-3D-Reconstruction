import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader.js";

const RESULTS = "/results/";

function loadPLY(url) {
  return new Promise((resolve, reject) => new PLYLoader().load(url, resolve, undefined, reject));
}
async function loadJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
  return r.json();
}
function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
}

// Apply the current UI settings to whatever is loaded.
function applyLive(c, live) {
  const o = c.objs || {};
  const base = (c.size || 1) / 700;
  if (o.dense) {
    o.dense.visible = live.layers.dense;
    o.dense.material.size = base * live.pointSize;
  }
  if (o.sparse) {
    o.sparse.visible = live.layers.sparse;
    o.sparse.material.size = base * live.pointSize * 3;
  }
  if (o.mesh) {
    o.mesh.visible = live.layers.mesh;
    o.mesh.material.wireframe = live.wireframe;
  }
  if (o.frustums) o.frustums.visible = live.layers.cameras;
  if (o.trajectory) o.trajectory.visible = live.layers.trajectory;
}

export default function Viewer3D({ files, layers, pointSize, wireframe, background, playing, resetKey, onStatus, onPlayEnd }) {
  const mountRef = useRef(null);
  const ctx = useRef({ objs: {}, tour: [], tourT: 0, size: 1 });
  const live = useRef({});
  live.current = { layers, pointSize, wireframe, playing, onPlayEnd };

  // ---- one-time scene setup
  useEffect(() => {
    const mount = mountRef.current;
    const c = ctx.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.01, 1000);
    camera.position.set(0, 1, 2.5);
    scene.add(camera);
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    scene.add(new THREE.HemisphereLight(0xddeeff, 0x112233, 0.8));
    const headlight = new THREE.DirectionalLight(0xffffff, 1.2);
    headlight.position.set(1, 2, 2.5);
    camera.add(headlight);
    const fillLight = new THREE.DirectionalLight(0x6699bb, 0.6);
    fillLight.position.set(-2, -1, -1);
    scene.add(fillLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.screenSpacePanning = true;
    // left = rotate, wheel = zoom, right (or middle) = pan
    controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN };

    Object.assign(c, { renderer, scene, camera, controls });

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    let raf = 0;
    let last = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (live.current.playing && c.tour.length > 1) {
        c.tourT += dt * 1.5; // cameras per second
        const i = Math.floor(c.tourT);
        if (i >= c.tour.length - 1) {
          live.current.onPlayEnd && live.current.onPlayEnd();
        } else {
          const f = c.tourT - i;
          const a = c.tour[i];
          const b = c.tour[i + 1];
          camera.position.lerpVectors(a.pos, b.pos, f);
          const target = new THREE.Vector3().lerpVectors(a.target, b.target, f);
          camera.lookAt(target);
          controls.target.copy(target);
        }
      } else {
        controls.update();
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      if (c.root) disposeTree(c.root);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  // ---- (re)load files when the selected scene/variant changes
  useEffect(() => {
    const c = ctx.current;
    let cancelled = false;
    if (c.root) {
      c.scene.remove(c.root);
      disposeTree(c.root);
      c.root = null;
      c.objs = {};
      c.tour = [];
    }
    if (!files) {
      onStatus({ text: "No files for this variant", error: true });
      return;
    }

    (async () => {
      onStatus({ text: "Loading 3D files...", loading: true });
      const root = new THREE.Group();
      root.rotation.x = Math.PI; // COLMAP world is y-down; flip so the scene is upright
      const objs = {};
      const problems = [];
      const info = [];
      let camData = null;

      const jobs = [];
      if (files.dense) {
        jobs.push(loadPLY(RESULTS + files.dense).then((g) => {
          const hasColor = !!g.getAttribute("color");
          objs.dense = new THREE.Points(g, new THREE.PointsMaterial({
            size: 0.01, sizeAttenuation: true, vertexColors: hasColor, color: hasColor ? 0xffffff : 0x9fd3ff,
          }));
          info.push(`dense ${g.getAttribute("position").count.toLocaleString()} pts`);
        }).catch((e) => problems.push(`dense: ${e.message || e}`)));
      }
      if (files.sparse) {
        jobs.push(loadPLY(RESULTS + files.sparse).then((g) => {
          const hasColor = !!g.getAttribute("color");
          objs.sparse = new THREE.Points(g, new THREE.PointsMaterial({
            size: 0.02, sizeAttenuation: true, vertexColors: hasColor, color: hasColor ? 0xffffff : 0xffcc66,
          }));
          info.push(`sparse ${g.getAttribute("position").count.toLocaleString()} pts`);
        }).catch((e) => problems.push(`sparse: ${e.message || e}`)));
      }
      if (files.mesh) {
        jobs.push(loadPLY(RESULTS + files.mesh).then((g) => {
          if (!g.getAttribute("normal")) g.computeVertexNormals();
          const hasColor = !!g.getAttribute("color");
          objs.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
            vertexColors: hasColor,
            color: hasColor ? 0xffffff : 0x7aa9c2,
            roughness: 0.38,
            metalness: 0.12,
            side: THREE.DoubleSide,
            flatShading: false,
          }));
          const tris = g.index ? g.index.count / 3 : g.getAttribute("position").count / 3;
          info.push(`mesh ${Math.round(tris).toLocaleString()} tris`);
        }).catch((e) => problems.push(`mesh: ${e.message || e}`)));
      }
      if (files.cameras) {
        jobs.push(loadJSON(RESULTS + files.cameras).then((d) => { camData = d; })
          .catch((e) => problems.push(`cameras: ${e.message || e}`)));
      }
      await Promise.all(jobs);
      if (cancelled) return;

      if (camData && camData.cameras && camData.cameras.length) {
        const seg = [];
        const line = [];
        for (const cam of camData.cameras) {
          const C = cam.center;
          const K = cam.corners;
          for (let k = 0; k < 4; k++) {
            seg.push(...C, ...K[k]);                 // center -> corner
            seg.push(...K[k], ...K[(k + 1) % 4]);     // corner loop
          }
          line.push(...C);
        }
        const fg = new THREE.BufferGeometry();
        fg.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
        objs.frustums = new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ color: 0xffd166 }));
        const lg = new THREE.BufferGeometry();
        lg.setAttribute("position", new THREE.Float32BufferAttribute(line, 3));
        objs.trajectory = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xff6b6b }));
        info.push(`${camData.cameras.length} cameras`);
      }

      Object.values(objs).forEach((o) => root.add(o));
      if (!Object.keys(objs).length) {
        onStatus({ text: "Nothing could be loaded. " + problems.join(" | "), error: true });
        return;
      }
      c.scene.add(root);
      c.root = root;
      c.objs = objs;

      // fit: centre on the cloud (or mesh/cameras) and frame it
      root.updateMatrixWorld(true);
      const fitObj = objs.dense || objs.mesh || objs.sparse || objs.frustums;
      const box = new THREE.Box3().setFromObject(fitObj);
      const centre = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3()).length() || 1;
      root.position.sub(centre);
      root.updateMatrixWorld(true);
      c.size = size;
      c.camera.near = size / 1000;
      c.camera.far = size * 50;
      c.camera.updateProjectionMatrix();
      c.home = { pos: new THREE.Vector3(0, size * 0.35, size * 0.9), target: new THREE.Vector3() };
      c.camera.position.copy(c.home.pos);
      c.controls.target.copy(c.home.target);
      c.controls.update();

      // camera tour in world space
      c.tour = [];
      c.tourT = 0;
      if (camData) {
        for (const cam of camData.cameras) {
          const pos = new THREE.Vector3(...cam.center).applyMatrix4(root.matrixWorld);
          const dir = new THREE.Vector3(...cam.forward).transformDirection(root.matrixWorld);
          c.tour.push({ pos, target: pos.clone().addScaledVector(dir, size * 0.25) });
        }
      }

      applyLive(c, live.current);
      onStatus({ text: info.join("  |  "), warn: problems.length ? problems.join(" | ") : null });
    })().catch((e) => onStatus({ text: `Load failed: ${e.message || e}`, error: true }));

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);

  // ---- UI settings
  useEffect(() => {
    applyLive(ctx.current, { layers, pointSize, wireframe });
  }, [layers, pointSize, wireframe]);

  useEffect(() => {
    ctx.current.scene.background = new THREE.Color(background);
  }, [background]);

  // ---- camera reset
  useEffect(() => {
    const c = ctx.current;
    if (c.home) {
      c.camera.position.copy(c.home.pos);
      c.controls.target.copy(c.home.target);
      c.controls.update();
    }
  }, [resetKey]);

  // ---- fly-through start/stop
  useEffect(() => {
    const c = ctx.current;
    if (playing) {
      if (c.tour.length < 2) {
        live.current.onPlayEnd && live.current.onPlayEnd();
        return;
      }
      c.tourT = 0;
      c.controls.enabled = false;
    } else {
      c.controls.enabled = true;
      if (c.home) {
        c.camera.position.copy(c.home.pos);
        c.controls.target.copy(c.home.target);
        c.controls.update();
      }
    }
  }, [playing]);

  return <div className="canvas-mount" ref={mountRef} />;
}
