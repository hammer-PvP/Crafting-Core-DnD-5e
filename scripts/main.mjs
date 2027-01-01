import { MODULE_ID, MODULE_TITLE } from "./constants.mjs";
import { CraftingCoreApp } from "./apps/crafting-core-app.mjs";
import { MaterialGeneratorApp } from "./apps/material-generator-app.mjs";
import { CharacterSheetService } from "./services/character-sheet-service.mjs";
import { CraftingService } from "./services/crafting-service.mjs";
import { KnowledgeItemService } from "./services/knowledge-item-service.mjs";
import { RecipeService } from "./services/recipe-service.mjs";
import { MaterialCatalogService } from "./services/material-catalog-service.mjs";
import { MaterialGenerationService } from "./services/material-generation-service.mjs";
import { HarvestProfileService } from "./services/harvest-profile-service.mjs";
import { CraftingCoreSettingsApp } from "./apps/crafting-core-settings-app.mjs";
import { TokenHarvestService } from "./services/token-harvest-service.mjs";
import { ItemPilesBridge } from "./services/item-piles-bridge.mjs";
import { GearNormalizationService } from "./services/gear-normalization-service.mjs";
import { MaterialStackService } from "./services/material-stack-service.mjs";
import { CuratedContentService } from "./services/curated-content-service.mjs";
import { MaterialSourceService } from "./services/material-source-service.mjs";
import { CuratedAlchemyService } from "./services/curated-alchemy-service.mjs";
import { CuratedEquipmentService } from "./services/curated-equipment-service.mjs";
import { ProductSourceService } from "./services/product-source-service.mjs";
import { ContentPackService } from "./services/content-pack-service.mjs";
import { MaterialCatalogSourceService } from "./services/material-catalog-source-service.mjs";
import { CatalogAuditService } from "./services/catalog-audit-service.mjs";
import { CanonicalAssetsMigrationService } from "./services/canonical-assets-migration-service.mjs";
import { WorldRecordService } from "./services/world-record-service.mjs";
import { TidySheetService } from "./services/tidy-sheet-service.mjs";
import { WorldSetupService } from "./services/world-setup-service.mjs";
import { DowntimeService } from "./services/downtime-service.mjs";
import { WorkstationAccessService } from "./services/workstation-access-service.mjs";
import { DowntimeManagerApp } from "./apps/downtime-manager-app.mjs";

let app = null;
let generatorApp = null;
let downtimeManager = null;

const SUPPORT_URL = "https://buymeacoffee.com/hammer.pvp";

function openCraftingCore() {
  if (!game.user?.isGM) return ui.notifications.warn("Only a GM can configure Crafting Core.");
  try {
    app ??= new CraftingCoreApp();
    app.render({ force: true });
    return app;
  } catch (error) {
    console.error(`${MODULE_TITLE} | Failed to open GM application.`, error);
    ui.notifications.error("Crafting Core could not open. Check the console for details.");
    return null;
  }
}

function openMaterialGenerator() {
  if (!game.user?.isGM) return ui.notifications.warn("Only a GM can generate Crafting Core materials.");
  try {
    generatorApp ??= new MaterialGeneratorApp();
    generatorApp.render({ force: true });
    return generatorApp;
  } catch (error) {
    console.error(`${MODULE_TITLE} | Failed to open Material Generator.`, error);
    ui.notifications.error("Crafting Core could not open Generate Materials. Check the console for details.");
    return null;
  }
}

function openDowntimeManager() {
  if (!game.user?.isGM) return ui.notifications.warn("Only a GM can administer Crafting Downtime.");
  downtimeManager ??= new DowntimeManagerApp();
  downtimeManager.render({ force: true });
  return downtimeManager;
}

const API = {
  open: openCraftingCore,
  openGenerator: openMaterialGenerator,
  openDowntimeManager,
  openWorldSetup: step => game.user?.isGM ? CraftingCoreSettingsApp.open(step) : undefined,
  get worldRecord() { return game.user?.isGM ? WorldRecordService : undefined; },
  get worldSetup() { return game.user?.isGM ? WorldSetupService : undefined; },
  get downtime() { return game.user?.isGM ? DowntimeService : undefined; },
  crafting: CraftingService,
  knowledge: KnowledgeItemService,
  get recipes() { return game.user?.isGM ? RecipeService : undefined; },
  get materials() { return game.user?.isGM ? MaterialCatalogService : undefined; },
  get generation() { return game.user?.isGM ? MaterialGenerationService : undefined; },
  get harvestProfiles() { return game.user?.isGM ? HarvestProfileService : undefined; },
  get tokenHarvest() { return game.user?.isGM ? TokenHarvestService : undefined; },
  get itemPiles() { return game.user?.isGM ? ItemPilesBridge : undefined; },
  get gearNormalization() { return game.user?.isGM ? GearNormalizationService : undefined; },
  materialStacking: MaterialStackService,
  get curated() { return game.user?.isGM ? CuratedContentService : undefined; },
  get curatedAlchemy() { return game.user?.isGM ? CuratedAlchemyService : undefined; },
  get curatedEquipment() { return game.user?.isGM ? CuratedEquipmentService : undefined; },
  get materialSources() { return game.user?.isGM ? MaterialSourceService : undefined; },
  get productSources() { return game.user?.isGM ? ProductSourceService : undefined; },
  get materialCatalogSource() { return game.user?.isGM ? MaterialCatalogSourceService : undefined; },
  get contentPacks() { return game.user?.isGM ? ContentPackService : undefined; },
  get catalogAudit() { return game.user?.isGM ? CatalogAuditService : undefined; }
};

function exposeApi() {
  // The UI launcher must not depend on this convenience namespace, but keep it for
  // backward compatibility and console/module integrations.
  try { game.craftingCore = API; }
  catch (error) { console.warn(`${MODULE_TITLE} | Could not expose game.craftingCore.`, error); }
  const module = game.modules?.get?.(MODULE_ID);
  if (module) module.api = API;
}

function runInitStep(label, fn) {
  try { fn(); }
  catch (error) { console.error(`${MODULE_TITLE} | Init step failed: ${label}.`, error); }
}

Hooks.once("init", () => {
  // Expose the launcher first. A later optional integration failure must never make
  // the Crafting Core button unusable.
  exposeApi();
  runInitStep("recipe settings", () => RecipeService.registerSettings());
  runInitStep("product source settings", () => ProductSourceService.registerSettings());
  runInitStep("knowledge lifecycle settings", () => KnowledgeItemService.registerSettings());
  runInitStep("material settings", () => MaterialCatalogService.registerSettings());
  runInitStep("material catalog source setting", () => MaterialCatalogSourceService.registerSettings());
  runInitStep("harvest profile settings", () => HarvestProfileService.registerSettings());
  runInitStep("World Setup settings", () => WorldSetupService.registerSettings());
  runInitStep("World record settings", () => WorldRecordService.registerSettings());
  runInitStep("Tidy 5e Sheets settings", () => TidySheetService.registerSettings());
  runInitStep("gear normalization settings", () => GearNormalizationService.registerSettings());
  runInitStep("curated content settings", () => CuratedContentService.registerSettings());
  runInitStep("curated alchemy settings", () => CuratedAlchemyService.registerSettings());
  runInitStep("curated equipment settings", () => CuratedEquipmentService.registerSettings());
  runInitStep("content architecture settings", () => ContentPackService.registerSettings());
  runInitStep("v0.6.1 canonical artwork migration setting", () => CanonicalAssetsMigrationService.registerSettings());
  runInitStep("Downtime management settings", () => DowntimeService.registerSettings());
  runInitStep("Workstation access settings", () => WorkstationAccessService.registerSettings());
  runInitStep("Crafting Core settings menu", () => game.settings.registerMenu(MODULE_ID, "craftingCoreSettings", {
    name: "Crafting Core",
    label: "Configure Crafting Core",
    hint: "Set up this World step by step: sources, materials and the creature scan. Also has NPC loot handling, maintenance and Recipe transfer.",
    icon: "fa-solid fa-hammer",
    type: CraftingCoreSettingsApp,
    restricted: true
  }));
  runInitStep("D&D5e Character Sheet patch", () => CharacterSheetService.patchDnd5eSheet());
  runInitStep("Character Sheet hooks", () => CharacterSheetService.installHooks());
  runInitStep("Knowledge Item hooks", () => KnowledgeItemService.installHooks());
  runInitStep("Token Harvest hooks", () => TokenHarvestService.installHooks());
  runInitStep("Generated loot drag/drop", () => ItemPilesBridge.installGeneratedLootDropHook());
  runInitStep("Crafting material auto-stacking", () => MaterialStackService.installHooks());
  runInitStep("Curated content hooks", () => CuratedContentService.installHooks());
  runInitStep("Curated alchemy hooks", () => CuratedAlchemyService.installHooks());
  // v0.5.10+: Material Source rebuilds are GM-invoked maintenance only.
  // Do not attach automatic rebuild hooks that can recreate optional Materials behind the GM.

  console.info(`${MODULE_TITLE} | Initialized.`);
});

Hooks.once("ready", async () => {
  exposeApi();
  try { await RecipeService.prepareSystemLabels(); }
  catch (error) { console.warn(`${MODULE_TITLE} | Could not preload D&D5e proficiency labels.`, error); }
  try { CraftingService.ready(); }
  catch (error) { console.error(`${MODULE_TITLE} | Crafting runtime failed to become ready.`, error); }

  // Startup is deliberately light in v0.5.10+. Curated libraries, Product Source
  // synchronization and catalog restores are GM-invoked maintenance operations.
  // Opening a World must never recreate deleted Curated content or repopulate Builder drafts.
  const activeGM = game.users?.activeGM ?? game.users?.contents?.find(user => user.active && user.isGM);
  if (game.user?.isGM && (!activeGM || activeGM.id === game.user.id)) {
    // First of all: what every Character knows before this version touches anything.
    try {
      const opened = await WorldRecordService.open();
      if (opened.recorded) console.info(`${MODULE_TITLE} | World record saved for ${opened.characters} Character(s); previous version: ${opened.previousVersion || "0.7.3 or older, or a new World"}.`);
    } catch (error) {
      console.error(`${MODULE_TITLE} | World record could not be saved.`, error);
    }
    try {
      const purge = await RecipeService.purgeLegacyDraftsOnce(1);
      if (purge.migrated) console.info(`${MODULE_TITLE} | v0.5.10 Draft cleanup complete: ${purge.purged} Recipe Builder draft${purge.purged === 1 ? "" : "s"} removed.`);
    } catch (error) {
      console.error(`${MODULE_TITLE} | One-time Recipe Builder Draft cleanup failed.`, error);
    }

    // Technical data migrations may still run automatically because they do not install
    // optional Curated libraries or resurrect deleted Compendium content.
    try {
      const migrated = await KnowledgeItemService.migrateLegacyKnowledge();
      if (migrated.actors || migrated.items) console.info(`${MODULE_TITLE} | Migrated legacy knowledge:`, migrated);
    } catch (error) {
      console.error(`${MODULE_TITLE} | Legacy knowledge migration failed.`, error);
    }
    try {
      const contentMigration = await ContentPackService.migrateExistingWorld();
      if (contentMigration.migrated) console.info(`${MODULE_TITLE} | Content architecture migration complete:`, contentMigration);
    } catch (error) {
      console.error(`${MODULE_TITLE} | Content architecture migration failed.`, error);
    }

    try {
      const assets = await CanonicalAssetsMigrationService.migrateInstalledOnce();
      if (assets.migrated) console.info(`${MODULE_TITLE} | Canonical artwork v0.6.1 applied to installed Content Packs:`, assets);
    } catch (error) {
      console.error(`${MODULE_TITLE} | Canonical artwork migration failed; it will be retried on the next GM login.`, error);
    }

    try {
      const harvestMigration = await HarvestProfileService.migrateStoredProfilesToPools();
      if (harvestMigration.migrated) console.info(`${MODULE_TITLE} | Migrated legacy Harvest Profile slots to rarity pools.`, harvestMigration);
    } catch (error) {
      console.error(`${MODULE_TITLE} | Harvest Profile rarity-pool migration failed.`, error);
    }

    try {
      for (const card of await ContentPackService.statusCards()) if (card.updateAvailable && !card.blocked && await WorldRecordService.announceOnce(card.id, card.version)) {
        ui.notifications.info(`Crafting Core: an update for the installed ${card.title} pack is available in World Setup. Recipes your characters know are kept.`);
      }
    } catch (error) {
      console.error(`${MODULE_TITLE} | Content pack update check failed.`, error);
    }
  }
});

Hooks.on("renderApplicationV2", (renderedApp, element) => {
  if (isItemDirectoryApp(renderedApp)) injectItemDirectoryButton(renderedApp, element);
  if (isSettingsConfigApp(renderedApp)) injectSettingsSupportCard(renderedApp, element);
});
Hooks.on("renderItemDirectory", (directoryApp, html) => injectItemDirectoryButton(directoryApp, html));
Hooks.on("renderSettingsConfig", (settingsApp, html) => injectSettingsSupportCard(settingsApp, html));

function isSettingsConfigApp(renderedApp) {
  const name = String(renderedApp?.constructor?.name ?? "");
  const id = String(renderedApp?.id ?? renderedApp?.options?.id ?? "");
  return name === "SettingsConfig" || id === "settings-config" || id === "settings";
}

function injectSettingsSupportCard(settingsApp, element) {
  const root = element instanceof HTMLElement ? element : element?.[0] ?? settingsApp?.element;
  if (!root) return;

  root.querySelectorAll(".crafting-core-support-setting, .crafting-core-suite-setting").forEach(node => node.remove());

  const buttons = [...root.querySelectorAll("button")];
  const configureButton = root.querySelector(`[data-key="${MODULE_ID}.craftingCoreSettings"]`)
    ?? buttons.find(button => String(button.textContent ?? "").trim().replace(/\s+/g, " ") === "Configure Crafting Core");
  if (!configureButton) return;

  const targetRow = configureButton.closest(".form-group, .setting, li") ?? configureButton.parentElement;
  if (!targetRow?.parentElement) return;

  const supportRow = document.createElement(targetRow.tagName === "LI" ? "li" : "div");
  supportRow.className = `${targetRow.className || "form-group"} crafting-core-support-setting`.trim();
  supportRow.innerHTML = `
    <label class="crafting-core-support-label"><i class="fa-solid fa-mug-hot"></i> Support the Creator</label>
    <div class="form-fields crafting-core-support-fields">
      <button type="button" class="crafting-core-support-button">
        <i class="fa-solid fa-mug-hot"></i> Buy Me a Coffee
      </button>
    </div>
    <p class="hint crafting-core-support-hint">Thank you for using Crafting Core! If you enjoy the module and would like to support its continued development, your support helps me dedicate more time to creating, testing, and improving tools for Foundry VTT.</p>`;

  supportRow.querySelector(".crafting-core-support-button")?.addEventListener("click", event => {
    event.preventDefault();
    window.open(SUPPORT_URL, "_blank", "noopener,noreferrer");
  });

  targetRow.parentElement.insertBefore(supportRow, targetRow);

  const suiteRow = document.createElement(targetRow.tagName === "LI" ? "li" : "div");
  suiteRow.className = `${targetRow.className || "form-group"} crafting-core-suite-setting`.trim();
  suiteRow.innerHTML = `
    <label class="crafting-core-suite-label"><i class="fa-solid fa-cubes-stacked"></i> More from Hammer-PvP</label>
    <div class="form-fields crafting-core-suite-list" aria-label="Other Hammer-PvP Foundry VTT modules">
      <span>DnD 5e Character Builder</span>
      <span>DnD 5e Item Creator</span>
      <span>DnD 5e Currency Manager</span>
      <span>Enhanced Audio Player</span>
    </div>
    <p class="hint crafting-core-suite-hint">Crafting Core is part of a growing set of Foundry VTT tools designed to complement one another. Explore the other Hammer-PvP modules when you want character creation, custom items, economy, and audio tools that fit naturally beside your crafting workflow.</p>`;

  targetRow.parentElement.insertBefore(suiteRow, targetRow.nextSibling);
}

function isItemDirectoryApp(directoryApp) {
  const name = String(directoryApp?.constructor?.name ?? "");
  const classes = directoryApp?.options?.classes ?? [];
  return name.includes("ItemDirectory")
    || name.includes("ItemsDirectory")
    || directoryApp?.collection === game.items
    || (classes.includes("directory") && classes.includes("items"));
}

function injectItemDirectoryButton(directoryApp, element) {
  if (!game.user?.isGM) return;
  const root = element instanceof HTMLElement ? element : element?.[0] ?? directoryApp?.element;
  if (!root) return;
  const header = root.querySelector(".directory-header") ?? root.querySelector("header");
  if (!header) return;
  const actions = header.querySelector(".header-actions, .action-buttons") ?? header;

  root.querySelectorAll(".crafting-core-directory-actions, .crafting-core-directory-button").forEach(node => node.remove());

  const wrapper = document.createElement("div");
  wrapper.className = "crafting-core-directory-actions";

  const coreButton = document.createElement("button");
  coreButton.type = "button";
  coreButton.className = "crafting-core-directory-button crafting-core-directory-main";
  coreButton.dataset.tooltip = "Open Crafting Core";
  coreButton.innerHTML = '<i class="fa-solid fa-hammer" inert></i><span>Crafting</span>';
  coreButton.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    openCraftingCore();
  });

  const generatorButton = document.createElement("button");
  generatorButton.type = "button";
  generatorButton.className = "crafting-core-directory-button crafting-core-directory-generator";
  generatorButton.dataset.tooltip = "Generate Materials";
  generatorButton.innerHTML = '<i class="fa-solid fa-dice-d20" inert></i><span>Generate</span>';
  generatorButton.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    openMaterialGenerator();
  });

  const downtimeButton = document.createElement("button");
  downtimeButton.type = "button";
  downtimeButton.className = "crafting-core-directory-button crafting-core-directory-downtime";
  downtimeButton.dataset.tooltip = "Crafting Core — GM Downtime Manager";
  downtimeButton.innerHTML = '<i class="fa-solid fa-hourglass-half" inert></i><span>Downtime Manager</span>';
  downtimeButton.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    openDowntimeManager();
  });
  wrapper.append(coreButton, generatorButton, downtimeButton);
  actions.append(wrapper);
}

