import * as THREE from "three";
import type { EngineeringEstimate, StructureConfig } from "../types/trussline";
import {
  BaseProductModule,
  FT_TO_METERS,
  type StudioMaterialPalette,
} from "./BaseProductModule";

export class CurtainWallModule extends BaseProductModule {
  readonly id = "curtain-wall" as const;
  readonly label = "Curtain-Wall Bay";
  readonly shortLabel = "Curtain Wall";
  readonly subtitle = "Unitized mullions & spandrel glass";
  readonly specPrefix = "CWAL";
  readonly baseRatePerSqFt = 184;
  readonly steelFactorPerSqFt = 16.2;
  readonly baseLeadWeeks = 10;

  estimate(config: StructureConfig): EngineeringEstimate {
    const { width, height } = this.clampDimensions(config);
    const coverageSqFt = Math.round(width * height);
    const bayCount = Math.max(2, Math.round(width / 5));
    const verticalTiers = height >= 15 ? 4 : 3;
    const glassPanelCount = bayCount * verticalTiers;

    return this.computeBaseEstimate(config, {
      coverageSqFt,
      bayCount,
      glassPanelCount,
    });
  }

  buildGeometry(
    config: StructureConfig,
    estimate: EngineeringEstimate,
    materials: StudioMaterialPalette
  ): THREE.Group {
    const group = new THREE.Group();
    const W = config.widthFt * FT_TO_METERS;
    const D = config.depthFt * FT_TO_METERS;
    const H = config.heightFt * FT_TO_METERS;
    const bays = estimate.bayCount;
    const loadScale = this.getLoadScale(config);

    group.add(this.buildPlinth(W, Math.max(D, 3.0), materials));

    const wallDepth = Math.min(D * 0.42, 2.2);
    const bayW = W / bays;
    const mullionW = 0.075 * loadScale;
    const mullionD = 0.22 * loadScale;

    const floorSlab = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.8, 0.24, wallDepth + 0.5),
      materials.wallMat
    );
    floorSlab.position.set(0, 0.12, -wallDepth / 2 + 0.1);
    floorSlab.castShadow = true;
    floorSlab.receiveShadow = true;
    group.add(floorSlab);

    const roofSlab = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.8, 0.34, wallDepth + 0.55),
      materials.wallMat
    );
    roofSlab.position.set(0, H + 0.17, -wallDepth / 2 + 0.1);
    roofSlab.castShadow = true;
    roofSlab.receiveShadow = true;
    group.add(roofSlab);

    const parapetCap = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.88, 0.07, wallDepth + 0.62),
      materials.frameMat
    );
    parapetCap.position.set(0, H + 0.375, -wallDepth / 2 + 0.1);
    group.add(parapetCap);

    const interiorBack = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.4, H, 0.16),
      materials.wallMat
    );
    interiorBack.position.set(0, H / 2, -wallDepth + 0.25);
    interiorBack.receiveShadow = true;
    group.add(interiorBack);

    const frontZ = 0.22;

    for (let i = 0; i <= bays; i++) {
      const x = -W / 2 + i * bayW;

      const mullion = new THREE.Mesh(
        new THREE.BoxGeometry(mullionW, H, mullionD),
        materials.frameMat
      );
      mullion.position.set(x, H / 2 + 0.12, frontZ);
      mullion.castShadow = true;
      group.add(mullion);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(mullionW * 0.72, H, 0.045),
        materials.stainlessMat
      );
      cap.position.set(x, H / 2 + 0.12, frontZ + mullionD / 2 + 0.02);
      group.add(cap);

      if (i === 0 || i === bays || i % 2 === 0) {
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(0.11 * loadScale, H - 0.12, 0.16 * loadScale),
          materials.frameMat
        );
        col.position.set(x, H / 2 + 0.12, frontZ - 0.28);
        col.castShadow = true;
        group.add(col);

        const basePlate = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.025, 0.32),
          materials.stainlessMat
        );
        basePlate.position.set(x, 0.252, frontZ - 0.28);
        group.add(basePlate);
      }
    }

    const spandrelLowH = H * 0.22;
    const visionH = H * 0.56;
    const spandrelTopH = H * 0.22;
    for (const ty of [
      0.24,
      0.24 + spandrelLowH,
      0.24 + spandrelLowH + visionH,
      0.24 + H - 0.04,
    ]) {
      const transom = new THREE.Mesh(
        new THREE.BoxGeometry(W + mullionW, 0.075, mullionD * 0.92),
        materials.frameMat
      );
      transom.position.set(0, ty, frontZ);
      transom.castShadow = true;
      group.add(transom);
    }

    for (let i = 0; i < bays; i++) {
      const cx = -W / 2 + (i + 0.5) * bayW;
      const paneW = bayW - mullionW - 0.012;

      const lowSpandrel = new THREE.Mesh(
        new THREE.BoxGeometry(paneW, spandrelLowH - 0.075, 0.032),
        materials.spandrelMat
      );
      lowSpandrel.position.set(cx, 0.24 + spandrelLowH / 2, frontZ + 0.04);
      group.add(lowSpandrel);

      const vision = new THREE.Mesh(
        new THREE.BoxGeometry(paneW, visionH - 0.075, 0.028),
        materials.glassMat
      );
      vision.position.set(cx, 0.24 + spandrelLowH + visionH / 2, frontZ + 0.04);
      group.add(vision);

      const topSpandrel = new THREE.Mesh(
        new THREE.BoxGeometry(paneW, spandrelTopH - 0.085, 0.032),
        materials.spandrelMat
      );
      topSpandrel.position.set(
        cx,
        0.24 + spandrelLowH + visionH + spandrelTopH / 2,
        frontZ + 0.04
      );
      group.add(topSpandrel);
    }

    return group;
  }
}
