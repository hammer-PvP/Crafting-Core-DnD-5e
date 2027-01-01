import { FLAGS, MODULE_ID } from "../constants.mjs";
import { CraftingService } from "./crafting-service.mjs";
import { KnowledgeItemService } from "./knowledge-item-service.mjs";
import { RecipeService } from "./recipe-service.mjs";
import { ResultDialog } from "../ui/result-dialog.mjs";
import { DowntimeService } from "./downtime-service.mjs";
import { TidySheetService } from "./tidy-sheet-service.mjs";

export class CharacterSheetService {
  static #selection = new Map();
  static #selectionSnapshots = new Map();
  static #ingredientSelections = new Map();
  static #artisanSignatures = new Map();
  static #patched = false;
  static #collapsed = new Map();
  static #recipeSearch = new Map();
  static #downtimeHourInputs = new Map();

  static patchDnd5eSheet() {
    if (this.#patched) return true;
    const Sheet = globalThis.dnd5e?.applications?.actor?.CharacterActorSheet;
    if (!Sheet) {
      console.error(`${MODULE_ID} | D&D5e CharacterActorSheet was not available during initialization.`);
      return false;
    }
    Sheet.PARTS.crafting = {
      container: { classes: ["tab-body"], id: "tabs" },
      template: `modules/${MODULE_ID}/templates/character-crafting.hbs`,
      scrollable: ["", "[data-recipe-list]", ".cc-profession-detail"]
    };
    if (!Sheet.TABS.some(entry => entry.tab === "crafting")) {
      const effectsIndex = Sheet.TABS.findIndex(entry => entry.tab === "effects");
      const descriptor = { tab: "crafting", label: "Crafting", icon: "fa-solid fa-hammer" };
      Sheet.TABS.splice(effectsIndex >= 0 ? effectsIndex + 1 : Sheet.TABS.length, 0, descriptor);
    }
    this.#patched = true;
    return true;
  }

  /** Tidy 5e Sheets keeps its own tab list, so the same template is registered there through its public API. */
  static #registerTidyTab(api) {
    api.registerCharacterTab(new api.models.HandlebarsTab({
      title: "Crafting",
      iconClass: "fa-solid fa-hammer",
      tabId: TidySheetService.TAB_ID,
      path: `modules/${MODULE_ID}/templates/character-crafting.hbs`,
      tabContentsClasses: ["crafting-core-tidy"],
      enabled: context => context?.actor?.type === "character" && !context.actor.limited,
      getData: context => ({
        tab: { id: "crafting", group: "primary", cssClass: "active" },
        ...this.#prepareContext(context.actor, context.sheet)
      }),
      onRender: ({ app, tabContentsElement }) => {
        const root = tabContentsElement;
        const tab = root?.querySelector(".crafting-core-tab");
        if (!tab) return;
        // Tidy may put back the HTML of its previous render, so the typed values come from our own state.
        this.#syncTransientInputs(app, root);
        this.#activateListeners(app, root);
        this.#animateTimedJob(app, root);
        // Tidy blanks a named input that is not Actor data; these inputs belong to Crafting Core only.
        tab.addEventListener("change", event => event.stopPropagation());
      }
    }));
  }

  static #syncTransientInputs(app, root) {
    const key = app.id ?? (app.actor ?? app.document)?.id;
    const search = root.querySelector("[data-recipe-search]");
    if (search) search.value = this.#recipeSearch.get(key) ?? "";
    const stateKey = this.#craftStateKey(key, this.#selection.get(key));
    const selection = this.#ingredientSelections.get(stateKey) ?? {};
    for (const input of root.querySelectorAll("input[data-cc-or-slot]")) {
      const optionId = selection[input.dataset.ccOrSlot]?.optionId;
      if (optionId && !input.disabled) input.checked = input.value === String(optionId);
    }
    for (const input of root.querySelectorAll("input[data-cc-pool-slot]")) {
      const quantity = selection[input.dataset.ccPoolSlot]?.quantities?.[input.dataset.optionId];
      if (quantity !== undefined) input.value = String(Math.min(Number(quantity) || 0, Number(input.max) || 0));
    }
    const hours = root.querySelector("input[data-cc-downtime-hours]");
    const chosen = this.#downtimeHourInputs.get(CraftingService.project(app.actor ?? app.document)?.id);
    if (hours && chosen) hours.value = String(Math.min(chosen, Number(hours.max) || 1));
    const signature = this.#artisanSignatures.get(stateKey);
    const text = root.querySelector("input[data-cc-artisan-signature]");
    if (!signature || !text) return;
    text.value = signature.text;
    for (const input of root.querySelectorAll("input[data-cc-artisan-position]")) input.checked = input.value === signature.position;
    const preview = root.querySelector("[data-cc-artisan-preview]");
    const name = String(preview?.dataset.baseName ?? "Item");
    if (preview) preview.textContent = !signature.text ? name : signature.position === "after" ? `${name} ${signature.text}` : `${signature.text} ${name}`;
  }

  static installHooks() {
    Hooks.once("tidy5e-sheet.ready", api => {
      try { this.#registerTidyTab(api); }
      catch (error) { return console.error(`${MODULE_ID} | The Crafting tab could not be added to Tidy 5e Sheets.`, error); }
      TidySheetService.offerOnce().catch(error => console.error(`${MODULE_ID} | The Tidy 5e tab layouts could not be checked.`, error));
    });

    Hooks.on("dnd5e.prepareSheetContext", (sheet, partId, context) => {
      if (partId !== "crafting") return;
      const actor = sheet.actor ?? sheet.document;
      if (!actor || actor.type !== "character") return;
      Object.assign(context, this.#prepareContext(actor, sheet));
    });

    Hooks.on("renderApplicationV2", (app, element) => {
      if (!this.#isCharacterSheet(app) || this.#isTidySheet(app)) return;
      const root = element instanceof HTMLElement ? element : app.element;
      const tab = root?.querySelector('[data-tab="crafting"][data-group="primary"]');
      if (!tab) return;
      this.#activateListeners(app, root);
      this.#animateTimedJob(app, root);
    });

    Hooks.on("updateActor", (actor, changes) => {
      if (actor?.type !== "character") return;
      const flagChanges = changes?.flags?.[MODULE_ID];
      if (!flagChanges) return;
      const watched = [FLAGS.CRAFTING_JOB, FLAGS.LEARNED_RECIPES, FLAGS.KNOWN_RECIPES, FLAGS.DOWNTIME];
      const relevant = watched.some(flag => (flag in flagChanges) || (`-=${flag}` in flagChanges));
      if (!relevant) return;
      this.#renderOpenCharacterSheets(actor);
    });

    Hooks.on(`${MODULE_ID}.downtimeChanged`, () => {
      for (const app of this.#openSheets()) if (this.#isCharacterSheet(app)) app.render({ force: true });
    });
    Hooks.on(`${MODULE_ID}.recipesChanged`, () => {
      for (const app of this.#openSheets()) if (this.#isCharacterSheet(app)) app.render({ force: true });
    });
  }


  static #renderOpenCharacterSheets(actor) {
    const actorId = String(actor?.id ?? "");
    if (!actorId) return;
    for (const app of this.#openSheets()) {
      if (!this.#isCharacterSheet(app)) continue;
      const sheetActor = app.actor ?? app.document;
      if (String(sheetActor?.id ?? "") !== actorId) continue;
      app.render({ force: true });
    }
  }

  static #prepareContext(actor, sheet) {
    const recipes = KnowledgeItemService.knownRecipes(actor);
    const learnedStore = KnowledgeItemService.learnedStore(actor);
    const preparedRecipes = recipes.map(recipe => CraftingService.prepareRecipeForActor(actor, recipe));
    const job = CraftingService.job(actor);
    const activeProject = job?.mode === "project" ? CraftingService.prepareProjectForActor(actor, job) : null;
    if (activeProject && activeProject.downtimeActive) {
      const max = Math.max(0, Number(activeProject.maxWorkHours) || 0);
      const preferred = Number(this.#downtimeHourInputs.get(activeProject.id) ?? 1);
      activeProject.selectedWorkHours = max ? Math.min(max, Math.max(1, Number.isSafeInteger(preferred) ? preferred : 1)) : 1;
    }
    const key = sheet.id ?? actor.id;

    let selected = this.#selection.get(key);
    const knownIds = new Set(recipes.map(recipe => recipe.id));
    const activeProjectId = activeProject?.recipeId ?? null;
    if (!knownIds.has(selected) && selected !== activeProjectId) selected = activeProjectId ?? recipes[0]?.id ?? null;
    if (selected) this.#selection.set(key, selected);
    else {
      this.#selection.delete(key);
      this.#selectionSnapshots.delete(key);
    }

    const selectedKnownRecipe = selected ? recipes.find(recipe => recipe.id === selected) ?? null : null;
    const selectedKnown = Boolean(selectedKnownRecipe);
    const selectedIsActiveProject = Boolean(activeProject && selected === activeProject.recipeId);
    let selectedStale = false;
    let prepared = null;

    if (selectedIsActiveProject) {
      const frozen = RecipeService.snapshot(activeProject.recipe);
      this.#selectionSnapshots.set(key, { recipeId: selected, recipe: frozen });
      prepared = CraftingService.prepareRecipeForActor(actor, frozen);
    } else if (selectedKnownRecipe) {
      let cached = this.#selectionSnapshots.get(key);
      if (!cached || cached.recipeId !== selected) {
        cached = { recipeId: selected, recipe: RecipeService.snapshot(selectedKnownRecipe) };
        this.#selectionSnapshots.set(key, cached);
      }
      selectedStale = !KnowledgeItemService.sameRecipeDefinition(cached.recipe, selectedKnownRecipe);
      prepared = CraftingService.prepareRecipeForActor(actor, cached.recipe);
    }

    let timedJob = null;
    if (job && job.mode !== "project" && ["active", "finalizing"].includes(job.status)) {
      const now = CraftingService.serverTime();
      const progress = job.status === "active"
        ? Math.clamp(((now - Number(job.startedAt)) / Math.max(1, Number(job.endsAt) - Number(job.startedAt))) * 100, 0, 100)
        : 100;
      timedJob = { ...job, progress };
    }

    if (prepared && selected && !selectedIsActiveProject) {
      prepared = this.#applyTransientCraftState(prepared, this.#craftStateKey(key, selected));
    }

    const busy = Boolean(job && ["active", "finalizing"].includes(job.status));
    const list = preparedRecipes.map(recipe => ({
      ...recipe,
      selected: recipe.id === selected,
      active: Boolean(activeProject && activeProject.recipeId === recipe.id),
      knowledgeUnavailable: Boolean(learnedStore?.[recipe.id]?.sourceMissing),
      modeLabel: recipe.craftingMode === "project" ? "Project" : "Timed"
    }));

    if (activeProject && !knownIds.has(activeProject.recipeId)) {
      const frozenRow = CraftingService.prepareRecipeForActor(actor, activeProject.recipe);
      list.unshift({
        ...frozenRow,
        selected: activeProject.recipeId === selected,
        active: true,
        knowledgeUnavailable: true,
        modeLabel: "Project"
      });
    }

    return {
      craftingCore: {
        recipes: list,
        selectedRecipe: prepared,
        recipeSearch: this.#recipeSearch.get(sheet?.id ?? actor.id) ?? "",
        hasRecipes: list.length > 0,
        busy,
        activeProject,
        selectedKnown,
        selectedStale,
        selectedKnowledgeUnavailable: Boolean(selectedKnownRecipe && learnedStore?.[selectedKnownRecipe.id]?.sourceMissing),
        selectedIsActiveProject,
        timedJob,
        hasActiveProject: Boolean(activeProject),
        selectedCanStart: Boolean(selectedKnown && prepared?.canCraft && !busy && (prepared.craftingMode !== "project" || !DowntimeService.active || DowntimeService.available(actor) > 0)),
        downtimeActive: DowntimeService.active,
        downtimeHours: DowntimeService.available(actor),
        selectedBlockedByOtherProject: Boolean(activeProject && prepared && activeProject.recipeId !== prepared.id)
      }
    };
  }

  static #bindRecipeSearch(app, root) {
    const input = root.querySelector(".crafting-core-tab [data-recipe-search]");
    if (!input) return;
    const fold = value => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const apply = () => {
      const wanted = fold(input.value);
      let visible = 0;
      for (const button of root.querySelectorAll('.crafting-core-tab [data-action="select-recipe"]')) {
        button.hidden = !fold(button.querySelector("strong")?.textContent).includes(wanted);
        if (!button.hidden) visible += 1;
      }
      const empty = root.querySelector(".crafting-core-tab [data-recipe-no-match]");
      if (empty) empty.hidden = visible > 0;
    };
    apply();
    if (input.dataset.ccBound) return;
    input.dataset.ccBound = "true";
    input.addEventListener("input", () => {
      this.#recipeSearch.set(app.id ?? (app.actor ?? app.document)?.id, input.value);
      apply();
    });
    // The sheet saves on change; a search is not Actor data.
    input.addEventListener("change", event => event.stopPropagation());
    input.addEventListener("keydown", event => { if (event.key === "Enter") event.preventDefault(); });
  }

  static #activateListeners(app, root) {
    this.#bindRecipeSearch(app, root);
    root.querySelectorAll('.crafting-core-tab [data-action="select-recipe"][data-recipe-id]').forEach(button => {
      if (button.dataset.ccBound) return;
      button.dataset.ccBound = "true";
      button.addEventListener("click", event => {
        event.preventDefault();
        const actor = app.actor ?? app.document;
        const key = app.id ?? actor?.id;
        const recipeId = String(button.dataset.recipeId || "");
        this.#selection.set(key, recipeId);
        const current = KnowledgeItemService.recipeForActor(actor, recipeId);
        const project = CraftingService.project(actor);
        const source = current ?? (project?.recipeId === recipeId ? project.recipe : null);
        if (source) this.#selectionSnapshots.set(key, { recipeId, recipe: RecipeService.snapshot(source) });
        app.render({ force: true });
      });
    });

    this.#bindTransientCraftInputs(root, app);
    this.#bindCollapsibleSections(root, app);
    this.#bindDowntimeHourInputs(root, app);

    this.#bindAsync(root, app, "craft", async actor => {
      const sheetKey = app.id ?? actor.id;
      const recipeId = this.#selection.get(sheetKey);
      if (!recipeId) return;
      if (!await this.#ensureFreshSelection(app, actor, recipeId)) return { cancelled: true };
      const recipe = KnowledgeItemService.recipeForActor(actor, recipeId);
      const prepared = CraftingService.prepareRecipeForActor(actor, recipe);
      const stateKey = this.#craftStateKey(sheetKey, recipeId);
      this.#captureTransientCraftInputs(root, stateKey);
      const ingredientSelection = this.#collectIngredientSelection(prepared, stateKey);
      const artisanSignature = this.#artisanSignatureFor(prepared, stateKey);
      const result = await CraftingService.requestCraft(actor, recipeId, ingredientSelection, { artisanSignature });
      this.#clearTransientCraftState(stateKey);
      return result;
    });
    this.#bindAsync(root, app, "start-project", async actor => {
      const sheetKey = app.id ?? actor.id;
      const recipeId = this.#selection.get(sheetKey);
      if (!recipeId) return;
      if (!await this.#ensureFreshSelection(app, actor, recipeId)) return { cancelled: true };
      const recipe = KnowledgeItemService.recipeForActor(actor, recipeId);
      const prepared = CraftingService.prepareRecipeForActor(actor, recipe);
      const stateKey = this.#craftStateKey(sheetKey, recipeId);
      this.#captureTransientCraftInputs(root, stateKey);
      const ingredientSelection = this.#collectIngredientSelection(prepared, stateKey);
      const artisanSignature = this.#artisanSignatureFor(prepared, stateKey);
      const result = await CraftingService.requestStartProject(actor, recipeId, ingredientSelection, { artisanSignature });
      this.#clearTransientCraftState(stateKey);
      return result;
    });
    this.#bindAsync(root, app, "work-project", actor => {
      const job = CraftingService.project(actor);
      const hoursInput = root.querySelector('.crafting-core-tab [data-cc-downtime-hours]');
      const hours = DowntimeService.active && hoursInput ? Number(hoursInput.value) : 1;
      if (!Number.isSafeInteger(hours) || hours < 1) throw new Error("Enter a positive whole number of hours.");
      if (hoursInput && job) this.#downtimeHourInputs.set(job.id, hours);
      return CraftingService.requestWorkOnProject(actor, hours);
    });
    this.#bindAsync(root, app, "resolve-checkpoint", actor => CraftingService.requestCheckpoint(actor));
    this.#bindAsync(root, app, "extra-effort", actor => CraftingService.requestExtraEffort(actor));
    this.#bindAsync(root, app, "final-project", actor => CraftingService.requestFinalCheck(actor));

    const unlearn = root.querySelector('.crafting-core-tab [data-action="unlearn-recipe"]');
    if (unlearn && !unlearn.dataset.ccBound) {
      unlearn.dataset.ccBound = "true";
      unlearn.addEventListener("click", async event => {
        event.preventDefault();
        const actor = app.actor ?? app.document;
        const key = app.id ?? actor.id;
        const recipeId = this.#selection.get(key);
        if (!recipeId) return;
        const recipe = KnowledgeItemService.recipeForActor(actor, recipeId);
        if (!recipe) return;
        const confirmed = await this.#confirmUnlearn(recipe);
        if (!confirmed) return;
        unlearn.disabled = true;
        try {
          const forgotten = await KnowledgeItemService.unlearn(actor, recipeId);
          if (!forgotten) return;
          this.#selectionSnapshots.delete(key);
          this.#clearTransientCraftState(this.#craftStateKey(key, recipeId));
          this.#selection.delete(key);
          await app.render({ force: true });
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          await ResultDialog.show({
            title: "Recipe Forgotten",
            message: `${actor.name} no longer knows ${recipe.name}.`,
            tone: "warning",
            icon: "fa-solid fa-book-open"
          });
        } catch (error) {
          console.error(`${MODULE_ID} | Unlearn Recipe failed.`, error);
          await ResultDialog.error(error.message ?? "Crafting Core could not forget that Recipe.", "Unable to Forget Recipe");
          unlearn.disabled = false;
        }
      });
    }

    const cancel = root.querySelector('.crafting-core-tab [data-action="cancel-project"]');
    if (cancel && !cancel.dataset.ccBound) {
      cancel.dataset.ccBound = "true";
      cancel.addEventListener("click", async event => {
        event.preventDefault();
        const confirmed = await foundry.applications.api.DialogV2.confirm({
          window: { title: "Cancel Crafting Project" },
          content: "<p>Cancel the active Crafting Project? All still-reserved materials will be returned.</p>",
          yes: { label: "Cancel Project", icon: "fa-solid fa-ban" }, no: { label: "Keep Project" }
        });
        if (!confirmed) return;
        cancel.disabled = true;
        try {
          await CraftingService.requestCancelProject(app.actor ?? app.document);
          app.render({ force: true });
        } catch (error) {
          console.error(`${MODULE_ID} | Cancel project failed.`, error);
          ui.notifications.error(error.message ?? "Crafting Core could not cancel the Project.");
          cancel.disabled = false;
        }
      });
    }
  }

  static #bindDowntimeHourInputs(root, app) {
    const input = root.querySelector('.crafting-core-tab [data-cc-downtime-hours]');
    if (!input || input.dataset.ccBound) return;
    input.dataset.ccBound = "true";
    const actor = app.actor ?? app.document;
    const project = CraftingService.project(actor);
    const rawMax = Number(input.max);
    const max = Number.isSafeInteger(rawMax) ? Math.max(0, rawMax) : 0;
    const work = root.querySelector('.crafting-core-tab [data-action="work-project"]');
    const summary = root.querySelector('.crafting-core-tab [data-cc-downtime-preview]');
    const sync = () => {
      const hours = Number(input.value);
      const valid = !input.disabled && max > 0 && Number.isSafeInteger(hours) && hours >= 1 && hours <= max;
      if (work) work.disabled = !valid;
      if (summary) summary.textContent = valid
        ? `Work ${hours} h · Balance after: ${Math.max(0, DowntimeService.available(actor) - hours)} h`
        : max ? `Select 1–${max} whole hours (maximum before the next checkpoint).` : "No Downtime hours are available.";
      if (valid && project) this.#downtimeHourInputs.set(project.id, hours);
    };
    input.addEventListener("input", sync);
    root.querySelector('.crafting-core-tab [data-cc-downtime-max]')?.addEventListener("click", event => {
      event.preventDefault();
      input.value = String(max);
      sync();
    });
    sync();
  }

  static #bindCollapsibleSections(root, app) {
    const actor = app.actor ?? app.document;
    const prefix = `${app.id ?? actor?.id}:${this.#selection.get(app.id ?? actor?.id) ?? ""}:`;
    const details = [...root.querySelectorAll(".crafting-core-tab details[data-cc-collapse]")];
    for (const detail of details) {
      const id = prefix + detail.dataset.ccCollapse;
      if (this.#collapsed.has(id)) detail.open = !this.#collapsed.get(id);
      detail.addEventListener("toggle", () => this.#collapsed.set(id, !detail.open));
    }
    root.querySelectorAll(".crafting-core-tab [data-cc-collapse-all]").forEach(button => {
      button.addEventListener("click", event => {
        event.preventDefault();
        const open = button.dataset.ccCollapseAll === "open";
        for (const detail of details.filter(d => d.hasAttribute("data-cc-material-card"))) {
          detail.open = open;
          this.#collapsed.set(prefix + detail.dataset.ccCollapse, !open);
        }
      });
    });
  }

  static async #ensureFreshSelection(app, actor, recipeId) {
    const key = app.id ?? actor.id;
    const current = KnowledgeItemService.recipeForActor(actor, recipeId);
    if (!current) {
      await ResultDialog.show({
        title: "Recipe Unavailable",
        message: "This Character no longer knows that Recipe. No materials or progress were changed.",
        tone: "warning",
        icon: "fa-solid fa-book-skull"
      });
      return false;
    }

    const cached = this.#selectionSnapshots.get(key);
    if (!cached || cached.recipeId !== recipeId) {
      this.#selectionSnapshots.set(key, { recipeId, recipe: RecipeService.snapshot(current) });
      return true;
    }
    if (KnowledgeItemService.sameRecipeDefinition(cached.recipe, current)) return true;

    this.#selectionSnapshots.set(key, { recipeId, recipe: RecipeService.snapshot(current) });
    this.#clearTransientCraftState(this.#craftStateKey(key, recipeId));
    await ResultDialog.show({
      title: "Recipe Updated",
      message: "A newer published revision is available. The current Recipe view has been refreshed. Review it, then click Craft or Start Project again. No materials, rolls, progress, or reservations were changed.",
      tone: "info",
      icon: "fa-solid fa-arrows-rotate"
    });
    return false;
  }

  static #craftStateKey(sheetKey, recipeId) {
    return `${String(sheetKey ?? "")}:${String(recipeId ?? "")}`;
  }

  static #applyTransientCraftState(preparedRecipe, stateKey) {
    const prepared = preparedRecipe;
    const selection = this.#ingredientSelections.get(stateKey) ?? {};
    for (const slot of prepared.ingredientRows ?? []) {
      const slotSelection = selection?.[slot.slotId] ?? null;
      if (slot.mode === "or") {
        const optionId = String(slotSelection?.optionId ?? "");
        for (const option of slot.options ?? []) option.selected = option.sufficient && String(option.optionId) === optionId;
      } else if (slot.mode === "pool") {
        const quantities = slotSelection?.quantities ?? {};
        for (const option of slot.options ?? []) {
          const wanted = Math.max(0, Math.floor(Number(quantities?.[option.optionId]) || 0));
          option.selectedQuantity = Math.min(Math.max(0, Number(option.available) || 0), wanted);
        }
      }
    }

    const rawSignature = this.#artisanSignatures.get(stateKey) ?? { text: "", position: "before" };
    const text = String(rawSignature.text ?? "").slice(0, 10);
    const position = rawSignature.position === "after" ? "after" : "before";
    const baseName = String(prepared.result?.name ?? prepared.name ?? "Item");
    prepared.artisanSignature = {
      enabled: Boolean(prepared.artisanSignature?.enabled),
      text, position,
      preview: text ? (position === "after" ? `${baseName} ${text}` : `${text} ${baseName}`) : baseName
    };
    return prepared;
  }

  static #bindTransientCraftInputs(root, app) {
    const actor = app.actor ?? app.document;
    const sheetKey = app.id ?? actor?.id;
    const recipeId = this.#selection.get(sheetKey);
    if (!recipeId) return;
    const stateKey = this.#craftStateKey(sheetKey, recipeId);

    root.querySelectorAll('.crafting-core-tab input[data-cc-or-slot]').forEach(input => {
      if (input.dataset.ccStateBound) return;
      input.dataset.ccStateBound = "true";
      input.addEventListener("change", () => {
        if (!input.checked) return;
        const state = foundry.utils.deepClone(this.#ingredientSelections.get(stateKey) ?? {});
        state[input.dataset.ccOrSlot] = { optionId: String(input.value ?? "") };
        this.#ingredientSelections.set(stateKey, state);
      });
    });

    root.querySelectorAll('.crafting-core-tab input[data-cc-pool-slot]').forEach(input => {
      if (input.dataset.ccStateBound) return;
      input.dataset.ccStateBound = "true";
      const update = () => {
        const state = foundry.utils.deepClone(this.#ingredientSelections.get(stateKey) ?? {});
        const slotId = String(input.dataset.ccPoolSlot ?? "");
        const slot = state[slotId] ?? { quantities: {} };
        slot.quantities ??= {};
        slot.quantities[String(input.dataset.optionId ?? "")] = Math.max(0, Math.floor(Number(input.value) || 0));
        state[slotId] = slot;
        this.#ingredientSelections.set(stateKey, state);
      };
      input.addEventListener("input", update);
      input.addEventListener("change", update);
    });

    const signature = root.querySelector('.crafting-core-tab input[data-cc-artisan-signature]');
    const positions = [...root.querySelectorAll('.crafting-core-tab input[data-cc-artisan-position]')];
    const updateSignature = () => {
      if (!signature) return;
      signature.value = String(signature.value ?? "").slice(0, 10);
      const checked = positions.find(input => input.checked);
      const next = { text: signature.value, position: checked?.value === "after" ? "after" : "before" };
      this.#artisanSignatures.set(stateKey, next);
      const preview = root.querySelector('.crafting-core-tab [data-cc-artisan-preview]');
      if (preview) {
        const baseName = String(preview.dataset.baseName ?? "Item");
        preview.textContent = next.text ? (next.position === "after" ? `${baseName} ${next.text}` : `${next.text} ${baseName}`) : baseName;
      }
    };
    if (signature && !signature.dataset.ccStateBound) {
      signature.dataset.ccStateBound = "true";
      signature.addEventListener("input", updateSignature);
      signature.addEventListener("change", updateSignature);
    }
    for (const input of positions) {
      if (input.dataset.ccStateBound) continue;
      input.dataset.ccStateBound = "true";
      input.addEventListener("change", updateSignature);
    }
  }

  static #captureTransientCraftInputs(root, stateKey) {
    const selection = foundry.utils.deepClone(this.#ingredientSelections.get(stateKey) ?? {});
    for (const input of root.querySelectorAll('.crafting-core-tab input[data-cc-or-slot]:checked')) {
      selection[String(input.dataset.ccOrSlot ?? "")] = { optionId: String(input.value ?? "") };
    }
    for (const input of root.querySelectorAll('.crafting-core-tab input[data-cc-pool-slot]')) {
      const slotId = String(input.dataset.ccPoolSlot ?? "");
      const slot = selection[slotId] ?? { quantities: {} };
      slot.quantities ??= {};
      slot.quantities[String(input.dataset.optionId ?? "")] = Math.max(0, Math.floor(Number(input.value) || 0));
      selection[slotId] = slot;
    }
    this.#ingredientSelections.set(stateKey, selection);

    const signature = root.querySelector('.crafting-core-tab input[data-cc-artisan-signature]');
    if (signature) {
      const position = root.querySelector('.crafting-core-tab input[data-cc-artisan-position]:checked')?.value === "after" ? "after" : "before";
      this.#artisanSignatures.set(stateKey, { text: String(signature.value ?? "").slice(0, 10), position });
    }
  }

  static #collectIngredientSelection(preparedRecipe, stateKey) {
    if (!preparedRecipe?.hasFlexibleIngredients) return null;
    const stored = this.#ingredientSelections.get(stateKey) ?? {};
    const selection = {};
    for (const slot of preparedRecipe.ingredientRows ?? []) {
      if (slot.mode === "fixed") continue;
      const slotSelection = stored?.[slot.slotId] ?? null;
      if (slot.mode === "or") {
        const optionId = String(slotSelection?.optionId ?? "");
        if (!slot.options.some(option => String(option.optionId) === optionId && option.sufficient)) {
          throw new Error(`Choose one material for ${slot.label || slot.options.map(option => option.name).join(" / ")}.`);
        }
        selection[slot.slotId] = { optionId };
        continue;
      }
      const quantities = {};
      let total = 0;
      for (const option of slot.options ?? []) {
        const quantity = Math.max(0, Math.floor(Number(slotSelection?.quantities?.[option.optionId]) || 0));
        if (quantity > Math.max(0, Number(option.available) || 0)) throw new Error(`Not enough ${option.name}.`);
        quantities[String(option.optionId)] = quantity;
        total += quantity;
      }
      if (total !== Math.max(1, Number(slot.quantity) || 1)) throw new Error(`Select exactly ${slot.quantity} total units for ${slot.label || "this ingredient pool"}.`);
      selection[slot.slotId] = { quantities };
    }
    return selection;
  }

  static #artisanSignatureFor(preparedRecipe, stateKey) {
    if (!preparedRecipe?.artisanSignature?.enabled) return null;
    const stored = this.#artisanSignatures.get(stateKey) ?? {};
    const text = String(stored.text ?? "").trim().slice(0, 10);
    if (!text) return null;
    return { text, position: stored.position === "after" ? "after" : "before" };
  }

  static #clearTransientCraftState(stateKey) {
    this.#ingredientSelections.delete(stateKey);
    this.#artisanSignatures.delete(stateKey);
  }

  static async #confirmUnlearn(recipe) {
    const DialogV2 = foundry.applications?.api?.DialogV2;
    if (!DialogV2?.input) {
      ui.notifications.warn("Crafting Core could not open the confirmation dialog.");
      return false;
    }
    const name = foundry.utils.escapeHTML(String(recipe?.name || "this Recipe"));
    const result = await DialogV2.input({
      window: { title: "Forget Recipe" },
      content: `<section class="cc-unlearn-dialog"><p>Forget <strong>${name}</strong>?</p><p>This removes the Recipe from this Character's learned knowledge. The Recipe can be learned again later from a valid Knowledge Source.</p><label class="cc-confirm-check"><input type="checkbox" name="confirmation"><span><strong>I agree</strong><small>I want this Character to forget the selected Recipe.</small></span></label></section>`,
      ok: { label: "Forget Recipe", icon: "fa-solid fa-book-open" },
      rejectClose: false,
      modal: true,
      render: (_event, dialog) => {
        const root = dialog?.element;
        const checkbox = root?.querySelector?.('input[name="confirmation"]');
        const okButton = root?.querySelector?.('button[data-action="ok"]')
          ?? [...(root?.querySelectorAll?.("button") ?? [])].find(button => String(button.textContent ?? "").includes("Forget Recipe"));
        if (!checkbox || !okButton) return;
        const sync = () => { okButton.disabled = !checkbox.checked; };
        sync();
        checkbox.addEventListener("change", sync);
      }
    });
    if (!result) return false;
    if (result.confirmation === true || result.confirmation === "true" || result.confirmation === "on") return true;
    await ResultDialog.show({
      title: "Confirmation Required",
      message: "The Recipe was not forgotten. Check I agree before confirming.",
      tone: "warning",
      icon: "fa-solid fa-shield-halved"
    });
    return false;
  }

  static #bindAsync(root, app, action, handler) {
    const button = root.querySelector(`.crafting-core-tab [data-action="${action}"]`);
    if (!button || button.dataset.ccBound) return;
    button.dataset.ccBound = "true";
    button.addEventListener("click", async event => {
      event.preventDefault(); button.disabled = true;
      try {
        const result = await handler(app.actor ?? app.document);
        app.render({ force: true });
        if (result?.feedback) await ResultDialog.show(result.feedback);
        else if (result?.outcome === "failure") ui.notifications.warn("Crafting failed.");
      } catch (error) {
        console.error(`${MODULE_ID} | Crafting action failed.`, error);
        await ResultDialog.error(error.message ?? "Crafting Core could not perform that crafting action.");
        button.disabled = false;
      }
    });
  }

  static #animateTimedJob(app, root) {
    const bar = root.querySelector('.crafting-core-tab [data-crafting-progress]');
    if (!bar) return;
    const actor = app.actor ?? app.document;
    const job = CraftingService.job(actor);
    if (!job || job.mode === "project" || job.status !== "active") return;
    const jobId = job.id;
    const tick = () => {
      if (!bar.isConnected) return;
      const current = CraftingService.job(actor);
      if (!current || current.id !== jobId || current.mode === "project" || current.status !== "active") return;
      const span = Math.max(1, Number(current.endsAt) - Number(current.startedAt));
      const progress = Math.clamp(((CraftingService.serverTime() - Number(current.startedAt)) / span) * 100, 0, 100);
      bar.style.width = `${progress}%`;
      if (progress < 100) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  static #isTidySheet(app) {
    return Boolean(app?.options?.classes?.includes?.("tidy5e-sheet"));
  }

  static #openSheets() {
    const tidy = [...(foundry.applications.instances?.values?.() ?? [])].filter(app => this.#isTidySheet(app));
    return new Set([...Object.values(ui.windows ?? {}), ...tidy]);
  }

  static #isCharacterSheet(app) {
    const actor = app?.actor ?? app?.document;
    return Boolean(actor?.type === "character" && (app.constructor?.name === "CharacterActorSheet" || app?.options?.classes?.includes?.("character")));
  }
}
