import { MODULE_ID, SETTINGS } from "../constants.mjs";

const TIDY_ID = "tidy5e-sheet";
const WORLD_KEY = "tabConfiguration";
const ACTOR_KEY = "tab-configuration";

/**
 * Tidy 5e Sheets shows a new tab by itself only where nobody customized the tabs. Where someone did,
 * this service offers to add the Crafting tab. It writes to Tidy's configuration only when the GM asks.
 */
export class TidySheetService {
  static TAB_ID = `${MODULE_ID}-crafting`;

  static registerSettings() {
    game.settings.register(MODULE_ID, SETTINGS.TIDY_TAB_OFFERED, {
      name: "Crafting tab offered for Tidy 5e Sheets", scope: "world", config: false, type: Boolean, default: false
    });
  }

  static get active() { return Boolean(game.modules?.get?.(TIDY_ID)?.active); }

  /** Tidy's own reading of a layout, including the older { selected, visibilityLevels } form. */
  static #tabs(config) {
    if (config?.tabs) return config.tabs;
    return Object.fromEntries((config?.selected ?? []).map((key, order) => [key, {
      key, order, show: true, visibilityLevel: config.visibilityLevels?.[key] ?? null
    }]));
  }

  /** Customized, and never saved with the Crafting tab. A tab someone switched off has an entry, so it stays off. */
  static #needsTab(config) {
    const tabs = this.#tabs(config);
    return Object.values(tabs).some(tab => tab.show) && !tabs[this.TAB_ID];
  }

  static #withTab(config) {
    const tabs = foundry.utils.deepClone(this.#tabs(config));
    const order = Math.max(...Object.values(tabs).map(tab => Number(tab.order) || 0)) + 1;
    tabs[this.TAB_ID] = { key: this.TAB_ID, order, show: true, visibilityLevel: null };
    return { tabs };
  }

  static pending() {
    if (!this.active || !game.user?.isGM) return { world: false, actors: [], count: 0 };
    const world = this.#needsTab(game.settings.get(TIDY_ID, WORLD_KEY)?.Actor?.character);
    const actors = (game.actors?.contents ?? []).filter(actor => actor.type === "character" && this.#needsTab(actor.getFlag(TIDY_ID, ACTOR_KEY)));
    return { world, actors, count: actors.length + Number(world) };
  }

  static async addTab() {
    const { world, actors, count } = this.pending();
    if (world) {
      const setting = foundry.utils.deepClone(game.settings.get(TIDY_ID, WORLD_KEY));
      setting.Actor.character = this.#withTab(setting.Actor.character);
      await game.settings.set(TIDY_ID, WORLD_KEY, setting);
    }
    for (const actor of actors) await actor.setFlag(TIDY_ID, ACTOR_KEY, this.#withTab(actor.getFlag(TIDY_ID, ACTOR_KEY)));
    return count;
  }

  /** Asks the active GM once per World. World Setup > Maintenance keeps the same action for later. */
  static async offerOnce() {
    if (!game.user?.isGM || (game.users?.activeGM && game.users.activeGM.id !== game.user.id)) return;
    if (game.settings.get(MODULE_ID, SETTINGS.TIDY_TAB_OFFERED)) return;
    const { world, actors, count } = this.pending();
    if (!count) return;
    const where = [
      world ? "<li>The default tabs for Characters in this World</li>" : "",
      ...actors.slice(0, 8).map(actor => `<li>${foundry.utils.escapeHTML(actor.name)}</li>`),
      actors.length > 8 ? `<li>and ${actors.length - 8} more Characters</li>` : ""
    ].join("");
    const add = await foundry.applications.api.DialogV2.confirm({
      window: { title: "Crafting tab in Tidy 5e Sheets", icon: "fa-solid fa-hammer" },
      content: `<p>Crafting Core now has a <strong>Crafting</strong> tab in Tidy 5e Sheets. These tab layouts were customized before, so the tab does not show there yet:</p><ul>${where}</ul><p>Add it as the last tab? The tabs you chose and their order stay the same.</p><p>You can also do this later in Configure Crafting Core, under Maintenance.</p>`,
      yes: { label: "Add Crafting Tab", icon: "fa-solid fa-plus" },
      no: { label: "Not Now" },
      rejectClose: false
    });
    if (add) {
      const added = await this.addTab();
      ui.notifications.info(`Crafting tab added to ${added} Tidy 5e layout(s).`);
    }
    await game.settings.set(MODULE_ID, SETTINGS.TIDY_TAB_OFFERED, true);
  }
}
