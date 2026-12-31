import { MODULE_ID } from "../constants.mjs";
import { ContentPackService } from "../services/content-pack-service.mjs";
import { CuratedContentService } from "../services/curated-content-service.mjs";
import { InventoryResyncService } from "../services/inventory-resync-service.mjs";
import { KnowledgeItemService } from "../services/knowledge-item-service.mjs";
import { MaterialCatalogSourceService } from "../services/material-catalog-source-service.mjs";
import { PHANTYR_PACK_ID } from "../data/phantyr-catalog.mjs";
import { OperationProgressApp } from "./operation-progress.mjs";

/** Content Pack operations with their confirmation and progress windows. World Setup is the only screen that offers them. */
export class ContentPackActions {
  /** Confirm and install or restore one pack.  */
  static async installPack({ id, title, present=false, installsMaterials=false }) {
    if (!id || OperationProgressApp.busy) return false;
    const action = present ? "Restore Defaults" : "Install";
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: `${title} — ${action}` },
      content: `<p>${present ? "Restore the managed defaults for" : "Install"} <strong>${title}</strong>?</p>${installsMaterials ? "<p><strong>Curated Items</strong>, the base materials, is installed first, because this pack needs it.</p>" : ""}<p>World-owned content, learned Character Recipes and active Projects are not removed by this operation.</p>${present && id !== ContentPackService.PACKS.MATERIALS ? `<p>Recipes you customized are kept as they are. To get an original Recipe back, unpublish it in the Knowledge Base first. ${id === PHANTYR_PACK_ID ? "Finished Items you edited are also kept." : "Finished Items of this pack return to their original version."}</p>` : ""}`,
      yes: { label: action, icon: `fa-solid ${present ? "fa-rotate-left" : "fa-download"}` },
      no: { label: "Cancel" }
    });
    if (!confirmed) return false;
    try {
      await OperationProgressApp.run({
        title: `Crafting Core — ${title}`,
        initial: { phase: "Preparing Content Pack", label: title, current: 0, total: 1, overallCurrent: 0, overallTotal: 1 },
        task: async report => {
          await ContentPackService.install(id, { onProgress: report });
          return { kept: await KnowledgeItemService.customizedCount(id) };
        },
        summarize: result => ({ message: `${title} is ready.`, summary: result?.kept ? [{ label: "Customized Recipes Kept", value: result.kept }] : [] })
      });
      return true;
    } catch (error) {
      console.error(`${MODULE_ID} | Content Pack installation failed.`, error);
      ui.notifications.error(error.message ?? `Crafting Core could not install ${title}.`);
      return false;
    }
  }

  static async installMissing() {
    if (OperationProgressApp.busy) return false;
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: "Install Crafting Core Content" },
      content: MaterialCatalogSourceService.active() === MaterialCatalogSourceService.SOURCES.PHANTYR
        ? "<p>Install the missing PHANTYR content?</p><p>The creature scan remains a separate GM action in World Setup.</p>"
        : "<p>Install all content packs still missing from this World?</p><p>Missing packs are installed in dependency order: Curated Items first, then Culinary, Alchemy &amp; Inscription, and SRD Equipment Crafting. The creature scan remains a separate GM action in World Setup.</p>",
      yes: { label: "Install All", icon: "fa-solid fa-download" },
      no: { label: "Cancel" }
    });
    if (!confirmed) return false;
    try {
      const result = await OperationProgressApp.run({
        title: "Crafting Core — Install All Content",
        initial: { phase: "Preparing Content", label: "Resolving installed dependencies…", current: 0, total: 4, overallCurrent: 0, overallTotal: 4 },
        task: report => ContentPackService.installAll({ onProgress: report }),
        summarize: rows => ({
          message: "Content installation complete.",
          summary: [
            { label: "Installed", value: rows.filter(row => !row.skipped).length },
            { label: "Skipped", value: rows.filter(row => row.skipped).length },
            { label: "Next", value: "Scan creatures in World Setup if you want Harvest links" }
          ]
        })
      });
      return Boolean(result);
    } catch (error) {
      console.error(`${MODULE_ID} | Install All failed.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not install all content packs.");
      return false;
    }
  }

  static async updateCulinaryDietary() {
    if (OperationProgressApp.busy) return false;
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: "Update Culinary Nutrition & Hydration" },
      content: "<p>Update <strong>Hydrating</strong> and <strong>Nutritious</strong> properties on the installed Hammer — Culinary Products and their managed copies in Actor inventories, World Items, and unlinked Tokens?</p><p>Existing Recipes, consumed resources, effects, item names and GM-written description text will be preserved. Distilled alcoholic drinks will receive neither property; fermented alcoholic drinks may be nutritious but never hydrating.</p><p>This operation only updates existing items. It does not restore intentionally deleted Products or install missing packs.</p>",
      yes: { label: "Update Culinary Items", icon: "fa-solid fa-droplet" },
      no: { label: "Cancel" }
    });
    if (!confirmed) return false;
    try {
      const result = await OperationProgressApp.run({
        title: "Crafting Core — Culinary Nutrition & Hydration",
        initial: { phase: "Preparing Culinary Items", label: "Checking managed Products…" },
        task: async report => {
          const products = await CuratedContentService.syncDietaryProducts({ onProgress: report });
          const inventory = await InventoryResyncService.sync({ dietaryOnly: true, onProgress: report });
          return { products, inventory };
        },
        summarize: ({ products, inventory }) => ({
          message: "Culinary Nutrition & Hydration synchronized.",
          summary: [
            { label: "Products Updated", value: products.updated },
            { label: "Inventory Copies Updated", value: inventory.updated },
            { label: "Dietary Properties", value: (products.properties ?? 0) + (inventory.dietaryProperties ?? 0) },
            { label: "Descriptions", value: (products.descriptions ?? 0) + (inventory.dietaryDescriptions ?? 0) },
            { label: "Suppressed / Not Installed", value: products.skipped }
          ]
        })
      });
      return Boolean(result);
    } catch (error) {
      console.error(`${MODULE_ID} | Culinary dietary sync failed.`, error);
      ui.notifications.error(error.message ?? "Culinary dietary sync failed.");
      return false;
    }
  }
}
