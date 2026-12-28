import type { StructureType } from "../types/trussline";
import type { BaseProductModule } from "./BaseProductModule";
import { CanopyModule } from "./CanopyModule";
import { CurtainWallModule } from "./CurtainWallModule";
import { PavilionModule } from "./PavilionModule";

export class ProductRegistry {
  private readonly modules = new Map<string, BaseProductModule>();

  register(module: BaseProductModule): this {
    this.modules.set(module.id, module);
    return this;
  }

  get(id: StructureType | string): BaseProductModule {
    const found = this.modules.get(id);
    if (found) return found;
    const first = this.modules.values().next().value;
    if (!first) {
      throw new Error(`ProductRegistry has no registered module for "${id}"`);
    }
    return first;
  }

  has(id: string): boolean {
    return this.modules.has(id);
  }

  list(): BaseProductModule[] {
    return Array.from(this.modules.values());
  }
}

export const productRegistry = new ProductRegistry()
  .register(new CanopyModule())
  .register(new CurtainWallModule())
  .register(new PavilionModule());
