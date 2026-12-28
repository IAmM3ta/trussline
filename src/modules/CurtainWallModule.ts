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
      new THREE.BoxGeometry(W + 0.8, 0.28, wallDepth + 0.5),
      materials.wallMat
    );
    roofSlab.position.set(0, H + 0.34, -wallDepth / 2 + 0.1);
    roofSlab.castShadow = true;
    roofSlab.receiveShadow = true;
    group.add(roofSlab);

    const frontZ = 0.28;
    for (let i = 0; i <= bays; i++) {
      const x = -W / 2 + i * bayW;
      const mullion = new THREE.Mesh(
        new THREE.BoxGeometry(mullionW, H, mullionD),
        materials.frameMat
      );
      mullion.position.set(x, H / 2 + 0.24, frontZ);
      mullion.castShadow = true;
      group.add(mullion);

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

    // Match rendered vertical glazing tiers 1:1 with estimate.glassPanelCount.
    const verticalTiers = config.heightFt >= 15 ? 4 : 3;
    const spandrelLowH = H * 0.22;
    const spandrelTopH = H * 0.22;
    const visionTotalH = H * 0.56;

    const transomYs =
      verticalTiers === 4
        ? [
            0.24,
            0.24 + spandrelLowH,
            0.24 + spandrelLowH + visionTotalH / 2,
            0.24 + spandrelLowH + visionTotalH,
            0.24 + H - 0.04,
          ]
        : [
            0.24,
            0.24 + spandrelLowH,
            0.24 + spandrelLowH + visionTotalH,
            0.24 + H - 0.04,
          ];

    for (const ty of transomYs) {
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
      lowSpandrel.name = "glazing-panel";
      lowSpandrel.position.set(cx, 0.24 + spandrelLowH / 2, frontZ + 0.04);
      group.add(lowSpandrel);

      if (verticalTiers === 4) {
        const halfVisionH = visionTotalH / 2;
        const lowerVision = new THREE.Mesh(
          new THREE.BoxGeometry(paneW, halfVisionH - 0.075, 0.028),
          materials.glassMat
        );
        lowerVision.name = "glazing-panel";
        lowerVision.position.set(
          cx,
          0.24 + spandrelLowH + halfVisionH / 2,
          frontZ + 0.04
        );
        group.add(lowerVision);

        const upperVision = new THREE.Mesh(
          new THREE.BoxGeometry(paneW, halfVisionH - 0.075, 0.028),
          materials.glassMat
        );
        upperVision.name = "glazing-panel";
        upperVision.position.set(
          cx,
          0.24 + spandrelLowH + halfVisionH + halfVisionH / 2,
          frontZ + 0.04
        );
        group.add(upperVision);
      } else {
        const vision = new THREE.Mesh(
          new THREE.BoxGeometry(paneW, visionTotalH - 0.075, 0.028),
          materials.glassMat
        );
        vision.name = "glazing-panel";
        vision.position.set(
          cx,
          0.24 + spandrelLowH + visionTotalH / 2,
          frontZ + 0.04
        );
        group.add(vision);
      }

      const topSpandrel = new THREE.Mesh(
        new THREE.BoxGeometry(paneW, spandrelTopH - 0.085, 0.032),
        materials.spandrelMat
      );
      topSpandrel.name = "glazing-panel";
      topSpandrel.position.set(
        cx,
        0.24 + spandrelLowH + visionTotalH + spandrelTopH / 2,
        frontZ + 0.04
      );
      group.add(topSpandrel);
    }

    return group;
  }
}
