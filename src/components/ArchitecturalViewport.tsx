import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type {
  CameraPreset,
  EngineeringEstimate,
  StructureConfig,
} from "../types/trussline";
import { getFinishMeta, getGlazingMeta, getLoadZoneMeta } from "../lib/catalog";
import { formatCompactCurrency, formatCurrency } from "../lib/estimator";
import {
  FT_TO_METERS,
  type StudioMaterialPalette,
} from "../modules/BaseProductModule";
import { productRegistry } from "../modules/ProductRegistry";

interface ArchitecturalViewportProps {
  config: StructureConfig;
  estimate: EngineeringEstimate;
}

function disposeMaterial(mat: THREE.Material) {
  const record = mat as unknown as Record<string, unknown>;
  for (const key of [
    "map",
    "normalMap",
    "roughnessMap",
    "metalnessMap",
    "aoMap",
    "emissiveMap",
    "alphaMap",
    "envMap",
  ]) {
    const tex = record[key];
    if (tex instanceof THREE.Texture) {
      tex.dispose();
    }
  }
  mat.dispose();
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry?.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach(disposeMaterial);
      } else if (mat) {
        disposeMaterial(mat);
      }
    }
  });
  group.clear();
}

function createMaterialPalette(config: StructureConfig): StudioMaterialPalette {
  const finishMeta = getFinishMeta(config.finish);
  const glazingMeta = getGlazingMeta(config.glazing);

  return {
    frameMat: new THREE.MeshStandardMaterial({
      color: new THREE.Color(finishMeta.swatchHex),
      metalness: finishMeta.metalness,
      roughness: finishMeta.roughness,
      envMapIntensity: 1.15,
    }),
    stainlessMat: new THREE.MeshStandardMaterial({
      color: 0xd8dde2,
      metalness: 0.94,
      roughness: 0.18,
      envMapIntensity: 1.3,
    }),
    travertineMat: new THREE.MeshStandardMaterial({
      color: 0xf1ece2,
      roughness: 0.86,
      metalness: 0.02,
    }),
    wallMat: new THREE.MeshStandardMaterial({
      color: 0xd9d2c5,
      roughness: 0.86,
      metalness: 0.03,
    }),
    trimMat: new THREE.MeshStandardMaterial({
      color: 0xcbc3b5,
      roughness: 0.78,
      metalness: 0.05,
    }),
    darkRevealMat: new THREE.MeshStandardMaterial({
      color: 0x26292d,
      roughness: 0.55,
      metalness: 0.25,
    }),
    glassMat: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(glazingMeta.swatchHex),
      transmission: glazingMeta.transmission,
      transparent: true,
      opacity: 1,
      roughness: glazingMeta.roughness,
      metalness: 0.05,
      ior: 1.52,
      reflectivity: 0.94,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      thickness: 0.18,
      envMapIntensity: 1.35,
      side: THREE.DoubleSide,
    }),
    spandrelMat: new THREE.MeshPhysicalMaterial({
      color:
        config.glazing === "solar-bronze"
          ? 0x3b2f24
          : config.glazing === "frosted"
            ? 0x5c6669
            : 0x212c34,
      metalness: 0.42,
      roughness: 0.09,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.5,
    }),
  };
}

export const ArchitecturalViewport: React.FC<ArchitecturalViewportProps> = ({
  config,
  estimate,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] =
    useState<CameraPreset>("three-quarter");
  const [webglFailed, setWebglFailed] = useState(false);

  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    structureGroup: THREE.Group;
    animTargetPos: THREE.Vector3 | null;
    animTargetLook: THREE.Vector3 | null;
  } | null>(null);

  const computeCameraVectors = (
    preset: CameraPreset,
    cfg: StructureConfig,
    aspect = 1.25
  ): { pos: THREE.Vector3; look: THREE.Vector3 } => {
    const W = cfg.widthFt * FT_TO_METERS;
    const D = cfg.depthFt * FT_TO_METERS;
    const H = cfg.heightFt * FT_TO_METERS;
    const narrowBoost = aspect < 1.05 ? 1.22 : 1.0;
    const radius = Math.max(W * 0.82, D * 1.2, H * 1.18, 4.6) * narrowBoost;
    const lookY = cfg.structure === "canopy" ? H * 0.58 : H * 0.48;
    const look = new THREE.Vector3(0, lookY, 0);

    if (preset === "front") {
      return {
        pos: new THREE.Vector3(0, lookY + radius * 0.2, radius * 2.45),
        look,
      };
    }
    if (preset === "top") {
      return {
        pos: new THREE.Vector3(0.01, radius * 2.55, radius * 0.75),
        look: new THREE.Vector3(0, lookY * 0.35, 0),
      };
    }
    return {
      pos: new THREE.Vector3(
        radius * 1.62,
        lookY + radius * 0.84,
        radius * 1.88
      ),
      look,
    };
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
      if (!renderer.getContext()) {
        throw new Error("WebGL context unavailable");
      }
    } catch {
      setWebglFailed(true);
      return;
    }

    setWebglFailed(false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeae7e0);
    scene.fog = new THREE.Fog(0xeae7e0, 26, 68);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 140);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Expose read-only memory telemetry on canvas for automated leak verification.
    (
      renderer.domElement as HTMLCanvasElement & {
        __trusslineGetMemory?: () => {
          geometries: number;
          textures: number;
          programs: number;
        };
      }
    ).__trusslineGetMemory = () => ({
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      programs: renderer.info.programs?.length ?? 0,
    });

    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.88;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xf5f8fc, 0xd8d1c5, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffdf8, 2.05);
    keyLight.position.set(11, 16, 13);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffebd4, 0.55);
    rimLight.position.set(-10, 9, -8);
    scene.add(rimLight);

    const floorGeo = new THREE.PlaneGeometry(140, 140);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xeae7e0,
      roughness: 0.96,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.181;
    floor.receiveShadow = true;
    scene.add(floor);

    const structureGroup = new THREE.Group();
    scene.add(structureGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.0;
    controls.maxDistance = 48;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;

    const initial = computeCameraVectors("three-quarter", config, width / height);
    camera.position.copy(initial.pos);
    controls.target.copy(initial.look);
    controls.update();

    const state = {
      scene,
      camera,
      renderer,
      controls,
      structureGroup,
      animTargetPos: null as THREE.Vector3 | null,
      animTargetLook: null as THREE.Vector3 | null,
    };
    sceneRef.current = state;

    const onControlStart = () => {
      state.animTargetPos = null;
      state.animTargetLook = null;
    };
    controls.addEventListener("start", onControlStart);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (state.animTargetPos && state.animTargetLook) {
        camera.position.lerp(state.animTargetPos, 0.12);
        controls.target.lerp(state.animTargetLook, 0.12);
        if (
          camera.position.distanceTo(state.animTargetPos) < 0.03 &&
          controls.target.distanceTo(state.animTargetLook) < 0.03
        ) {
          camera.position.copy(state.animTargetPos);
          controls.target.copy(state.animTargetLook);
          state.animTargetPos = null;
          state.animTargetLook = null;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.dispose();

      disposeGroup(structureGroup);
      floorGeo.dispose();
      floorMat.dispose();
      if (keyLight.shadow.map) {
        keyLight.shadow.map.dispose();
      }
      envRT.dispose();
      scene.environment = null;
      scene.clear();

      renderer.renderLists.dispose();
      renderer.dispose();
      renderer.forceContextLoss();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Delegate procedural geometry build cleanly to the registered ProductModule
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    disposeGroup(ctx.structureGroup);
    const activeModule = productRegistry.get(config.structure);
    const palette = createMaterialPalette(config);
    const built = activeModule.buildGeometry(config, estimate, palette);
    ctx.structureGroup.add(built);
  }, [config, estimate]);

  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    const aspect = ctx.camera.aspect || 1.25;
    const next = computeCameraVectors(cameraPreset, config, aspect);
    ctx.animTargetPos = next.pos;
    ctx.animTargetLook = next.look;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraPreset, config.structure]);

  const activeModule = productRegistry.get(config.structure);
  const finishMeta = getFinishMeta(config.finish);
  const glazingMeta = getGlazingMeta(config.glazing);
  const loadZoneMeta = getLoadZoneMeta(config.loadZone);

  if (webglFailed) {
    return (
      <section
        className="viewport-stage viewport-fallback"
        aria-label="Architectural Specification Preview (WebGL unavailable)"
      >
        <div className="viewport-fallback-card">
          <div className="viewport-fallback-kicker">
            3D Preview Unavailable (WebGL Disabled)
          </div>
          <h2 className="viewport-fallback-title">{activeModule.label}</h2>
          <p className="viewport-fallback-desc">
            Your browser does not have an active WebGL context. All parametric
            sizing, pricing, and quote submission controls remain fully active.
          </p>
          <dl className="viewport-fallback-grid">
            <div>
              <dt>Spec Code</dt>
              <dd className="mono">{estimate.specCode}</dd>
            </div>
            <div>
              <dt>Dimensions</dt>
              <dd className="mono">
                {config.widthFt}&apos; W x {config.depthFt}&apos; D x{" "}
                {config.heightFt}&apos; H
              </dd>
            </div>
            <div>
              <dt>Coverage</dt>
              <dd className="mono">{estimate.coverageSqFt} sq ft</dd>
            </div>
            <div>
              <dt>Glazing Units</dt>
              <dd className="mono">
                {estimate.glassPanelCount} units ({estimate.bayCount} bays)
              </dd>
            </div>
            <div>
              <dt>Finish / Glazing</dt>
              <dd>
                {finishMeta.label} / {glazingMeta.label}
              </dd>
            </div>
            <div>
              <dt>Load Zone</dt>
              <dd>{loadZoneMeta.label}</dd>
            </div>
            <div>
              <dt>Illustrative ROM</dt>
              <dd className="mono">
                {formatCurrency(estimate.budgetLowUsd)} -{" "}
                {formatCurrency(estimate.budgetHighUsd)}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    );
  }

  return (
    <section
      className="viewport-stage"
      aria-label="Interactive 3D Architectural Viewport"
    >
      <div ref={containerRef} className="viewport-canvas-host" />

      <div className="viewport-badge-top">
        <span className="viewport-badge-dot" aria-hidden="true" />
        <span className="viewport-badge-name">{activeModule.shortLabel}</span>
        <span className="viewport-badge-sep">·</span>
        <span className="mono">
          {config.widthFt}&apos; × {config.depthFt}&apos;
        </span>
        <span className="viewport-badge-sep">·</span>
        <span className="mono viewport-badge-price">
          {formatCompactCurrency(estimate.budgetLowUsd)}–
          {formatCompactCurrency(estimate.budgetHighUsd)}
        </span>
      </div>

      <div className="viewport-controls-bottom">
        <div
          className="camera-pills"
          role="group"
          aria-label="Camera angle presets"
        >
          {(
            [
              ["three-quarter", "3/4"],
              ["front", "Front"],
              ["top", "Top"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={
                cameraPreset === id ? "camera-pill active" : "camera-pill"
              }
              onClick={() => setCameraPreset(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="viewport-orbit-hint">
          Drag to orbit · Scroll to zoom
        </span>
      </div>
    </section>
  );
};
