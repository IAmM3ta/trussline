import * as THREE from "three";
import type { EngineeringEstimate, StructureConfig } from "../types/trussline";
import {
  BaseProductModule,
  FT_TO_METERS,
  type StudioMaterialPalette,
} from "./BaseProductModule";

export class CanopyModule extends BaseProductModule {
  readonly id = "canopy" as const;
  readonly label = "Cantilevered Canopy";
  readonly shortLabel = "Canopy";
  readonly subtitle = "Point-fixed glass & tension rods";
  readonly specPrefix = "CNPY";
  readonly baseRatePerSqFt = 158;
  readonly steelFactorPerSqFt = 14.5;
  readonly baseLeadWeeks = 8;

  estimate(config: StructureConfig): EngineeringEstimate {
    const { width, depth } = this.clampDimensions(config);
    const coverageSqFt = Math.round(width * depth);
    const bayCount = Math.max(2, Math.round(width / 6));
    const depthRows = Math.max(2, Math.round(depth / 5));
    const glassPanelCount = bayCount * depthRows;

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

    group.add(this.buildPlinth(W, D, materials));

    const wallZ = -D / 2 - 0.22;
    const wallW = W + 2.0;
    const wallH = H + 2.2;

    // Rear architectural limestone facade wall
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(wallW, wallH, 0.44),
      materials.wallMat
    );
    wall.position.set(0, wallH / 2, wallZ);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(wallW + 0.08, 0.09, 0.52),
      materials.frameMat
    );
    coping.position.set(0, wallH + 0.045, wallZ);
    coping.castShadow = true;
    group.add(coping);

    for (let ry = 1.0; ry < wallH - 0.3; ry += 1.05) {
      const reveal = new THREE.Mesh(
        new THREE.BoxGeometry(wallW + 0.01, 0.02, 0.02),
        materials.trimMat
      );
      reveal.position.set(0, ry, wallZ + 0.22);
      group.add(reveal);
    }

    // Recessed architectural glass lobby portal below canopy
    const portalW = Math.min(W * 0.54, 4.6);
    const portalH = Math.min(H * 0.78, 2.95);
    const portalFrame = new THREE.Mesh(
      new THREE.BoxGeometry(portalW + 0.16, portalH + 0.08, 0.12),
      materials.darkRevealMat
    );
    portalFrame.position.set(0, (portalH + 0.08) / 2, wallZ + 0.21);
    group.add(portalFrame);

    const portalGlass = new THREE.Mesh(
      new THREE.BoxGeometry(portalW, portalH, 0.03),
      materials.spandrelMat
    );
    portalGlass.position.set(0, portalH / 2, wallZ + 0.24);
    group.add(portalGlass);

    const centerMullion = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, portalH, 0.08),
      materials.frameMat
    );
    centerMullion.position.set(0, portalH / 2, wallZ + 0.26);
    group.add(centerMullion);

    for (const side of [-0.14, 0.14]) {
      const pull = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.85, 10),
        materials.stainlessMat
      );
      pull.position.set(side, 1.15, wallZ + 0.3);
      group.add(pull);
    }

    // Structural wall ledger beam
    const ledger = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.2, 0.2 * loadScale, 0.14),
      materials.frameMat
    );
    ledger.position.set(0, H, wallZ + 0.28);
    ledger.castShadow = true;
    group.add(ledger);

    // Tapered I-beam outriggers + tension tie-back rods
    const bayW = W / bays;
    const beamDepthRoot = 0.22 * loadScale;
    const beamDepthTip = 0.085 * loadScale;
    const flangeW = 0.095 * loadScale;
    const slopeDrop = D * 0.035;

    for (let i = 0; i <= bays; i++) {
      const x = -W / 2 + i * bayW;

      const webShape = new THREE.Shape();
      webShape.moveTo(0, 0);
      webShape.lineTo(D, -slopeDrop);
      webShape.lineTo(D, -slopeDrop - beamDepthTip);
      webShape.lineTo(0, -beamDepthRoot);
      webShape.closePath();

      const webGeo = new THREE.ExtrudeGeometry(webShape, {
        depth: 0.022 * loadScale,
        bevelEnabled: false,
      });
      webGeo.rotateY(-Math.PI / 2);
      const webMesh = new THREE.Mesh(webGeo, materials.frameMat);
      webMesh.position.set(x + 0.011 * loadScale, H + 0.04, wallZ + 0.28);
      webMesh.castShadow = true;
      group.add(webMesh);

      const topAngle = Math.atan2(slopeDrop, D);
      const topFlange = new THREE.Mesh(
        new THREE.BoxGeometry(flangeW, 0.022, Math.hypot(D, slopeDrop)),
        materials.frameMat
      );
      topFlange.position.set(x, H + 0.04 - slopeDrop / 2, wallZ + 0.28 + D / 2);
      topFlange.rotation.x = topAngle;
      topFlange.castShadow = true;
      group.add(topFlange);

      const botDrop = slopeDrop + beamDepthTip - beamDepthRoot;
      const botFlange = new THREE.Mesh(
        new THREE.BoxGeometry(flangeW, 0.022, Math.hypot(D, botDrop)),
        materials.frameMat
      );
      botFlange.position.set(
        x,
        H + 0.04 - beamDepthRoot - botDrop / 2,
        wallZ + 0.28 + D / 2
      );
      botFlange.rotation.x = Math.atan2(botDrop, D);
      botFlange.castShadow = true;
      group.add(botFlange);

      const anchorY = H + Math.min(1.55, D * 0.42);
      const anchorPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.03, 18),
        materials.stainlessMat
      );
      anchorPlate.rotation.x = Math.PI / 2;
      anchorPlate.position.set(x, anchorY, wallZ + 0.235);
      group.add(anchorPlate);

      group.add(
        this.createRodBetween(
          new THREE.Vector3(x, anchorY, wallZ + 0.26),
          new THREE.Vector3(
            x,
            H + 0.05 - slopeDrop * 0.74,
            wallZ + 0.28 + D * 0.74
          ),
          0.017 * loadScale,
          materials.stainlessMat
        )
      );
    }

    const depthRows = Math.max(2, Math.round(config.depthFt / 5));
    for (let r = 1; r <= depthRows; r++) {
      const frac = r / depthRows;
      const z = wallZ + 0.28 + D * frac;
      const y = H + 0.055 - slopeDrop * frac;

      if (r < depthRows) {
        const purlin = new THREE.Mesh(
          new THREE.BoxGeometry(W + 0.06, 0.05, 0.05),
          materials.frameMat
        );
        purlin.position.set(0, y - 0.02, z);
        purlin.castShadow = true;
        group.add(purlin);
      }

      for (let i = 0; i <= bays; i++) {
        const x = -W / 2 + i * bayW;
        const spider = this.createSpiderFitting(materials.stainlessMat, 0.13);
        spider.position.set(x, y + 0.02, z);
        group.add(spider);
      }
    }

    const panelW = bayW - 0.035;
    const rowLen = D / depthRows;
    const glassAngle = Math.atan2(slopeDrop, D);
    for (let i = 0; i < bays; i++) {
      for (let r = 0; r < depthRows; r++) {
        const cx = -W / 2 + (i + 0.5) * bayW;
        const fMid = (r + 0.5) / depthRows;
        const cz = wallZ + 0.28 + D * fMid;
        const cy = H + 0.095 - slopeDrop * fMid;

        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(panelW, 0.024, rowLen - 0.035),
          materials.glassMat
        );
        panel.position.set(cx, cy, cz);
        panel.rotation.x = glassAngle;
        panel.receiveShadow = true;
        group.add(panel);
      }
    }

    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.14, 0.11, 0.055),
      materials.frameMat
    );
    fascia.position.set(0, H + 0.035 - slopeDrop, wallZ + 0.28 + D + 0.03);
    fascia.castShadow = true;
    group.add(fascia);

    return group;
  }
}
