import { FLAGS, MODULE_ID, MODULE_VERSION, SETTINGS } from "../constants.mjs";
import { KnowledgeItemService } from "./knowledge-item-service.mjs";

/** Same content, same text, whatever the key order. Timestamps are not content. */
function fingerprint(value) {
  const sorted = row => Array.isArray(row) ? row.map(sorted)
    : row && typeof row === "object"
      ? Object.fromEntries(Object.keys(row).filter(key => !["createdAt", "updatedAt", "publication"].includes(key)).sort().map(key => [key, sorted(row[key])]))
      : row;
  const text = JSON.stringify(sorted(value ?? null));
  let hash = 0xcbf29ce484222325n;
  for (let i = 0; i < text.length; i += 1) hash = BigInt.asUintN(64, (hash ^ BigInt(text.charCodeAt(i))) * 0x100000001b3n);
  return hash.toString(16).padStart(16, "0");
}

/**
 * Remembers which module version last opened this World and, before anything else runs in a new
 * version, which recipes each Character knew. It only reads Actors; it never changes them.
 */
export class WorldRecordService {
  static registerSettings() {
    game.settings.register(MODULE_ID, SETTINGS.WORLD_RECORD, {
      name: "Crafting Core World Record", scope: "world", config: false, type: Object, default: {}
    });
  }

  static record() {
    const stored = game.settings.get(MODULE_ID, SETTINGS.WORLD_RECORD);
    return stored && typeof stored === "object" && !Array.isArray(stored) ? foundry.utils.deepClone(stored) : {};
  }

  static currentVersion() { return String(game.modules?.get?.(MODULE_ID)?.version || MODULE_VERSION); }

  static #knownRecipes(actor) {
    const store = KnowledgeItemService.learnedStore(actor);
    const rows = Object.fromEntries(Object.entries(store).map(([id, entry]) => [id, {
      name: String(entry?.recipe?.name || entry?.sourceName || id), print: entry?.recipe ? fingerprint(entry.recipe) : ""
    }]));
    // Very old Characters only have a list of ids until the knowledge migration runs.
    for (const id of KnowledgeItemService.legacyKnownRecipeIds(actor)) rows[id] ??= { name: String(id), print: "" };
    return rows;
  }

  static #characters() {
    return (game.actors?.contents ?? []).filter(actor => actor.type === "character");
  }

  /** Call on the active GM's client before any migration. Writes once per module version. */
  static async open() {
    if (!game.user?.isGM) return { recorded: false };
    const record = this.record();
    const version = this.currentVersion();
    if (record.version === version) return { recorded: false };
    const actors = {};
    for (const actor of this.#characters()) {
      const recipes = this.#knownRecipes(actor);
      if (Object.keys(recipes).length) actors[actor.id] = { name: actor.name, recipes };
    }
    // Worlds from v0.7.3 and older never wrote a record.
    await game.settings.set(MODULE_ID, SETTINGS.WORLD_RECORD, {
      ...record, version, previousVersion: String(record.version ?? ""), openedAt: Date.now(), actors
    });
    return { recorded: true, previousVersion: String(record.version ?? ""), characters: Object.keys(actors).length };
  }

  /** Compare what Characters know now with what they knew when this version first opened the World. */
  static check() {
    const record = this.record();
    const report = { takenAt: Number(record.openedAt) || 0, characters: 0, recipes: 0, kept: 0, updated: [], missing: [], actorsMissing: [] };
    for (const [actorId, before] of Object.entries(record.actors ?? {})) {
      const actor = game.actors?.get?.(actorId);
      const names = before.recipes ?? {};
      report.characters += 1;
      report.recipes += Object.keys(names).length;
      if (!actor) { report.actorsMissing.push(before.name); continue; }
      const now = this.#knownRecipes(actor);
      for (const [id, row] of Object.entries(names)) {
        if (!now[id]) report.missing.push({ actor: actor.name, recipe: row.name });
        else if (row.print && now[id].print !== row.print) report.updated.push({ actor: actor.name, recipe: now[id].name });
        else report.kept += 1;
      }
    }
    return report;
  }

  /** True once per pack version, so an available update is announced a single time. */
  static async announceOnce(packId, version) {
    const record = this.record();
    if (Number(record.announced?.[packId]) >= Number(version)) return false;
    record.announced = { ...(record.announced ?? {}), [packId]: Number(version) };
    await game.settings.set(MODULE_ID, SETTINGS.WORLD_RECORD, record);
    return true;
  }
}
