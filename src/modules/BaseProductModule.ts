import * as THREE from "three";
import type {
  EngineeringEstimate,
  StructureConfig,
  StructureType,
} from "../types/trussline";
import {
  getFinishMeta,
  getGlazingMeta,
  getLoadZoneMeta,
} from "../lib/catalog";

export const FT_TO_METERS = 0.3048;

export interface ParameterBounds {
  widthFt: { min: number; max: number; step: number };
  depthFt: { min: number; max: number; step: number };
  heightFt: { min: number; max: number; step: number };
}

export interface StudioMaterialPalette {
  frameMat: THREE.MeshStandardMaterial;
  stainlessMat: THREE.MeshStandardMaterial;
  travertineMat: THREE.MeshStandardMaterial;
  wallMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  darkRevealMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  spandrelMat: THREE.MeshPhysicalMaterial;
}

export abstract class BaseProductModule {
  abstract readonly id: StructureType;
  abstract readonly label: string;
  abstract readonly shortLabel: string;
  abstract readonly subtitle: string;
  abstract readonly specPrefix: string;
  abstract readonly baseRatePerSqFt: number;
  abstract readonly steelFactorPerSqFt: number;
  abstract readonly baseLeadWeeks: number;

  readonly bounds: ParameterBounds = {
    widthFt: { min: 12, max: 48, step: 2 },
    depthFt: { min: 8, max: 24, step: 2 },
    heightFt: { min: 9, max: 20, step: 1 },
  };

  abstract estimate(config: StructureConfig): EngineeringEstimate;

  abstract buildGeometry(
    config: StructureConfig,
    estimate: EngineeringEstimate,
    materials: StudioMaterialPalette
  ): THREE.Group;

  protected clampDimensions(config: StructureConfig) {
    return {
      width: Math.max(
        this.bounds.widthFt.min,
        Math.min(this.bounds.widthFt.max, Math.round(config.widthFt))
      ),
      depth: Math.max(
        this.bounds.depthFt.min,
        Math.min(this.bounds.depthFt.max, Math.round(config.depthFt))
      ),
      height: Math.max(
        this.bounds.heightFt.min,
        Math.min(this.bounds.heightFt.max, Math.round(config.heightFt))
      ),
    };
  }

  protected computeBaseEstimate(
    config: StructureConfig,
    params: {
      coverageSqFt: number;
      bayCount: number;
      glassPanelCount: number;
      glassAreaMultiplier?: number;
    }
  ): EngineeringEstimate {
    const { width, depth, height } = this.clampDimensions(config);
    const finish = getFinishMeta(config.finish);
    const glazing = getGlazingMeta(config.glazing);
    const loadZone = getLoadZoneMeta(config.loadZone);

    const heightFactor = 1 + Math.max(0, height - 10) * 0.022;
    const steelWeightLbs = Math.round(
      params.coverageSqFt *
        this.steelFactorPerSqFt *
        loadZone.steelMultiplier *
        heightFactor
    );

    const glassAreaSqFt =
      params.coverageSqFt * (params.glassAreaMultiplier ?? 1.0);
    const glassWeightLbs = Math.round(glassAreaSqFt * glazing.weightLbsPerSqFt);
    const totalDeadLoadLbs = steelWeightLbs + glassWeightLbs;

    const baseUnitRate =
      (this.baseRatePerSqFt + glazing.costPerSqFtAddon) *
      finish.costMultiplier *
      loadZone.costMultiplier *
      (1 + Math.max(0, height - 12) * 0.015);

    const mobilizationFee = 6800;
    const rawMid = mobilizationFee + params.coverageSqFt * baseUnitRate;
    const budgetMidUsd = Math.round(rawMid / 500) * 500;
    const budgetLowUsd = Math.round((budgetMidUsd * 0.91) / 500) * 500;
    const budgetHighUsd = Math.round((budgetMidUsd * 1.11) / 500) * 500;

    const sizeExtraWeeks =
      params.coverageSqFt > 480 ? 2 : params.coverageSqFt > 300 ? 1 : 0;
    const leadTimeWeeks =
      this.baseLeadWeeks + loadZone.extraWeeks + sizeExtraWeeks;

    const finishCode = finish.id.slice(0, 3).toUpperCase();
    const zoneCode =
      loadZone.id === "standard"
        ? "STD"
        : loadZone.id === "coastal-130"
          ? "C130"
          : "SNW";
    const specCode = `TL-${this.specPrefix}-${width}x${depth}x${height}-${finishCode}-${zoneCode}`;

    return {
      coverageSqFt: params.coverageSqFt,
      glassPanelCount: params.glassPanelCount,
      bayCount: params.bayCount,
      steelWeightLbs,
      glassWeightLbs,
      totalDeadLoadLbs,
      leadTimeWeeks,
      budgetLowUsd,
      budgetHighUsd,
      budgetMidUsd,
      specCode,
    };
  }

  protected getLoadScale(config: StructureConfig): number {
    return config.loadZone === "heavy-snow"
      ? 1.28
      : config.loadZone === "coastal-130"
        ? 1.18
        : 1.0;
  }

  protected buildPlinth(
    widthM: number,
    depthM: number,
    materials: StudioMaterialPalette
  ): THREE.Group {
    const group = new THREE.Group();
    const plinthW = widthM + 2.6;
    const plinthD = depthM + 2.6;
    const plinthH = 0.18;

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(plinthW, plinthH, plinthD),
      materials.travertineMat
    );
    base.position.y = -plinthH / 2;
    base.receiveShadow = true;
    base.castShadow = true;
    group.add(base);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(plinthW + 0.06, 0.035, plinthD + 0.06),
      materials.trimMat
    );
    trim.position.y = -plinthH + 0.0175;
    trim.receiveShadow = true;
    group.add(trim);

    const step = 0.9144;
    const pts: number[] = [];
    const halfW = plinthW / 2 - 0.15;
    const halfD = plinthD / 2 - 0.15;
    const y = 0.002;

    for (let x = -Math.floor(halfW / step) * step; x <= halfW; x += step) {
      pts.push(x, y, -halfD, x, y, halfD);
    }
    for (let z = -Math.floor(halfD / step) * step; z <= halfD; z += step) {
      pts.push(-halfW, y, z, halfW, y, z);
    }

    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const gridMat = new THREE.LineBasicMaterial({
      color: 0xc2b9aa,
      transparent: true,
      opacity: 0.34,
    });
    group.add(new THREE.LineSegments(gridGeo, gridMat));
    return group;
  }

  protected createSpiderFitting(
    stainlessMat: THREE.Material,
    armSpan = 0.13
  ): THREE.Group {
    const g = new THREE.Group();
    g.add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.055, 14),
        stainlessMat
      )
    );

    for (const angle of [
      Math.PI * 0.25,
      Math.PI * 0.75,
      Math.PI * 1.25,
      Math.PI * 1.75,
    ]) {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(armSpan, 0.014, 0.018),
        stainlessMat
      );
      arm.position.set(
        Math.cos(angle) * (armSpan * 0.5),
        0.012,
        Math.sin(angle) * (armSpan * 0.5)
      );
      arm.rotation.y = -angle;
      g.add(arm);

      const rotule = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.024, 12),
        stainlessMat
      );
      rotule.position.set(
        Math.cos(angle) * armSpan,
        0.024,
        Math.sin(angle) * armSpan
      );
      g.add(rotule);
    }
    return g;
  }

  protected createRodBetween(
    start: THREE.Vector3,
    end: THREE.Vector3,
    radius: number,
    mat: THREE.Material
  ): THREE.Group {
    const group = new THREE.Group();
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, len, 12),
      mat
    );
    rod.position.copy(mid);
    rod.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    rod.castShadow = true;
    group.add(rod);

    for (const t of [0.16, 0.84]) {
      const collarPos = new THREE.Vector3().lerpVectors(start, end, t);
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 1.9, radius * 1.9, 0.14, 12),
        mat
      );
      collar.position.copy(collarPos);
      collar.quaternion.copy(rod.quaternion);
      group.add(collar);
    }

    return group;
  }
}
