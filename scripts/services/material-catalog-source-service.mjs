import { MODULE_ID, SETTINGS } from "../constants.mjs";
import { PHANTYR_ITEM_PACK, PHANTYR_MINIMUM_VERSION, PHANTYR_MODULE_ID, PHANTYR_PACK_ID } from "../data/phantyr-catalog.mjs";

const SOURCES = Object.freeze({ HAMMER: "hammer", PHANTYR: PHANTYR_PACK_ID });

/**
 * Which material catalog this World uses for harvesting and generation.
 * Switching never deletes content, never installs content and never runs a scan.
 */
export class MaterialCatalogSourceService {
  static SOURCES = SOURCES;

  static registerSettings() {
    game.settings.register(MODULE_ID, SETTINGS.MATERIAL_CATALOG_SOURCE, {
      name: "Crafting Core Material Catalog Source",
      scope: "world",
      config: false,
      type: String,
      // Empty means the GM has not chosen yet. The World then behaves as "hammer".
      default: ""
    });
  }

  static normalize(id) {
    return String(id ?? "") === SOURCES.PHANTYR ? SOURCES.PHANTYR : SOURCES.HAMMER;
  }

  static active() {
    return this.normalize(game.settings.get(MODULE_ID, SETTINGS.MATERIAL_CATALOG_SOURCE));
  }

  /** The GM's explicit choice, or "" while there is none. */
  static chosen() {
    const stored = String(game.settings.get(MODULE_ID, SETTINGS.MATERIAL_CATALOG_SOURCE) ?? "");
    return stored ? this.normalize(stored) : "";
  }

  static phantyrStatus() {
    const module = game.modules?.get?.(PHANTYR_MODULE_ID);
    const version = String(module?.version ?? "");
    if (!module?.active) return { available: false, version, reason: "PHANTYR — Mecânicas is not active in this World." };
    if (!version || foundry.utils.isNewerVersion(PHANTYR_MINIMUM_VERSION, version)) {
      return { available: false, version, reason: `PHANTYR — Mecânicas ${PHANTYR_MINIMUM_VERSION} or newer is required.` };
    }
    if (!game.packs?.get?.(PHANTYR_ITEM_PACK)) return { available: false, version, reason: "The PHANTYR item compendium is unavailable." };
    return { available: true, version, reason: "" };
  }

  /** A World uses the Hammer packs or PHANTYR, never both. */
  static packCatalog(packId) {
    return this.normalize(packId);
  }

  static packBlockedReason(packId) {
    if (this.packCatalog(packId) === this.active()) return "";
    return this.active() === SOURCES.PHANTYR
      ? "This World uses PHANTYR materials. Switch to Curated Items in World Setup to use this pack."
      : "This World uses Curated Items materials. Choose PHANTYR in World Setup to use this pack.";
  }

  /** Recipes the GM made belong to no pack and are always allowed. */
  static recipeAllowed(packId) {
    return !packId || !this.packBlockedReason(packId);
  }

  static assertPackAllowed(packId) {
    const reason = this.packBlockedReason(packId);
    if (reason) throw new Error(reason);
  }

  static options() {
    const active = this.active();
    const phantyr = this.phantyrStatus();
    return [
      { id: SOURCES.HAMMER, label: "Curated Items", available: true, reason: "", version: "", selected: active === SOURCES.HAMMER },
      { id: SOURCES.PHANTYR, label: "PHANTYR", available: phantyr.available, reason: phantyr.reason, version: phantyr.version, minimumVersion: PHANTYR_MINIMUM_VERSION, selected: active === SOURCES.PHANTYR }
    ];
  }

  static async setActive(id) {
    if (!game.user?.isGM) throw new Error("Only a GM can choose the material catalog.");
    const option = this.options().find(row => row.id === String(id));
    if (!option) throw new Error("Unknown material catalog.");
    if (option.id === this.chosen()) return option.id;
    if (!option.available) throw new Error(option.reason);
    const changed = !option.selected;
    await game.settings.set(MODULE_ID, SETTINGS.MATERIAL_CATALOG_SOURCE, option.id);
    if (!changed) return option.id;
    Hooks.callAll(`${MODULE_ID}.materialCatalogSourceChanged`, option.id);
    return option.id;
  }

  /** Materials the catalog hands out automatically. GM-made materials stay with the Hammer catalog, as before. */
  static filterEntries(entries=[], source=this.active()) {
    const phantyr = this.normalize(source) === SOURCES.PHANTYR;
    return entries.filter(entry => (entry.contentPackId === PHANTYR_PACK_ID) === phantyr);
  }

  /** Materials the GM may pick by hand: the active catalog plus GM-made materials. */
  static filterSelectable(entries=[], source=this.active()) {
    const allowed = this.normalize(source) === SOURCES.PHANTYR
      ? entry => entry.contentPackId === PHANTYR_PACK_ID || (!entry.managed && !entry.contentPackId)
      : entry => entry.contentPackId !== PHANTYR_PACK_ID;
    return entries.filter(allowed);
  }
}
