import { FLAGS, KNOWLEDGE_ICONS, MODULE_ID } from "../constants.mjs";
import {
  PHANTYR_CATALOG_VERSION, PHANTYR_ITEM_PACK, PHANTYR_LEARNING_ACCESS, PHANTYR_MATERIALS, PHANTYR_PACK_ID, PHANTYR_RECIPES, PHANTYR_TUNING
} from "../data/phantyr-catalog.mjs";
import { rarityArray } from "../utils/dnd5e-data.mjs";
import { forcedDeletionMap } from "../utils/foundry-data.mjs";
import { CompendiumService } from "./compendium-service.mjs";
import { KnowledgeItemService } from "./knowledge-item-service.mjs";
import { MaterialCatalogService } from "./material-catalog-service.mjs";
import { MaterialCatalogSourceService } from "./material-catalog-source-service.mjs";
import { ProductSourceService } from "./product-source-service.mjs";
import { RecipeService } from "./recipe-service.mjs";

const RECIPE_KIND = "phantyr-recipe";
const CATEGORY_FOLDERS = Object.freeze([
  ["calcificado", "Calcificados"], ["couro", "Couros"], ["liquido", "Líquidos"], ["orgao", "Órgãos"], ["other", "Flora, Minérios e Especiais"]
]);
const QUALITY_LABELS = Object.freeze({ simples: "Simples", superior: "Superior" });

const sourceUuid = itemId => `Compendium.${PHANTYR_ITEM_PACK}.Item.${itemId}`;

/** Installs PHANTYR materials and recipes from the GM's own PHANTYR module. Never runs by itself. */
export class PhantyrContentService {
  static RECIPE_KIND = RECIPE_KIND;

  static expected() {
    return { materials: PHANTYR_MATERIALS.length, products: new Set(PHANTYR_RECIPES.map(row => row.itemId)).size, recipes: PHANTYR_RECIPES.length };
  }

  static async restoreAll({ onProgress=null }={}) {
    if (!game.user?.isGM) throw new Error("Only a GM can install the PHANTYR content pack.");
    const status = MaterialCatalogSourceService.phantyrStatus();
    if (!status.available) throw new Error(status.reason);
    // A World uses the Hammer packs or PHANTYR, never both.
    if (MaterialCatalogSourceService.active() !== PHANTYR_PACK_ID) throw new Error("Choose PHANTYR as this World's material catalog before installing its pack.");

    // Resolve every source before the first write, so an incompatible PHANTYR release changes nothing.
    const documents = new Map((await game.packs.get(PHANTYR_ITEM_PACK).getDocuments()).map(item => [item.id, item]));
    const missing = [...PHANTYR_MATERIALS, ...PHANTYR_RECIPES].filter(row => !documents.has(row.itemId)).map(row => row.name);
    if (missing.length) throw new Error(`PHANTYR ${status.version} no longer has ${missing.length} expected Item(s): ${missing.slice(0, 5).join(", ")}.`);

    const overallTotal = PHANTYR_MATERIALS.length + PHANTYR_RECIPES.length + 1;
    const materials = await this.#syncMaterials(documents, { onProgress, overallTotal });
    const recipes = await this.#syncRecipes(documents, materials.documents, { onProgress, overallTotal });
    onProgress?.({ phase: "Rebuilding Knowledge Authority", label: "Refreshing the published Recipe index…", current: 1, total: 1, overallCurrent: overallTotal - 1, overallTotal });
    await KnowledgeItemService.rebuildAuthorityCache();
    const reconciliation = await KnowledgeItemService.reconcilePublishedKnowledge();
    Hooks.callAll(`${MODULE_ID}.materialsChanged`);
    onProgress?.({ phase: "PHANTYR Complete", label: "PHANTYR Materials, Products and Recipes are ready.", current: 1, total: 1, overallCurrent: overallTotal, overallTotal });
    return {
      materials: { created: materials.created, updated: materials.updated },
      recipes: { created: recipes.created, updated: recipes.updated, kept: recipes.kept },
      reconciliation
    };
  }

  static materialFlags(entry) {
    return {
      [FLAGS.SOURCE_UUID]: sourceUuid(entry.itemId),
      [FLAGS.MATERIAL]: true,
      [FLAGS.MATERIAL_ID]: entry.id,
      [FLAGS.MATERIAL_FAMILY]: entry.family,
      [FLAGS.MATERIAL_NATURE]: entry.category === "mineral" ? "mineral" : PHANTYR_PACK_ID,
      [FLAGS.MATERIAL_CATEGORY]: entry.category,
      [FLAGS.MATERIAL_RARITY]: entry.rarity,
      [FLAGS.MATERIAL_CHANCE]: PHANTYR_TUNING.rarity[entry.rarity].chance,
      [FLAGS.MATERIAL_QUANTITY]: "1",
      [FLAGS.MATERIAL_TAGS]: [PHANTYR_PACK_ID],
      [FLAGS.MATERIAL_REQUIRES]: [],
      [FLAGS.MATERIAL_BIOMES]: entry.biomes ?? [],
      [FLAGS.MATERIAL_SOURCE_TYPES]: entry.sourceTypes ?? ["creature"],
      [FLAGS.MATERIAL_SOURCE_RULES]: foundry.utils.deepClone(entry.match ?? {}),
      [FLAGS.MATERIAL_PROCESSED_FROM]: entry.processedFrom ?? [],
      [FLAGS.MATERIAL_VENDOR_AVAILABILITY]: "",
      // Not "managed": that flag means the built-in Hammer catalog and its automatic sync.
      [FLAGS.MATERIAL_MANAGED]: false,
      [FLAGS.CONTENT_PACK_ID]: PHANTYR_PACK_ID,
      [FLAGS.CONTENT_ORIGIN]: "pack",
      [FLAGS.CURATED_VERSION]: PHANTYR_CATALOG_VERSION
    };
  }

  static async #syncMaterials(documents, { onProgress, overallTotal }) {
    const pack = await MaterialCatalogService.ensurePack();
    const folders = await CompendiumService.ensurePackFolders(pack, [
      { key: "phantyr", name: "PHANTYR" },
      ...CATEGORY_FOLDERS.map(([key, name]) => ({ key, name, parent: "phantyr" }))
    ]);
    const wasLocked = Boolean(pack.locked);
    if (wasLocked) await pack.configure({ locked: false });
    try {
      const byId = new Map((await pack.getDocuments()).map(item => [String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? ""), item]));
      const creates = [];
      const updates = [];
      for (const entry of PHANTYR_MATERIALS) {
        const source = documents.get(entry.itemId);
        const flags = this.materialFlags(entry);
        const sourcePrice = source.system?.price;
        const price = Number(sourcePrice?.value) > 0
          ? { value: Number(sourcePrice.value), denomination: String(sourcePrice.denomination || "gp") }
          : { value: PHANTYR_TUNING.rarity[entry.rarity].price, denomination: "gp" };
        const existing = byId.get(entry.id);
        if (existing) {
          // Restore rules and economy. Name, art, description and folder edits belong to the GM.
          const update = { _id: existing.id, "system.rarities": rarityArray(entry.rarity), "system.price.value": price.value, "system.price.denomination": price.denomination };
          for (const [key, value] of Object.entries(flags)) update[`flags.${MODULE_ID}.${key}`] = value;
          updates.push(update);
          continue;
        }
        const data = source.toObject();
        for (const key of ["_id", "_stats", "sort", "ownership"]) delete data[key];
        data.folder = (folders.get(entry.category) ?? folders.get("other"))?.id ?? null;
        data.system = { ...data.system, quantity: 1, price, rarities: rarityArray(entry.rarity) };
        data.flags = { ...(data.flags ?? {}), [MODULE_ID]: { ...flags, [FLAGS.MATERIAL_CREATURE_SOURCES]: [] } };
        data.ownership = { default: 0 };
        creates.push(data);
      }
      onProgress?.({ phase: "Writing PHANTYR Materials", label: `${creates.length} create · ${updates.length} update`, current: 0, total: PHANTYR_MATERIALS.length, overallCurrent: 0, overallTotal });
      const ItemClass = CONFIG.Item.documentClass ?? Item.implementation ?? Item;
      if (creates.length) await ItemClass.createDocuments(creates, { pack: pack.collection });
      if (updates.length) await ItemClass.updateDocuments(updates, { pack: pack.collection });
      const installed = new Map((await pack.getDocuments()).map(item => [String(item.getFlag(MODULE_ID, FLAGS.MATERIAL_ID) ?? ""), item]));
      return { documents: installed, created: creates.length, updated: updates.length };
    } finally {
      if (wasLocked) await pack.configure({ locked: true });
    }
  }

  static async #syncRecipes(documents, materialDocs, { onProgress, overallTotal }) {
    const pack = await KnowledgeItemService.ensurePack();
    const folders = await CompendiumService.ensurePackFolders(pack, [
      { key: "phantyr", name: "PHANTYR" },
      ...Object.entries(QUALITY_LABELS).map(([key, name]) => ({ key, name, parent: "phantyr" }))
    ]);
    // Finished Items live in the World's Products Compendium, where vendor modules can also read them.
    const productFolders = await CompendiumService.ensurePackFolders(await ProductSourceService.ensureProductsPack(), [
      { key: "phantyr", name: "PHANTYR" },
      ...Object.entries(QUALITY_LABELS).map(([key, name]) => ({ key, name, parent: "phantyr" }))
    ]);
    const wasLocked = Boolean(pack.locked);
    if (wasLocked) await pack.configure({ locked: false });
    let created = 0;
    let updated = 0;
    let kept = 0;
    try {
      const byId = new Map((await pack.getDocuments()).map(item => [String(item.getFlag(MODULE_ID, FLAGS.KNOWLEDGE_RECIPE_ID) ?? ""), item]));
      const ItemClass = CONFIG.Item.documentClass ?? Item.implementation ?? Item;
      for (const entry of PHANTYR_RECIPES) {
        const sourceItem = documents.get(entry.itemId);
        const result = await ProductSourceService.referenceForItem(sourceItem, entry.yields, { contentPackId: PHANTYR_PACK_ID, folderId: productFolders.get(entry.quality)?.id ?? null });
        const recipe = RecipeService.snapshot({ ...this.recipeDefinition(entry, materialDocs, sourceItem.type), result });
        const existing = byId.get(entry.id) ?? null;
        if (existing) recipe.publication = {
          uuid: existing.uuid, pack: pack.collection, sourceType: "Recipe",
          publishedAt: Number(existing.getFlag(MODULE_ID, FLAGS.KNOWLEDGE_PUBLISHED_AT)) || Date.now(), updatedAt: Date.now()
        };
        const data = KnowledgeItemService.knowledgeItemData(recipe, { folderId: folders.get(entry.quality)?.id ?? null, published: true });
        const stages = entry.rests.length + (entry.workshopDays ? 1 : 0);
        data.system.price = { value: stages * PHANTYR_TUNING.recipePricePerStage[entry.quality], denomination: "gp" };
        Object.assign(data.flags[MODULE_ID], {
          [FLAGS.CURATED]: true, [FLAGS.CURATED_ID]: entry.id, [FLAGS.CURATED_KIND]: RECIPE_KIND,
          [FLAGS.CURATED_VERSION]: PHANTYR_CATALOG_VERSION, [FLAGS.CONTENT_PACK_ID]: PHANTYR_PACK_ID, [FLAGS.CONTENT_ORIGIN]: "pack"
        });
        if (existing && this.#customizedByGM(existing, { ...recipe, img: sourceItem.img })) {
          await existing.update({ [`flags.${MODULE_ID}.${FLAGS.PACK_CUSTOMIZED}`]: true, [`flags.${MODULE_ID}.${FLAGS.CURATED_VERSION}`]: PHANTYR_CATALOG_VERSION }, { render: false });
          kept += 1;
        } else if (existing) {
          await this.#updateRecipe(existing, data);
          updated += 1;
        } else {
          await ItemClass.createDocuments([data], { pack: pack.collection });
          created += 1;
        }
        const current = created + updated + kept;
        onProgress?.({ phase: "Writing PHANTYR Products and Recipes", label: entry.name, current, total: PHANTYR_RECIPES.length, overallCurrent: PHANTYR_MATERIALS.length + current, overallTotal, stats: { created, updated, kept } });
      }
      return { created, updated, kept };
    } finally {
      if (wasLocked) await pack.configure({ locked: true });
    }
  }

  static #customizedByGM(item, expected) {
    if (item.getFlag(MODULE_ID, FLAGS.PACK_CUSTOMIZED)) return true;
    // Catalog 2 did not mark edited Recipes, but it differs from catalog 3 only in the Artisan Signature.
    if (Number(item.getFlag(MODULE_ID, FLAGS.CURATED_VERSION)) !== 2) return false;
    const installed = item.getFlag(MODULE_ID, FLAGS.KNOWLEDGE_RECIPE_SNAPSHOT);
    return KnowledgeItemService.authoredFingerprint(installed) !== KnowledgeItemService.authoredFingerprint({ ...expected, artisanSignature: { enabled: false } });
  }

  static async #updateRecipe(item, data) {
    const activities = data.system.activities;
    delete data.system.activities;
    delete data.ownership;
    delete data.folder;
    const current = await KnowledgeItemService.clearPersistedRecipeSnapshot(item);
    await current.update(data, { render: false });
    const ids = Array.from(current.system?.activities ?? [], activity => activity?.id ?? activity?._id).filter(Boolean);
    if (ids.length) await current.update({ "system.activities": forcedDeletionMap(ids) }, { render: false });
    await current.update({ "system.activities": activities }, { render: false });
  }

  /** Pure recipe definition, without the result Item. */
  static recipeDefinition(entry, materialDocs, resultType="") {
    const dc = PHANTYR_TUNING.dc[entry.quality];
    const restWork = entry.rests.reduce((sum, value) => sum + value, 0);
    const requiredWork = restWork + entry.workshopDays;
    const tool = { type: "tool", id: entry.tools[0] };

    // Each stage ends in a check. The last one is the final Crafting Check.
    const milestones = [];
    let hour = 0;
    for (const [index, rests] of entry.rests.entries()) {
      hour += rests;
      if (hour === requiredWork) break;
      milestones.push({ checkpointId: `stage-${index + 1}`, hour, requiresCheck: true, ...tool, dc, followsFinalCheck: true, regressBy: rests, workstation: { required: false } });
    }
    // Book: the workshop days are worked inside a workshop, so access comes before the first one.
    if (entry.workshopDays) milestones.push({ checkpointId: "workshop-start", hour: restWork, requiresCheck: false, ...tool, dc, workstation: { required: true } });

    // Book: a failed check repeats its whole stage and keeps the earlier ones. Each check carries
    // its own stage length; this shared value is only the fallback.
    const repeat = regressBy => ({ mode: "regress", regressBy, loseMaterials: false, lossPercent: 0 });
    const checkedStages = entry.workshopDays ? entry.rests : entry.rests.slice(0, -1);
    const progressFailure = repeat(Math.min(...(checkedStages.length ? checkedStages : [1])));
    const finalFailure = repeat(entry.workshopDays || entry.rests.at(-1));

    const time = [`${entry.rests.join(" + ")} descanso(s) longo(s)`, entry.workshopDays ? `${entry.workshopDays} dia(s) de oficina` : ""].filter(Boolean).join(", ");
    return {
      id: entry.id,
      name: entry.name,
      img: "",
      description: `Insumos básicos: ${entry.gold} PO. O custo não é cobrado automaticamente.\nEtapas: ${time}.`,
      // Same rule as the Equipment pack: durable Items can be signed, stackable consumables and ammunition can't.
      artisanSignature: { enabled: Boolean(resultType) && resultType !== "consumable" },
      craftingMode: "project",
      craftingTime: 0,
      project: {
        requiredWork,
        cadence: "long",
        startsWithRest: true,
        progressCheck: {
          required: milestones.length > 0, hourlyRequired: false, milestonesEnabled: milestones.length > 0, timing: "milestones",
          milestones, ...tool, dc, failure: progressFailure
        },
        extraEffort: { enabled: false }
      },
      craftingResolution: {
        proficiencies: entry.tools.map(id => ({ type: "tool", id })),
        proficiencyMatch: "any",
        attemptPolicy: "requiresProficiency",
        proficientPolicy: "rollNormally",
        check: { required: true, ...tool, dc },
        failure: finalFailure
      },
      learning: { access: PHANTYR_LEARNING_ACCESS },
      ingredients: entry.ingredients.map((slot, index) => ({
        slotId: `slot-${index + 1}`,
        label: "",
        mode: slot.options.length > 1 ? "or" : "fixed",
        quantity: slot.quantity,
        options: slot.options.map((materialId, option) => {
          const item = materialDocs.get(materialId);
          if (!item) throw new Error(`Missing PHANTYR Material ${materialId}.`);
          return {
            ...RecipeService.itemReference(item, slot.quantity, { ingredient: true }),
            optionId: `option-${option + 1}`,
            // Accept both our installed copy and the Item dragged straight from the PHANTYR compendium.
            sourceUuid: String(item.getFlag(MODULE_ID, FLAGS.SOURCE_UUID) ?? item.uuid)
          };
        })
      })),
      result: null,
      knowledge: { label: "Recipe", name: `Receita — ${entry.name}`, img: KNOWLEDGE_ICONS.Recipe },
      publication: null
    };
  }
}
