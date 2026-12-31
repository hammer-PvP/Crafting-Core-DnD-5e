import { FLAGS, MODULE_ID, SETTINGS } from "../constants.mjs";
import { PHANTYR_RULES_VERSION } from "../data/phantyr-catalog.mjs";
import { HarvestProfileService } from "./harvest-profile-service.mjs";
import { MaterialCatalogService } from "./material-catalog-service.mjs";
import { MaterialCatalogSourceService } from "./material-catalog-source-service.mjs";

/**
 * Order of World configuration: sources, then materials, then the creature scan.
 * Everything is derived from what the World already has, so Worlds from earlier versions need no migration.
 */
export class WorldSetupService {
  static registerSettings() {
    game.settings.register(MODULE_ID, SETTINGS.CREATURE_SCAN_STATE, {
      name: "Crafting Core Creature Scan State",
      scope: "world",
      config: false,
      type: Object,
      default: {}
    });
  }

  /** Last scan of each catalog: { [catalog]: { at, sources, scanned, unmatched, failed } }. */
  static scanState() {
    const raw = game.settings.get(MODULE_ID, SETTINGS.CREATURE_SCAN_STATE);
    return raw && typeof raw === "object" ? foundry.utils.deepClone(raw) : {};
  }

  static async status() {
    const sources = HarvestProfileService.scannerSourceSummary();
    const profiles = HarvestProfileService.list();
    const profileCount = profiles.length;
    const active = MaterialCatalogSourceService.active();
    // Profiles from before this mark existed used version 1.
    const rulesOutdated = active === MaterialCatalogSourceService.SOURCES.PHANTYR
      && profiles.some(profile => (Number(profile.rulesVersion) || 1) < PHANTYR_RULES_VERSION);
    const chosen = MaterialCatalogSourceService.chosen();
    const materialCount = await this.#creatureMaterialCount(active);
    // Worlds from before the choice existed already work with Hammer, so they are not asked again.
    const catalog = chosen || (materialCount || profileCount ? active : "");
    const lastScan = this.scanState()[active] ?? null;

    const sourcesReady = sources.packCount > 0;
    const materialsReady = Boolean(catalog) && materialCount > 0;
    const canScan = sourcesReady && materialsReady;
    const scanned = profileCount > 0 || Boolean(lastScan);
    const configured = [...HarvestProfileService.scannerSourceConfig().selected].sort().join("|");
    const outdated = Boolean(lastScan) && [...(lastScan.sources ?? [])].sort().join("|") !== configured;
    const otherProfileCount = HarvestProfileService.list({ catalogSource: null }).length - profileCount;
    const done = [sourcesReady, materialsReady, canScan && scanned].filter(Boolean).length;
    return {
      sources, sourcesReady, catalog, materialCount, materialsReady, canScan,
      profileCount, otherProfileCount, lastScan, scanned, outdated, rulesOutdated, done, complete: done === 3
    };
  }

  /** The gated scan behind World Setup. Profiles replaced by it can be restored once. */
  static async scan({ onProgress=null }={}) {
    if (!game.user?.isGM) throw new Error("Only a GM can scan creature Compendiums.");
    const status = await this.status();
    if (!status.sourcesReady) throw new Error("Choose at least one creature source first.");
    if (!status.materialsReady) throw new Error("Choose and install this World's materials first.");
    const catalog = MaterialCatalogSourceService.active();
    const previous = HarvestProfileService.snapshotActive();
    const result = await HarvestProfileService.scanPacks(HarvestProfileService.configuredActorPacks().map(pack => pack.collection), { onProgress });
    if (Object.keys(previous.profiles).length) await HarvestProfileService.saveBackup(previous);
    await game.settings.set(MODULE_ID, SETTINGS.CREATURE_SCAN_STATE, {
      ...this.scanState(),
      [catalog]: {
        at: Date.now(), sources: HarvestProfileService.scannerSourceConfig().selected,
        scanned: result.scanned, unmatched: result.unmatched, failed: result.failed
      }
    });
    return result;
  }

  static async restorePrevious() {
    const catalog = MaterialCatalogSourceService.active();
    const count = await HarvestProfileService.restoreBackup();
    // The counts of the undone scan no longer describe the stored profiles.
    const state = this.scanState();
    delete state[catalog];
    await game.settings.set(MODULE_ID, SETTINGS.CREATURE_SCAN_STATE, state);
    return count;
  }

  static async #creatureMaterialCount(catalog) {
    const pack = MaterialCatalogService.pack();
    if (!pack) return 0;
    const flag = name => `flags.${MODULE_ID}.${name}`;
    const index = await pack.getIndex({ fields: [flag(FLAGS.MATERIAL), flag(FLAGS.MATERIAL_FAMILY), flag(FLAGS.CONTENT_PACK_ID)] });
    const rows = [...index]
      .map(row => row.flags?.[MODULE_ID] ?? {})
      .filter(flags => flags[FLAGS.MATERIAL] && flags[FLAGS.MATERIAL_FAMILY] === "creature")
      .map(flags => ({ contentPackId: String(flags[FLAGS.CONTENT_PACK_ID] ?? "") }));
    return MaterialCatalogSourceService.filterEntries(rows, catalog).length;
  }
}
