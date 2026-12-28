import * as THREE from "three";
import type { EngineeringEstimate, StructureConfig } from "../types/trussline";
import {
  BaseProductModule,
  FT_TO_METERS,
  type StudioMaterialPalette,
} from "./BaseProductModule";

export class PavilionModule extends BaseProductModule {
  readonly id = "pavilion" as const;
  readonly label = "Architectural Pavilion";
  readonly shortLabel = "Pavilion";
  readonly subtitle = "Portal steel frame & skylight roof";
  readonly specPrefix = "PAVL";
  readonly baseRatePerSqFt = 210;
  readonly steelFactorPerSqFt = 19.4;
  readonly baseLeadWeeks = 12;

  estimate(config: StructureConfig): EngineeringEstimate {
    const { width, depth } = this.clampDimensions(config);
    const coverageSqFt = Math.round(width * depth);
    const bayCount = Math.max(2, Math.round(width / 6));
    const roofRows = Math.max(2, Math.round(depth / 6));
    const glassPanelCount = bayCount * roofRows;

    return this.computeBaseEstimate(config, {
      coverageSqFt,
      bayCount,
      glassPanelCount,
      glassAreaMultiplier: 1.06,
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

    group.add(this.buildPlinth(W, D, materials));

    const bayW = W / bays;
    const pitchDrop = D * 0.065;
    const colSize = 0.15 * loadScale;
    const rafterH = 0.18 * loadScale;

    const pavFloor = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.7, 0.12, D + 0.7),
      materials.wallMat
    );
    pavFloor.position.set(0, 0.06, 0);
    pavFloor.receiveShadow = true;
    pavFloor.castShadow = true;
    group.add(pavFloor);

    for (let i = 0; i <= bays; i++) {
      const x = -W / 2 + i * bayW;
      const frontH = H;
      const backH = H - pitchDrop;

      for (const [z, ch] of [
        [D / 2, frontH],
        [-D / 2, backH],
      ] as const) {
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(colSize, ch, colSize),
          materials.frameMat
        );
        col.position.set(x, 0.12 + ch / 2, z);
        col.castShadow = true;
        group.add(col);

        const basePlate = new THREE.Mesh(
          new THREE.BoxGeometry(colSize + 0.14, 0.025, colSize + 0.14),
          materials.stainlessMat
        );
        basePlate.position.set(x, 0.132, z);
        group.add(basePlate);
      }

      const roofLen = Math.hypot(D + 0.55, pitchDrop);
      const roofAngle = Math.atan2(pitchDrop, D);
      const rafter = new THREE.Mesh(
        new THREE.BoxGeometry(colSize * 0.85, rafterH, roofLen),
        materials.frameMat
      );
      rafter.position.set(x, 0.12 + (frontH + backH) / 2, 0);
      rafter.rotation.x = -roofAngle;
      rafter.castShadow = true;
      group.add(rafter);

      const gussetFront = new THREE.Mesh(
        new THREE.BoxGeometry(colSize * 0.5, 0.28, 0.28),
        materials.frameMat
      );
      gussetFront.position.set(x, 0.12 + frontH - 0.18, D / 2 - 0.16);
      group.add(gussetFront);
    }

    const frontFascia = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.5, 0.16, 0.09),
      materials.frameMat
    );
    frontFascia.position.set(0, 0.12 + H + 0.04, D / 2 + 0.26);
    frontFascia.castShadow = true;
    group.add(frontFascia);

    const backFascia = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.5, 0.16, 0.09),
      materials.frameMat
    );
    backFascia.position.set(0, 0.12 + H - pitchDrop + 0.04, -D / 2 - 0.26);
    backFascia.castShadow = true;
    group.add(backFascia);

    const roofRows = Math.max(2, Math.round(config.depthFt / 6));
    const roofAngle = Math.atan2(pitchDrop, D);
    for (let r = 1; r < roofRows; r++) {
      const frac = r / roofRows;
      const z = -D / 2 + frac * D;
      const y = 0.12 + H - pitchDrop * (1 - frac) + 0.07;
      const purlin = new THREE.Mesh(
        new THREE.BoxGeometry(W + 0.12, 0.055, 0.055),
        materials.frameMat
      );
      purlin.position.set(0, y, z);
      purlin.castShadow = true;
      group.add(purlin);
    }

    const panelW = bayW - 0.04;
    const panelD = (D + 0.4) / roofRows - 0.04;
    for (let i = 0; i < bays; i++) {
      for (let r = 0; r < roofRows; r++) {
        const cx = -W / 2 + (i + 0.5) * bayW;
        const frac = (r + 0.5) / roofRows;
        const cz = -D / 2 - 0.2 + frac * (D + 0.4);
        const cy = 0.12 + H - pitchDrop * (1 - frac) + 0.115;

        const skylight = new THREE.Mesh(
          new THREE.BoxGeometry(panelW, 0.026, panelD),
          materials.glassMat
        );
        skylight.position.set(cx, cy, cz);
        skylight.rotation.x = -roofAngle;
        skylight.receiveShadow = true;
        group.add(skylight);
      }
    }

    const finCount = Math.max(10, Math.round(config.widthFt * 0.9));
    const finH = H - pitchDrop - 0.12;
    for (let f = 1; f < finCount; f++) {
      const fx = -W / 2 + (f / finCount) * W;
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, finH, 0.18),
        materials.frameMat
      );
      fin.position.set(fx, 0.12 + finH / 2, -D / 2 + 0.02);
      fin.rotation.y = 0.22;
      fin.castShadow = true;
      group.add(fin);
    }

    const benchW = Math.min(W * 0.36, 2.4);
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(benchW, 0.44, 0.56),
      materials.travertineMat
    );
    bench.position.set(0, 0.12 + 0.22, 0.15);
    bench.castShadow = true;
    bench.receiveShadow = true;
    group.add(bench);

    return group;
  }
}
