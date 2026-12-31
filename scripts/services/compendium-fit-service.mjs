import { MODULE_ID } from "../constants.mjs";
import { GearNormalizationService } from "./gear-normalization-service.mjs";
import { KnowledgeItemService } from "./knowledge-item-service.mjs";
import { MaterialCatalogService } from "./material-catalog-service.mjs";

const MIN_GEAR_SHARE = 0.25;
/** A Compendium of character options may carry starting gear, but it is not an equipment list. */
const CHARACTER_OPTION_TYPES = new Set(["background", "class", "subclass", "race", "species"]);

/**
 * Tells which Compendiums are worth offering as setup sources. It reads indexes only.
 * The answer is a display hint: a hidden Compendium can still be shown and selected.
 */
export class CompendiumFitService {
  static #cache = new Map();

  static clear() { this.#cache.clear(); }

  /** Actor Compendiums the scanner can use: at least one NPC. */
  static async hasCreatures(collection) {
    return this.#cached(`creatures:${collection}`, async pack => {
      const index = await this.#index(pack);
      return index.some(entry => String(entry.type ?? "") === "npc");
    }, collection);
  }

  /** Item Compendiums that hold physical gear, not spells, features, natural attacks or Crafting Core's own libraries. */
  static async hasGear(collection) {
    if ([MaterialCatalogService.pack()?.collection, KnowledgeItemService.pack()?.collection].includes(collection)) return false;
    return this.#cached(`gear:${collection}`, async pack => {
      let index = await this.#index(pack);
      const physical = index.filter(entry => GearNormalizationService.isPhysicalCandidate(entry));
      if (!physical.length || index.some(entry => CHARACTER_OPTION_TYPES.has(String(entry.type).toLowerCase()))) return false;
      if (physical.some(entry => String(entry.type).toLowerCase() === "weapon")) {
        index = [...await pack.getIndex({ fields: ["type", "system.type.value"] })];
      }
      const gear = index.filter(entry => GearNormalizationService.isPhysicalCandidate(entry) && !GearNormalizationService.isNaturalWeapon(entry));
      return gear.length > 0 && gear.length / index.length >= MIN_GEAR_SHARE;
    }, collection);
  }

  static async #index(pack) {
    const loaded = [...(pack.index ?? [])];
    return loaded.length && loaded.every(entry => entry.type) ? loaded : [...await pack.getIndex({ fields: ["type"] })];
  }

  static async #cached(key, test, collection) {
    const pack = game.packs.get(collection);
    if (!pack) return false;
    const size = Number(pack.index?.size ?? 0);
    const cached = this.#cache.get(key);
    if (cached && cached.size === size) return cached.fits;
    try {
      const fits = await test(pack);
      this.#cache.set(key, { size: Number(pack.index?.size ?? 0), fits });
      return fits;
    } catch (error) {
      // An unreadable index must not make a source disappear.
      console.warn(`${MODULE_ID} | Could not read the index of ${collection}.`, error);
      return true;
    }
  }
}
