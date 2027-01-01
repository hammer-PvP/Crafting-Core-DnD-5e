import { MODULE_ID } from "../constants.mjs";
import { HarvestProfileService } from "../services/harvest-profile-service.mjs";
import { MaterialCatalogSourceService } from "../services/material-catalog-source-service.mjs";
import { HarvestProfileEditorApp } from "./harvest-profile-editor-app.mjs";
import { CraftingCoreSettingsApp } from "./crafting-core-settings-app.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class CreatureScannerApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "crafting-core-creature-scanner",
    classes: ["crafting-core", "crafting-core-scanner-app", "standard-form"],
    tag: "form",
    position: { width: 1040, height: 740 },
    window: { title: "Crafting Core — Harvest Profiles", resizable: true }
  };

  static PARTS = {
    main: { template: `modules/${MODULE_ID}/templates/creature-scanner.hbs` }
  };

  static open() {
    const app = foundry.applications.instances?.get?.(this.DEFAULT_OPTIONS.id) ?? new this();
    app.render({ force: true });
    return app;
  }

  filters = { search: "", type: "all" };
  searchDraft = "";

  async _prepareContext() {
    const profiles = HarvestProfileService.list();
    const summary = HarvestProfileService.scannerSourceSummary();
    const catalog = MaterialCatalogSourceService.options().find(option => option.selected);
    const types = [...new Set(profiles.map(profile => profile.creatureType).filter(Boolean))]
      .sort((a, b) => HarvestProfileService.creatureTypeLabel(a).localeCompare(HarvestProfileService.creatureTypeLabel(b), game.i18n.lang));
    const filtered = profiles.filter(profile => this.#matches(profile));

    return {
      catalogLabel: catalog?.label ?? "",
      sourceCount: summary.sourceCount,
      sourcePackCount: summary.packCount,
      sourceLabels: summary.labels,
      sourcesConfigured: summary.sourceCount > 0 && summary.packCount > 0,
      profiles: filtered.map(profile => ({
        ...profile,
        anatomyLabel: profile.analysis?.anatomy?.join(", ") || "No anatomy tags",
        slotCount: profile.slots?.filter(slot => (slot.materialIds?.length ?? 0) > 0 || slot.materialId).length ?? 0,
        candidateCount: profile.slots?.reduce((sum, slot) => sum + (slot.materialIds?.length ?? (slot.materialId ? 1 : 0)), 0) ?? 0,
        essenceCount: profile.essenceSlot?.enabled ? 1 : 0,
        essenceLabel: profile.essenceSlot?.enabled
          ? (profile.essenceSlot.affinities?.length
            ? `Arcane ${profile.essenceSlot.arcaneChance}% / Specific ${profile.essenceSlot.specificChance}% · ${profile.essenceSlot.affinities.map(row => HarvestProfileService.damageTypeLabel(row.type)).join(", ")}`
            : `Arcane ${profile.essenceSlot.arcaneChance}% / Empty ${profile.essenceSlot.emptyChance}%`)
          : catalog?.id === MaterialCatalogSourceService.SOURCES.PHANTYR ? "" : "Essence slot pending reanalysis",
        pinpointCount: profile.pinpointOverrides?.length ?? 0
      })),
      profileCount: profiles.length,
      visibleProfileCount: filtered.length,
      filterSearch: this.searchDraft || this.filters.search,
      typeOptions: [
        { value: "all", label: "All Creature Types", selected: this.filters.type === "all" },
        ...types.map(value => ({ value, label: HarvestProfileService.creatureTypeLabel(value), selected: this.filters.type === value }))
      ]
    };
  }

  _onRender() {
    const root = this.element;
    const search = root.querySelector('[name="profile.search"]');

    root.querySelector('[data-action="configure-sources"]')?.addEventListener("click", event => {
      event.preventDefault();
      CraftingCoreSettingsApp.open();
    });

    search?.addEventListener("input", event => {
      // Keep typing local. Do not rerender the Application on each keystroke.
      this.searchDraft = event.currentTarget.value;
    });
    search?.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      this.#applySearch(event.currentTarget.value);
    });
    search?.addEventListener("blur", event => {
      const related = event.relatedTarget;
      if (related?.matches?.('[data-action="apply-search"], [data-action="clear-search"]')) return;
      const value = event.currentTarget.value;
      setTimeout(() => this.#applySearch(value), 0);
    });
    root.querySelector('[data-action="apply-search"]')?.addEventListener("click", event => {
      event.preventDefault();
      this.#applySearch(search?.value ?? this.searchDraft);
    });
    root.querySelector('[data-action="clear-search"]')?.addEventListener("click", event => {
      event.preventDefault();
      this.searchDraft = "";
      this.filters.search = "";
      this.render({ force: true });
    });
    root.querySelector('[name="profile.type"]')?.addEventListener("change", event => {
      this.filters.type = event.currentTarget.value;
      this.render({ force: true });
    });

    root.querySelectorAll('[data-action="edit-profile"]').forEach(button => button.addEventListener("click", event => {
      event.preventDefault();
      new HarvestProfileEditorApp(button.dataset.profileId).render({ force: true });
    }));
    root.querySelectorAll('[data-action="reanalyze-profile"]').forEach(button => button.addEventListener("click", event => this.#reanalyze(event, button.dataset.profileId)));
    root.querySelectorAll('[data-action="delete-profile"]').forEach(button => button.addEventListener("click", event => this.#delete(event, button.dataset.profileId)));

    this._ccProfileHook ??= Hooks.on(`${MODULE_ID}.harvestProfilesChanged`, () => this.render());
    this._ccCatalogHook ??= Hooks.on(`${MODULE_ID}.materialCatalogSourceChanged`, () => this.render());
    this._ccSourceHook ??= Hooks.on(`${MODULE_ID}.scannerSourcesChanged`, () => this.render());
  }

  async close(options={}) {
    if (this._ccProfileHook) Hooks.off(`${MODULE_ID}.harvestProfilesChanged`, this._ccProfileHook);
    if (this._ccSourceHook) Hooks.off(`${MODULE_ID}.scannerSourcesChanged`, this._ccSourceHook);
    if (this._ccCatalogHook) Hooks.off(`${MODULE_ID}.materialCatalogSourceChanged`, this._ccCatalogHook);
    this._ccCatalogHook = null;
    this._ccProfileHook = null;
    this._ccSourceHook = null;
    return super.close(options);
  }

  #applySearch(value) {
    const next = String(value ?? "");
    this.searchDraft = next;
    if (this.filters.search === next) return;
    this.filters.search = next;
    this.render({ force: true });
  }

  #matches(profile) {
    if (this.filters.type !== "all" && profile.creatureType !== this.filters.type) return false;
    const search = String(this.filters.search || "").trim().toLowerCase();
    if (!search) return true;
    return [profile.name, profile.creatureTypeLabel, profile.subtype, profile.sourcePackLabel, ...(profile.analysis?.anatomy ?? []), ...(profile.essenceSlot?.affinities ?? []).map(row => row.type)]
      .join(" ").toLowerCase().includes(search);
  }

  async #reanalyze(event, id) {
    event.preventDefault();
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const profile = await HarvestProfileService.reanalyze(id);
      ui.notifications.info(`Reanalyzed ${profile.name}. Rarity pools rebuilt; Pinpoint Overrides were preserved.`);
      this.render({ force: true });
    } catch (error) {
      console.error(`${MODULE_ID} | Profile reanalysis failed.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not reanalyze that Actor.");
      button.disabled = false;
    }
  }

  async #delete(event, id) {
    event.preventDefault();
    const profile = HarvestProfileService.get(id);
    if (!profile) return;
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: "Delete Harvest Profile" },
      content: `<p>Delete the Crafting Core Harvest Profile for <strong>${foundry.utils.escapeHTML(profile.name)}</strong>?</p><p>The source Actor is not changed.</p>`,
      yes: { label: "Delete Profile", icon: "fa-solid fa-trash" },
      no: { label: "Cancel" }
    });
    if (!confirmed) return;
    await HarvestProfileService.delete(id);
    ui.notifications.info(`Deleted Harvest Profile: ${profile.name}.`);
    this.render({ force: true });
  }
}
