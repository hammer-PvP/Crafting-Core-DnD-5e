import {
  DEFAULT_MATERIAL_ICON,
  FLAGS,
  MODULE_ID,
  SETTINGS
} from "../constants.mjs";
import { DEFAULT_MATERIALS, MATERIAL_CATALOG_VERSION } from "../data/material-catalog.mjs";
import { CURATED_ALCHEMY_MATERIAL_IDS } from "../data/curated-alchemy-catalog.mjs";
import { canonicalMaterialIcon, isLegacyCatalogArt } from "../data/canonical-icon-catalog.mjs";
import { CompendiumService } from "./compendium-service.mjs";
import { MaterialOriginService } from "./material-origin-service.mjs";
import { primaryRarity, rarityArray, rarityValues } from "../utils/dnd5e-data.mjs";

const CURATED_FOLDER = "Curated Items";
const OWN_FOLDER = "My Materials";
/** Crafting Core's Compendiums sit inside a sidebar folder, which uses one of Foundry's four levels. */
const MAX_FOLDER_LEVELS = 3;

export class MaterialCatalogService {
  static PACK_NAME = "crafting-core-materials";
  static PACK_LABEL = "Crafting Core — Materials";
  static PACK_ID = `world.${this.PACK_NAME}`;

  static RARITIES = Object.freeze(["common", "uncommon", "rare", "veryRare", "legendary"]);

  static RARITY_LABELS = Object.freeze({
    common: "Common",
    uncommon: "Uncommon",
    rare: "Rare",
    veryRare: "Very Rare",
    legendary: "Legendary"
  });

  static DEFAULT_ECONOMY = Object.freeze({
    common: { price: 5, denomination: "gp", chance: 65 },
    uncommon: { price: 25, denomination: "gp", chance: 35 },
    rare: { price: 100, denomination: "gp", chance: 15 },
    veryRare: { price: 500, denomination: "gp", chance: 5 },
    legendary: { price: 1000, denomination: "gp", chance: 1 }
  });


  static rarityLabel(rarity) {
    return this.RARITY_LABELS[String(rarity)] ?? this.#title(rarity);
  }

  static rarityOptions({ includeAll=false }={}) {
    const options = this.RARITIES.map(value => ({ value, label: this.rarityLabel(value) }));
    return includeAll ? [{ value: "all", label: "All Rarities" }, ...options] : options;
  }

  static registerSettings() {
    game.settings.register(MODULE_ID, SETTINGS.MATERIAL_ECONOMY, {
      name: "Crafting Core Material Economy",
      scope: "world",
      config: false,
      type: Object,
      default: foundry.utils.deepClone(this.DEFAULT_ECONOMY)
    });
    game.settings.register(MODULE_ID, SETTINGS.MATERIAL_OVERRIDES, {
      name: "Crafting Core Material Overrides",
      scope: "world",
      config: false,
      type: Object,
      default: {}
    });
  }

  static economy() {
    const stored = game.settings.get(MODULE_ID, SETTINGS.MATERIAL_ECONOMY) ?? {};
    const result = foundry.utils.deepClone(this.DEFAULT_ECONOMY);
    for (const rarity of Object.keys(result)) {
      const row = stored?.[rarity] ?? {};
      result[rarity].price = Math.max(0, Number(row.price ?? result[rarity].price) || 0);
      result[rarity].denomination = String(row.denomination || result[rarity].denomination);
      result[rarity].chance = Math.clamp(Number(row.chance ?? result[rarity].chance) || 0, 0, 100);
    }
    return result;
  }

  static async saveEconomy(economy) {
    if (!game.user.isGM) throw new Error("Only a GM can change the material economy.");
    const current = this.economy();
    for (const rarity of Object.keys(current)) {
      const row = economy?.[rarity] ?? {};
      current[rarity].price = Math.max(0, Number(row.price ?? current[rarity].price) || 0);
      current[rarity].chance = Math.clamp(Number(row.chance ?? current[rarity].chance) || 0, 0, 100);
      current[rarity].denomination = String(row.denomination || "gp");
    }
    await game.settings.set(MODULE_ID, SETTINGS.MATERIAL_ECONOMY, current);
    return current;
  }

  static overrides() {
    const stored = game.settings.get(MODULE_ID, SETTINGS.MATERIAL_OVERRIDES);
    return stored && typeof stored === "object" && !Array.isArray(stored) ? foundry.utils.deepClone(stored) : {};
  }

  static definitions({ includeAlchemy=null }={}) {
    const economy = this.economy();
    const overrides = this.overrides();
    let alchemyEnabled = includeAlchemy;
    if (alchemyEnabled === null || alchemyEnabled === undefined) {
      alchemyEnabled = false;
      try {
        const state = game.settings.get(MODULE_ID, SETTINGS.CURATED_ALCHEMY_STATE);
        alchemyEnabled = Boolean(state?.enabled);
      } catch (_) { /* setting is registered during init; core catalog remains safe before then */ }
    }
    alchemyEnabled = Boolean(alchemyEnabled);
    const activeDefaults = alchemyEnabled
      ? DEFAULT_MATERIALS
      : DEFAULT_MATERIALS.filter(base => !CURATED_ALCHEMY_MATERIAL_IDS.has(base.id));
    return activeDefaults.map(base => {
      const override = overrides[base.id] ?? {};
      const rarity = String(override.rarity ?? base.rarity ?? "common");
      const material = {
        ...foundry.utils.deepClone(base),
        ...foundry.utils.deepClone(override),
        id: base.id,
        rarity,
        chance: override.chance ?? base.chance ?? economy[rarity]?.chance ?? 0,
        price: override.price ?? economy[rarity]?.price ?? 0,
        denomination: override.denomination ?? economy[rarity]?.denomination ?? "gp",
        img: (override.img && !isLegacyCatalogArt(override.img)) ? override.img : (canonicalMaterialIcon(base.id) ?? DEFAULT_MATERIAL_ICON),
        managed: true,
        source: "builtin"
      };
      material.category = String(override.category ?? base.category ?? this.categoryFor(material));
      return this.#normalizeMaterial(material);
    });
  }

  static async allEntries() {
    const builtIns = this.definitions();
    const pack = this.pack();
    if (!pack) return builtIns;
    const docs = await pack.getDocuments();
    const byId = new Map(docs
      .filter(item => item.getFlag(MODULE_ID, FLAGS.MATERIAL))
      .map(item => [String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? ""), item]));

    const entries = builtIns.map(material => {
      const item = byId.get(material.id);
      if (!item) return material;
      const itemImg = String(item.img || "");
      const img = itemImg && !isLegacyCatalogArt(itemImg) ? itemImg : material.img;
      return {
        ...material,
        name: item.name,
        img,
        packUuid: item.uuid,
        creatureSources: MaterialOriginService.normalizeCreatureSources(item.getFlag(MODULE_ID, FLAGS.MATERIAL_CREATURE_SOURCES) ?? [])
      };
    });

    for (const item of docs) {
      if (!item.getFlag(MODULE_ID, FLAGS.MATERIAL) || item.getFlag(MODULE_ID, FLAGS.MATERIAL_MANAGED)) continue;
      entries.push(this.#entryFromItem(item));
    }
    return entries.sort((a, b) => String(a.name).localeCompare(String(b.name), game.i18n.lang));
  }

  static async installedEntries() {
    const pack = this.pack();
    if (!pack) return [];
    const docs = await pack.getDocuments();
    const definitions = new Map(this.definitions().map(row => [String(row.id), row]));
    const entries = [];
    for (const item of docs) {
      if (!item.getFlag(MODULE_ID, FLAGS.MATERIAL)) continue;
      const id = String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? item.id);
      const managed = Boolean(item.getFlag(MODULE_ID, FLAGS.MATERIAL_MANAGED));
      if (!managed) {
        entries.push(this.#entryFromItem(item));
        continue;
      }
      const base = definitions.get(id);
      if (!base) {
        const fallback = this.#entryFromItem(item);
        fallback.managed = true;
        fallback.source = "builtin";
        entries.push(fallback);
        continue;
      }
      const itemImg = String(item.img || "");
      entries.push(this.#normalizeMaterial({
        ...foundry.utils.deepClone(base),
        name: item.name,
        img: itemImg && !isLegacyCatalogArt(itemImg) ? itemImg : base.img,
        packUuid: item.uuid,
        managed: true,
        source: "builtin",
        contentPackId: String(item.getFlag(MODULE_ID, FLAGS.CONTENT_PACK_ID) ?? ""),
        creatureSources: MaterialOriginService.normalizeCreatureSources(item.getFlag(MODULE_ID, FLAGS.MATERIAL_CREATURE_SOURCES) ?? [])
      }));
    }
    return entries.sort((a, b) => String(a.name).localeCompare(String(b.name), game.i18n.lang));
  }

  static async getEntry(id) {
    const installed = await this.installedEntries();
    return installed.find(entry => entry.id === String(id)) ?? (await this.allEntries()).find(entry => entry.id === String(id)) ?? null;
  }

  /**
   * Resolve all material Items in the private Materials Compendium by stable materialId.
   * If the pack is missing (or is missing a newly-added curated record), synchronize once.
   */
  static async materialDocumentsById({ ensureComplete=false, includeAlchemy=null }={}) {
    let pack = this.pack();
    if (!pack) {
      if (!ensureComplete) return new Map();
      pack = (await this.sync({ includeAlchemy })).pack;
    }

    let docs = await pack.getDocuments();
    let map = new Map(docs
      .filter(item => item.getFlag(MODULE_ID, FLAGS.MATERIAL))
      .map(item => [String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? ""), item])
      .filter(([id]) => id));

    const missingCurated = this.definitions({ includeAlchemy }).some(entry => !map.has(entry.id));
    const staleCurated = docs.some(item => item.getFlag(MODULE_ID, FLAGS.MATERIAL_MANAGED)
      && Number(item.getFlag(MODULE_ID, FLAGS.MATERIAL_CATALOG_VERSION) ?? 0) !== MATERIAL_CATALOG_VERSION);

    if (ensureComplete && (missingCurated || staleCurated)) {
      pack = (await this.sync({ includeAlchemy })).pack;
      docs = await pack.getDocuments();
      map = new Map(docs
        .filter(item => item.getFlag(MODULE_ID, FLAGS.MATERIAL))
        .map(item => [String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? ""), item])
        .filter(([id]) => id));
    }
    return map;
  }

  static groupedEntries(entries) {
    const groups = new Map();
    for (const material of entries) {
      const key = `${material.family}:${material.category}`;
      if (!groups.has(key)) groups.set(key, {
        key,
        family: material.family,
        category: material.category,
        label: material.family === "essence"
          ? this.familyLabel(material.family)
          : `${this.familyLabel(material.family)} — ${this.categoryLabel(material.family, material.category)}`,
        materials: []
      });
      groups.get(key).materials.push(material);
    }
    return [...groups.values()]
      .map(group => ({
        ...group,
        count: group.materials.length,
        materials: group.materials.sort((a, b) => String(a.name).localeCompare(String(b.name), game.i18n.lang))
      }))
      .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang));
  }

  static familyLabel(family) {
    return ({ creature: "Creature Harvest", essence: "Essences", gathering: "Gathering", profession: "Profession & Trade" })[family] ?? family;
  }

  static categoryLabel(family, category) {
    if (family === "creature") return this.#title(category);
    if (family === "essence") return "Essences";
    return ({
      flora: "Flora",
      roots: "Roots",
      fungi: "Fungi",
      wood: "Wood & Resin",
      mineral: "Minerals & Geological",
      forage: "Wild Foraging",
      "game-small": "Game Hunt / Small Game",
      "game-medium": "Game Hunt / Medium Game",
      "game-large": "Game Hunt / Large Game",
      cultivated: "Cultivated & Domestic",
      food: "Food & Cooking",
      metalworking: "Metalworking",
      leatherworking: "Leatherworking",
      alchemy: "Alchemy",
      gemcutting: "Gemcutting & Crystals",
      general: "General Materials"
    })[category] ?? this.#title(category);
  }

  static categoryFor(material) {
    const family = String(material.family ?? "profession");
    const tags = new Set((material.tags ?? []).map(tag => String(tag).toLowerCase()));
    const nature = String(material.nature ?? "").toLowerCase();
    if (family === "creature") return nature || "other";
    if (family === "essence") return "essence";
    if (family === "gathering") {
      if (tags.has("game-hunt")) {
        if (tags.has("small-game")) return "game-small";
        if (tags.has("large-game")) return "game-large";
        return "game-medium";
      }
      if (nature === "mineral") return "mineral";
      if (tags.has("forage")) return "forage";
      if (tags.has("root")) return "roots";
      if (tags.has("fungus") || tags.has("mushroom") || tags.has("spore")) return "fungi";
      if (tags.has("resin") || tags.has("wood") || tags.has("bark") || tags.has("sap")) return "wood";
      return "flora";
    }
    if (tags.has("cultivated") || tags.has("domestic") || tags.has("crop") || tags.has("orchard") || tags.has("apiary")) return "cultivated";
    if (tags.has("gemcutting") || tags.has("jewelry") || tags.has("gem")) return "gemcutting";
    if (tags.has("food") || tags.has("grain") || tags.has("spice") || tags.has("preservative") || tags.has("oil")) return "food";
    if (tags.has("leather")) return "leatherworking";
    if (tags.has("alchemy")) return "alchemy";
    if (tags.has("metal") || tags.has("smithing") || tags.has("fuel")) return "metalworking";
    return "general";
  }

  static pack() {
    return CompendiumService.findWorldPack(this.PACK_NAME);
  }

  static async ensurePack() {
    const pack = await CompendiumService.ensureWorldItemPack({ name: this.PACK_NAME, label: this.PACK_LABEL });
    return pack;
  }

  static #folderKeys(materials) {
    return [...new Set(materials.flatMap(material => [`${material.family}:${material.category}`, material.family]))];
  }

  /** Worlds from v0.7.3 and older keep these four folders at the top until the GM organizes them. */
  static #legacyRoots(pack=this.pack()) {
    const names = new Set(["Creature Harvest", "Essences", "Gathering", "Profession & Trade"]);
    return (pack?.folders?.contents ?? []).filter(folder => !folder.folder && names.has(folder.name)
      && folder.getFlag(MODULE_ID, CompendiumService.DEFAULTS_FLAG));
  }

  static usesLegacyFolders() { return this.#legacyRoots().length > 0; }

  static #folderDefinitions() {
    const legacy = this.usesLegacyFolders();
    const parent = legacy ? null : "curated";
    const defs = legacy ? [] : [
      { key: "curated", name: CURATED_FOLDER },
      { key: "mine", name: OWN_FOLDER }
    ];
    defs.push(
      { key: "creature", name: "Creature Harvest", parent },
      { key: "essence", name: "Essences", parent },
      { key: "gathering", name: "Gathering", parent },
      { key: "profession", name: "Profession & Trade", parent }
    );
    const creatureTypes = [...new Set(DEFAULT_MATERIALS.filter(m => m.family === "creature").map(m => m.nature))].sort();
    for (const nature of creatureTypes) defs.push({ key: `creature:${nature}`, name: this.#title(nature), parent: "creature" });
    for (const [key, name] of [["flora","Flora"],["roots","Roots"],["fungi","Fungi"],["wood","Wood & Resin"],["forage","Wild Foraging"],["mineral","Minerals & Geological"]]) {
      defs.push({ key: `gathering:${key}`, name, parent: "gathering" });
    }
    // Compendium folders only nest three deep here, so the new layout has no Game Hunt level.
    if (legacy) defs.push({ key: "gathering:game", name: "Game Hunt", parent: "gathering" });
    for (const [key, name] of [["game-small","Small Game"],["game-medium","Medium Game"],["game-large","Large Game"]]) {
      defs.push({ key: `gathering:${key}`, name, parent: legacy ? "gathering:game" : "gathering" });
    }
    for (const [key, name] of [["cultivated","Cultivated & Domestic"],["food","Food & Cooking"],["metalworking","Metalworking"],["leatherworking","Leatherworking"],["alchemy","Alchemy"],["gemcutting","Gemcutting & Crystals"],["general","General Materials"]]) {
      defs.push({ key: `profession:${key}`, name, parent: "profession" });
    }
    return defs;
  }

  /** Folder of a material the GM made: with the others in an old World, in its own folder otherwise. */
  static async #ownFolder(pack, material, current=null) {
    const legacy = this.usesLegacyFolders();
    if (!legacy && current) return current;
    const keys = legacy ? this.#folderKeys([material]) : ["mine"];
    const folders = await CompendiumService.ensurePackFolders(pack, this.#folderDefinitions(), { only: keys });
    return keys.map(key => folders.get(key)).find(Boolean) ?? null;
  }

  static #isOwn(item) {
    return Boolean(item.getFlag(MODULE_ID, FLAGS.MATERIAL)) && !item.getFlag(MODULE_ID, FLAGS.MATERIAL_MANAGED)
      && !item.getFlag(MODULE_ID, FLAGS.CONTENT_PACK_ID);
  }

  /**
   * Put the Curated Items folders under one folder and GM-made materials in theirs.
   * Items stay in the same Compendium with the same UUID, so recipes keep pointing at them.
   */
  static async organizeFolders() {
    if (!game.user?.isGM) throw new Error("Only a GM can organize Crafting Core materials.");
    const pack = this.pack();
    if (!pack) return { folders: 0, items: 0 };
    const all = () => pack.folders?.contents ?? [];
    const parentId = folder => String(folder.folder?.id ?? folder.folder ?? "");
    const isDefault = folder => Boolean(folder?.getFlag(MODULE_ID, CompendiumService.DEFAULTS_FLAG));
    const roots = this.#legacyRoots(pack);
    const hunt = all().find(folder => folder.name === "Game Hunt" && isDefault(folder) && roots.some(root => root.id === parentId(folder)));
    const huntChildren = hunt ? all().filter(folder => parentId(folder) === hunt.id) : [];

    // Check the limit before the first write: folders the GM nested may not fit one level lower.
    const height = folder => 1 + Math.max(0, ...all().filter(child => parentId(child) === folder.id && child !== hunt).map(height));
    const tooDeep = roots.find(root => 1 + height(root) > MAX_FOLDER_LEVELS)
      ?? huntChildren.find(folder => 2 + height(folder) > MAX_FOLDER_LEVELS);
    if (tooDeep) throw new Error(`The folder "${tooDeep.name}" holds folders too deep to move. Move the ones you created to the top and try again. Nothing was changed.`);

    // A folder the GM created or chose for a material is respected.
    const own = (await pack.getDocuments()).filter(item => {
      if (!this.#isOwn(item)) return false;
      const folder = all().find(row => row.id === String(item.folder?.id ?? item.folder ?? ""));
      return !folder || (isDefault(folder) && folder.name !== OWN_FOLDER);
    });
    const wasLocked = Boolean(pack.locked);
    if (wasLocked) await pack.configure({ locked: false });
    try {
      const FolderClass = globalThis.Folder?.implementation ?? globalThis.Folder;
      const ItemClass = CONFIG.Item.documentClass ?? Item.implementation ?? Item;
      if (own.length) {
        const target = (await CompendiumService.ensurePackFolders(pack, [{ key: "mine", name: OWN_FOLDER }])).get("mine");
        await ItemClass.updateDocuments(own.map(item => ({ _id: item.id, folder: target.id })), { pack: pack.collection });
      }
      if (huntChildren.length) {
        await FolderClass.updateDocuments(huntChildren.map(folder => ({ _id: folder.id, folder: parentId(hunt) })), { pack: pack.collection });
      }
      if (hunt && !(await pack.getDocuments()).some(item => item.folder?.id === hunt.id)) {
        await FolderClass.deleteDocuments([hunt.id], { pack: pack.collection });
      }
      if (roots.length) {
        const target = (await CompendiumService.ensurePackFolders(pack, [{ key: "curated", name: CURATED_FOLDER }])).get("curated");
        await FolderClass.updateDocuments(roots.map(folder => ({ _id: folder.id, folder: target.id })), { pack: pack.collection });
      }
    } finally {
      if (wasLocked) await pack.configure({ locked: true });
    }
    return { folders: roots.length, items: own.length };
  }

  static async sync({ onProgress=null, includeAlchemy=null }={}) {
    if (!game.user.isGM) throw new Error("Only a GM can synchronize Crafting Core materials.");
    const pack = await this.ensurePack();
    const wasLocked = Boolean(pack.locked);
    if (wasLocked) await pack.configure({ locked: false });

    try {
      const folders = await CompendiumService.ensurePackFolders(pack, this.#folderDefinitions(), { only: this.#folderKeys(this.definitions({ includeAlchemy })) });
      const existing = await pack.getDocuments();
      const byMaterialId = new Map(existing
        .map(item => [String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? ""), item])
        .filter(([id]) => id));
      const catalogOverrides = this.overrides();
      const definitions = this.definitions({ includeAlchemy });
      const overallTotal = definitions.length + 2;
      onProgress?.({ phase: "Preparing Materials", label: "Reading the curated catalog…", current: 0, total: definitions.length, overallCurrent: 0, overallTotal, stats: { created: 0, updated: 0 } });

      const creates = [];
      const updates = [];
      let progressIndex = 0;
      for (const material of definitions) {
        const folder = folders.get(`${material.family}:${material.category}`) ?? folders.get(material.family) ?? null;
        const item = byMaterialId.get(material.id);
        if (!item) {
          creates.push(this.#itemData(material, folder?.id ?? null));
          progressIndex += 1;
          onProgress?.({ phase: "Preparing Materials", label: material.name, current: progressIndex, total: definitions.length, overallCurrent: progressIndex, overallTotal, stats: { created: creates.length, updated: updates.length } });
          continue;
        }

        // Preserve manual GM-facing presentation edits made directly in the pack (name, image,
        // description and weight). Catalog-editor overrides are already merged into material metadata.
        const update = {
          _id: item.id,
          folder: folder?.id ?? null,
          "system.rarities": rarityArray(material.rarity),
          "system.price.value": material.price,
          "system.price.denomination": material.denomination,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL}`]: true,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_ID}`]: material.id,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_FAMILY}`]: material.family,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_NATURE}`]: material.nature,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_CATEGORY}`]: material.category,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_RARITY}`]: material.rarity,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_CHANCE}`]: material.chance,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_QUANTITY}`]: material.quantity,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_TAGS}`]: material.tags ?? [],
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_REQUIRES}`]: material.requires ?? [],
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_BIOMES}`]: material.biomes ?? [],
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_SOURCE_TYPES}`]: material.sourceTypes ?? [],
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_SOURCE_RULES}`]: material.sourceRules ?? {},
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_PROCESSED_FROM}`]: material.processedFrom ?? [],
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_VENDOR_AVAILABILITY}`]: material.vendorAvailability ?? "",
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_MANAGED}`]: true,
          [`flags.${MODULE_ID}.${FLAGS.CONTENT_PACK_ID}`]: CURATED_ALCHEMY_MATERIAL_IDS.has(material.id) ? "hammer-alchemy-inscription" : "hammer-materials",
          [`flags.${MODULE_ID}.${FLAGS.CONTENT_ORIGIN}`]: "pack",
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_CATALOG_VERSION}`]: MATERIAL_CATALOG_VERSION
        };
        // Canonical v0.6.1 assets replace any of the previous native/bundled
        // curated choices. Never replace an explicitly customized external image.
        const explicitIconOverride = String(catalogOverrides?.[material.id]?.img ?? "").trim();
        if (isLegacyCatalogArt(item.img) && (!explicitIconOverride || isLegacyCatalogArt(explicitIconOverride))) {
          update.img = material.img;
        }
        updates.push(update);
        progressIndex += 1;
        onProgress?.({ phase: "Preparing Materials", label: material.name, current: progressIndex, total: definitions.length, overallCurrent: progressIndex, overallTotal, stats: { created: creates.length, updated: updates.length } });
      }

      const ItemClass = CONFIG.Item.documentClass ?? Item.implementation ?? Item;
      onProgress?.({ phase: "Writing Materials", label: `${creates.length} create · ${updates.length} update`, current: 0, total: creates.length + updates.length, overallCurrent: definitions.length, overallTotal, stats: { created: creates.length, updated: updates.length } });
      const created = creates.length ? await ItemClass.createDocuments(creates, { pack: pack.collection }) : [];
      const updated = updates.length ? await ItemClass.updateDocuments(updates, { pack: pack.collection }) : [];
      onProgress?.({ phase: "Reindexing Materials", label: "Refreshing the Materials Compendium index…", current: creates.length + updates.length, total: creates.length + updates.length, overallCurrent: definitions.length + 1, overallTotal, stats: { created: created.length, updated: updated.length } });
      await pack.getIndex({ fields: ["name", "img", "type", "folder", "system.rarities", `flags.${MODULE_ID}.${FLAGS.MATERIAL_ID}`] });
      Hooks.callAll(`${MODULE_ID}.materialsChanged`);
      onProgress?.({ phase: "Materials Complete", label: "Materials Compendium is synchronized.", current: definitions.length, total: definitions.length, overallCurrent: overallTotal, overallTotal, stats: { created: created.length, updated: updated.length } });
      return { pack, created: created.length, updated: updated.length, total: definitions.length };
    } finally {
      if (wasLocked) await pack.configure({ locked: true });
    }
  }

  static async createCustomMaterial({ name="New Crafting Material" }={}) {
    if (!game.user?.isGM) throw new Error("Only a GM can create Crafting Core materials.");
    const pack = await this.ensurePack();
    const wasLocked = Boolean(pack.locked);
    if (wasLocked) await pack.configure({ locked: false });
    try {
      const materialId = `custom-${foundry.utils.randomID(16)}`;
      const normalized = this.#normalizeMaterial({
        id: materialId, name, family: "profession", nature: "trade", category: "general", rarity: "common",
        chance: this.economy().common?.chance ?? 0, quantity: "1", tags: [], requires: [], biomes: [], price: this.economy().common?.price ?? 0, denomination: "gp"
      });
      const folder = await this.#ownFolder(pack, normalized);
      const data = this.#itemData(normalized, folder?.id ?? null);
      data.flags ??= {};
      data.flags[MODULE_ID] ??= {};
      data.flags[MODULE_ID][FLAGS.MATERIAL_MANAGED] = false;
      data.flags[MODULE_ID][FLAGS.CONTENT_ORIGIN] = "world";
      data.flags[MODULE_ID][FLAGS.CONTENT_PACK_ID] = "";
      data.system.source = { custom: "Crafting Core — World Material", book: "", page: "", license: "", rules: "2024", revision: 1 };
      const ItemClass = CONFIG.Item.documentClass ?? Item.implementation ?? Item;
      const [created] = await ItemClass.createDocuments([data], { pack: pack.collection });
      Hooks.callAll(`${MODULE_ID}.materialsChanged`, materialId);
      return created;
    } finally {
      if (wasLocked) await pack.configure({ locked: true });
    }
  }

  static async registerItem(item, { family="profession", nature="trade", rarity="common", category="general" }={}) {
    if (!game.user.isGM) throw new Error("Only a GM can register Crafting Core materials.");
    if (!(item instanceof Item)) throw new Error("Drop a D&D5e Item to register it as a material.");
    const pack = await this.ensurePack();
    const wasLocked = Boolean(pack.locked);
    if (wasLocked) await pack.configure({ locked: false });

    try {
      const economy = this.economy();
      if (item.pack === pack.collection && item.getFlag(MODULE_ID, FLAGS.MATERIAL)) return item;
      const existingDocs = await pack.getDocuments();
      const existingBySource = existingDocs.find(doc => String(doc.getFlag(MODULE_ID, FLAGS.SOURCE_UUID) ?? "") === String(item.uuid));
      if (existingBySource) return existingBySource;
      const materialId = String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) || `custom-${foundry.utils.randomID(16)}`);
      const existingById = existingDocs.find(doc => String(doc.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? "") === materialId);
      if (existingById) return existingById;
      const source = item.toObject();
      const sourceDescription = foundry.utils.deepClone(item.system?.description ?? { value: "", chat: "" });
      const sourceWeight = foundry.utils.deepClone(item.system?.weight ?? { value: 0, units: "lb" });
      const sourcePrice = foundry.utils.deepClone(item.system?.price ?? { value: economy[rarity]?.price ?? 0, denomination: "gp" });
      const normalized = this.#normalizeMaterial({ id: materialId, family, nature, rarity, category, tags: [], requires: [], biomes: [], chance: economy[rarity]?.chance ?? 0, quantity: "1" });
      const folder = await this.#ownFolder(pack, normalized);
      const data = {
        name: item.name,
        type: "loot",
        img: item.img || DEFAULT_MATERIAL_ICON,
        folder: folder?.id ?? null,
        system: {
          description: sourceDescription,
          quantity: 1,
          weight: sourceWeight,
          price: sourcePrice,
          rarities: rarityArray(rarity),
          identified: true,
          unidentified: { description: "" },
          container: null,
          properties: [],
          type: { value: "trade", subtype: "" },
          identifier: `cc-${materialId}`,
          source: { custom: "Crafting Core Custom Material", book: "", page: "", license: "", rules: "2024", revision: 1 }
        },
        flags: foundry.utils.deepClone(source.flags ?? {})
      };
      data.flags[MODULE_ID] = {
        ...(data.flags[MODULE_ID] ?? {}),
        [FLAGS.SOURCE_UUID]: String(item.uuid),
        [FLAGS.MATERIAL]: true,
        [FLAGS.MATERIAL_ID]: materialId,
        [FLAGS.MATERIAL_FAMILY]: normalized.family,
        [FLAGS.MATERIAL_NATURE]: normalized.nature,
        [FLAGS.MATERIAL_CATEGORY]: normalized.category,
        [FLAGS.MATERIAL_RARITY]: normalized.rarity,
        [FLAGS.MATERIAL_CHANCE]: normalized.chance,
        [FLAGS.MATERIAL_QUANTITY]: normalized.quantity,
        [FLAGS.MATERIAL_TAGS]: [],
        [FLAGS.MATERIAL_REQUIRES]: [],
        [FLAGS.MATERIAL_BIOMES]: [],
        [FLAGS.MATERIAL_SOURCE_TYPES]: normalized.sourceTypes ?? [],
        [FLAGS.MATERIAL_SOURCE_RULES]: normalized.sourceRules ?? {},
        [FLAGS.MATERIAL_PROCESSED_FROM]: normalized.processedFrom ?? [],
        [FLAGS.MATERIAL_VENDOR_AVAILABILITY]: normalized.vendorAvailability ?? "",
        [FLAGS.MATERIAL_CREATURE_SOURCES]: [],
        [FLAGS.MATERIAL_MANAGED]: false,
        [FLAGS.CONTENT_ORIGIN]: "world",
        [FLAGS.CONTENT_PACK_ID]: "",
        [FLAGS.MATERIAL_CATALOG_VERSION]: MATERIAL_CATALOG_VERSION
      };

      const ItemClass = CONFIG.Item.documentClass ?? Item.implementation ?? Item;
      const [created] = await ItemClass.createDocuments([data], { pack: pack.collection });
      Hooks.callAll(`${MODULE_ID}.materialsChanged`);
      return created;
    } finally {
      if (wasLocked) await pack.configure({ locked: true });
    }
  }

  static async migrateCuratedCatalogIfNeeded() {
    if (!game.user?.isGM) return { migrated: false };
    const pack = this.pack();
    if (!pack) return { migrated: false, reason: "missing-pack" };
    const docs = await pack.getDocuments();
    const needsMigration = docs.some(item => item.getFlag(MODULE_ID, FLAGS.MATERIAL_MANAGED)
      && (Number(item.getFlag(MODULE_ID, FLAGS.MATERIAL_CATALOG_VERSION) ?? 0) < MATERIAL_CATALOG_VERSION
        || !item.img
        || isLegacyCatalogArt(item.img)));
    if (!needsMigration) return { migrated: false, reason: "current" };
    const result = await this.sync();
    return { migrated: true, ...result };
  }

  static async saveEntry(id, changes={}) {
    if (!game.user.isGM) throw new Error("Only a GM can edit Crafting Core materials.");
    const entry = await this.getEntry(id);
    if (!entry) throw new Error("Crafting material could not be resolved.");
    const normalized = this.#normalizeMaterial({ ...entry, ...foundry.utils.deepClone(changes), id: entry.id });

    if (entry.managed) {
      const overrides = this.overrides();
      overrides[entry.id] = {
        name: normalized.name,
        img: normalized.img,
        family: normalized.family,
        nature: normalized.nature,
        category: normalized.category,
        rarity: normalized.rarity,
        chance: normalized.chance,
        quantity: normalized.quantity,
        tags: normalized.tags,
        requires: normalized.requires,
        biomes: normalized.biomes,
        sourceTypes: normalized.sourceTypes,
        sourceRules: normalized.sourceRules,
        processedFrom: normalized.processedFrom,
        vendorAvailability: normalized.vendorAvailability,
        price: normalized.price,
        denomination: normalized.denomination
      };
      await game.settings.set(MODULE_ID, SETTINGS.MATERIAL_OVERRIDES, overrides);
      await this.sync();
      // Apply presentation fields that sync intentionally preserves.
      const pack = this.pack();
      const docs = await pack.getDocuments();
      const item = docs.find(doc => String(doc.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? "") === entry.id);
      if (item) {
        const wasLocked = Boolean(pack.locked);
        if (wasLocked) await pack.configure({ locked: false });
        try { await item.update({ name: normalized.name, img: normalized.img }); }
        finally { if (wasLocked) await pack.configure({ locked: true }); }
      }
    } else {
      const pack = this.pack();
      if (!pack) throw new Error("Materials Compendium is not available.");
      const docs = await pack.getDocuments();
      const item = docs.find(doc => String(doc.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? "") === entry.id);
      if (!item) throw new Error("Custom material Item is missing from the Materials Compendium.");
      const wasLocked = Boolean(pack.locked);
      if (wasLocked) await pack.configure({ locked: false });
      try {
        const folder = entry.contentPackId ? null : await this.#ownFolder(pack, normalized, item.folder);
        await item.update({
          name: normalized.name,
          img: normalized.img,
          // Content packs with their own folder tree (PHANTYR) keep the Item where it is.
          folder: entry.contentPackId ? (item.folder?.id ?? null) : (folder?.id ?? null),
          "system.rarities": rarityArray(normalized.rarity),
          "system.price.value": normalized.price,
          "system.price.denomination": normalized.denomination,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_FAMILY}`]: normalized.family,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_NATURE}`]: normalized.nature,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_CATEGORY}`]: normalized.category,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_RARITY}`]: normalized.rarity,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_CHANCE}`]: normalized.chance,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_QUANTITY}`]: normalized.quantity,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_TAGS}`]: normalized.tags,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_REQUIRES}`]: normalized.requires,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_BIOMES}`]: normalized.biomes,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_SOURCE_TYPES}`]: normalized.sourceTypes,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_SOURCE_RULES}`]: normalized.sourceRules,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_PROCESSED_FROM}`]: normalized.processedFrom,
          [`flags.${MODULE_ID}.${FLAGS.MATERIAL_VENDOR_AVAILABILITY}`]: normalized.vendorAvailability
        });
      } finally {
        if (wasLocked) await pack.configure({ locked: true });
      }
    }
    Hooks.callAll(`${MODULE_ID}.materialsChanged`, id);
    return this.getEntry(id);
  }

  static async resetCuratedDefaults({ onProgress=null }={}) {
    if (!game.user.isGM) throw new Error("Only a GM can reset Crafting Core materials.");

    // A catalog-wide reset is stronger than Sync Catalog, but it should also be
    // idempotent: after the curated values are restored, pressing the button again
    // must report 0 restored instead of rewriting a small normalization subset on
    // every click.  Reset only the fields Crafting Core owns as curated defaults.
    // World-derived Creature Sources and unrelated module/system flags are preserved.
    await game.settings.set(MODULE_ID, SETTINGS.MATERIAL_OVERRIDES, {});
    await game.settings.set(MODULE_ID, SETTINGS.MATERIAL_ECONOMY, foundry.utils.deepClone(this.DEFAULT_ECONOMY));

    const pack = await this.ensurePack();
    const wasLocked = Boolean(pack.locked);
    if (wasLocked) await pack.configure({ locked: false });
    try {
      const folders = await CompendiumService.ensurePackFolders(pack, this.#folderDefinitions(), { only: this.#folderKeys(this.definitions()) });
      const docs = await pack.getDocuments();
      const byMaterialId = new Map(docs
        .filter(item => item.getFlag(MODULE_ID, FLAGS.MATERIAL_MANAGED))
        .map(item => [String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? ""), item])
        .filter(([id]) => id));

      const same = (left, right) => {
        const normalize = value => {
          if (Array.isArray(value)) return value.map(normalize);
          if (value && typeof value === "object") {
            const out = {};
            for (const key of Object.keys(value).sort()) out[key] = normalize(value[key]);
            return out;
          }
          return value;
        };
        return JSON.stringify(normalize(left)) === JSON.stringify(normalize(right));
      };

      const definitions = this.definitions();
      const overallTotal = definitions.length + 2;
      const updates = [];
      const creates = [];
      let progressIndex = 0;
      onProgress?.({ phase: "Preparing Curated Reset", label: "Comparing curated defaults…", current: 0, total: definitions.length, overallCurrent: 0, overallTotal, stats: { created: 0, restored: 0 } });
      for (const material of definitions) {
        const folder = folders.get(`${material.family}:${material.category}`) ?? folders.get(material.family) ?? null;
        const item = byMaterialId.get(material.id);
        if (!item) {
          creates.push(this.#itemData(material, folder?.id ?? null));
          progressIndex += 1;
          onProgress?.({ phase: "Preparing Curated Reset", label: material.name, current: progressIndex, total: definitions.length, overallCurrent: progressIndex, overallTotal, stats: { created: creates.length, restored: updates.length } });
          continue;
        }

        const update = { _id: item.id };
        let changed = false;
        const setIfDifferent = (path, current, desired) => {
          if (same(current, desired)) return;
          update[path] = foundry.utils.deepClone(desired);
          changed = true;
        };

        setIfDifferent("name", String(item.name ?? ""), material.name);
        setIfDifferent("img", String(item.img ?? ""), material.img || DEFAULT_MATERIAL_ICON);
        setIfDifferent("folder", String(item.folder?.id ?? item.folder ?? ""), String(folder?.id ?? ""));
        setIfDifferent("system.rarities", rarityValues(item.system), rarityArray(material.rarity));
        setIfDifferent("system.price.value", Number(item.system?.price?.value ?? 0), Number(material.price ?? 0));
        setIfDifferent("system.price.denomination", String(item.system?.price?.denomination ?? "gp"), String(material.denomination ?? "gp"));

        const desiredFlags = {
          [FLAGS.MATERIAL]: true,
          [FLAGS.MATERIAL_ID]: material.id,
          [FLAGS.MATERIAL_FAMILY]: material.family,
          [FLAGS.MATERIAL_NATURE]: material.nature,
          [FLAGS.MATERIAL_CATEGORY]: material.category,
          [FLAGS.MATERIAL_RARITY]: material.rarity,
          [FLAGS.MATERIAL_CHANCE]: material.chance,
          [FLAGS.MATERIAL_QUANTITY]: material.quantity,
          [FLAGS.MATERIAL_TAGS]: material.tags ?? [],
          [FLAGS.MATERIAL_REQUIRES]: material.requires ?? [],
          [FLAGS.MATERIAL_BIOMES]: material.biomes ?? [],
          [FLAGS.MATERIAL_SOURCE_TYPES]: material.sourceTypes ?? [],
          [FLAGS.MATERIAL_SOURCE_RULES]: material.sourceRules ?? {},
          [FLAGS.MATERIAL_PROCESSED_FROM]: material.processedFrom ?? [],
          [FLAGS.MATERIAL_VENDOR_AVAILABILITY]: material.vendorAvailability ?? "",
          [FLAGS.MATERIAL_MANAGED]: true,
          [FLAGS.CONTENT_PACK_ID]: CURATED_ALCHEMY_MATERIAL_IDS.has(material.id) ? "hammer-alchemy-inscription" : "hammer-materials",
          [FLAGS.CONTENT_ORIGIN]: "pack",
          [FLAGS.MATERIAL_CATALOG_VERSION]: MATERIAL_CATALOG_VERSION
        };
        for (const [flag, desired] of Object.entries(desiredFlags)) {
          setIfDifferent(`flags.${MODULE_ID}.${flag}`, item.getFlag(MODULE_ID, flag), desired);
        }

        if (changed) updates.push(update);
        progressIndex += 1;
        onProgress?.({ phase: "Preparing Curated Reset", label: material.name, current: progressIndex, total: definitions.length, overallCurrent: progressIndex, overallTotal, stats: { created: creates.length, restored: updates.length } });
      }

      const ItemClass = CONFIG.Item.documentClass ?? Item.implementation ?? Item;
      onProgress?.({ phase: "Restoring Curated Materials", label: `${creates.length} create · ${updates.length} restore`, current: 0, total: creates.length + updates.length, overallCurrent: definitions.length, overallTotal, stats: { created: creates.length, restored: updates.length } });
      const created = creates.length ? await ItemClass.createDocuments(creates, { pack: pack.collection }) : [];
      if (updates.length) await ItemClass.updateDocuments(updates, { pack: pack.collection });
      onProgress?.({ phase: "Reindexing Materials", label: "Refreshing the Materials Compendium index…", current: creates.length + updates.length, total: creates.length + updates.length, overallCurrent: definitions.length + 1, overallTotal, stats: { created: created.length, restored: updates.length } });
      await pack.getIndex({ fields: ["name", "img", "type", "folder", "system.rarities", `flags.${MODULE_ID}.${FLAGS.MATERIAL_ID}`] });
      Hooks.callAll(`${MODULE_ID}.materialsChanged`);
      onProgress?.({ phase: "Curated Reset Complete", label: "Curated Material defaults are restored.", current: definitions.length, total: definitions.length, overallCurrent: overallTotal, overallTotal, stats: { created: created.length, restored: updates.length } });
      return { pack, created: created.length, updated: updates.length, total: definitions.length };
    } finally {
      if (wasLocked) await pack.configure({ locked: true });
    }
  }

  static async resetEntry(id) {
    if (!game.user.isGM) throw new Error("Only a GM can reset Crafting Core materials.");
    const base = DEFAULT_MATERIALS.find(material => material.id === String(id));
    if (!base) throw new Error("Only built-in curated materials can be reset.");
    const overrides = this.overrides();
    delete overrides[id];
    await game.settings.set(MODULE_ID, SETTINGS.MATERIAL_OVERRIDES, overrides);
    await this.sync();

    // Sync deliberately preserves presentation edits made directly in the Compendium. A deliberate
    // "Reset Curated Default" action is different: it restores the curated name and default icon too.
    const pack = this.pack();
    if (pack) {
      const material = this.definitions().find(entry => entry.id === String(id));
      const docs = await pack.getDocuments();
      const item = docs.find(doc => String(doc.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? "") === String(id));
      if (item && material) {
        const wasLocked = Boolean(pack.locked);
        if (wasLocked) await pack.configure({ locked: false });
        try {
          await item.update({ name: material.name, img: material.img || DEFAULT_MATERIAL_ICON });
        } finally {
          if (wasLocked) await pack.configure({ locked: true });
        }
      }
    }
    return this.getEntry(id);
  }

  static async packSummary() {
    const pack = this.pack();
    if (!pack) return { exists: false, collection: this.PACK_ID, count: 0, managed: 0, custom: 0, private: true };
    const docs = await pack.getDocuments();
    let managed = 0;
    let custom = 0;
    for (const item of docs) {
      if (!item.getFlag(MODULE_ID, FLAGS.MATERIAL)) continue;
      if (item.getFlag(MODULE_ID, FLAGS.MATERIAL_MANAGED)) managed += 1;
      else custom += 1;
    }
    return { exists: true, collection: pack.collection, count: docs.length, managed, custom, title: pack.title, private: pack.metadata?.private !== false };
  }

  static openPack() {
    const pack = this.pack();
    if (!pack) return false;
    pack.render?.(true);
    return true;
  }

  static #entryFromItem(item) {
    const family = String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_FAMILY) ?? "profession");
    const nature = String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_NATURE) ?? "trade");
    const entry = {
      id: String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? item.id),
      name: item.name,
      img: item.img || DEFAULT_MATERIAL_ICON,
      family,
      nature,
      category: String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_CATEGORY) ?? ""),
      rarity: String((item.getFlag(MODULE_ID, FLAGS.MATERIAL_RARITY) ?? primaryRarity(item.system)) || "common"),
      chance: Number(item.getFlag(MODULE_ID, FLAGS.MATERIAL_CHANCE) ?? 0),
      quantity: String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_QUANTITY) ?? "1"),
      tags: item.getFlag(MODULE_ID, FLAGS.MATERIAL_TAGS) ?? [],
      requires: item.getFlag(MODULE_ID, FLAGS.MATERIAL_REQUIRES) ?? [],
      biomes: item.getFlag(MODULE_ID, FLAGS.MATERIAL_BIOMES) ?? [],
      sourceTypes: item.getFlag(MODULE_ID, FLAGS.MATERIAL_SOURCE_TYPES) ?? [],
      sourceRules: item.getFlag(MODULE_ID, FLAGS.MATERIAL_SOURCE_RULES) ?? {},
      processedFrom: item.getFlag(MODULE_ID, FLAGS.MATERIAL_PROCESSED_FROM) ?? [],
      vendorAvailability: item.getFlag(MODULE_ID, FLAGS.MATERIAL_VENDOR_AVAILABILITY) ?? "",
      creatureSources: MaterialOriginService.normalizeCreatureSources(item.getFlag(MODULE_ID, FLAGS.MATERIAL_CREATURE_SOURCES) ?? []),
      price: Number(item.system?.price?.value ?? 0),
      denomination: String(item.system?.price?.denomination ?? "gp"),
      managed: false,
      source: "custom",
      contentPackId: String(item.getFlag(MODULE_ID, FLAGS.CONTENT_PACK_ID) ?? ""),
      packUuid: item.uuid
    };
    if (!entry.category) entry.category = this.categoryFor(entry);
    return this.#normalizeMaterial(entry);
  }

  static #itemData(material, folderId=null) {
    return {
      name: material.name,
      type: "loot",
      img: material.img || DEFAULT_MATERIAL_ICON,
      folder: folderId,
      system: {
        description: {
          value: MaterialOriginService.initialDescription(material),
          chat: ""
        },
        quantity: 1,
        weight: { value: 0, units: "lb" },
        price: { value: material.price, denomination: material.denomination },
        rarities: rarityArray(material.rarity),
        identified: true,
        unidentified: { description: "" },
        container: null,
        properties: [],
        type: { value: "trade", subtype: "" },
        identifier: `cc-${material.id}`,
        source: { custom: "Crafting Core — Built-in Curated Catalog", book: "", page: "", license: "", rules: "2024", revision: 1 }
      },
      flags: {
        [MODULE_ID]: {
          [FLAGS.MATERIAL]: true,
          [FLAGS.MATERIAL_ID]: material.id,
          [FLAGS.MATERIAL_FAMILY]: material.family,
          [FLAGS.MATERIAL_NATURE]: material.nature,
          [FLAGS.MATERIAL_CATEGORY]: material.category,
          [FLAGS.MATERIAL_RARITY]: material.rarity,
          [FLAGS.MATERIAL_CHANCE]: material.chance,
          [FLAGS.MATERIAL_QUANTITY]: material.quantity,
          [FLAGS.MATERIAL_TAGS]: material.tags ?? [],
          [FLAGS.MATERIAL_REQUIRES]: material.requires ?? [],
          [FLAGS.MATERIAL_BIOMES]: material.biomes ?? [],
          [FLAGS.MATERIAL_SOURCE_TYPES]: material.sourceTypes ?? [],
          [FLAGS.MATERIAL_SOURCE_RULES]: material.sourceRules ?? {},
          [FLAGS.MATERIAL_PROCESSED_FROM]: material.processedFrom ?? [],
          [FLAGS.MATERIAL_VENDOR_AVAILABILITY]: material.vendorAvailability ?? "",
          [FLAGS.MATERIAL_CREATURE_SOURCES]: [],
          [FLAGS.MATERIAL_MANAGED]: true,
          [FLAGS.CONTENT_PACK_ID]: CURATED_ALCHEMY_MATERIAL_IDS.has(material.id) ? "hammer-alchemy-inscription" : "hammer-materials",
          [FLAGS.CONTENT_ORIGIN]: "pack",
          [FLAGS.MATERIAL_CATALOG_VERSION]: MATERIAL_CATALOG_VERSION
        }
      },
      ownership: { default: 0 }
    };
  }

  static #normalizeMaterial(material) {
    const family = ["creature", "essence", "gathering", "profession"].includes(String(material.family)) ? String(material.family) : "profession";
    const rarity = this.RARITIES.includes(String(material.rarity)) ? String(material.rarity) : "common";
    const normalized = {
      ...material,
      id: String(material.id),
      name: String(material.name || "Material").trim() || "Material",
      img: String(material.img || DEFAULT_MATERIAL_ICON),
      family,
      nature: String(material.nature || (family === "profession" ? "trade" : family === "essence" ? "arcane" : "other")).trim().toLowerCase(),
      rarity,
      rarityLabel: this.rarityLabel(rarity),
      chance: Math.clamp(Number(material.chance) || 0, 0, 100),
      quantity: String(material.quantity || "1").trim() || "1",
      tags: this.#array(material.tags),
      requires: this.#array(material.requires),
      biomes: this.#array(material.biomes),
      sourceTypes: MaterialOriginService.inferSourceTypes(material),
      sourceRules: material.sourceRules && typeof material.sourceRules === "object" && !Array.isArray(material.sourceRules)
        ? foundry.utils.deepClone(material.sourceRules)
        : {},
      processedFrom: MaterialOriginService.normalizeProcessedFrom(material.processedFrom ?? []),
      vendorAvailability: String(material.vendorAvailability ?? "").trim().toLowerCase(),
      creatureSources: MaterialOriginService.normalizeCreatureSources(material.creatureSources ?? []),
      flavor: String(material.flavor ?? "").trim(),
      price: Math.max(0, Number(material.price) || 0),
      denomination: String(material.denomination || "gp")
    };
    normalized.category = String(material.category || this.categoryFor(normalized)).trim().toLowerCase() || this.categoryFor(normalized);
    return normalized;
  }

  static #array(value) {
    if (Array.isArray(value)) return [...new Set(value.map(v => String(v).trim().toLowerCase()).filter(Boolean))];
    return [...new Set(String(value ?? "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean))];
  }

  static #title(value) {
    return String(value ?? "")
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, c => c.toUpperCase());
  }
}
