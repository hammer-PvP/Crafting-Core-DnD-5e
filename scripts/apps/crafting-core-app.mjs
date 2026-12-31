import {
  DEFAULT_KNOWLEDGE_ICON,
  FILE_PICKER_ROOT,
  FLAGS,
  KNOWLEDGE_ICONS,
  KNOWLEDGE_PRICE_BY_RARITY,
  MODULE_ID
} from "../constants.mjs";
import { KnowledgeItemService } from "../services/knowledge-item-service.mjs";
import { RecipeService } from "../services/recipe-service.mjs";
import { ProductSourceService } from "../services/product-source-service.mjs";
import { primaryRarity } from "../utils/dnd5e-data.mjs";
import { ResultDialog } from "../ui/result-dialog.mjs";
import { MaterialGeneratorApp } from "./material-generator-app.mjs";
import { CraftingCoreSettingsApp } from "./crafting-core-settings-app.mjs";
import { ContentPackService } from "../services/content-pack-service.mjs";
import { MaterialCatalogSourceService } from "../services/material-catalog-source-service.mjs";
import { WorldSetupService } from "../services/world-setup-service.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const SETUP_HOOKS = ["scannerSourcesChanged", "materialCatalogSourceChanged", "harvestProfilesChanged", "materialsChanged"].map(name => `dnd5e-crafting-core.${name}`);
const TextEditor = foundry.applications.ux.TextEditor.implementation;

export class CraftingCoreApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "crafting-core-gm",
    classes: ["crafting-core", "crafting-core-gm-app", "standard-form"],
    tag: "form",
    position: { width: 1200, height: 780 },
    window: { title: "Crafting Core", resizable: true }
  };

  static PARTS = {
    main: { template: `modules/${MODULE_ID}/templates/crafting-core.hbs` }
  };

  selectedId = null;
  selectedPublishedRecipeId = null;
  activeView = "drafts";
  draft = null;
  pendingContentScroll = null;
  listSearch = { drafts: "", knowledge: "" };
  listScroll = { drafts: 0, knowledge: 0 };

  constructor(options={}) {
    super(options);
    this.#newDraft();
  }

  /** Only while something is pending, so a configured World sees nothing new. */
  async #setupNotice() {
    try {
      const status = await WorldSetupService.status();
      if (status.complete) return null;
      const next = !status.sourcesReady ? "Choose the creature sources." : !status.materialsReady ? "Choose the World's materials." : "The creature scan is still pending.";
      return { title: `World Setup: ${status.done} of 3 done`, next };
    } catch (error) {
      console.warn("Crafting Core | Could not read the World Setup status.", error);
      return null;
    }
  }

  /** Updates the notice alone: a full render would drop text the GM is typing in the Builder. */
  async #refreshSetupNotice() {
    const banner = this.element?.querySelector("[data-setup-banner]");
    if (!banner) return;
    const setup = await this.#setupNotice();
    banner.hidden = !setup;
    if (!setup) return;
    banner.querySelector("[data-setup-title]").textContent = setup.title;
    banner.querySelector("[data-setup-next]").textContent = setup.next;
  }

  async close(options={}) {
    for (const [name, id] of this._ccSetupHooks ?? []) Hooks.off(name, id);
    this._ccSetupHooks = null;
    return super.close(options);
  }

  async _prepareContext() {
    await RecipeService.prepareSystemLabels();
    const recipes = RecipeService.list();
    const publishedSources = await KnowledgeItemService.publishedSources();
    const publishedById = new Map(publishedSources.map(source => [source.recipeId, source]));
    // Recipes of the catalog this World doesn't use have no Materials here. They stay in the Compendium.
    const usableSources = publishedSources.filter(source => MaterialCatalogSourceService.recipeAllowed(ContentPackService.packIdForDocument(source.item)));

    if (this.selectedId && !recipes.some(recipe => recipe.id === this.selectedId)) this.#newDraft();
    if (this.activeView === "knowledge") {
      if (!this.selectedPublishedRecipeId || !usableSources.some(source => source.recipeId === this.selectedPublishedRecipeId)) {
        this.selectedPublishedRecipeId = usableSources[0]?.recipeId ?? null;
      }
    }

    const currentSource = this.draft?.id ? publishedById.get(String(this.draft.id)) ?? null : null;
    const draftMatchesPublished = Boolean(currentSource && KnowledgeItemService.sameRecipeDefinition(this.draft, currentSource.recipe));
    const selectedPublished = this.selectedPublishedRecipeId ? publishedById.get(this.selectedPublishedRecipeId) ?? null : null;
    const selectedPublishedDraft = selectedPublished ? RecipeService.get(selectedPublished.recipeId) : null;
    const selectedPublishedDraftPending = Boolean(selectedPublishedDraft && !KnowledgeItemService.sameRecipeDefinition(selectedPublishedDraft, selectedPublished.recipe));
    const selectedPublishedIngredientRows = selectedPublished
      ? RecipeService.ingredientSlots(selectedPublished.recipe?.ingredients ?? []).map(slot => ({
        img: slot.options[0]?.img || "icons/svg/item-bag.svg",
        label: slot.label || (slot.mode === "pool"
          ? slot.options.map(option => option.name).join(" / ")
          : slot.mode === "or"
            ? slot.options.map(option => `${option.quantity} ${option.name}`).join(" OR ")
            : slot.options[0]?.name || "Ingredient"),
        modeLabel: slot.mode === "pool" ? "Mix / Pool" : slot.mode === "or" ? "Choose One" : "Fixed",
        quantityLabel: slot.mode === "pool" ? `${slot.quantity} total` : (slot.mode === "fixed" ? `×${slot.options[0]?.quantity ?? 1}` : "")
      })) : [];

    const rarity = String(primaryRarity(this.draft?.result?.snapshot?.system));
    const rarityLabel = rarity ? (CONFIG.DND5E?.itemRarity?.[rarity] ?? rarity) : "No rarity";
    const localizeLabel = value => game.i18n.localize((typeof value === "string" ? value : value?.label) ?? "");
    const skillOptions = Object.entries(CONFIG.DND5E?.skills ?? {}).map(([id, data]) => ({
      value: `skill:${id}`, label: localizeLabel(data) || id
    })).sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang));
    const toolOptions = Object.keys(CONFIG.DND5E?.tools ?? {}).map(id => ({
      value: `tool:${id}`, label: RecipeService.proficiencyLabel({ type: "tool", id })
    })).sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang));
    const abilityOptions = Object.entries(CONFIG.DND5E?.abilities ?? {}).map(([id, data]) => ({
      value: `ability:${id}`, label: localizeLabel(data) || id
    }));
    const saveOptions = Object.entries(CONFIG.DND5E?.abilities ?? {}).map(([id, data]) => ({
      value: `save:${id}`, label: `${localizeLabel(data) || id} Saving Throw`
    }));
    const proficiencyValues = (this.draft?.craftingResolution?.proficiencies ?? []).map(row => `${row.type}:${row.id}`);
    const progressCheckValue = `${this.draft?.project?.progressCheck?.type ?? "tool"}:${this.draft?.project?.progressCheck?.id ?? ""}`;
    const extraEffortCheckValue = `${this.draft?.project?.extraEffort?.type ?? "ability"}:${this.draft?.project?.extraEffort?.id ?? ""}`;
    const checkOptions = [
      ...abilityOptions.map(o => ({ ...o, label: `Ability · ${o.label}` })),
      ...skillOptions.map(o => ({ ...o, label: `Skill · ${o.label}` })),
      ...toolOptions.map(o => ({ ...o, label: `Tool · ${o.label}` })),
      ...saveOptions.map(o => ({ ...o, label: `Saving Throw · ${o.label}` }))
    ];
    const milestoneRows = (this.draft?.project?.progressCheck?.milestones ?? []).map((m, index) => ({
      ...m, index, requiresCheck: m.requiresCheck !== false,
      checkOptions: checkOptions.map(o => ({ ...o, selected: o.value === `${m.type}:${m.id}` }))
    }));
    const ingredientEditorRows = (this.draft?.ingredients ?? []).map((row, index) => {
      const slot = RecipeService.ingredientSlot(row, index);
      const storedAsSlot = Boolean(Array.isArray(row?.options) || row?.slotId || ["fixed", "or", "pool"].includes(String(row?.mode)));
      return {
        index, slotId: slot?.slotId ?? `legacy-${index + 1}`, label: slot?.label ?? "",
        mode: slot?.mode ?? "fixed", poolQuantity: slot?.quantity ?? 1, storedAsSlot,
        hasAlternatives: (slot?.options?.length ?? 0) > 1,
        options: (slot?.options ?? []).map((option, optionIndex) => ({ ...option, optionIndex }))
      };
    });
    return {
      activeView: this.activeView,
      listSearch: this.listSearch[this.activeView] ?? "",
      setup: await this.#setupNotice(),
      recipeCount: recipes.length,
      publishedCount: usableSources.length,
      hiddenPublishedCount: publishedSources.length - usableSources.length,
      hiddenCatalogLabel: MaterialCatalogSourceService.options().find(option => !option.selected)?.label ?? "",
      recipes: recipes.map(recipe => {
        const source = publishedById.get(recipe.id) ?? null;
        const pending = Boolean(source && !KnowledgeItemService.sameRecipeDefinition(recipe, source.recipe));
        return {
          ...recipe,
          craftingSeconds: Math.max(0, Number(recipe.craftingTime) || 0),
          selected: recipe.id === this.selectedId,
          searchText: this.#searchText(recipe, source?.item?.name),
          published: Boolean(source),
          pending,
          sourceType: source?.sourceType ?? recipe.knowledge?.label ?? "Recipe",
          publicationStatus: source ? (pending ? "Published · Changes pending" : "Published · Up to date") : "Draft only"
        };
      }),
      publishedSources: usableSources.map(source => {
        const draft = RecipeService.get(source.recipeId);
        const pending = Boolean(draft && !KnowledgeItemService.sameRecipeDefinition(draft, source.recipe));
        return {
          recipeId: source.recipeId,
          uuid: source.uuid,
          itemId: source.item.id,
          name: source.recipe.name,
          sourceName: source.item.name,
          img: source.item.img || source.recipe.img,
          sourceType: source.sourceType,
          selected: source.recipeId === this.selectedPublishedRecipeId,
          searchText: this.#searchText(source.recipe, source.item.name),
          customized: Boolean(source.item.getFlag(MODULE_ID, FLAGS.PACK_CUSTOMIZED)),
          hasDraft: Boolean(draft),
          pending,
          draftStatus: !draft ? "No Builder draft" : (pending ? "Unpublished changes" : "Draft synchronized")
        };
      }),
      selectedPublished: selectedPublished ? {
        recipeId: selectedPublished.recipeId,
        uuid: selectedPublished.uuid,
        itemId: selectedPublished.item.id,
        sourceName: selectedPublished.item.name,
        sourceType: selectedPublished.sourceType,
        img: selectedPublished.item.img || selectedPublished.recipe.img,
        publishedAtLabel: selectedPublished.publishedAt ? new Date(selectedPublished.publishedAt).toLocaleString() : "",
        updatedAtLabel: selectedPublished.updatedAt ? new Date(selectedPublished.updatedAt).toLocaleString() : "",
        recipe: foundry.utils.deepClone(selectedPublished.recipe),
        hasDraft: Boolean(selectedPublishedDraft),
        draftPending: selectedPublishedDraftPending,
        draftActionLabel: selectedPublishedDraft ? "Continue Editing" : "Edit as Draft",
        draftStatus: !selectedPublishedDraft ? "No Builder draft" : (selectedPublishedDraftPending ? "Unpublished changes" : "Draft synchronized")
      } : null,
      selectedPublishedIngredientRows,
      draft: foundry.utils.deepClone(this.draft),
      draftCraftingSeconds: Math.max(0, Number(this.draft?.craftingTime) || 0),
      ingredientEditorRows,
      editingExisting: Boolean(this.selectedId),
      published: Boolean(currentSource),
      draftMatchesPublished,
      draftHasUnpublishedChanges: Boolean(currentSource && !draftMatchesPublished),
      defaultKnowledgeIcon: DEFAULT_KNOWLEDGE_ICON,
      knowledgeIcons: KNOWLEDGE_ICONS,
      outputRarity: rarityLabel,
      knowledgePrice: Number(KNOWLEDGE_PRICE_BY_RARITY[rarity] ?? 0),
      proficiencyRuleSummary: RecipeService.proficiencyRuleSummary(this.draft?.craftingResolution),
      craftingResolutionOptions: {
        skillOptions, toolOptions, abilityOptions, saveOptions,
        proficiency1: proficiencyValues[0] ?? "",
        proficiency2: proficiencyValues[1] ?? "",
        progressCheckValue,
        milestoneRows,
        extraEffortCheckValue
      }
    };
  }

  #fold(value) {
    return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  #searchText(recipe, sourceName="") {
    return this.#fold([recipe?.name, sourceName, recipe?.result?.name].filter(Boolean).join(" "));
  }

  /** Filters the list in place, so typing never rebuilds the window or an unsaved draft. */
  #bindListSearch(root) {
    const list = root.querySelector(".cc-recipe-list");
    const input = root.querySelector("[data-list-search]");
    if (!list || !input) return;
    const view = this.activeView;
    const rows = [...list.querySelectorAll("[data-search]")];
    const apply = () => {
      const words = this.#fold(input.value).split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const row of rows) {
        row.hidden = !words.every(word => row.dataset.search.includes(word));
        if (!row.hidden) shown += 1;
      }
      root.querySelector("[data-list-no-match]").hidden = !words.length || shown > 0;
      root.querySelector("[data-list-count]").textContent = words.length ? `${shown} / ${rows.length}` : String(rows.length);
    };
    apply();
    list.scrollTop = this.listScroll[view] ?? 0;
    list.addEventListener("scroll", () => { this.listScroll[view] = list.scrollTop; });
    input.addEventListener("input", () => {
      this.listSearch[view] = input.value;
      apply();
      list.scrollTop = 0;
    });
    input.addEventListener("keydown", event => { if (event.key === "Enter") event.preventDefault(); });
  }

  async #openResultItem(event, result) {
    event.preventDefault();
    try {
      const item = await ProductSourceService.editableItem(result);
      if (!item) throw new Error("The crafted Item could not be found.");
      item.sheet?.render?.({ force: true });
    } catch (error) {
      console.error(`${MODULE_ID} | Could not open the crafted Item.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not open the crafted Item.");
    }
  }

  _onRender() {
    const root = this.element;
    this.#bindListSearch(root);
    this._ccSetupHooks ??= SETUP_HOOKS.map(name => [name, Hooks.on(name, () => this.#refreshSetupNotice())]);
    root.querySelector('[data-action="show-drafts"]')?.addEventListener("click", event => {
      event.preventDefault();
      if (this.activeView === "drafts") return;
      this.activeView = "drafts";
      this.render({ force: true });
    });
    root.querySelector('[data-action="show-knowledge-base"]')?.addEventListener("click", event => {
      event.preventDefault();
      if (this.activeView === "knowledge") return;
      this.#syncDraftFromForm();
      this.activeView = "knowledge";
      this.render({ force: true });
    });
    root.querySelector('[data-action="new-recipe"]')?.addEventListener("click", event => {
      event.preventDefault(); this.activeView = "drafts"; this.#newDraft(); this.render({ force: true });
    });
    root.querySelector('[data-action="open-material-generator"]')?.addEventListener("click", event => {
      event.preventDefault();
      const launcher = game.modules?.get?.(MODULE_ID)?.api?.openGenerator;
      if (typeof launcher === "function") launcher();
      else new MaterialGeneratorApp().render({ force: true });
    });
    root.querySelectorAll('[data-action="open-world-setup"]').forEach(button => button.addEventListener("click", event => {
      event.preventDefault();
      CraftingCoreSettingsApp.open();
    }));
    root.querySelector('[data-action="open-learn-sources"]')?.addEventListener("click", async event => {
      event.preventDefault();
      const pack = KnowledgeItemService.pack() ?? await KnowledgeItemService.ensurePack();
      pack.render?.(true);
    });
    root.querySelectorAll('[data-recipe-id]').forEach(button => button.addEventListener("click", event => {
      event.preventDefault(); this.#loadRecipe(button.dataset.recipeId); this.render({ force: true });
    }));
    root.querySelectorAll('[data-published-recipe-id]').forEach(button => button.addEventListener("click", event => {
      event.preventDefault();
      this.selectedPublishedRecipeId = String(button.dataset.publishedRecipeId || "");
      this.render({ force: true });
    }));
    root.querySelector('[data-action="edit-published-source"]')?.addEventListener("click", event => this.#editPublished(event));
    root.querySelector('[data-action="open-published-item"]')?.addEventListener("click", event => this.#openPublishedItem(event));
    root.querySelector('[data-action="open-published-result"]')?.addEventListener("click", async event => {
      event.preventDefault();
      const source = await KnowledgeItemService.publishedSource(this.selectedPublishedRecipeId);
      await this.#openResultItem(event, source?.recipe?.result);
    });
    root.querySelector('[data-action="open-result"]')?.addEventListener("click", event => this.#openResultItem(event, this.draft?.result));
    root.querySelector('[data-action="unpublish-source"]')?.addEventListener("click", event => this.#unpublish(event));
    for (const name of ["proficiency1", "proficiency2", "proficiencyMatch", "attemptPolicy", "proficientPolicy", "requireCraftingCheck", "craftingDC"]) {
      root.querySelector(`[name="${name}"]`)?.addEventListener("change", () => {
        this.#syncDraftFromForm();
        this.#rerenderPreservingScroll();
      });
    }

    root.querySelector('[data-action="save-recipe"]')?.addEventListener("click", event => this.#save(event));
    root.querySelector('[data-action="delete-recipe"]')?.addEventListener("click", event => this.#delete(event));
    root.querySelector('[data-action="publish-recipe"]')?.addEventListener("click", event => this.#publish(event));
    root.querySelectorAll('[data-action="remove-ingredient"]').forEach(button => button.addEventListener("click", event => {
      event.preventDefault();
      this.#syncDraftFromForm();
      this.draft.ingredients.splice(Number(button.dataset.index), 1);
      this.#rerenderPreservingScroll();
    }));
    root.querySelectorAll('[data-action="remove-ingredient-option"]').forEach(button => button.addEventListener("click", event => {
      event.preventDefault(); this.#syncDraftFromForm();
      const slotIndex = Number(button.dataset.slotIndex);
      const optionIndex = Number(button.dataset.optionIndex);
      const row = this.draft.ingredients[slotIndex];
      if (!row) return;
      const slot = RecipeService.ingredientSlot(row, slotIndex);
      slot.options.splice(optionIndex, 1);
      if (!slot.options.length) this.draft.ingredients.splice(slotIndex, 1);
      else if (slot.options.length === 1 && slot.mode === "or") {
        const only = { ...slot.options[0], quantity: Math.max(1, Number(slot.options[0].quantity) || 1) };
        delete only.optionId;
        this.draft.ingredients[slotIndex] = only;
      } else this.draft.ingredients[slotIndex] = slot;
      this.#rerenderPreservingScroll();
    }));
    root.querySelectorAll('[data-ingredient-mode]').forEach(select => select.addEventListener("change", event => {
      event.preventDefault(); this.#syncDraftFromForm();
      const index = Number(select.dataset.ingredientMode);
      const row = this.draft.ingredients[index];
      if (!row) return;
      const slot = RecipeService.ingredientSlot(row, index);
      const requested = String(select.value || "fixed");
      if (requested === "fixed" && slot.options.length > 1) ui.notifications.warn("A Fixed slot can contain only one Item. Remove alternatives first.");
      else {
        slot.mode = requested;
        if (requested === "fixed" && slot.options.length === 1) {
          const flat = { ...slot.options[0], quantity: Math.max(1, Number(slot.options[0].quantity) || 1) };
          delete flat.optionId;
          this.draft.ingredients[index] = flat;
        } else this.draft.ingredients[index] = slot;
      }
      this.#rerenderPreservingScroll();
    }));
    root.querySelector('[data-action="clear-result"]')?.addEventListener("click", event => {
      event.preventDefault(); this.#syncDraftFromForm(); this.draft.result = null; this.#rerenderPreservingScroll();
    });
    root.querySelectorAll('[data-drop-kind]').forEach(zone => {
      zone.addEventListener("dragover", event => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; zone.classList.add("drag-over"); });
      zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
      zone.addEventListener("drop", event => this.#onDrop(event, zone.dataset.dropKind, zone.dataset.slotIndex));
    });
    root.querySelectorAll('[data-action="browse-image"]').forEach(button => button.addEventListener("click", event => this.#browseImage(event, button.dataset.target)));
    root.querySelector('[name="knowledgeLabel"]')?.addEventListener("change", event => {
      this.#syncDraftFromForm();
      const oldDefaults = new Set(["icons/svg/book.svg", DEFAULT_KNOWLEDGE_ICON, ...Object.values(KNOWLEDGE_ICONS)]);
      const current = String(this.draft.knowledge?.img || "");
      if (!current || oldDefaults.has(current)) this.draft.knowledge.img = KNOWLEDGE_ICONS[event.currentTarget.value] ?? DEFAULT_KNOWLEDGE_ICON;
      this.#rerenderPreservingScroll();
    });
    // These checkboxes only reveal/hide existing DOM sections. Do not rebuild the
    // entire Recipe Editor just to show Add Checkpoint (nor change scroll position).
    const updateProgressVisibility = () => {
      const required = Boolean(root.querySelector('[name="requireProgressCheck"]')?.checked);
      const specific = Boolean(root.querySelector('[name="specificMilestones"]')?.checked);
      const settings = root.querySelector('[data-progress-check-settings]');
      const every = root.querySelector('[data-progress-every]');
      const milestoneSection = root.querySelector('[data-progress-milestones]');
      const failure = root.querySelector('[data-progress-check-failure]');
      if (settings) settings.hidden = false;
      if (every) every.hidden = specific || !required;
      if (milestoneSection) milestoneSection.hidden = !specific;
      const milestoneChecks = [...root.querySelectorAll('[data-checkpoint-requires-check]')]
        .some(input => input.checked);
      if (failure) failure.hidden = !required && !(specific && milestoneChecks);
    };
    for (const name of ["requireProgressCheck", "specificMilestones"]) {
      root.querySelector(`[name="${name}"]`)?.addEventListener("change", () => {
        updateProgressVisibility(); this.#syncDraftFromForm();
      });
    }
    root.querySelectorAll('[data-checkpoint-requires-check]').forEach(box => box.addEventListener("change", () => {
      box.closest('.cc-checkpoint-card')?.querySelectorAll('.cc-checkpoint-check-field')
        .forEach(label => { label.hidden = !box.checked; });
      updateProgressVisibility(); this.#syncDraftFromForm();
    }));
    root.querySelectorAll('[data-checkpoint-station-required]').forEach(box => box.addEventListener("change", () => {
      this.#syncDraftFromForm();
    }));
    // Clarify absolute hour thresholds in place, with no editor rebuild or scroll jump.
    root.querySelectorAll('[data-checkpoint-hour]').forEach(input => input.addEventListener("input", () => {
      const card = input.closest('.cc-checkpoint-card');
      const label = card?.querySelector('[data-checkpoint-hour-explanation]');
      const hour = Number(input.value);
      if (label) label.textContent = Number.isSafeInteger(hour) && hour > 0
        ? `At ${hour} hours of progress, resolve this checkpoint before starting hour ${hour + 1}. This is not a recurring interval.`
        : "Enter the exact crafting hour when this checkpoint must be resolved.";
    }));
    updateProgressVisibility();
    root.querySelectorAll('[data-resolution-rerender]').forEach(input => input.addEventListener("change", () => {
      this.#syncDraftFromForm();
      this.#rerenderPreservingScroll();
    }));
    root.querySelector('[data-action="add-checkpoint"]')?.addEventListener("click", event => {
      event.preventDefault(); this.#syncDraftFromForm();
      const milestones = this.draft.project.progressCheck.milestones ?? [];
      const taken = new Set(milestones.map(m => m.hour));
      const hour = Array.from({ length: this.draft.project.requiredWork }, (_, i) => i + 1).find(h => !taken.has(h));
      if (!hour) return ui.notifications.warn("Every Crafting Hour already has a checkpoint.");
      milestones.push({ checkpointId: foundry.utils.randomID(16), hour,
        type: this.draft.project.progressCheck.type, id: this.draft.project.progressCheck.id,
        dc: this.draft.project.progressCheck.dc,
        requiresCheck: true, // new milestone defaults to a check; GM may uncheck for workstation-only
        workstation: { required: false, name: "" } });
      this.draft.project.progressCheck.milestones = milestones;
      this.#rerenderPreservingScroll();
    });
    root.querySelectorAll('[data-action="remove-checkpoint"]').forEach(button => button.addEventListener("click", event => {
      event.preventDefault(); this.#syncDraftFromForm();
      this.draft.project.progressCheck.milestones = (this.draft.project.progressCheck.milestones ?? [])
        .filter(m => m.checkpointId !== button.dataset.checkpointId);
      this.#rerenderPreservingScroll();
    }));
    const lossSlider = root.querySelector('[name="failureLossPercent"]');
    const lossOutput = root.querySelector('[data-failure-loss-output]');
    if (lossSlider && lossOutput) lossSlider.addEventListener("input", () => { lossOutput.textContent = `${lossSlider.value}%`; });
    const progressLossSlider = root.querySelector('[name="progressFailLossPercent"]');
    const progressLossOutput = root.querySelector('[data-progress-failure-loss-output]');
    if (progressLossSlider && progressLossOutput) progressLossSlider.addEventListener("input", () => { progressLossOutput.textContent = `${progressLossSlider.value}%`; });

    if (this.pendingContentScroll !== null) {
      const scrollTop = this.pendingContentScroll;
      this.pendingContentScroll = null;
      requestAnimationFrame(() => {
        const content = this.element?.querySelector?.(".cc-content");
        if (content) content.scrollTop = scrollTop;
      });
    }
  }

  #rerenderPreservingScroll() {
    this.pendingContentScroll = this.element?.querySelector?.(".cc-content")?.scrollTop ?? 0;
    this.render({ force: true });
  }

  #newDraft() {
    this.selectedId = null;
    this.draft = RecipeService.normalize({
      id: foundry.utils.randomID(20),
      name: "New Recipe",
      description: "",
      craftingMode: "timed",
      craftingTime: 10,
      project: {
        requiredWork: 2,
        cadence: "long",
        progressCheck: {
          required: false, timing: "every", type: "tool", id: "smith", dc: 12,
          failure: { mode: "noProgress", regressBy: 1, loseMaterials: false, lossPercent: 50 }
        },
        extraEffort: {
          enabled: false, type: "ability", id: "con", dc: 12, progressGain: 1,
          failure: { mode: "noProgress", regressBy: 1 }
        }
      },
      craftingResolution: {
        proficiencies: [],
        proficiencyMatch: "any",
        attemptPolicy: "anyone",
        proficientPolicy: "rollNormally",
        check: { required: false, type: "skill", id: "arc", dc: 15 },
        failure: { mode: "failProject", regressBy: 1, loseMaterials: false, lossPercent: 50 }
      },
      learning: { access: "followCraftingEligibility" },
      playerVisibility: {
        output: true, ingredients: true, ingredientQuantities: true, craftCount: true, proficiencies: true, attemptPolicy: true,
        craftingCheck: true, craftingDC: true, failure: true, failurePercent: true, craftingTime: true,
        projectProgress: true, progressCheck: true, progressDC: true, progressFailure: true, progressFailurePercent: true,
        extraEffort: true, extraEffortCheck: true, extraEffortDC: true, extraEffortFailure: true, description: true
      },
      ingredients: [],
      result: null,
      artisanSignature: { enabled: false },
      knowledge: { label: "Recipe", name: "", img: KNOWLEDGE_ICONS.Recipe }
    });
  }

  #loadRecipe(id) {
    const recipe = RecipeService.get(id);
    if (!recipe) return;
    this.selectedId = recipe.id;
    this.draft = RecipeService.normalize(foundry.utils.deepClone(recipe));
  }

  async #editPublished(event) {
    event.preventDefault();
    const recipeId = String(this.selectedPublishedRecipeId || "");
    if (!recipeId) return;
    try {
      const draft = await KnowledgeItemService.draftFromPublished(recipeId);
      this.activeView = "drafts";
      this.selectedId = draft.id;
      this.draft = RecipeService.normalize(foundry.utils.deepClone(draft));
      this.render({ force: true });
    } catch (error) {
      console.error(`${MODULE_ID} | Could not open published Knowledge Source as a draft.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not open that published source for editing.");
    }
  }

  async #openPublishedItem(event) {
    event.preventDefault();
    const recipeId = String(this.selectedPublishedRecipeId || "");
    if (!recipeId) return;
    try {
      const source = await KnowledgeItemService.publishedSource(recipeId);
      if (!source?.item) throw new Error("That Knowledge Source is no longer published.");
      source.item.sheet?.render?.({ force: true });
    } catch (error) {
      console.error(`${MODULE_ID} | Could not open published Knowledge Item.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not open that Knowledge Source.");
    }
  }

  async #unpublish(event) {
    event.preventDefault();
    const recipeId = String(this.selectedPublishedRecipeId || "");
    if (!recipeId) return;
    const source = await KnowledgeItemService.publishedSource(recipeId);
    if (!source) {
      ui.notifications.warn("That Knowledge Source is no longer published.");
      this.render({ force: true });
      return;
    }
    const recipeName = foundry.utils.escapeHTML(String(source.recipe?.name || source.item?.name || "this Recipe"));
    const confirmation = await foundry.applications.api.DialogV2.input({
      window: { title: "Unpublish Knowledge Source" },
      content: `<section class="cc-unpublish-dialog"><p>Unpublish <strong>${recipeName}</strong>?</p><p>This removes the authoritative source from <strong>Crafting Core — Learn Sources</strong>. By default, Characters who already learned it <strong>keep the Recipe as Legacy Knowledge</strong>, and active Projects remain unchanged.</p><label class="cc-confirm-check"><input type="checkbox" name="forgetActors"><span><strong>Also remove learned knowledge from Characters</strong><small>Destructive. Characters with an active Project using this Recipe are protected and may refuse the removal.</small></span></label><p>To confirm the unpublish action, type <strong>I AGREE</strong>.</p><input type="text" name="confirmation" autocomplete="off" autofocus placeholder="I AGREE"></section>`,
      ok: { label: "Unpublish", icon: "fa-solid fa-book-skull" },
      rejectClose: false,
      modal: true
    });
    if (!confirmation) return;
    const confirmed = String(confirmation.confirmation ?? "").trim().replace(/\s+/g, " ").toLowerCase() === "i agree";
    if (!confirmed) {
      await ResultDialog.show({
        title: "Confirmation Required",
        message: "The Knowledge Source was not unpublished. Type I AGREE exactly (capitalization and extra spaces do not matter).",
        tone: "warning",
        icon: "fa-solid fa-shield-halved"
      });
      return;
    }

    try {
      const forgetActors = confirmation.forgetActors === true || confirmation.forgetActors === "true" || confirmation.forgetActors === "on";
      const result = await KnowledgeItemService.unpublishRecipe(recipeId, { preserveKnowledge: !forgetActors, forgetActors });
      this.selectedPublishedRecipeId = null;
      if (result.reconciliation?.failed?.length) {
        await ResultDialog.show({
          title: "Unpublished — Reconciliation Pending",
          message: `${source.item.name} was removed from Learn Sources, but some derived knowledge cleanup is still pending. Use Materials & Products → Synchronize Product Sources to retry the reconciliation.`,
          facts: result.reconciliation.failed.map(row => row.actorName || row.recipeName || row.scope || row.error).filter(Boolean),
          tone: "warning",
          icon: "fa-solid fa-triangle-exclamation"
        });
      } else if (result.forgotten?.failed?.length) {
        await ResultDialog.show({
          title: "Unpublished — Some Knowledge Protected",
          message: `${source.item.name} was unpublished. Some Characters could not forget the Recipe, usually because an active Project is protecting its frozen state.`,
          facts: result.forgotten.failed.map(row => row.actorName || row.error).filter(Boolean),
          tone: "warning",
          icon: "fa-solid fa-shield-halved"
        });
      } else {
        const preserved = Number(result.preserved?.entries ?? 0);
        const forgotten = Number(result.forgotten?.changed ?? 0);
        ui.notifications.warn(preserved
          ? `${source.item.name} was unpublished. ${preserved} learned Recipe entr${preserved === 1 ? "y was" : "ies were"} preserved as Legacy Knowledge.`
          : forgotten
            ? `${source.item.name} was unpublished and ${forgotten} Character${forgotten === 1 ? "" : "s"} forgot the Recipe by explicit GM request.`
            : `${source.item.name} was unpublished from Learn Sources.`);
      }
      this.render({ force: true });
    } catch (error) {
      console.error(`${MODULE_ID} | Unpublish Knowledge Source failed.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not unpublish that Knowledge Source.");
    }
  }

  #syncDraftFromForm() {
    const root = this.element;
    if (!root || !this.draft) return;
    this.draft.name = root.querySelector('[name="name"]')?.value ?? this.draft.name;
    this.draft.img = root.querySelector('[name="img"]')?.value ?? this.draft.img;
    this.draft.description = root.querySelector('[name="description"]')?.value ?? this.draft.description ?? "";
    this.draft.craftingMode = root.querySelector('[name="craftingMode"]')?.value === "project" ? "project" : "timed";
    const craftingTimeInput = root.querySelector('[name="craftingTime"]');
    if (craftingTimeInput) this.draft.craftingTime = Math.max(0, Math.round(Number(craftingTimeInput.value) || 0));
    const project = foundry.utils.deepClone(this.draft.project ?? {});
    const requiredWorkInput = root.querySelector('[name="requiredWork"]');
    const cadenceInput = root.querySelector('[name="projectCadence"]');
    if (requiredWorkInput) project.requiredWork = Math.clamp(Math.floor(Number(requiredWorkInput.value) || 1), 1, 99);
    if (cadenceInput) project.cadence = cadenceInput.value === "short" ? "short" : "long";
    project.progressCheck ??= {};
    const requireProgressInput = root.querySelector('[name="requireProgressCheck"]');
    if (requireProgressInput) project.progressCheck.hourlyRequired = Boolean(requireProgressInput.checked);
    const specificInput = root.querySelector('[name="specificMilestones"]');
    if (specificInput) project.progressCheck.milestonesEnabled = Boolean(specificInput.checked);
    project.progressCheck.required = Boolean(project.progressCheck.hourlyRequired || project.progressCheck.milestonesEnabled);
    project.progressCheck.timing = project.progressCheck.milestonesEnabled ? "milestones" : "every";
    // Do not add/edit a project-wide workstation flag: workstations are
    // exclusively selectable on individual milestones for new recipes.
    // A pre-existing legacy global requirement is retained for old recipes.
    const milestoneCards = root.querySelectorAll('.cc-checkpoint-card[data-checkpoint-id]');
    if (milestoneCards.length) project.progressCheck.milestones = Array.from(milestoneCards, card => {
      const old = project.progressCheck.milestones?.find(m => m.checkpointId === card.dataset.checkpointId) ?? {};
      const [type, id] = String(card.querySelector('[data-checkpoint-check]')?.value || "tool:smith").split(":", 2);
      return {
        ...(old.followsFinalCheck && old.type === type && old.id === id ? { followsFinalCheck: true } : {}),
        ...(old.regressBy && old.hour === Number(card.querySelector('[data-checkpoint-hour]')?.value ?? old.hour) ? { regressBy: old.regressBy } : {}),
        checkpointId: card.dataset.checkpointId,
        hour: Number(card.querySelector('[data-checkpoint-hour]')?.value ?? old.hour),
        type, id,
        requiresCheck: Boolean(card.querySelector('[data-checkpoint-requires-check]')?.checked),
        dc: Number(card.querySelector('[data-checkpoint-dc]')?.value ?? old.dc),
        workstation: { required: Boolean(card.querySelector('[data-checkpoint-station-required]')?.checked), name: "" }
      };
    });
    const progressCheckInput = root.querySelector('[name="progressCheck"]');
    if (progressCheckInput) {
      const [progressCheckType, progressCheckId] = String(progressCheckInput.value || "tool:smith").split(":", 2);
      project.progressCheck.type = progressCheckType;
      project.progressCheck.id = progressCheckId;
    }
    const progressDCInput = root.querySelector('[name="progressDC"]');
    if (progressDCInput) project.progressCheck.dc = Math.clamp(Math.floor(Number(progressDCInput.value) || 10), 1, 40);
    project.progressCheck.failure ??= {};
    const progressFailureMode = root.querySelector('[name="progressFailureMode"]:checked');
    if (progressFailureMode) project.progressCheck.failure.mode = progressFailureMode.value;
    const progressRegressInput = root.querySelector('[name="progressRegressBy"]');
    if (progressRegressInput) project.progressCheck.failure.regressBy = Math.max(1, Math.floor(Number(progressRegressInput.value) || 1));
    const progressLoseInput = root.querySelector('[name="progressFailLoseMaterials"]');
    if (progressLoseInput) project.progressCheck.failure.loseMaterials = Boolean(progressLoseInput.checked);
    else if (project.progressCheck.failure.mode !== "failProject") project.progressCheck.failure.loseMaterials = false;
    const progressLossInput = root.querySelector('[name="progressFailLossPercent"]');
    if (progressLossInput) project.progressCheck.failure.lossPercent = Math.clamp(Math.round(Number(progressLossInput.value) || 0), 0, 100);
    project.extraEffort ??= {};
    const enableExtraEffort = root.querySelector('[name="enableExtraEffort"]');
    if (enableExtraEffort) project.extraEffort.enabled = Boolean(enableExtraEffort.checked);
    const extraEffortCheckInput = root.querySelector('[name="extraEffortCheck"]');
    if (extraEffortCheckInput) {
      const [extraType, extraId] = String(extraEffortCheckInput.value || "ability:con").split(":", 2);
      project.extraEffort.type = extraType;
      project.extraEffort.id = extraId;
    }
    const extraEffortDCInput = root.querySelector('[name="extraEffortDC"]');
    if (extraEffortDCInput) project.extraEffort.dc = Math.clamp(Math.floor(Number(extraEffortDCInput.value) || 12), 1, 40);
    const extraEffortGainInput = root.querySelector('[name="extraEffortProgressGain"]');
    if (extraEffortGainInput) project.extraEffort.progressGain = Math.clamp(Math.floor(Number(extraEffortGainInput.value) || 1), 1, 9);
    project.extraEffort.failure ??= {};
    const extraLoseProgressInput = root.querySelector('[name="extraEffortLoseProgress"]');
    if (extraLoseProgressInput) project.extraEffort.failure.mode = extraLoseProgressInput.checked ? "regress" : "noProgress";
    const extraRegressInput = root.querySelector('[name="extraEffortRegressBy"]');
    if (extraRegressInput) project.extraEffort.failure.regressBy = Math.max(1, Math.floor(Number(extraRegressInput.value) || 1));
    this.draft.project = RecipeService.normalizeProject(project);
    const resolution = foundry.utils.deepClone(this.draft.craftingResolution ?? {});
    const parseProficiency = value => {
      const [type, id] = String(value || "").split(":", 2);
      return (["skill", "tool"].includes(type) && id) ? { type, id } : null;
    };
    resolution.proficiencies = [
      parseProficiency(root.querySelector('[name="proficiency1"]')?.value),
      parseProficiency(root.querySelector('[name="proficiency2"]')?.value)
    ].filter(Boolean);
    resolution.proficiencyMatch = root.querySelector('[name="proficiencyMatch"]')?.value ?? resolution.proficiencyMatch ?? "any";
    resolution.attemptPolicy = root.querySelector('[name="attemptPolicy"]')?.value ?? resolution.attemptPolicy ?? "anyone";
    resolution.proficientPolicy = root.querySelector('[name="proficientPolicy"]')?.value ?? resolution.proficientPolicy ?? "rollNormally";
    resolution.check ??= {};
    resolution.check.required = Boolean(root.querySelector('[name="requireCraftingCheck"]')?.checked);
    // v0.4.1: the Final Crafting Check is one of the Recipe's relevant proficiencies.
    // Proficiency 1 is the authoring default; a non-qualified crafter may choose another eligible proficiency at Project start.
    if (resolution.proficiencies[0]) {
      resolution.check.type = resolution.proficiencies[0].type;
      resolution.check.id = resolution.proficiencies[0].id;
    }
    resolution.check.dc = Math.clamp(Math.floor(Number(root.querySelector('[name="craftingDC"]')?.value) || 10), 1, 40);
    resolution.failure ??= {};
    resolution.failure.mode = root.querySelector('[name="finalFailureMode"]:checked')?.value ?? resolution.failure.mode ?? "failProject";
    resolution.failure.regressBy = Math.max(1, Math.floor(Number(root.querySelector('[name="finalRegressBy"]')?.value) || 1));
    resolution.failure.loseMaterials = Boolean(root.querySelector('[name="loseMaterialsOnFailure"]')?.checked);
    resolution.failure.lossPercent = Math.clamp(Math.round(Number(root.querySelector('[name="failureLossPercent"]')?.value) || 0), 0, 100);
    this.draft.craftingResolution = RecipeService.normalizeCraftingResolution(resolution);
    const artisanSignatureInput = root.querySelector('[name="allowArtisanSignature"]');
    this.draft.artisanSignature = { enabled: artisanSignatureInput ? Boolean(artisanSignatureInput.checked) : Boolean(this.draft.artisanSignature?.enabled) };
    this.draft.learning = {
      access: root.querySelector('[name="learningAccess"]')?.value ?? this.draft.learning?.access ?? "followCraftingEligibility"
    };
    const currentVisibility = RecipeService.normalizePlayerVisibility(this.draft.playerVisibility);
    const visibility = {};
    for (const key of [
      "output", "ingredients", "ingredientQuantities", "craftCount", "proficiencies", "attemptPolicy", "craftingCheck",
      "craftingDC", "failure", "failurePercent", "craftingTime", "projectProgress", "progressCheck",
      "progressDC", "progressFailure", "progressFailurePercent", "extraEffort", "extraEffortCheck",
      "extraEffortDC", "extraEffortFailure", "description"
    ]) {
      const input = root.querySelector(`[name="visibility.${key}"]`);
      visibility[key] = input ? Boolean(input.checked) : currentVisibility[key];
    }
    this.draft.playerVisibility = RecipeService.normalizePlayerVisibility(visibility);
    this.draft.knowledge ??= {};
    this.draft.knowledge.label = root.querySelector('[name="knowledgeLabel"]')?.value ?? "Recipe";
    this.draft.knowledge.name = root.querySelector('[name="knowledgeName"]')?.value ?? "";
    this.draft.knowledge.img = root.querySelector('[name="knowledgeImg"]')?.value ?? KNOWLEDGE_ICONS[this.draft.knowledge.label] ?? DEFAULT_KNOWLEDGE_ICON;
    root.querySelectorAll('[data-ingredient-quantity]').forEach(input => {
      const index = Number(input.dataset.ingredientQuantity);
      if (this.draft.ingredients[index]) this.draft.ingredients[index].quantity = Math.max(1, Math.floor(Number(input.value) || 1));
    });
    root.querySelectorAll('[data-ingredient-option-quantity]').forEach(input => {
      const slotIndex = Number(input.dataset.slotIndex), optionIndex = Number(input.dataset.optionIndex);
      const row = this.draft.ingredients[slotIndex]; if (!row) return;
      const slot = RecipeService.ingredientSlot(row, slotIndex);
      if (slot.options[optionIndex]) slot.options[optionIndex].quantity = Math.max(1, Math.floor(Number(input.value) || 1));
      this.draft.ingredients[slotIndex] = slot;
    });
    root.querySelectorAll('[data-ingredient-pool-quantity]').forEach(input => {
      const slotIndex = Number(input.dataset.ingredientPoolQuantity);
      const row = this.draft.ingredients[slotIndex]; if (!row) return;
      const slot = RecipeService.ingredientSlot(row, slotIndex);
      slot.quantity = Math.max(1, Math.floor(Number(input.value) || 1));
      this.draft.ingredients[slotIndex] = slot;
    });
    root.querySelectorAll('[data-ingredient-slot-label]').forEach(input => {
      const slotIndex = Number(input.dataset.ingredientSlotLabel);
      const row = this.draft.ingredients[slotIndex]; if (!row) return;
      const slot = RecipeService.ingredientSlot(row, slotIndex);
      slot.label = String(input.value || "").trim();
      this.draft.ingredients[slotIndex] = slot;
    });
    const resultQty = root.querySelector('[name="resultQuantity"]');
    if (this.draft.result && resultQty) this.draft.result.quantity = Math.max(1, Math.floor(Number(resultQty.value) || 1));
  }

  async #onDrop(event, kind, slotIndexValue=null) {
    event.preventDefault();
    event.currentTarget.classList.remove("drag-over");
    this.#syncDraftFromForm();
    try {
      const data = TextEditor.getDragEventData(event);
      if (data?.type !== "Item") {
        ui.notifications.warn("Drop a D&D5e Item here.");
        return;
      }
      const item = await Item.implementation.fromDropData(data);
      if (!(item instanceof Item)) {
        ui.notifications.warn("Crafting Core could not resolve that Item.");
        return;
      }
      const ref = kind === "result"
        ? await ProductSourceService.referenceForItem(item, 1)
        : RecipeService.itemReference(item, 1, { ingredient: true });
      if (kind === "result") this.draft.result = ref;
      else if (kind === "ingredient-slot") {
        const slotIndex = Number(slotIndexValue);
        const current = this.draft.ingredients[slotIndex];
        if (!current) throw new Error("The target Ingredient Slot no longer exists.");
        const slot = RecipeService.ingredientSlot(current, slotIndex);
        const existing = slot.options.find(option => RecipeService.referencesEquivalent(option, ref));
        if (existing) {
          if (slot.mode === "pool") ui.notifications.info(`${ref.name} is already allowed in this Mix Pool.`);
          else existing.quantity = Math.max(1, Number(existing.quantity) || 1) + 1;
        } else {
          ref.optionId = `option-${foundry.utils.randomID(8)}`;
          slot.options.push(ref);
          if (slot.mode === "fixed") slot.mode = "or";
        }
        if (!String(slot.slotId || "").startsWith("slot-")) slot.slotId = `slot-${foundry.utils.randomID(10)}`;
        this.draft.ingredients[slotIndex] = slot;
      } else {
        const existing = this.draft.ingredients.find(row => RecipeService.referencesEquivalent(row, ref));
        if (existing) existing.quantity += 1;
        else this.draft.ingredients.push(ref);
      }
      if (!this.draft.img || this.draft.img === "icons/svg/item-bag.svg") this.draft.img = this.draft.result?.img ?? this.draft.img;
      this.#rerenderPreservingScroll();
    } catch (error) {
      console.error(`${MODULE_ID} | Item drop failed.`, error);
      ui.notifications.error("Crafting Core could not read the dropped Item.");
    }
  }

  async #browseImage(event, targetName) {
    event.preventDefault();
    this.#syncDraftFromForm();
    const FilePicker = foundry.applications?.apps?.FilePicker?.implementation
      ?? foundry.applications?.apps?.FilePicker
      ?? globalThis.FilePicker;
    if (!FilePicker) return ui.notifications.error("Foundry File Picker is unavailable.");
    const picker = new FilePicker({
      type: "image",
      current: FILE_PICKER_ROOT,
      callback: path => {
        if (targetName === "img") this.draft.img = path;
        if (targetName === "knowledgeImg") this.draft.knowledge.img = path;
        this.#rerenderPreservingScroll();
      }
    });
    await picker.render({ force: true });
  }

  #validateMilestoneInputs() {
    const root = this.element;
    if (root?.querySelector('[name="craftingMode"]')?.value !== "project") return;
    if (!root.querySelector('[name="specificMilestones"]')?.checked) return;
    const total = Number(root.querySelector('[name="requiredWork"]')?.value);
    const cards = Array.from(root.querySelectorAll('.cc-checkpoint-card[data-checkpoint-id]'));
    if (!cards.length) throw new Error("Add at least one checkpoint for Specific Milestones.");
    const hours = new Set();
    for (const card of cards) {
      const hour = Number(card.querySelector('[data-checkpoint-hour]')?.value);
      const dc = Number(card.querySelector('[data-checkpoint-dc]')?.value);
      if (!Number.isInteger(hour) || hour < 1 || hour > total) {
        throw new Error("Checkpoint hours must be whole numbers within the project duration.");
      }
      const requiresCheck = card.querySelector('[data-checkpoint-requires-check]')?.checked;
      const requiresStation = card.querySelector('[data-checkpoint-station-required]')?.checked;
      if (!requiresCheck && !requiresStation) throw new Error("Each checkpoint must require a Check, a Suitable Workstation, or both.");
      if (requiresCheck && (!Number.isInteger(dc) || dc < 1 || dc > 40)) throw new Error("Checkpoint DC must be between 1 and 40.");
      const slot = `${hour}:${requiresCheck ? "check" : "station"}`;
      if (hours.has(slot)) throw new Error("The same hour can hold one Check and one workstation-only checkpoint, not two of the same kind.");
      hours.add(slot);
    }
  }

  #validateDraft() {
    if (!this.draft.name?.trim()) throw new Error("Give the recipe a name.");
    if (!this.draft.result?.uuid && !this.draft.result?.sourceUuid && !this.draft.result?.fallbackUuid && !this.draft.result?.snapshot) throw new Error("Drop a result Item into the recipe first.");
    if (!this.draft.ingredients.length) throw new Error("Add at least one required Item.");
    const resolution = RecipeService.normalizeCraftingResolution(this.draft.craftingResolution);
    if (resolution.attemptPolicy === "requiresProficiency" && !resolution.proficiencies.length) {
      throw new Error("Choose at least one relevant proficiency when the recipe requires proficiency to attempt.");
    }
    if (resolution.check.required && !resolution.proficiencies.length) {
      throw new Error("Choose at least one relevant proficiency for the Final Crafting Check.");
    }
    if (this.draft.craftingMode === "project") {
      const project = RecipeService.normalizeProject(this.draft.project);
      if (project.progressCheck.required && project.progressCheck.timing === "milestones" && !project.progressCheck.milestones.length) throw new Error("Specific Milestones require at least one checkpoint.");
      if (project.progressCheck.hourlyRequired && !project.progressCheck.id) throw new Error("Choose a valid Progress Check.");
      if (project.extraEffort.enabled && !project.extraEffort.id) throw new Error("Choose a valid Extra Effort Check.");
    }
  }

  async #save(event) {
    event.preventDefault();
    try { this.#validateMilestoneInputs(); } catch (error) { return ui.notifications.error(error.message); }
    this.#syncDraftFromForm();
    try {
      this.#validateDraft();
      this.draft = await ProductSourceService.ensureRecipeResult(this.draft);
      const saved = await RecipeService.save(this.draft);
      this.selectedId = saved.id;
      this.draft = foundry.utils.deepClone(saved);
      ui.notifications.info(`Saved draft: ${saved.name}.`);
      this.render({ force: true });
    } catch (error) {
      console.error(`${MODULE_ID} | Save recipe failed.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not save this draft.");
    }
  }

  async #publish(event) {
    event.preventDefault();
    try { this.#validateMilestoneInputs(); } catch (error) { return ui.notifications.error(error.message); }
    this.#syncDraftFromForm();
    try {
      this.#validateDraft();
      this.draft = await ProductSourceService.ensureRecipeResult(this.draft);
      const saved = await RecipeService.save(this.draft);
      this.selectedId = saved.id;
      this.draft = foundry.utils.deepClone(saved);
      const { item, recipe, syncPending, syncIssues=[] } = await KnowledgeItemService.publishRecipe(saved.id);
      this.draft = foundry.utils.deepClone(recipe);
      if (syncPending) {
        await ResultDialog.show({
          title: "Published — Sync Pending",
          message: `${item.name} was successfully saved to Learn Sources, but part of the Knowledge synchronization is still pending. Use Materials & Products → Synchronize Product Sources to retry the reconciliation.`,
          facts: syncIssues,
          tone: "warning",
          icon: "fa-solid fa-triangle-exclamation"
        });
      } else {
        ui.notifications.info(`Published ${item.name} to the private Crafting Core — Learn Sources Compendium.`);
      }
      this.render({ force: true });
    } catch (error) {
      console.error(`${MODULE_ID} | Publish recipe failed.`, error);
      ui.notifications.error(error.message ?? "Crafting Core could not publish this Knowledge Source.");
    }
  }

  async #delete(event) {
    event.preventDefault();
    if (!this.selectedId) return;
    const recipe = RecipeService.get(this.selectedId);
    const publishedSource = recipe ? await KnowledgeItemService.publishedSource(recipe.id) : null;
    const published = Boolean(publishedSource);
    const content = published
      ? `<p>Delete the Recipe Builder draft <strong>${foundry.utils.escapeHTML(recipe?.name ?? "this recipe")}</strong>?</p><p>The published Knowledge Source and any Characters who already learned it remain fully functional.</p>`
      : `<p><strong>${foundry.utils.escapeHTML(recipe?.name ?? "This draft")}</strong> has not been published to the Crafting Core library.</p><p>Deleting it now permanently destroys this draft.</p>`;
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: published ? "Delete Published Draft" : "Delete Unpublished Draft" },
      content,
      yes: { label: "Delete Draft", icon: "fa-solid fa-trash" },
      no: { label: "Cancel" }
    });
    if (!confirmed) return;
    const deletedRecipeId = this.selectedId;
    await RecipeService.delete(deletedRecipeId);

    // Draft deletion is intentionally independent from publication. Verify the invariant when
    // the draft was published so a future regression can never silently turn "Delete Draft"
    // into an Unpublish operation.
    if (published) {
      const persistedSource = await KnowledgeItemService.publishedSource(deletedRecipeId);
      if (!persistedSource) {
        console.error(`${MODULE_ID} | Published Learn Source disappeared while deleting Builder Draft ${deletedRecipeId}.`);
        ui.notifications.error("The Builder draft was deleted, but its published Learn Source is unexpectedly missing. Reconcile/restore the library before continuing.");
      }
    }

    this.#newDraft();
    this.render({ force: true });
  }
}
