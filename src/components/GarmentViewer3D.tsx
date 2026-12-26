import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import {
  GarmentAngle,
  PanelColors,
  PatternStyleId,
  StudioFabric,
  StudioLogoState,
  StudioProductTemplate,
} from '../types/studio';
import { buildPanelCanvas, buildWeaveBumpCanvas } from '../utils/fabricTextures';

interface GarmentViewer3DProps {
  product: StudioProductTemplate;
  fabric: StudioFabric;
  gsm: number;
  panels: PanelColors;
  patternId: PatternStyleId;
  logo: StudioLogoState | null;
  model3dUrl?: string;
  onFallbackTo2D?: () => void;
}

type SnapAngle = GarmentAngle | 'three-quarter';

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param || gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function disposeGroup(group: THREE.Object3D) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.map?.dispose();
          m.bumpMap?.dispose();
        }
        m.dispose();
      });
    }
  });
}

function makeRoundedTorsoShape(topW: number, waistW: number, botW: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  const halfH = h / 2;
  s.moveTo(-botW, -halfH);
  s.quadraticCurveTo(-waistW * 1.03, -halfH * 0.1, -topW, halfH - 0.12);
  s.quadraticCurveTo(-topW * 0.55, halfH + 0.04, -topW * 0.34, halfH);
  s.quadraticCurveTo(0, halfH - 0.14, topW * 0.34, halfH);
  s.quadraticCurveTo(topW * 0.55, halfH + 0.04, topW, halfH - 0.12);
  s.quadraticCurveTo(waistW * 1.03, -halfH * 0.1, botW, -halfH);
  s.closePath();
  return s;
}

export const GarmentViewer3D: React.FC<GarmentViewer3DProps> = ({
  product,
  fabric,
  gsm,
  panels,
  patternId,
  logo,
  model3dUrl,
  onFallbackTo2D,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const garmentRootRef = useRef<THREE.Group | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const targetCamRef = useRef<THREE.Vector3 | null>(null);

  const [autoSpin, setAutoSpin] = useState(true);
  const [activeSnap, setActiveSnap] = useState<SnapAngle>('three-quarter');
  const [webglLost, setWebglLost] = useState(false);
  const [loadedLogoImg, setLoadedLogoImg] = useState<HTMLImageElement | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);

  const isSoftwareGlRef = useRef(false);

  // Load uploaded/stock logo into an HTMLImageElement for 3D decal projection
  useEffect(() => {
    if (!logo?.dataUrl) {
      setLoadedLogoImg(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setLoadedLogoImg(img);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedLogoImg(null);
    };
    img.src = logo.dataUrl;
    return () => {
      cancelled = true;
    };
  }, [logo?.dataUrl]);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    isSoftwareGlRef.current = isSoftwareGl;

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EAEAEA');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(1.65, 0.55, 4.15);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    // Studio RoomEnvironment reflection map
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Three-Point Editorial Studio Lighting
    const hemi = new THREE.HemisphereLight('#FFFFFF', '#CCCCCC', 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFDF8', 1.45);
    keyLight.position.set(3.4, 5.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.radius = 4;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#DCE6F2', 0.65);
    fillLight.position.set(-4.2, 2.0, 2.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#FFFFFF', 0.95);
    rimLight.position.set(0.4, 3.6, -4.5);
    scene.add(rimLight);

    // Subtle circular monochrome studio plinth
    const floorGeo = new THREE.CylinderGeometry(1.75, 1.82, 0.06, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#DCDCDC',
      roughness: 0.9,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, -1.48, 0);
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);

    const ringGeo = new THREE.RingGeometry(1.74, 1.77, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#111111',
      roughness: 0.5,
      metalness: 0.1,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, -1.448, 0);
    scene.add(ring);

    const garmentRoot = new THREE.Group();
    scene.add(garmentRoot);
    garmentRootRef.current = garmentRoot;

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.1;
    controls.maxDistance = 6.8;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.target.set(0, -0.05, 0);
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 1.65;
    controlsRef.current = controls;

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl?.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        if (targetCamRef.current) {
          camera.position.lerp(targetCamRef.current, isSoftwareGl ? 1 : 0.14);
          if (camera.position.distanceTo(targetCamRef.current) < 0.03) {
            camera.position.copy(targetCamRef.current);
            targetCamRef.current = null;
          } else {
            renderDirty = true;
          }
        }
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);

    // Continuous smooth turntable animation on hardware WebGL
    let spinRaf = 0;
    const spinLoop = () => {
      if (!isSoftwareGl && (controls.autoRotate || targetCamRef.current)) {
        if (targetCamRef.current) {
          camera.position.lerp(targetCamRef.current, 0.12);
          if (camera.position.distanceTo(targetCamRef.current) < 0.03) {
            camera.position.copy(targetCamRef.current);
            targetCamRef.current = null;
          }
        }
        controls.update();
        renderer.render(scene, camera);
      }
      spinRaf = requestAnimationFrame(spinLoop);
    };
    if (!isSoftwareGl) {
      spinRaf = requestAnimationFrame(spinLoop);
    }

    const ro = new ResizeObserver(() => {
      const nw = Math.max(280, container.clientWidth);
      const nh = Math.max(300, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    });
    ro.observe(container);

    requestRender();

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(spinRaf);
      window.clearTimeout(frameId);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeGroup(garmentRoot);
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync auto-spin setting cleanly
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.autoRotate = !isSoftwareGlRef.current && autoSpin;
    requestRenderRef.current?.();
  }, [autoSpin]);

  // Rebuild composite 3D garment group whenever customization state changes
  useEffect(() => {
    const root = garmentRootRef.current;
    if (!root) return;

    disposeGroup(root);
    root.clear();
    setModelError(null);

    // If admin uploaded/assigned an external GLB/GLTF 3D model URL, load it instead
    if (model3dUrl) {
      const loader = new GLTFLoader();
      let cancelled = false;
      loader.load(
        model3dUrl,
        (gltf) => {
          if (cancelled) return;
          const obj = gltf.scene;
          const box = new THREE.Box3().setFromObject(obj);
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const scale = 2.4 / maxDim;
          obj.scale.setScalar(scale);
          const center = box.getCenter(new THREE.Vector3());
          obj.position.sub(center.multiplyScalar(scale));
          obj.position.y += 0.05;
          root.add(obj);
          requestRenderRef.current?.();
        },
        undefined,
        () => {
          if (!cancelled) setModelError('Custom .glb could not load; showing procedural 3D garment.');
        },
      );
      return () => {
        cancelled = true;
      };
    }

    const bumpCanvas = buildWeaveBumpCanvas(fabric.weaveType, gsm);
    const bumpTex = new THREE.CanvasTexture(bumpCanvas);
    bumpTex.wrapS = THREE.RepeatWrapping;
    bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(3, 3);

    const isHeavy = gsm >= 300;
    const isShinySynth = fabric.weaveType === 'compression' || fabric.weaveType === 'interlock';
    const bodyRoughness = isShinySynth ? 0.56 : isHeavy ? 0.92 : 0.82;
    const bumpScale = isHeavy ? 0.032 : 0.018;

    const makeMat = (
      baseHex: string,
      applyPattern = false,
      roughness = bodyRoughness,
      metalness = 0.02,
      decalAngle?: GarmentAngle,
    ) => {
      const useLogo = logo && loadedLogoImg && logo.angle === decalAngle;
      const canvas = buildPanelCanvas({
        baseHex,
        accentHex: panels.sidePanels,
        weave: fabric.weaveType,
        pattern: applyPattern ? patternId : 'solid',
        gsm,
        size: useLogo ? 512 : 256,
        decalLogo: useLogo ? logo : null,
        decalImage: useLogo ? loadedLogoImg : null,
      });
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return new THREE.MeshStandardMaterial({
        map: tex,
        bumpMap: bumpTex,
        bumpScale,
        roughness,
        metalness,
      });
    };

    const s = product.silhouette;
    const isBottom = s === 'leggings' || s === 'breeches' || s === 'fight-shorts';
    const isLongSleeve =
      s === 'hoodie' ||
      s === 'sweatshirt' ||
      s === 'jacket' ||
      s === 'tracksuit' ||
      s === 'workwear-jacket' ||
      s === 'competition-shirt' ||
      s === 'uniform-shirt';
    const isSleeveless = s === 'sports-bra';

    const castShadow = !isSoftwareGlRef.current;

    const matSleeve = makeMat(panels.sleeves, patternId !== 'solid', bodyRoughness, 0.02);
    const matCollar = makeMat(panels.collar, false, Math.min(0.95, bodyRoughness + 0.08));
    const matCuffs = makeMat(panels.cuffs, false, Math.min(0.95, bodyRoughness + 0.1));
    const matWaist = makeMat(panels.waistband, false, Math.min(0.95, bodyRoughness + 0.06));
    const matSide = makeMat(panels.sidePanels, false, bodyRoughness - 0.06);
    const matPiping = new THREE.MeshStandardMaterial({
      color: panels.piping,
      roughness: 0.32,
      metalness: 0.12,
    });
    const matStitch = new THREE.MeshStandardMaterial({
      color: panels.stitching,
      roughness: 0.72,
      metalness: 0.05,
    });

    if (isBottom) {
      // Sculpted Waistband
      const wbGeo = new THREE.CylinderGeometry(0.62, 0.64, s === 'fight-shorts' ? 0.24 : 0.28, 36);
      wbGeo.scale(1.05, 1, 0.68);
      const wb = new THREE.Mesh(wbGeo, matWaist);
      wb.position.set(0, s === 'fight-shorts' ? 0.68 : 0.96, 0);
      wb.castShadow = castShadow;
      root.add(wb);

      // Hip Block
      const hipGeo = new THREE.CylinderGeometry(0.64, 0.71, 0.44, 36);
      hipGeo.scale(1.05, 1, 0.7);
      const matBody = makeMat(panels.body, true, bodyRoughness, 0.02, 'front');
      const hip = new THREE.Mesh(hipGeo, matBody);
      hip.position.set(0, s === 'fight-shorts' ? 0.38 : 0.62, 0);
      hip.castShadow = castShadow;
      root.add(hip);

      // Front/Back leg tubes
      const legLen = s === 'fight-shorts' ? 0.85 : 1.72;
      const topR = s === 'fight-shorts' ? 0.36 : 0.33;
      const botR = s === 'fight-shorts' ? 0.39 : 0.18;
      const legY = s === 'fight-shorts' ? -0.18 : -0.44;
      [-0.36, 0.36].forEach((lx) => {
        const legGeo = new THREE.CylinderGeometry(topR, botR, legLen, 28);
        legGeo.scale(1, 1, 0.86);
        const leg = new THREE.Mesh(legGeo, matBody);
        leg.position.set(lx, legY, 0);
        leg.rotation.z = lx < 0 ? -0.04 : 0.04;
        leg.castShadow = castShadow;
        root.add(leg);

        // Side contrast panel stripe
        const stripeGeo = new THREE.BoxGeometry(0.08, legLen * 0.92, 0.12);
        const stripe = new THREE.Mesh(stripeGeo, matSide);
        stripe.position.set(lx + (lx < 0 ? -topR * 0.92 : topR * 0.92), legY, 0);
        root.add(stripe);

        // Ankle cuff for full leggings/breeches
        if (s !== 'fight-shorts') {
          const cuffGeo = new THREE.CylinderGeometry(botR * 1.03, botR * 0.96, 0.12, 24);
          const cuff = new THREE.Mesh(cuffGeo, matCuffs);
          cuff.position.set(lx * 1.09, -1.32, 0);
          root.add(cuff);
        }

        // Piping highlight
        const pipeGeo = new THREE.CylinderGeometry(0.015, 0.015, legLen * 0.9, 8);
        const pipe = new THREE.Mesh(pipeGeo, matPiping);
        pipe.position.set(lx + (lx < 0 ? -topR * 0.96 : topR * 0.96), legY, 0.06);
        root.add(pipe);
      });

      // Silicone Knee Grip patches for Equestrian Breeches
      if (s === 'breeches') {
        [-0.24, 0.24].forEach((kx) => {
          const gripGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.38, 16);
          gripGeo.scale(0.5, 1, 1);
          const grip = new THREE.Mesh(
            gripGeo,
            new THREE.MeshStandardMaterial({
              color: panels.sidePanels,
              roughness: 0.28,
              metalness: 0.15,
            }),
          );
          grip.position.set(kx, -0.58, 0.06);
          root.add(grip);
        });
      }

      // Drawcord accent
      const cordGeo = new THREE.TorusGeometry(0.06, 0.015, 8, 18);
      const cord = new THREE.Mesh(cordGeo, matPiping);
      cord.position.set(0, s === 'fight-shorts' ? 0.68 : 0.96, 0.44);
      root.add(cord);

      // Stand above plinth cleanly
      root.position.y = s === 'fight-shorts' ? 0.05 : 0.02;
    } else {
      // Sculpted Upper-Body Torso (Multi-Part Composite)
      const torsoH = isSleeveless ? 1.02 : 2.05;
      const topW = isSleeveless ? 0.64 : s === 'hoodie' || s === 'jacket' ? 0.84 : 0.78;
      const waistW = isSleeveless ? 0.56 : s === 'rashguard' ? 0.58 : 0.72;
      const botW = isSleeveless ? 0.58 : s === 'hoodie' || s === 'jacket' ? 0.74 : 0.7;

      const shape = makeRoundedTorsoShape(topW, waistW, botW, torsoH);
      const depth = isHeavy ? 0.56 : 0.48;
      const torsoGeo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelSegments: 6,
        steps: 2,
        bevelSize: 0.13,
        bevelThickness: 0.16,
      });
      torsoGeo.translate(0, 0, -depth / 2);

      const matBodyBase = makeMat(panels.body, true, bodyRoughness, 0.02);
      const torso = new THREE.Mesh(torsoGeo, matBodyBase);
      torso.position.y = isSleeveless ? 0.25 : 0.02;
      torso.castShadow = castShadow;
      torso.receiveShadow = castShadow;
      root.add(torso);

      // Front & Back crisp decal planes tightly hugging the chest & upper back
      const decalW = topW * 1.48;
      const decalH = torsoH * 0.82;
      if (logo && loadedLogoImg && (logo.angle === 'front' || logo.angle === 'back')) {
        const decalCanvas = document.createElement('canvas');
        decalCanvas.width = 512;
        decalCanvas.height = 512;
        const dctx = decalCanvas.getContext('2d');
        if (dctx) {
          const cx = (logo.x / 100) * 512;
          const cy = (logo.y / 100) * 512;
          const baseDim = 180 * logo.scale;
          const ratio = loadedLogoImg.width / Math.max(1, loadedLogoImg.height);
          const w = ratio >= 1 ? baseDim : baseDim * ratio;
          const h = ratio >= 1 ? baseDim / ratio : baseDim;
          dctx.save();
          dctx.translate(cx, cy);
          dctx.rotate((logo.rotation * Math.PI) / 180);
          if (logo.brandingMethodId === 'embroidery' || logo.brandingMethodId === 'silicone-printing') {
            dctx.shadowColor = 'rgba(0,0,0,0.45)';
            dctx.shadowBlur = 5;
            dctx.shadowOffsetY = 2;
          }
          dctx.drawImage(loadedLogoImg, -w / 2, -h / 2, w, h);
          dctx.restore();
        }
        const decalTex = new THREE.CanvasTexture(decalCanvas);
        decalTex.colorSpace = THREE.SRGBColorSpace;
        const decalMat = new THREE.MeshStandardMaterial({
          map: decalTex,
          transparent: true,
          depthWrite: false,
          roughness: logo.brandingMethodId === 'silicone-printing' ? 0.3 : 0.72,
          metalness: logo.brandingMethodId === 'embroidery' ? 0.14 : 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        });
        const decalGeo = new THREE.PlaneGeometry(decalW, decalH);
        const decal = new THREE.Mesh(decalGeo, decalMat);
        if (logo.angle === 'front') {
          decal.position.set(0, isSleeveless ? 0.25 : 0.05, depth / 2 + 0.168);
        } else {
          decal.position.set(0, isSleeveless ? 0.25 : 0.05, -(depth / 2 + 0.168));
          decal.rotation.y = Math.PI;
        }
        root.add(decal);
      }

      // Side Panels (Athletic Contour Blocks)
      [-1, 1].forEach((dir) => {
        const spGeo = new THREE.BoxGeometry(0.11, torsoH * 0.9, depth * 0.78);
        const sp = new THREE.Mesh(spGeo, matSide);
        sp.position.set(dir * (waistW + 0.065), isSleeveless ? 0.25 : -0.02, 0);
        sp.castShadow = castShadow;
        root.add(sp);

        // Contrast Piping seam along side panel front/back
        const pGeo = new THREE.CylinderGeometry(0.016, 0.016, torsoH * 0.92, 8);
        const pFront = new THREE.Mesh(pGeo, matPiping);
        pFront.position.set(dir * (waistW + 0.11), isSleeveless ? 0.25 : -0.02, depth * 0.39);
        root.add(pFront);
      });

      // Hem / Waistband Ribbing
      const hemGeo = new THREE.CylinderGeometry(botW * 1.15, botW * 1.11, isSleeveless ? 0.18 : 0.22, 36);
      hemGeo.scale(1, 1, (depth + 0.28) / (botW * 2.24));
      const hem = new THREE.Mesh(hemGeo, isSleeveless ? matWaist : matCuffs);
      hem.position.set(0, isSleeveless ? -0.28 : -1.04, 0);
      hem.castShadow = castShadow;
      root.add(hem);

      // Collar / Neckband
      if (s === 'polo' || s === 'uniform-shirt' || s === 'competition-shirt' || s === 'workwear-jacket') {
        const collarGeo = new THREE.TorusGeometry(0.32, 0.065, 14, 32);
        collarGeo.rotateX(Math.PI * 0.48);
        collarGeo.scale(1.06, 1, 0.85);
        const collar = new THREE.Mesh(collarGeo, matCollar);
        collar.position.set(0, 1.07, -0.01);
        root.add(collar);
      } else if (!isSleeveless) {
        const neckGeo = new THREE.TorusGeometry(0.28, 0.055, 12, 32);
        neckGeo.rotateX(Math.PI * 0.5);
        neckGeo.scale(1.08, 1, 0.8);
        const neck = new THREE.Mesh(neckGeo, matCollar);
        neck.position.set(0, 1.05, 0);
        root.add(neck);
      }

      // Hood & Drawstrings for Hoodies
      if (s === 'hoodie') {
        const hoodGeo = new THREE.SphereGeometry(0.42, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65);
        hoodGeo.scale(1.05, 1.12, 1.18);
        const hood = new THREE.Mesh(hoodGeo, matCollar);
        hood.position.set(0, 1.02, -0.22);
        hood.rotation.x = -0.35;
        hood.castShadow = castShadow;
        root.add(hood);

        // Drawstrings
        [-0.08, 0.08].forEach((dx) => {
          const dsGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.56, 8);
          const ds = new THREE.Mesh(dsGeo, matPiping);
          ds.position.set(dx, 0.72, depth / 2 + 0.16);
          root.add(ds);
        });

        // Kangaroo Pocket
        const pocketGeo = new THREE.BoxGeometry(0.92, 0.48, 0.08);
        const pocket = new THREE.Mesh(pocketGeo, makeMat(panels.body, false, bodyRoughness + 0.04));
        pocket.position.set(0, -0.46, depth / 2 + 0.16);
        root.add(pocket);
      }

      // Metallic Zipper Strip on Jackets / Tracksuits / Workwear Jackets
      if (s === 'jacket' || s === 'tracksuit' || s === 'workwear-jacket') {
        const zipMat = new THREE.MeshStandardMaterial({
          color: '#D4D4D8',
          roughness: 0.25,
          metalness: 0.85,
        });
        const zipGeo = new THREE.BoxGeometry(0.032, torsoH * 0.96, 0.04);
        const zip = new THREE.Mesh(zipGeo, zipMat);
        zip.position.set(0, 0.02, depth / 2 + 0.16);
        root.add(zip);
      }

      // Reflective safety chest band on Workwear Jacket
      if (s === 'workwear-jacket') {
        const refGeo = new THREE.BoxGeometry(topW * 2.02, 0.14, depth + 0.34);
        const refMat = new THREE.MeshStandardMaterial({
          color: '#E5E7EB',
          roughness: 0.24,
          metalness: 0.65,
        });
        const ref = new THREE.Mesh(refGeo, refMat);
        ref.position.set(0, -0.18, 0);
        root.add(ref);
      }

      // Shoulder Stitch Lines
      [-1, 1].forEach((dir) => {
        const stGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.56, 6);
        stGeo.rotateZ(Math.PI / 2);
        const st = new THREE.Mesh(stGeo, matStitch);
        st.position.set(dir * 0.54, 1.03, depth / 2 + 0.11);
        root.add(st);
      });

      // Sleeves (or shoulder straps for sports-bra / stringer)
      if (!isSleeveless) {
        const sleeveLen = isLongSleeve ? 1.56 : 0.62;
        const sleeveTopR = isLongSleeve ? 0.27 : 0.25;
        const sleeveBotR = isLongSleeve ? 0.17 : 0.21;
        const tilt = isLongSleeve ? 0.44 : 0.66;

        [-1, 1].forEach((dir) => {
          const sGroup = new THREE.Group();
          sGroup.position.set(dir * (topW + 0.02), 0.78, 0);
          sGroup.rotation.z = dir * -tilt;

          const sGeo = new THREE.CylinderGeometry(sleeveTopR, sleeveBotR, sleeveLen, 24);
          sGeo.translate(0, -sleeveLen / 2, 0);
          const sMesh = new THREE.Mesh(sGeo, matSleeve);
          sMesh.castShadow = castShadow;
          sGroup.add(sMesh);

          // Sleeve Cuff Band
          const cuffGeo = new THREE.CylinderGeometry(sleeveBotR * 1.04, sleeveBotR * 0.98, 0.13, 24);
          const cuff = new THREE.Mesh(cuffGeo, matCuffs);
          cuff.position.set(0, -sleeveLen, 0);
          sGroup.add(cuff);

          // Shoulder Piping Trim
          const pipeRingGeo = new THREE.TorusGeometry(sleeveTopR * 1.03, 0.014, 8, 24);
          pipeRingGeo.rotateX(Math.PI / 2);
          const pipeRing = new THREE.Mesh(pipeRingGeo, matPiping);
          pipeRing.position.set(0, -0.02, 0);
          sGroup.add(pipeRing);

          root.add(sGroup);
        });
      } else {
        // Athletic Straps
        [-0.44, 0.44].forEach((sx) => {
          const strapGeo = new THREE.TorusGeometry(0.32, 0.068, 12, 24, Math.PI);
          strapGeo.rotateY(Math.PI / 2);
          const strap = new THREE.Mesh(strapGeo, matSleeve);
          strap.position.set(sx, 0.76, 0);
          strap.castShadow = castShadow;
          root.add(strap);
        });
      }
    }

    requestRenderRef.current?.();
  }, [product, fabric, gsm, panels, patternId, logo, loadedLogoImg, model3dUrl]);

  const snapCamera = (snap: SnapAngle) => {
    setActiveSnap(snap);
    setAutoSpin(false);
    const dist = 4.35;
    if (snap === 'front') targetCamRef.current = new THREE.Vector3(0, 0.18, dist);
    else if (snap === 'back') targetCamRef.current = new THREE.Vector3(0, 0.18, -dist);
    else if (snap === 'left') targetCamRef.current = new THREE.Vector3(-dist, 0.18, 0);
    else if (snap === 'right') targetCamRef.current = new THREE.Vector3(dist, 0.18, 0);
    else targetCamRef.current = new THREE.Vector3(1.65, 0.55, 4.15);
    requestRenderRef.current?.();
  };

  const adjustZoom = (factor: number) => {
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;
    const dir = cam.position.clone().sub(controls.target);
    const nextLen = Math.max(2.1, Math.min(6.8, dir.length() * factor));
    dir.normalize().multiplyScalar(nextLen);
    targetCamRef.current = controls.target.clone().add(dir);
    requestRenderRef.current?.();
  };

  if (webglLost) {
    return (
      <div className="flex aspect-[1/1] w-full flex-col items-center justify-center bg-[#EDEDED] p-6 text-center">
        <p className="text-xs font-semibold text-black uppercase">3D WebGL Context Unavailable</p>
        <p className="mt-1 max-w-xs text-[11px] text-[#555555]">
          Your browser paused 3D hardware acceleration. Switch to crisp 2D Flat Technical View to keep designing.
        </p>
        {onFallbackTo2D && (
          <button
            type="button"
            onClick={onFallbackTo2D}
            className="mt-4 h-9 cursor-pointer bg-black px-4 text-xs font-semibold text-white uppercase"
          >
            Open 2D View
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative aspect-[1/1] w-full overflow-hidden bg-[#EAEAEA]">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top HUD Readout */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 bg-white/90 px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.1em] text-black uppercase backdrop-blur-sm">
        <span>3D Studio</span>
        <span aria-hidden="true">·</span>
        <span>{fabric.name}</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{gsm} GSM</span>
      </div>

      {modelError && (
        <div className="pointer-events-none absolute top-11 left-3 bg-black/80 px-2.5 py-1 text-[10px] text-white">
          {modelError}
        </div>
      )}

      {/* Quick Angle Snap Bar */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 bg-black/85 p-1 backdrop-blur-sm">
          {(
            [
              ['three-quarter', '3/4'],
              ['front', 'Front'],
              ['back', 'Back'],
              ['left', 'Left'],
              ['right', 'Right'],
            ] as [SnapAngle, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => snapCamera(id)}
              className={`cursor-pointer px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors ${
                activeSnap === id ? 'bg-white text-black' : 'text-neutral-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-black/85 p-1 backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-white hover:bg-white/20"
            title={autoSpin ? 'Pause auto-spin' : 'Resume auto-spin'}
            aria-label={autoSpin ? 'Pause auto-spin' : 'Resume auto-spin'}
          >
            {autoSpin ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.82)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-white hover:bg-white/20"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(1.22)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-white hover:bg-white/20"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => snapCamera('three-quarter')}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-white hover:bg-white/20"
            title="Reset view"
            aria-label="Reset view"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
