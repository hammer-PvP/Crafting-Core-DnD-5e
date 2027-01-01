import { TidySheetService } from "../services/tidy-sheet-service.mjs";
import { MODULE_ID } from "../constants.mjs";
import { HarvestProfileService } from "../services/harvest-profile-service.mjs";
import { GearNormalizationService } from "../services/gear-normalization-service.mjs";
import { RecipeTransferApp } from "./recipe-transfer-app.mjs";
import { MaterialSourceService } from "../services/material-source-service.mjs";
import { InventoryResyncService } from "../services/inventory-resync-service.mjs";
import { CuratedEquipmentService } from "../services/curated-equipment-service.mjs";
import { CompendiumFitService } from "../services/compendium-fit-service.mjs";
import { CONTENT_PACK_IDS, ContentPackService } from "../services/content-pack-service.mjs";
import { MaterialCatalogSourceService } from "../services/material-catalog-source-service.mjs";
import { PhantyrContentService } from "../services/phantyr-content-service.mjs";
import { CompendiumService } from "../services/compendium-service.mjs";
import { KnowledgeItemService } from "../services/knowledge-item-service.mjs";
import { MaterialCatalogService } from "../services/material-catalog-service.mjs";
import { ProductSourceService } from "../services/product-source-service.mjs";
import { RecipeService } from "../services/recipe-service.mjs";
import { WorldRecordService } from "../services/world-record-service.mjs";
import { ResultDialog } from "../ui/result-dialog.mjs";
import { WorldSetupService } from "../services/world-setup-service.mjs";
import { CreatureScannerApp } from "./creature-scanner-app.mjs";
import { MaterialCatalogApp } from "./material-catalog-app.mjs";
import { ContentPackActions } from "../ui/content-pack-actions.mjs";
import { OperationProgressApp } from "../ui/operation-progress.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const CHANGE_HOOKS = ["scannerSourcesChanged", "materialCatalogSourceChanged", "harvestProfilesChanged", "materialsChanged"];

/** World Setup: sources, then materials, then the creature scan. Administrative tools sit apart from that path. */
export class CraftingCoreSettingsApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "crafting-core-settings",
    classes: ["crafting-core", "crafting-core-settings-app", "standard-form"],
    tag: "form",
    position: { width: 1040, height: 720 },
    window: { title: "Crafting Core — World Setup", resizable: true }
  };

  static PARTS = {
    main: { template: `modules/${MODULE_ID}/templates/crafting-core-settings.hbs`, scrollable: [".cc-setup-content"] }
  };

  /** Open the window, or bring the open one to the front, on a given step. */
  static open(step=null) {
    const app = foundry.applications.instances?.get?.(this.DEFAULT_OPTIONS.id) ?? new this();
    if (step) app.step = step;
    app.render({ force: true });
    return app;
  }

  step = null;
  selected = [];
  normalizationSelected = [];
  normalizationMode = GearNormalizationService.MODES.NORMALIZE;
  firearmsToCrossbows = false;
  showHiddenSources = false;
  showHiddenItems = false;
  initialized = false;
  dirty = false;
  busy = false;

  async _prepareContext() {
    if (!this.initialized) {
      this.selected = HarvestProfileService.scannerSourceConfig().selected;
      const normalization = GearNormalizationService.config();
      this.normalizationSelected = normalization.sources;
      this.normalizationMode = normalization.mode;
      this.firearmsToCrossbows = Boolean(normalization?.homebrew?.firearmsToCrossbows);
      this.initialized = true;
    }
    const setup = await WorldSetupService.status();
    this.step ??= !setup.sourcesReady ? "sources" : !setup.materialsReady ? "materials" : "scan";
    if (this.step === "scan" && !setup.canScan) this.step = setup.sourcesReady ? "materials" : "sources";
    if (this.step === "materials" && !setup.sourcesReady) this.step = "sources";

    const labels = new Map(MaterialCatalogSourceService.options().map(option => [option.id, option.label]));
    const catalogLabel = labels.get(setup.catalog) ?? "";
    const step = (number, id, label, detail, done, locked) => ({
      number, id, label, detail, done, locked, current: this.step === id, state: done ? "done" : locked ? "locked" : "open"
    });
    const context = {
      setup,
      catalogLabel,
      isSources: this.step === "sources",
      isMaterials: this.step === "materials",
      isScan: this.step === "scan",
      isTools: this.step === "tools",
      steps: [
        step(1, "sources", "Sources", setup.sourcesReady ? `${setup.sources.sourceCount} creature source${setup.sources.sourceCount === 1 ? "" : "s"}` : "Choose at least one", setup.sourcesReady, false),
        step(2, "materials", "Materials & Products", setup.materialsReady ? catalogLabel : setup.catalog ? "Materials missing" : "Choose a catalog", setup.materialsReady, !setup.sourcesReady),
        step(3, "scan", "Creature Scan", !setup.canScan ? "Finish the steps above" : setup.outdated ? "Sources changed" : setup.scanned ? "Done" : "Ready to scan", setup.canScan && setup.scanned && !setup.outdated, !setup.canScan)
      ]
    };
    if (context.isSources) Object.assign(context, await this.#sourcesContext());
    if (context.isMaterials) Object.assign(context, await this.#materialsContext(setup));
    if (context.isScan) Object.assign(context, this.#scanContext(setup, labels));
    if (context.isTools) context.materialSources = await MaterialSourceService.summary();
    if (context.isTools) context.draftBackupCount = Object.keys(RecipeService.draftBackup()).length;
    if (context.isTools) context.tidyPending = TidySheetService.pending().count;
    return context;
  }

  async #sourcesContext() {
    // A saved source stays listed even when it no longer looks useful, so nothing is dropped behind the GM's back.
    const sources = await Promise.all(HarvestProfileService.availableScannerSources().map(async source => {
      const fits = await Promise.all(source.collections.map(id => CompendiumFitService.hasCreatures(id)));
      const labels = source.collections.filter((_, index) => fits[index]).map(id => game.packs.get(id)?.title ?? id);
      return { ...source, fits: fits.some(Boolean), packSummary: (labels.length ? labels : source.packLabels).join(", ") };
    }));
    const items = await Promise.all(GearNormalizationService.availableItemPacks().map(async pack => ({ ...pack, fits: await CompendiumFitService.hasGear(pack.collection) })));

    const order = (rows, selected, key) => {
      const byId = new Map(rows.map(row => [row[key], row]));
      return [...selected.map(id => byId.get(id)).filter(Boolean), ...rows.filter(row => !selected.includes(row[key]))]
        .map(row => ({ ...row, selected: selected.includes(row[key]), priority: selected.indexOf(row[key]) + 1 }));
    };
    const sourceIds = new Set(sources.map(source => source.id));
    this.selected = this.selected.filter(id => sourceIds.has(id));
    const itemIds = new Set(items.map(pack => pack.collection));
    this.normalizationSelected = this.normalizationSelected.filter(id => itemIds.has(id)).slice(0, GearNormalizationService.MAX_SOURCES);
    const sourceRows = order(sources, this.selected, "id");
    const itemRows = order(items, this.normalizationSelected, "collection");
    const atLimit = this.normalizationSelected.length >= GearNormalizationService.MAX_SOURCES;
    const visible = (rows, showAll) => rows.filter(row => showAll || row.fits || row.selected);
    const hidden = rows => rows.filter(row => !row.fits && !row.selected).length;
    this.visibleSources = visible(sourceRows, this.showHiddenSources).map(row => row.id);
    const mode = this.normalizationMode;
    const MODES = GearNormalizationService.MODES;
    return {
      sources: visible(sourceRows, this.showHiddenSources),
      hiddenSourceCount: hidden(sourceRows),
      showHiddenSources: this.showHiddenSources,
      selectedCount: this.selected.length,
      selectedPackCount: sourceRows.filter(row => row.selected).reduce((count, row) => count + row.collections.length, 0),
      normalizeMode: mode === MODES.NORMALIZE,
      removeAllMode: mode === MODES.REMOVE_ALL,
      filterMode: mode === MODES.FILTER,
      keepAllMode: mode === MODES.KEEP_ALL,
      normalizationSources: visible(itemRows, this.showHiddenItems).map(row => ({ ...row, disabled: atLimit && !row.selected })),
      hiddenItemCount: hidden(itemRows),
      showHiddenItems: this.showHiddenItems,
      normalizationSelectedCount: this.normalizationSelected.length,
      normalizationMaxSources: GearNormalizationService.MAX_SOURCES,
      firearmsToCrossbows: this.firearmsToCrossbows
    };
  }

  async #materialsContext(setup) {
    const { PHANTYR } = MaterialCatalogSourceService.SOURCES;
    const usesPhantyr = setup.catalog === PHANTYR;
    const cards = new Map((await ContentPackService.statusCards()).map(card => [card.id, card]));
    const catalogs = MaterialCatalogSourceService.options().map(option => {
      const phantyr = option.id === PHANTYR;
      const card = cards.get(phantyr ? CONTENT_PACK_IDS.PHANTYR : CONTENT_PACK_IDS.MATERIALS);
      const installed = Boolean(card?.installed);
      const present = Boolean(card?.present);
      const current = setup.catalog === option.id;
      const usable = option.available;
      const note = !usable
        ? (option.version ? `Version ${option.version} found. ` : "") + option.reason
        : phantyr ? `PHANTYR — Mecânicas ${option.version} found in this World.` : "Works with the Culinary, Alchemy & Inscription and Equipment packs.";
      return {
        ...option, current, usable, note,
        description: phantyr
          ? "Materials, finished items and recipes from the PHANTYR book, with PHANTYR's own rules for what each creature drops."
          : "The Crafting Core catalog, with materials for creatures, gathering and mining.",
        expected: phantyr ? PhantyrContentService.expected().materials : card?.expected ?? 0,
        expectedProducts: phantyr ? PhantyrContentService.expected().products : 0,
        statusLabel: !usable ? (option.version ? "Update needed" : "Not available") : card?.statusLabel ?? "Not Installed",
        install: String(!installed),
        action: current ? (installed ? "" : present ? "Restore Missing" : "Install") : installed ? "Use This Catalog" : "Install and Use",
        restore: current && installed ? { id: card.id, title: card.title, label: card.actionLabel } : null,
        withoutInstall: !phantyr && !present && !current && usable
      };
    });
    const products = !setup.catalog ? [] : (usesPhantyr ? [CONTENT_PACK_IDS.PHANTYR] : [CONTENT_PACK_IDS.CULINARY, CONTENT_PACK_IDS.ALCHEMY, CONTENT_PACK_IDS.EQUIPMENT])
      .map(id => cards.get(id)).filter(Boolean)
      .map(card => ({ ...card, installable: !card.installed && card.canInstall, offered: card.id !== CONTENT_PACK_IDS.PHANTYR,
        detail: card.id === CONTENT_PACK_IDS.PHANTYR ? card.detail.replace(/^\d+ Materials · /, "") : card.detail, note: card.missingRequirement || card.requirement }));
    return {
      catalogs,
      materialsMissing: Boolean(setup.catalog) && !setup.materialsReady,
      productPacks: products,
      productsFromCatalog: usesPhantyr,
      showInstallMissing: products.filter(card => card.installable).length > 1,
      ownMaterialsNote: setup.catalog === PHANTYR
        ? "Materials you created yourself stay available: add them by hand to any Harvest Profile."
        : "Materials you created yourself are included in the Curated Items scan. With PHANTYR, you add them by hand to a Harvest Profile."
    };
  }

  #scanContext(setup, labels) {
    const { HAMMER, PHANTYR } = MaterialCatalogSourceService.SOURCES;
    const other = labels.get(setup.catalog === PHANTYR ? HAMMER : PHANTYR);
    let scanNotice = "";
    if (!setup.scanned && setup.otherProfileCount) scanNotice = `No ${labels.get(setup.catalog)} profiles yet, so creatures drop no materials until you scan. Your ${setup.otherProfileCount} ${other} profiles are kept and return if you switch back.`;
    else if (setup.outdated) scanNotice = "Your creature sources changed after the last scan. Scan again to include the changes.";
    else if (setup.rulesOutdated) scanNotice = "These profiles were scanned with older PHANTYR rules. Scan again to update them.";
    return { sourceSummary: setup.sources.labels.join(", "), scanNotice, backup: HarvestProfileService.backupInfo() };
  }

  _onRender() {
    const root = this.element;
    const on = (action, handler) => root.querySelectorAll(`[data-action="${action}"]`).forEach(button => button.addEventListener("click", event => {
      event.preventDefault();
      handler(event, button);
    }));
    const rerender = () => this.render({ force: true });
    const change = () => { this.dirty = true; rerender(); };

    on("setup-step", (_, button) => this.#goTo(button.dataset.step));
    root.querySelectorAll('[name="scanner.source"]').forEach(input => input.addEventListener("change", event => {
      const id = String(event.currentTarget.value);
      this.selected = event.currentTarget.checked ? [...new Set([...this.selected, id])] : this.selected.filter(value => value !== id);
      change();
    }));
    on("source-up", (_, button) => this.#move("selected", button.dataset.sourceId, -1));
    on("source-down", (_, button) => this.#move("selected", button.dataset.sourceId, 1));
    on("select-all-sources", () => { this.selected = [...new Set([...this.selected, ...(this.visibleSources ?? [])])]; change(); });
    on("clear-sources", () => { this.selected = []; change(); });
    on("toggle-hidden-sources", () => { this.showHiddenSources = !this.showHiddenSources; rerender(); });

    root.querySelector('[name="normalization.mode"]')?.addEventListener("change", event => {
      this.normalizationMode = String(event.currentTarget.value || GearNormalizationService.MODES.NORMALIZE);
      change();
    });
    root.querySelector('[name="normalization.firearmsToCrossbows"]')?.addEventListener("change", event => {
      this.firearmsToCrossbows = Boolean(event.currentTarget.checked);
      this.dirty = true;
    });
    root.querySelectorAll('[name="normalization.source"]').forEach(input => input.addEventListener("change", event => {
      const id = String(event.currentTarget.value);
      if (!event.currentTarget.checked) this.normalizationSelected = this.normalizationSelected.filter(value => value !== id);
      else if (this.normalizationSelected.length >= GearNormalizationService.MAX_SOURCES) {
        event.currentTarget.checked = false;
        return ui.notifications.warn(`Crafting Core supports up to ${GearNormalizationService.MAX_SOURCES} Gear Normalization Compendiums.`);
      } else if (!this.normalizationSelected.includes(id)) this.normalizationSelected.push(id);
      change();
    }));
    on("normalization-up", (_, button) => this.#move("normalizationSelected", button.dataset.collection, -1));
    on("normalization-down", (_, button) => this.#move("normalizationSelected", button.dataset.collection, 1));
    on("clear-normalization", () => { this.normalizationSelected = []; change(); });
    on("toggle-hidden-items", () => { this.showHiddenItems = !this.showHiddenItems; rerender(); });
    on("save-settings", async () => { if (await this.#save()) await this.close(); });
    on("save-next", () => this.#goTo("materials", { save: true }));

    on("use-catalog", (_, button) => this.#useCatalog(button.dataset.catalog, button.dataset.install === "true"));
    on("install-product-pack", (_, button) => ContentPackActions.installPack({
      id: button.dataset.packId, title: button.dataset.packTitle, present: button.dataset.present === "true", installsMaterials: button.dataset.installsMaterials === "true"
    }).then(rerender));
    on("install-missing-packs", () => ContentPackActions.installMissing().then(rerender));
    on("open-catalog", () => MaterialCatalogApp.open());
    on("sync-culinary-dietary", () => ContentPackActions.updateCulinaryDietary().then(rerender));
    on("scan-packs", () => this.#scan());
    on("restore-profiles", () => this.#restoreProfiles());
    on("open-profiles", () => CreatureScannerApp.open());

    on("resync-material-sources", event => this.#resyncMaterialSources(event));
    on("organize-equipment", event => this.#organizeEquipment(event));
    on("organize-materials", event => this.#organizeMaterials(event));
    on("check-recipes", event => this.#checkRecipes(event));
    on("add-tidy-tab", event => this.#addTidyTab(event));
    on("restore-drafts", event => this.#restoreDrafts(event));
    on("remove-empty-folders", event => this.#removeEmptyFolders(event));
    on("open-recipe-export", () => new RecipeTransferApp({ mode: "export" }).render({ force: true }));
    on("open-recipe-import", () => new RecipeTransferApp({ mode: "import" }).render({ force: true }));

    this._ccHooks ??= CHANGE_HOOKS.map(name => [`${MODULE_ID}.${name}`, Hooks.on(`${MODULE_ID}.${name}`, () => { if (!this.busy) this.render(); })]);
  }

  async close(options={}) {
    for (const [name, id] of this._ccHooks ?? []) Hooks.off(name, id);
    this._ccHooks = null;
    return super.close(options);
  }

  /** Source changes are saved when the GM moves on. Closing the window without saving discards them, as before. */
  async #goTo(step, { save=false }={}) {
    if (this.busy) return;
    if ((save || this.dirty) && !await this.#save()) return;
    this.step = step;
    this.render({ force: true });
  }

  async #useCatalog(catalog, install) {
    if (this.busy) return;
    if (OperationProgressApp.busy) return ui.notifications.warn("Crafting Core is already running another maintenance operation.");
    const setup = await WorldSetupService.status();
    const option = MaterialCatalogSourceService.options().find(row => row.id === catalog);
    if (!option) return;
    const label = foundry.utils.escapeHTML(option.label);
    if (setup.catalog && setup.catalog !== catalog) {
      const confirmed = await foundry.applications.api.DialogV2.confirm({
        window: { title: `Switch to ${option.label}` },
        content: `<p>Use <strong>${label}</strong> materials in this World?</p><ul><li>The packs of the other catalog stay in the Compendiums, but can't be installed or restored while ${label} is active.</li><li>Recipes characters already know, their items and active Projects are not changed.</li><li>Each catalog keeps its own Harvest Profiles. Creatures use ${label} materials after a scan with this catalog.</li></ul>`,
        yes: { label: `Use ${option.label}`, icon: "fa-solid fa-check" },
        no: { label: "Cancel" }
      });
      if (!confirmed) return;
    }
    this.busy = true;
    try {
      if (install) {
        await OperationProgressApp.run({
          title: `Crafting Core — ${option.label}`,
          initial: { phase: "Preparing Materials", label: option.label, current: 0, total: 1, overallCurrent: 0, overallTotal: 1 },
          task: report => ContentPackService.useCatalog(catalog, { install: true, onProgress: report }),
          summarize: () => ({ message: `${option.label} is ready.`, summary: [] })
        });
      } else await ContentPackService.useCatalog(catalog);
    } catch (error) {
      console.error(`${MODULE_ID} | Could not use the ${catalog} catalog.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not change the material catalog.");
    } finally {
      this.busy = false;
      this.render();
    }
  }

  #progress(data) {
    const root = this.element;
    const wrap = root?.querySelector("[data-scan-progress]");
    if (!wrap) return;
    wrap.hidden = false;
    const total = Math.max(0, Number(data.total) || 0);
    const completed = Math.max(0, Number(data.completed) || 0);
    root.querySelector("[data-scan-progress-bar]").style.width = `${total ? Math.round((completed / total) * 100) : 0}%`;
    root.querySelector("[data-scan-progress-label]").textContent = total
      ? `${completed}/${total} Actors · ${data.scanned ?? 0} profiles · ${data.unmatched ?? 0} without materials · ${data.failed ?? 0} failed`
      : "Reading Compendium indexes…";
  }

  async #scan() {
    if (this.busy) return;
    const { profileCount } = await WorldSetupService.status();
    if (profileCount) {
      const confirmed = await foundry.applications.api.DialogV2.confirm({
        window: { title: "Scan Creatures Again" },
        content: `<p>This World has <strong>${profileCount}</strong> Harvest Profile${profileCount === 1 ? "" : "s"} for this catalog.</p><ul><li><strong>Replaced:</strong> the drop pools of every creature in your sources, including pools you changed by hand.</li><li><strong>Kept:</strong> Pinpoint Overrides, and profiles from sources you no longer use.</li></ul><p>You can restore the current profiles after the scan.</p>`,
        yes: { label: "Scan Again", icon: "fa-solid fa-wand-magic-sparkles" },
        no: { label: "Cancel" }
      });
      if (!confirmed) return;
    }
    this.busy = true;
    // The title bar is not part of the template, so a new render does not bring its buttons back.
    const locked = [...(this.element?.querySelectorAll("button:not(:disabled)") ?? [])];
    for (const button of locked) button.disabled = true;
    try {
      const result = await WorldSetupService.scan({ onProgress: data => this.#progress(data) });
      const message = `Creature scan complete: ${result.scanned} Harvest Profiles, ${result.unmatched} creatures without materials, ${result.failed} failures.`;
      result.failed ? ui.notifications.warn(message) : ui.notifications.info(message);
    } catch (error) {
      console.error(`${MODULE_ID} | Creature scan failed.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not scan the configured sources.");
    } finally {
      this.busy = false;
      for (const button of locked) button.disabled = false;
      this.render();
    }
  }

  async #restoreProfiles() {
    if (this.busy) return;
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: "Restore Previous Profiles" },
      content: "<p>Bring back the Harvest Profiles from before the last scan? Changes made after that scan will be lost.</p>",
      yes: { label: "Restore", icon: "fa-solid fa-clock-rotate-left" },
      no: { label: "Cancel" }
    });
    if (!confirmed) return;
    this.busy = true;
    try {
      const count = await WorldSetupService.restorePrevious();
      ui.notifications.info(`Restored ${count} Harvest Profiles.`);
    } catch (error) {
      console.error(`${MODULE_ID} | Harvest Profile restore failed.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not restore the previous profiles.");
    } finally {
      this.busy = false;
      this.render();
    }
  }

  async #resyncMaterialSources(event) {
    event.preventDefault();
    if (OperationProgressApp.busy) return ui.notifications.warn("Crafting Core is already running another maintenance operation.");
    const button = event.currentTarget;
    button.disabled = true;
    const old = button.innerHTML;
    button.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Resyncing…';
    try {
      const result = await OperationProgressApp.run({
        title: "Crafting Core — Resync Sources & Inventories",
        initial: { phase: "Resolving Materials", label: "Preparing the reverse Material source index…" },
        task: async report => {
          const sources = await MaterialSourceService.rebuild({ onProgress: report });
          const inventory = await InventoryResyncService.sync({ onProgress: report });
          return { ...sources, inventory };
        },
        summarize: result => ({
          message: "Material Sources and managed inventories resynchronized successfully.",
          summary: [
            { label: "Materials", value: result.materials ?? 0 },
            { label: "Linked Materials", value: result.linkedMaterials ?? 0 },
            { label: "Creature Links", value: result.creatureLinks ?? 0 },
            { label: "Harvest Profiles", value: result.profiles ?? 0 },
            { label: "Inventories Synced", value: result.inventory?.updated ?? 0 },
            { label: "Icons Updated", value: result.inventory?.icons ?? 0 },
            { label: "Source Descriptions", value: result.inventory?.sources ?? 0 },
            { label: "Culinary Properties", value: result.inventory?.dietaryProperties ?? 0 },
            { label: "Culinary Descriptions", value: result.inventory?.dietaryDescriptions ?? 0 }
          ]
        })
      });
      if (!result) return;
      ui.notifications.info(`Material Sources resynced: ${result.linkedMaterials} linked Materials · ${result.creatureLinks} Actor links.`);
      this.render({ force: true });
    } catch (error) {
      console.error(`${MODULE_ID} | Material Source resync failed.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not resync Material Sources.");
    } finally {
      if (button?.isConnected) {
        button.disabled = false;
        button.innerHTML = old;
      }
    }
  }

  async #organizeEquipment(event) {
    event.preventDefault();
    if (OperationProgressApp.busy) return ui.notifications.warn("Crafting Core is already running maintenance.");
    try {
      const result = await OperationProgressApp.run({
        title: "Crafting Core — Organize Equipment",
        initial: { phase:"Preparing Equipment", label:"Identifying installed managed Equipment…" },
        task: report => CuratedEquipmentService.organizeInstalled({ onProgress:report }),
        summarize: result => ({
          message:"Equipment folders organized without recreating Items.",
          summary:[{ label:"Products Moved", value:result.products }, { label:"Blueprints Moved", value:result.blueprints }]
        })
      });
      if (result) ui.notifications.info(`Equipment organized: ${result.products} Products and ${result.blueprints} Blueprints moved.`);
    } catch (error) { console.error(`${MODULE_ID} | Equipment organization failed.`,error); ui.notifications.error(error.message); }
  }

  async #organizeMaterials(event) {
    event.preventDefault();
    if (OperationProgressApp.busy) return ui.notifications.warn("Crafting Core is already running maintenance.");
    try {
      const { folders, items } = await MaterialCatalogService.organizeFolders();
      ui.notifications.info(folders || items ? `Materials organized: ${folders} folder(s) and ${items} of your own materials moved.` : "The Materials Compendium is already organized.");
    } catch (error) { console.error(`${MODULE_ID} | Material organization failed.`, error); ui.notifications.error(error.message); }
  }

  #checkRecipes(event) {
    event.preventDefault();
    const report = WorldRecordService.check();
    if (!report.recipes) return ui.notifications.info("No Character knew a recipe when this version first opened the World.");
    const list = (label, rows) => rows.length ? [`${label}: ${rows.slice(0, 12).map(row => `${row.actor} — ${row.recipe}`).join("; ")}${rows.length > 12 ? `; and ${rows.length - 12} more` : ""}`] : [];
    return ResultDialog.show({
      title: report.missing.length ? "Some recipes are no longer known" : "Every recipe is still known",
      message: `Compared with ${new Date(report.takenAt).toLocaleString()}, when this version first opened the World: ${report.characters} Character(s), ${report.recipes} known recipe(s).`,
      facts: [
        `Unchanged: ${report.kept}`,
        ...list("Updated from the published source", report.updated),
        ...list("No longer known, forgotten since then or lost", report.missing),
        ...(report.actorsMissing.length ? [`Characters no longer in the World: ${report.actorsMissing.join(", ")}`] : [])
      ],
      tone: report.missing.length ? "warning" : "success",
      icon: report.missing.length ? "fa-solid fa-triangle-exclamation" : "fa-solid fa-circle-check"
    });
  }

  async #addTidyTab(event) {
    event.preventDefault();
    try {
      const added = await TidySheetService.addTab();
      ui.notifications.info(`Crafting tab added to ${added} Tidy 5e layout(s).`);
      this.render({ force: true });
    } catch (error) { console.error(`${MODULE_ID} | The Crafting tab could not be added to Tidy 5e layouts.`, error); ui.notifications.error(error.message); }
  }

  async #restoreDrafts(event) {
    event.preventDefault();
    try {
      const restored = await RecipeService.restoreDraftBackup();
      ui.notifications.info(`${restored} Recipe draft(s) restored.`);
      this.render({ force: true });
    } catch (error) { console.error(`${MODULE_ID} | Draft restore failed.`, error); ui.notifications.error(error.message); }
  }

  async #removeEmptyFolders(event) {
    event.preventDefault();
    if (OperationProgressApp.busy) return ui.notifications.warn("Crafting Core is already running maintenance.");
    try {
      const packs = [MaterialCatalogService.pack(), ProductSourceService.productsPack(), KnowledgeItemService.pack()];
      let removed = 0;
      for (const pack of packs) if (pack) removed += await CompendiumService.removeEmptyFolders(pack);
      ui.notifications.info(removed ? `${removed} empty folder(s) removed.` : "There are no empty Crafting Core folders.");
    } catch (error) { console.error(`${MODULE_ID} | Empty folder cleanup failed.`, error); ui.notifications.error(error.message); }
  }

  #move(list, id, delta) {
    const rows = this[list];
    const index = rows.indexOf(String(id));
    const target = index + delta;
    if (index < 0 || target < 0 || target >= rows.length) return;
    [rows[index], rows[target]] = [rows[target], rows[index]];
    this.dirty = true;
    this.render({ force: true });
  }

  async #save() {
    this.busy = true;
    try {
      await HarvestProfileService.saveScannerSourceConfig(this.selected);
      await GearNormalizationService.saveConfig({
        mode: this.normalizationMode,
        sources: this.normalizationSelected,
        homebrew: { firearmsToCrossbows: this.firearmsToCrossbows }
      });
      this.dirty = false;
      ui.notifications.info(`Crafting Core sources saved: ${this.selected.length} for creatures, ${this.normalizationSelected.length} for items.`);
      return true;
    } catch (error) {
      console.error(`${MODULE_ID} | Could not save Crafting Core settings.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not save settings.");
      return false;
    } finally { this.busy = false; }
  }
}
