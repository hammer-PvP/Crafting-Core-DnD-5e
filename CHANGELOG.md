# Changelog

## 0.8.0 — World Setup, Tidy 5e Sheets & PHANTYR

Setting up a World now happens in one window, in order. Crafting also works in Tidy 5e Sheets, recipes are easier to find and customize, and PHANTYR joins as an optional pack.

**Before you update:** back up your World. Known recipes, active Projects, homebrew and installed packs stay as they are. Nothing installs, scans or updates by itself.

**World Setup**

- **Configure Crafting Core** is now **World Setup**, with three steps: Sources, Materials & Products, and Creature Scan. Worlds already in use are recognized as configured.
- Packs, creature scans and maintenance tools now live in this window. The main window keeps Drafts, Knowledge Base, Learn Sources and Generate.
- The source lists show only compendiums with creatures or physical items. The others are one click away.
- Scanning again keeps the previous Harvest Profiles, and you can restore them once.
- **Hammer — Materials** is now called **Curated Items**. The content is the same.
- Packs show **Update Available** when a newer version of their content exists.

**Tidy 5e Sheets**

- Characters using Tidy 5e Sheets have the **Crafting** tab, with the same screen and rules as the default sheet.
- If your Tidy tabs were already customized, Crafting Core asks once whether to add the tab. You can also do it later in **World Setup → Maintenance**.

**Finding and customizing recipes**

- Drafts, Knowledge Base and the Crafting tab have a search. In Drafts and Knowledge Base it also finds the crafted item's name.
- **Edit Crafted Item** opens the item a recipe creates.
- Pack recipes you change and publish are marked **Customized**, and **Update** and **Restore Defaults** keep them. To get the original back, unpublish the recipe and restore the pack. Recipes changed in an earlier version need to be edited and published again to get this protection.
- In the Culinary, Alchemy & Inscription and Equipment packs, **Restore Defaults** still returns finished items to the original.

**SRD Equipment blueprints**

- Weapon, armor and shield blueprints now show in **Crafting Core — Learn Sources**. They were installed, but sat in folders too deep for Foundry to display.
- If you already have this pack, open **World Setup → Maintenance** and use **Organize Equipment Folders** once. It only moves folders, so recipes your players know are not affected.

**PHANTYR (optional)**

- 57 materials and 72 recipes, read from your own PHANTYR — Mecânicas module, version 1.4.0 or newer.
- A World uses Curated Items or PHANTYR, never both. You can switch without losing content.
- Recipes follow the book's rests, workshop days, checks and tool proficiencies.
- Finished PHANTYR items you edit are what your players craft.
- A recipe's gold cost is shown but not charged. The simple and superior versions are separate recipes.

**Compendiums and safety**

- Compendium folders are created only when something goes into them. **Remove Empty Folders** and **Organize Materials**, in Maintenance, tidy up older Worlds.
- **Check Known Recipes** compares what each character knows now with what they knew before the update.

Requires Foundry VTT 14.367 or newer and D&D5e 6.0 to 6.1.

## 0.7.3 - Culinary Nutrition, Hydration & Safe Sync

- Added native D&D5e 6.1+ `nutritious` and `hydrating` properties to the **58 optional Hammer — Culinary consumables**: 15 Meals, 15 Non-Alcoholic Drinks, 28 Alcoholic Drinks. All Meals are nutritious; selected stews, broths and complete meals also hydrate. All non-alcoholic drinks hydrate; selected substantial grain/tonic drinks also nourish.
- Alcohol policy is explicit: **no alcoholic drink hydrates**. Only fermented drinks (beer/ale/stout/wine/mead) are nutritious; distilled beverages (whiskey/vodka/bourbon/cachaça/spirits) receive neither property.
- Enriched eligible Item descriptions with individual, narrative dietary notes and native `&Reference[Malnutrition]` / `&Reference[dehydration]` hyperlinks, without inventing replacement hunger/thirst statistics or changing recipes, consumption Activities, or existing mechanical effects.
- Added **Content Packs → Hammer — Culinary → Update Nutrition & Hydration** as an **explicit GM-only**, non-destructive maintenance action. Updates existing managed Product compendium documents and recognized Actor/World/Unlinked-Token copies. Preserves GM-authored prose, unrelated Item properties and canonical artwork; updates a separately tagged dietary paragraph idempotently; does not recreate suppressed or absent Products or rewrite Recipes.
- Enhanced the existing manual inventory resync to include managed Culinary dietary fields as well as artwork/material sources, with separate operation statistics. No World-wide automatic Actor scanning on startup.
- Audited the existing Item Creator consumable replacement setup: all Curated Food uses shared runtime key and effect identity with `stacking: replace`; Alcohol likewise uses its separate family. No third-party Active Effects are deleted or modified. Actual multiplayer application/stacking behavior still requires live Foundry QA.
- Preserved the v0.7.2 Crafting Hours, Downtime, Workstations, Specific Milestones, Extra Effort rules, 824 visual assets, and all existing crafting content. Static and synthetic regression tests run outside the distribution; no test or development files ship in the module ZIP.

## 0.7.2 - Timed Seconds, Downtime Batch Work & UI Polish

- Timed crafting duration inputs, Recipe listings, player recipe details, and Knowledge Sources now display **seconds** again. Existing `craftingTime` values were already stored in seconds and are not migrated or multiplied; the player-facing countdown remains unchanged. Persistent Crafting Projects continue to use hours.
- Restored distinctive **Crafting (bronze), Generate (green) and Downtime Manager (amber)** colors in the grouped Item Directory controls without reintroducing truncated labels or modifying buttons from other modules.
- Clarified the editor labels for **Every Crafting Hour** versus **Specific Milestones**; each milestone indicates the exact hour at which its test/workstation must be resolved, not a recurring interval. These are presentation changes; existing configuration and failure outcomes remain intact.
- Added a compact **Hours** field (default 1) and **MAX** action while Downtime is active. The active GM validates the requested amount against the credit balance, remaining project time, and the next pending checkpoint. Hourly Progress Checks are limited to one hour per action and cannot be skipped.
- Multi-hour work without hourly checks is **committed atomically** on the Character Actor, updating the project and Downtime ledger together. The transaction is checked against the latest balance and project identity; repeated request IDs cannot debit twice. Milestone gates, workstation permissions, and final checks remain unchanged.
- **Extra Effort** is now exclusively a rest-based crafting action. During Downtime its button, active-project summary and service action are unavailable, while Recipe settings remain stored for when Downtime ends.
- Preserved existing recipes, learned knowledge, reserved materials, product output, and project snapshots. Added synthetic regression checks for hourly/milestone limits, multi-hour progress, completion, transaction deduplication, and Timed seconds. Live Foundry V14 testing remains required.


## 0.7.1 - Responsive Milestones & GM Workstation Access

- Fixed the Recipe Editor so **Require Progress Checks** and **Specific Milestones** are immediate, independent checkboxes. Hourly checks remain the default when enabled; the Add Checkpoint button no longer depends on toggling a workstation control. Saved milestones remain available when the GM switches modes, without unnecessary full-window rerenders.
- Workstation requirements for new recipes now live **only on individual milestones**. Every milestone may require a check (with its own type and DC), a generic suitable workstation, or both. No workstation-type registry, dropdown or name reference is created. Previously published 0.7.0 recipes and active project snapshots with project-start workstation requirements remain supported for compatibility.
- Added **Workstation Access** to the existing GM Downtime Manager: grants/revocations by Character, compact bulk selection, folder/group filters and pending requests visible in the same panel. Previously authorized characters proceed without creating requests. Requests from unauthorized characters remain pending until the GM grants or denies access, with no approval pop-ups or duplicate pending records.
- Workstation access is stored in a GM-controlled **World setting** keyed by Actor ID rather than a player-editable Actor flag. The GM checks access again when committing the crafting operation. A pending request never spends crafting time or materials.
- Adjusted the Character Crafting tab to distinguish workstation-only milestones from rolled tests. Milestone gates still stop normal progress, Extra Effort and Downtime at each required stage, without bypassing pending checks or workstations.
- Grouped Item Directory controls into a responsive, neutral Crafting / Generate / Downtime Manager layout; kept native Foundry and third-party controls independent.
- Updated the README as a user guide to reflect workstation authorization and stage-based requirements. No WoW, Phantyr, content-pack redesign or Gathering/Harvesting changes. Syntax and synthetic tests passed; manual tests in a live Foundry World remain necessary.

## 0.7.0 - Specific Project Checkpoints, Suitable Workstations & Beginner Guide

- Added **Specific Milestones** to persistent Project recipes: GMs can define multiple mandatory checks at distinct absolute Crafting Hour thresholds, each with its own ability/skill/tool/saving throw and DC. Existing failure outcomes remain available and configured on the Project.
- Removed **Midpoint Only** from the Recipe Editor. Legacy midpoint recipes are interpreted as a single milestone at `ceil(requiredWork / 2)`, with stable checkpoint identity and recognition of an already completed `midpointPassed` flag in active Projects; recipes without checks and Every Crafting Hour recipes retain their prior behavior.
- Made checkpoints real progress gates for normal work, Extra Effort and Downtime. A checkpoint reached at the final hour must be resolved before completion. Extra Effort progression that extends past a milestone is held and released after success, stopping again at subsequent pending milestones rather than bypassing them.
- Added **Resolve Checkpoint** on the Character Crafting tab, with the check rolled using the Character sheet and validated by the active GM. The first checkpoint attempt is included in the work already completed; after a failed checkpoint, a retry requires another rest-based work opportunity or a Downtime hour, while retaining the recipe's existing no-progress/regression/fail-project outcomes.
- Added optional **Suitable Workstation** requirements to the whole Project and/or individual milestones. The active GM confirms availability before the character rolls for that step. Rejection does not debit Downtime hours, advance progress, or reserve materials when starting a Project.
- Updated Recipe Knowledge descriptions and the Character Crafting sheet to display checkpoint hours, individual checks, pending/passed state, workstation requirements, and GM-confirmation status. The GM's editor preserves the existing checks, Extra Effort, final checks, materials, rest cadence and crafting-time settings.
- Replaced the README with a concise **user guide** covering initial world setup, Content Packs, recipe creation and publishing, Player Crafting, Crafting Hours/Downtime, Gathering, maintenance, optional integrations and support. Version history remains in this CHANGELOG.
- This release does not add WoW/Phantyr content, rule profiles, new Materials, or Gathering/Harvesting 2.0. Foundry V14 and D&D5e 6.1.x remain the compatibility targets. Syntax and synthetic engine tests passed; manual verification in Foundry is still required.

## 0.6.2 - Compact Character Crafting & Downtime Hours

- Reorganized the Character-sheet Crafting Project view into a responsive two-column ingredient grid with individually collapsible groups, expandable descriptions and Reserved Materials, and compact Requirements / Progress / Extra Effort / Final Check cards. Ingredient icons remain readable at their prior size, and existing Fixed, Choose One, Mix/Pool selection and reservation mechanics remain unchanged.
- Standardized visible Project time and progress in **crafting hours**. Legacy Work Period counts map 1:1 to hours without replacing or rebuilding recipes, active projects, frozen snapshots, Knowledge, or persisted `requiredWork` / `completedWork` data. Normal campaign progress still follows each existing Recipe's configured Long/Short Rest cadence; Extra Effort and all existing checks/failures remain intact.
- Added an optional **GM-only Downtime Manager** launcher in the Item Directory. GMs can configure eligible Character Actor folders and D&D5e Groups/Parties, select Characters in a compact scroll-preserving list, grant a chosen number of hours **to each selected Character**, view balances, and revoke unused credit with confirmation. Changes are recorded in an Actor-scoped transaction ledger.
- Added a global **Downtime Active** gate. When inactive, hours stay frozen and crafting uses normal rest authorization; when activated by the GM, Characters with credited hours can progress Projects without waiting for rests, spending one hour per normal work attempt. Extra Effort can award additional progress but never charges another hour. Starting a Project counts as its initial work attempt. No rest automatically creates Downtime credits.
- Kept timed crafting recipes in their existing second-based persisted representation, but displayed/edited their durations in hours (including fractional hours) so old short recipes retain their running time. Downtime hour spending is scoped to persistent Crafting Projects, not the timed crafting timer.
- Extended the existing GM-only **Resync Material Sources** button to synchronize canonical icons and managed source descriptions/metadata on pre-existing Character/NPC/Vehicle inventories, World Items, and unlinked Token inventories. This is manual and idempotent: it does not scan on startup or replace externally customized icons.
- Added **Organize Equipment** maintenance for SRD Equipment Products and Blueprint Knowledge, splitting Weapons into Simple/Martial Melee/Ranged and Armor into Light/Medium/Heavy/Shields. Existing document identities/UUIDs and Recipe definitions are preserved; new Equipment installations use the same folder structure.
- Added per-Actor request serialization, transaction ID deduplication, and safeguards for revoked hours during Project startup. No World of Warcraft, Phantyr, expanded Gathering/Harvesting, or new content packs are part of this release.
- Retained Foundry V14 and D&D5e 6.1.x compatibility targets. Static/synthetic tests pass; interactive verification in a live Foundry World is still required before calling this patch stable.


## 0.6.1 - Canonical Artwork Library

- Added the full project-owned library of **455 canonical WebP illustrations**: 257 Materials, 15 Meals, 43 Drinks, 82 Alchemy/Inscription Products, and 58 SRD Equipment base illustrations. `Iron_Ore.webp` is included.
- Added five 512×512 transparent rank/rarity frames and **244 pre-rendered equipment images** for +0 through +3 variants, including gold framing for Legendary +3 Armor. Foundry Items point directly to finished files; no runtime compositing is required.
- Replaced curated icon-candidate lists, Foundry/system icon-selection heuristics, bundled generic alternatives, and Material icon radio controls with explicit per-ID artwork mappings. Removed obsolete candidate catalogs and icon-choice logic; kept pre-v0.6.1 bundled image files only to preserve existing Character, Recipe and imported-Item image paths.
- Applied the new presentation to all official Material, Culinary, Alchemy, Inscription and SRD Equipment Product creation and restore paths without altering D&D5e source Activities, recipe identities, or crafting mechanics.
- Added a **one-time, GM-only, image-only migration** of existing installed managed Material/Product Items. It neither installs missing optional Content Packs nor touches Characters, active Projects, Knowledge, or custom World assets. The migration is retryable after errors and skips already-current and custom external images.
- Retired persisted curated icon-choice configuration and candidates. External Recipe Transfer continues to preserve original and SRD base icon fallbacks, without depending on removed bundled generic images.
- Updated manifest to `0.6.1`, targeting Foundry V14 / D&D5e 6.1.0 compatibility, preserving the existing 14.367 / 6.0.0 minimums. Runtime behavior must still be QA-tested in Foundry.


## 0.6.0 - Content Architecture, Optional Packs & Catalog UX

- Separated the Crafting Core engine from Hammer/SRD content. A fresh World no longer treats embedded curated definitions as installed runtime content and starts with no forced Materials, Products, curated Recipes, or harvest catalog.
- Added first-class **Content Packs** for Hammer Materials, Hammer Culinary, Hammer Alchemy & Inscription, and SRD Equipment Crafting. Packs can be installed/restored independently; **Install Missing Packs** resolves dependencies without overwriting already-complete packs.
- Added a one-time in-place existing-World content architecture migration. Existing Materials, Products, and published Recipes are classified by origin/pack metadata without changing document IDs/UUIDs, stable Recipe/Product IDs, learned Character knowledge, or active Projects.
- Changed runtime Material consumers to use only Materials actually installed in the World. Creature Scanner, Harvest profiles, Gathering/Material Generation, Material Source rebuilds, Item Piles bridges, and Recipe transfer no longer see Hammer definitions that were never installed.
- Added manual World-content workflows to create a Material, create a Product, register an existing Item as a Material, and register an existing Item as a Product without installing any Crafting Core content pack.
- Rebuilt the Catalog UI around **Materials / Products / Content Packs** plus a dedicated **Validate Catalog** action. Removed the normal-workflow dependence on large Product Source/Curated maintenance cards and reduced persistent explanatory text.
- Added Content Pack states **Not Installed / Needs Restore / Installed** based on actual persisted content rather than historical enabled settings. Deleting a pack's documents therefore does not make the UI pretend the pack is still installed.
- Added Catalog validation for duplicate stable IDs, Product Source Missing/Needs Review, incomplete installed Content Packs, and Legacy Knowledge. Product Source synchronization is offered only when relevant validation issues are found.
- Added lazy/cached Catalog contexts. Switching tabs no longer loads every Material, Culinary, Alchemy, Equipment, and Product Source context on every render. Product views primarily use Compendium indexes and catalog groups start collapsed.
- Preserved explicit GM control: Content Pack installation does not automatically scan the bestiary. Run Creature Scanner separately when Harvest links are desired.
- Updated release identity and documentation for the v0.6.0 content-agnostic architecture while retaining Foundry VTT 14.368 and D&D5e 6.0.x compatibility targets.

## 0.5.11 - Knowledge Safety & Equipment Cleanup

- Changed Knowledge reconciliation so **missing/unpublished sources no longer make Characters forget learned Recipes**. Learned Actor snapshots are preserved as **Legacy Knowledge** and remain craftable from their frozen definition.
- Added automatic relinking: if the same Recipe ID becomes authoritative again, preserved Legacy Knowledge is refreshed from the republished source and returns to normal published status.
- Added a Legacy Knowledge indicator to the Character Crafting tab when a learned Recipe's published source is unavailable.
- Changed manual **Unpublish** to preserve Character knowledge by default. The GM may explicitly opt into the destructive "also remove learned knowledge" path; Characters with an active Project remain protected if that removal cannot be performed safely.
- Direct deletion of a published Learn Source now materializes/preserves its Recipe snapshot for affected Characters before reconciliation and warns that learned knowledge was retained rather than forgotten.
- Hardened legacy migration so old `knownRecipes` IDs can materialize from the authoritative Learn Sources Compendium even when no Recipe Builder Draft exists.
- Fixed Curated Equipment catalog counts to use only the current expected Product and Blueprint IDs. Stale managed entries can no longer inflate displays such as `551 / 372`.
- Added controlled Curated Equipment cleanup during explicit Install / Restore. Obsolete managed Blueprints are retired only after affected Character knowledge is materialized as Legacy Knowledge; active Projects are never modified.
- Obsolete managed Equipment Products are removed only when no surviving Draft, published Recipe, learned non-retired Recipe, or active Project still references them. Referenced Products are retained for safety.
- Equipment Restore now preflights obsolete managed content and warns the GM when Characters know Blueprints that will be retired, explicitly stating that their learned Recipes will be preserved.
- Equipment restore progress/results now report retired Products/Blueprints and the number of learned Recipe entries preserved as Legacy Knowledge.
- Updated Foundry VTT verification target to **14.368**.

## 0.5.10 - Curated Control, Stable Ingredient Selection & Crafting UX

- Changed Curated library maintenance to **GM opt-in only**. World startup no longer restores Culinary, Alchemy & Inscription, Equipment, Material Sources, or Product Sources in the background. Deleted optional content stays deleted until the GM explicitly installs/restores/synchronizes it.
- Curated Culinary and Alchemy/Inscription restore operations no longer launch a global Product Source synchronization afterward. Product Source synchronization is now its own explicit GM operation, keeping each maintenance action independent and avoiding hundreds of unrelated source checks during a library restore.
- Added a one-time v0.5.10 maintenance migration that removes **all existing Recipe Builder Drafts**, as authorized for this development line. Curated installers no longer create Draft copies; Drafts now exist only when the GM explicitly creates, imports, saves, or opens a published Recipe as a Draft.
- Equipment installation now writes Products and published Blueprint Knowledge directly to their Compendiums and no longer performs the v0.5.9 bulk `saveMany(drafts)` pass. This removes the 233-Draft leak and the long hidden final save phase observed during live testing.
- Explicit **Restore Curated** operations are authoritative. Culinary Restore now returns managed Product/Recipe definitions to current Crafting Core defaults; permanent GM variants should be duplicated/forked to a new Recipe identity before restoring.
- Fixed Character-sheet **Mix / Pool** selection state so allocations survive sheet rerenders and recipe switching. The DOM is no longer the authority; transient selections are kept by sheet + Recipe + Slot and are revalidated by the GM before consumption/reservation.
- Fixed Fixed Ingredient Slot presentation so the actual consumed Item is shown (for example **Leather Piece**) while an optional construction-role label such as `Leatherwork` remains secondary context.
- Added optional **Artisan Signature** support to Recipes. Signatures are literal text up to 10 characters, may be placed before or after the base Product name, are previewed before crafting, and are frozen into Projects. Curated Weapons, Armor, and Shields enable signatures; Ammunition does not.
- Crafted signed Items retain Crafting Core flags for signature text, position, and original base name without modifying the Product source, Recipe, or Product Source identity.
- Crafting result dialogs are now queued one at a time and remain visually above ordinary sheets until acknowledged without using a blocking modal. This prevents multiple hidden OK dialogs from accumulating behind the Character sheet.
- Extra Effort feedback now reports the normal Work progress, additional Extra Effort progress, and total progress for the Work Period. Equipment Extra Effort remains Constitution DC 12 and can add only +1 on top of the normal +1.
- Reworked long-operation progress layout with a viewport-bounded scrolling body and persistent footer so **Close** remains visible when result/stat rows expand. Long operations now expose their real final phases instead of reaching 100% before reconciliation/state writes finish.
- While a maintenance operation is still writing, the disabled footer explicitly shows **Working…** rather than presenting a misleading Close action.
- Removed obsolete text that promised automatic reconciliation on the next GM startup; maintenance retry is now an explicit GM action through **Synchronize Product Sources**.

## 0.5.9 - Ingredient Slots & SRD 5.2 Equipment Crafting

- Added backward-compatible **Ingredient Slots**. Existing flat ingredient rows remain Fixed requirements; Recipes can now author **OR** alternatives with independent quantities or **Mix / Pool** requirements whose total may be filled with any combination of economically equivalent Materials.
- Character crafting now requires the crafter to choose the exact OR option or Mix allocation before starting. The GM-side execution validates the selection against the Actor inventory, and Crafting Projects reserve/freeze that exact allocation for refunds, cancellation, and completion.
- Recipe Knowledge descriptions, the Recipe Builder, published-source inspection, and portable Recipe Export/Import schema v3 preserve flexible Ingredient Slots. Transfer schemas v1/v2 remain accepted.
- Added optional **SRD 5.2 Equipment Crafting**, sourced at runtime from `dnd5e.equipment24` instead of redistributing SRD Items. Mundane Weapons, Armor, Shields, and Ammunition receive managed +0 / +1 / +2 / +3 Product and Blueprint variants.
- Equipment construction is curated by physical profile: blades emphasize metal, polearms emphasize shafts, bows/crossbows emphasize wood/binding, leather armor emphasizes leather/textiles, heavy armor emphasizes structural metal with padding/fittings, and ammunition uses its appropriate construction family. Material alternatives use OR or Mix semantics according to economic equivalence.
- Equipment workload is **2 / 4 / 6 / 8 Long-Rest Work Periods** for +0 / +1 / +2 / +3. Every Equipment Blueprint allows **Constitution DC 12 Extra Effort** after normal work; success adds only **+1 additional progress** (maximum +2 total progress for that period), while failure keeps the normal +1 and adds no setback.
- Every Equipment Blueprint carries two relevant tool proficiencies with OR semantics. A crafter proficient in either receives automatic final success; a crafter proficient in neither makes a **DC 13 Final Crafting Check**. Failure loses no progress or Materials and simply waits for the next Long Rest before retrying.
- Ammunition crafts in **batches of 10** using the normal D&D5e ammunition Item. Pricing treats the SRD/magical value as the batch value rather than multiplying that value by ten individual projectiles.
- Equipment upgrade material targets use the current Crafting Core Material economy: +1 uses Rare-tier enhancement Materials, +2 Very Rare-tier Materials, and +3 Legendary-tier Materials, while retaining the mundane structural composition underneath. If GM price overrides make alternatives economically unequal, generated slots fall back from Mix to quantity-adjusted OR choices instead of creating a value exploit.

## 0.5.8b - Character Sheet Refresh Hotfix

- Fixed maintenance and Knowledge synchronization opening Character sheets that were closed.
- Crafting Core now refreshes only Character sheet windows that are already open when learned Recipe data or crafting flags change.
- Removed direct `actor.sheet.render()` calls from learned-Recipe refresh, forget, and reconciliation paths so background migration/synchronization cannot instantiate and open a sheet.
- Preserves live refresh for Character sheets that are already open.
- No changes to Product Source migration, Recipe/Knowledge data, Curated content, Materials, Scanner/Harvest behavior, or crafting rules.

## 0.5.8a - Legacy Knowledge Snapshot Migration Hotfix

- Fixed migration of existing **Crafting Core — Learn Sources** documents created before the v0.5.8 Product Source schema.
- Published Recipe snapshots are now replaced exactly instead of being deep-merged into the legacy snapshot, preventing stale nested Recipe/Item keys from surviving and failing post-write synchronization verification.
- The repair is in-place: Knowledge Item IDs/UUIDs, folders, publication metadata, Recipe IDs, Curated identity, and learned-character ownership are preserved.
- Applied the exact snapshot replacement path to normal Recipe publication, Product Source synchronization, Curated Culinary restore, and Curated Alchemy & Inscription restore.
- Bumped the Product Source migration state so upgrading Worlds perform one complete in-place rewrite of all published Knowledge snapshots once, including Worlds left partially migrated by the v0.5.8 failure.
- No duplicate cleanup/auditor was added in this hotfix; duplicate Knowledge Sources remain preserved for a later guided audit workflow.
- No Recipe content, Product mechanics, Materials, Scanner/Harvest rules, crafting balance, or Product Source architecture changes are included.

## 0.5.8 - Product Source Architecture & Safe Fallback Sync

- Added the Product source/fallback architecture: Recipe results now track a current `sourceUuid` plus a persistent `fallbackUuid` in **Crafting Core — Products**.
- Crafting resolves the current mother Item first and falls back to the stable Crafting Core Product mirror when the source is unavailable.
- Added source/content and identity fingerprints with the explicit states **Synced**, **Updated**, **Source Missing**, and **Needs Review**.
- Normal changes to the same source UUID synchronize automatically. Identity changes are held for review; Crafting Core never reconnects a broken Product source by Item name.
- Added safe v0.5.7b migration for existing Recipe outputs without changing Recipe IDs, published Knowledge UUIDs, learned Character state, Curated Product IDs, or active Crafting Projects.
- Existing Projects remain frozen to the Product definition captured when the Project began; new crafts resolve the current synchronized Product definition.
- Added persistent fallback mirrors for Products selected from arbitrary compatible Compendiums and a **Synchronize Product Sources** maintenance action in Materials & Products.
- Curated Culinary and optional Alchemy & Inscription restore now reconcile Product source links as part of the maintenance workflow.
- Canonical plain Alchemy Products can use their native SRD Item as the mother source while presentation/mechanical variants such as Inscriptions and fixed Resistance Products retain their own Curated Product identity.
- Product Source migration/synchronization runs non-blocking for the active GM after world startup.
- Removed the remaining runtime use of deprecated `CONST.ACTIVE_EFFECT_MODES` compatibility constants from Curated persistent-effect generation.
- Completed maintenance progress windows are promoted to the foreground so the final result is not hidden behind other Foundry applications.
- No new Recipes, Materials, Scanner/Harvest rules, crafting balance, or Alchemy/Inscription redesign is included.

## 0.5.7b - Operation Progress ApplicationV2 Hotfix

- Fixed a Foundry VTT 14 `ApplicationV2.state` naming collision in the v0.5.7a progress window that caused Sync/Reset/Restore operations to fail before their service tasks began.
- Progress-window mutable data now lives in private Crafting Core fields and no longer writes to Foundry's getter-only `ApplicationV2.state`.
- Also keeps operation running/timing bookkeeping in private fields to avoid future collisions with ApplicationV2 properties.
- Restores the intended v0.5.7a long-operation progress workflow for Material Sync, Curated Material Reset, Curated Product Restore, Alchemy & Inscription Restore, and Material Source Resync.
- No Product, Recipe, Material, ActiveEffect, Scanner, crafting-rule, or v0.5.8 source-UUID architecture changes are included.

## 0.5.7a - Long Operation Progress & Maintenance QoL

- Added a reusable Crafting Core progress window for long GM maintenance operations.
- Added real phase/item progress reporting for Materials synchronization and Curated Material reset.
- Added per-Product and per-Recipe progress reporting for Curated Culinary restore.
- Added per-Product and per-Recipe progress reporting for optional Alchemy & Inscription install/restore, including SRD source audit and Knowledge reconciliation phases.
- Added progress reporting for Material Source resynchronization.
- Added elapsed time, live counters, final operation summaries, and explicit success/error states.
- Added a maintenance-operation lock so a second restore/reset/sync cannot start while another long Crafting Core maintenance task is active.
- Long restore/reset operations cannot be cancelled mid-write, preventing intentionally partial Compendium rebuild states.
- No changes to Recipe definitions, Product mechanics, Materials, harvesting/gathering rules, Creature Scanner eligibility, Knowledge semantics, ActiveEffect values, or the planned v0.5.8 canonical Compendium-source architecture.

## 0.5.7 - Foundry v14 / D&D5e 6.x Effect Compatibility Cleanup

- Migrated Crafting Core-managed Food and Alcohol ActiveEffect changes to the D&D5e 6.x `system.changes` TypeDataModel.
- Added compatibility-safe normalization for legacy 5.3.3 ActiveEffect snapshots when Recipes are saved, transferred, or crafted.
- Normalized legacy Actor movement effect targets (`movement.walk/fly/swim/climb/burrow/jump` and legacy `movement.speed`) to `system.attributes.movement.speeds.*`.
- Kept Food maximum-HP bonuses and Alcohol ability modifiers behaviorally unchanged while persisting them through the 6.x ActiveEffect contract.
- Updated fixed Resistance effect inspection to prefer D&D5e 6.x `system.changes`, with legacy `changes` fallback for migrated Worlds.
- Updated fixed Resistance runtime application to use structured D&D5e 6.x effect origin metadata.
- Replaced all Crafting Core-generated Foundry v14 legacy `-=key: null` forced-deletion updates with `foundry.data.operators.ForcedDeletion()`, including Activities, Recipe Knowledge deletion, and Recipe Transfer reconciliation.
- Existing Curated Product Restore/Sync continues to update documents in place, preserving IDs, Recipes, Knowledge, and GM-owned catalog state.
- No intentional changes to Recipe content, material economy, harvesting probabilities, crafting progression, effect values, effect durations, or Alchemy/Inscription design.

## 0.5.6 - D&D5e 6.0.x Compatibility Normalization

- Updated module compatibility to Foundry VTT 14.367+ and D&D5e 6.0.0-6.0.999; verified target is D&D5e 6.0.1.
- Migrated Crafting Core Item rarity persistence from legacy `system.rarity` writes to D&D5e 6.x `system.rarities`.
- Added transparent normalization for legacy v0.5.5 Recipe/result snapshots so existing saved outputs can still be crafted on D&D5e 6.x without changing Recipe behavior.
- Migrated Creature Scanner movement reads to `system.attributes.movement.speeds.*`.
- Migrated Curated Food movement ActiveEffect keys to `system.attributes.movement.speeds.walk`.
- Migrated fixed Resistance runtime effect resolution from `activity.applicableEffects` to `await activity.getApplicableEffects()`.
- Updated Compendium index requests and Curated/Knowledge rarity presentation to the D&D5e 6.x rarity contract.
- No intentional changes to Recipes, material economy, harvesting probabilities, Project progression, Knowledge lifecycle, Curated content, Inscription philosophy, or effect durations.

## 0.5.5 - Curated Alchemy & Inscription

- Added an optional GM-installed **Curated Alchemy & Inscription** library while preserving the core v0.4.2 workflow for Worlds that do not enable it. The optional library activates 23 additional Materials, 82 Products, and 97 Recipe Learn Sources.
- Canonical alchemical consumables are resolved only from the installed D&D5e **SRD 5.2 / SRD 5.1 CC-BY-4.0** Compendiums. Crafting Core does not bundle premium Player's Handbook Item snapshots or depend on premium content.
- Rebuilt SRD Product materialization around D&D5e's native Compendium import pipeline. Complete canonical Items are imported first so native Activities, Active Effects, uses, consumption, formulas, targeting, and compatibility data remain owned by D&D5e rather than being reconstructed by Crafting Core.
- Added **34 Inscription variants** as presentation variants of their corresponding SRD consumables. The native SRD Item is persisted first; only name, icon, flavor, folder, and Crafting Core metadata are changed afterward. Activities are never transplanted or rebuilt for ordinary Inscriptions.
- Added **5 Inscription Inks** (Common, Uncommon, Rare, Very Rare, Legendary), each with two alternative pigment Recipes and a yield of two Ink units.
- Added Basic / Elaborate / Elite Inscription Projects with 1 / 2 / 3 required Work Periods, Short Rest cadence, Calligrapher's Supplies or Arcana qualification, and INT DC 12 Extra Effort that can add one extra progress beyond the normal Work Period.
- Added multiple thematic Healing Potion methods (Traditional, Elven, Dwarven) that converge on the same canonical SRD Potion output for Healing, Greater, Superior, and Supreme tiers.
- Added utility, poison/antitoxin, acid, holy-water, giant-strength, resistance, and advanced alchemical Recipe families using the existing generic Recipe framework rather than Item-name-specific crafting code.
- Materialized the SRD `Potion of Resistance` template into **10 fixed Potion variants** plus 10 matching Inscriptions: Acid, Cold, Fire, Force, Lightning, Necrotic, Poison, Psychic, Radiant, and Thunder. Each keeps the native Utility Activity, links one canonical resistance ActiveEffect through D&D5e's Item Activity API, removes the random resistance-table roll, uses a specific description, and applies the fixed effect for 1 hour.
- Added 23 source-normalized Materials to the optional catalog. Creature materials use Scanner v2 data-driven eligibility signals; Gathering materials define ordered biomes/source metadata. Existing Materials such as Spider Silk, Giant Blood, Amphibious Membrane, Air Essence, and Sugar Cane continue to be reused where appropriate.
- **Adamantine Powder remains Very Rare**, with Mining / Processed / Vendor sources and Adamantine Ore recorded as a related processed origin without creating an automatic Ore-to-Powder Recipe.
- Expanded Scanner automatic rarity-pool candidate storage to **7 candidates per pool** to accommodate the larger catalog without increasing the number of final drops produced by a successful pool.
- Improved Curated Material reset idempotence. `Reset to Curated Defaults` updates only Crafting Core-managed curated fields and preserves World-derived Creature Source links and external-module flags; repeating a reset on an unchanged catalog should report zero restored entries.
- Improved the shared Products catalog UI so installed optional Alchemy & Inscription Products are counted and displayed alongside the 58 Culinary Products. A complete installation contains **140 Curated Products** and **257 built-in Materials**.
- Optional library synchronization now continues across Product failures and reports a complete failure summary instead of aborting on the first Product. Incomplete installations remain eligible for repair on the next synchronization.
- Preserved Recipe/Knowledge lifecycle, active Project snapshots, generation math, final-drop counts, Item Piles behavior, Recipe Transfer semantics, and existing Culinary Product mechanics from the v0.4.2 baseline.
- `Potion of Comprehension` and `Potion of Fire Breath` are intentionally not distributed because the supplied D&D5e 5.3.3 SRD 5.2/5.1 packs do not provide redistributable canonical Products for them.

## 0.4.1 — Unified Final Checks & Ingredient Identity

- Unified **Relevant Proficiency** and **Final Crafting Check** authoring. Recipes now use their configured Proficiency 1 / Proficiency 2 as the eligible final checks instead of a second independent `Check` dropdown.
- **Proficiency 1** is the primary/default final-check option. When two proficiencies are eligible and a roll is required, the crafter chooses which one to use before starting; Proficiency 1 is pre-selected. Crafting Projects freeze the selected check in their Project snapshot.
- Preserved the existing qualification semantics: with `Any one qualifies` + `Automatic final success`, proficiency in either eligible option skips the Final Crafting Check. A non-qualified crafter may still roll when `Who Can Attempt = Anyone`; proficiency-gated Recipes still block non-qualified attempts. Learning Access remains a separate gate.
- Preserved active pre-v0.4.1 Crafting Projects: Projects that already froze the old independent Final Check continue using that original check until completion rather than being rewritten mid-project.
- Added explicit ingredient identity modes for new/updated Recipes: **Base Item match** for generic canonical equipment and **Exact Item** for Materials, Curated/managed Products, Item Creator/custom Items, and other specific derivatives.
- Generic Base Item requirements are intentionally asymmetric: a Recipe requiring `Maul` may accept a valid Item derived from the Maul base family, while a Recipe requiring a specific custom Maul derivative does not accept an ordinary Maul in its place.
- Recipe Transfer schema advances to v2 while retaining import support for v1 exports from v0.4.0. Transfer now preserves Base Item vs Exact Item semantics and exact-definition signatures for custom dependencies.
- Fixed the v0.4.0 import resolver that could display a World custom derivative (for example, `Malho da Vigília Intocada`) in place of an exported generic Base Item (`Maul`) simply because both shared `system.identifier = maul`. Canonical Base Items are now resolved before arbitrary World derivatives, and generic dependencies retain their exported canonical label.
- No Settings compaction, Generate Materials Preview, icon distribution, gathering balance, Curated Product mechanics, Knowledge lifecycle, Supplier behavior, or crafting economy changes are included in this patch.

## 0.4.0 — Recipe Portability & Interface Polish

- Added a GM-only **Recipe Transfer** section to Crafting Core Settings with dedicated Import and Export managers, keeping administrative transfer tools out of day-to-day crafting UI.
- Added checkbox-based Recipe selection with click-to-inspect rows, Select All/Clear controls, search, dependency review, conflict review, Result Item inspection, and proficiency-rule summary.
- Recipe exports now bundle the Recipe definition with a portable Result Item snapshot, preserving D&D5e Item data, Activities, Active Effects, flags, Item Creator metadata, output quantity, and ingredient identity metadata.
- Canonical Crafting Core Materials are resolved in the destination World by stable Material ID rather than source-World UUID. Missing custom/external ingredient dependencies are reported before import and block only the affected entry.
- Imported Result Items are created under **Crafting Core — Products → Custom Items**. Official Curated Products are never overwrite targets for imported custom content. Imported Recipes are saved as private Builder Drafts and are never published automatically.
- Added explicit Recipe/Result conflict decisions: update existing, preserve imported Recipe ID, import as a new Recipe ID, use/update an existing custom Result, import a new Result copy, or skip.
- Added portable icon fallback: original resolvable asset → compatible bundled Crafting Core asset when applicable → Base Item icon → generic Item-type icon. Recipe JSON does not embed image binaries.
- Export uses the browser's native **Save As** picker when available. A confirmed browser download fallback is used otherwise; the suggested filename is never used to validate imports.
- Clarified Tool Proficiency semantics in the Recipe Builder and player-facing Recipe display. `Anyone` + `Automatic final success` means qualified crafters skip the final Crafting Check while non-qualified crafters may still roll normally. Runtime behavior was retained because the existing crafting evaluator already implements that rule correctly.
- Compacted the entire Crafting Core Settings window, reduced row/card chrome, moved to one primary vertical settings scroll, and added a compact Recipe Transfer administration card.
- Simplified **Generate Materials → Preview** by removing `Last Generation`, shortening edit guidance, increasing result-list space, and aligning the `×`, quantity input, and remove button on one baseline.
- Reworked Curated Product icon candidate distribution to use global usage pressure plus semantic type/color pools. This reduces repeated defaults/triples while preserving three choices per Product and never forcing replacement of an existing GM-selected icon.
- No crafting economy, Curated Product mechanics, gathering balance, Knowledge lifecycle, harvesting math, or Supplier semantics were changed.

## 0.3.2 — Environment Gathering Balance & Editable Generated Batches

- Retuned **Environment Gathering abundance** so it no longer multiplies the quantity rolled for one Material occurrence. Individual stack size now always comes from the Material's own quantity formula.
- Abundance now primarily increases discovery opportunities: Scarce/Normal/Rich/Abundant use 1/1/2/3 discoveries per successful Gather Attempt, while retaining their existing find-chance progression.
- Rich and Abundant environments apply a modest rarity bias toward Uncommon/Rare/Very Rare/Legendary candidates instead of creating oversized stacks of Common materials.
- Added editable quantities to the **Last Generation** preview. The GM may change any stack before creating a Loot Folder or Item Pile.
- Added per-row removal to the generated preview. Removing a Material affects only that generated batch; it never removes the Material from the Catalog, Environment Profile, or future generation pools.
- Once a preview has been materialized through the built-in Folder / Item Pile actions, its rows become read-only so the displayed batch cannot silently diverge from the created loot.
- No Recipe, Product, Knowledge, Harvest Profile, Token Harvest, Item Creator, Supplier, or material-catalog content was changed.

## 0.3.1

### Curated Icon Library
- Bundles the approved lightweight Crafting Core icon library under `icons/` (120 WebP assets).
- Curated Meals and Drinks now mix bundled artwork with Foundry/D&D5e native candidates while keeping three choices per Product.
- Materials gain semantically matched bundled candidates for creature parts, fungi, alchemical ingredients, ores, resources, hides, bones, herbs, and related categories.
- Existing GM-selected Product and Material icons are preserved; the new library expands presentation choices rather than forcing replacements in established worlds.
- Material/Product catalog labels now refer to curated icon choices rather than Foundry Core-only artwork.

## v0.3.0 — Curated Drinks, Serving Yields & Six-Hour Food Runtime

- Expanded the canonical Material Catalog from **229 to 230 Materials** with **Sugar Cane**, a Common cultivated culinary/brewing ingredient.
- Expanded the official Product library from **15 to 58 Curated Products** and the matching official Recipe Knowledge library from **15 to 58 Learn Sources**.
- Added **28 Curated Alcoholic Drinks** across Mundane, Dwarven, Elven, and Cane Spirit traditions.
- Added **15 Curated Non-Alcoholic Drinks** across Mundane, Dwarven, and Elven traditions. Non-alcoholic drinks use only native instantaneous HP healing: Simple 1 HP, Prepared 2 HP, Specialty 3 HP.
- Added generic Recipe **batch/yield** handling to official Curated Products. Meals now produce 1-4 servings; Alcohol batches produce 100/20/10 servings for Cheap/Proper/Reserve; Non-Alcoholic batches produce 100/40/30 servings for Simple/Prepared/Specialty.
- Curated Product unit prices now follow **(2 x current ingredient cost) / Recipe yield**, while each Product Item remains one individually sellable serving.
- Retuned Curated Food duration from Long Rest to **6 hours or the next Short Rest, whichever happens first**; Long Rest also clears the effect.
- Retuned **Complete Meals** from 5 Temporary HP + movement to **+5 Maximum HP +5 ft Walking Speed**. Hearty remains 5 Temporary HP; Energizing remains +5 ft Walking Speed.
- Curated Food uses one shared replacement family: a new Food replaces the previous Food effect rather than stacking. Curated Alcohol uses a separate shared replacement family, so **one Food and one Alcohol may coexist**, but two Foods or two Alcohols cannot stack.
- Alcohol uses a generic Item Creator-backed Ability Score effect declaration rather than product-name-specific runtime logic. Cheap drinks apply one -1 penalty; Proper/Reserve drinks use the approved +2/-4 tradeoff.
- Alcohol never grants positive Constitution. The initial positive distribution is STR x4, DEX x4, INT x3, WIS x3, CHA x6, CON x0; the INT/WIS drinks use intentionally mild/contemplative themes.
- Alcohol Ability Score effects are constrained to a maximum of 20 and minimum of 1, last up to 6 hours, and are removed on Short or Long Rest.
- Added safe Food temporary-HP ownership tracking so the module can clear meal-owned Temporary HP at expiration/rest without erasing unrelated Temporary HP from another source.
- Reorganized official Products and Learn Sources by family and culture so Meals, Alcoholic Drinks, and Non-Alcoholic Drinks are ready for tavern/vendor/Supplier stock workflows.
- Expanded the Curated Products administration UI to all 58 Products, including benefit, Recipe yield, live ingredient cost, per-serving price, and three selectable Foundry Core icon candidates.

## v0.2.4 — Curated Learn Source Persistence & Catalog UI Fix

- Fixed the Curated Products catalog regression where the UI reported **15 / 15** Products but hid all Product groups because the Materials search routine looked only for `.cc-material-table-row`. Product groups now render normally with their three icon choices.
- Curated Recipe suppression is now driven by the authoritative Knowledge lifecycle (`knowledgeUnpublished`) instead of a parallel raw `deleteItem` interpretation. Deleting a private Builder Draft can no longer be mistaken for Curated unpublication.
- Republishing a Curated Recipe clears stale suppression state so later GM startup synchronization does not treat the newly published source as intentionally absent.
- Added a one-time v0.2.4 migration that restores the official 15 Curated Recipe Learn Sources in worlds affected by the v0.2.0-v0.2.3 development-candidate persistence bug. Explicit Unpublish is respected normally after the migration.
- Reorganized Curated Learn Sources into a Foundry-safe three-level Compendium hierarchy: `Crafting Core Curated → Culinary → Dwarven / Elven / Common Cuisine`.
- Restore/sync now verifies that every unsuppressed official Recipe is actually persisted in `Crafting Core — Learn Sources`, repairs folder placement when needed, and reports the number of repaired Recipe folders.
- Editing a Curated published source as a Builder Draft and publishing it again preserves its specialized Curated folder instead of moving it back to the generic `Recipe` folder.
- Added a runtime invariant check after **Delete Builder Draft**: if a previously published source unexpectedly disappears, Crafting Core reports the regression instead of silently continuing.
- No Curated Product mechanics were retuned: Temporary HP remains native D&D5e `temphp`, movement remains Item Creator-managed +5 ft until Long Rest, crafting time remains 10 seconds, and prepared price remains 2× ingredient value.

## v0.2.3 — Curated Culinary Rebuild Candidate

- Rebuilt the Curated Culinary feature directly from the live-validated **v0.1.0 stable** baseline instead of continuing the experimental v0.2.0-v0.2.2 implementation line.
- Added `Crafting Core — Products` with 15 official Common Culinary Products and 15 matching Recipe Learn Sources.
- Curated content is installed/synchronized only while **DnD 5e Item Creator 0.7.1+** is active; the rest of Crafting Core remains independent.
- Product consumables follow the Item Creator v0.7.1 contract. Persistent movement bonuses are Item Creator blueprints and expire through its Long Rest runtime.
- Corrected Temporary HP to native D&D5e `temphp`; Hearty/Complete meals grant 5 Temp HP instead of applying ordinary HP damage/healing semantics.
- Product Active Effects are created/replaced as embedded documents, mirroring Item Creator's own safe update strategy. Curated synchronization no longer parent-updates a Product while a legacy invalid Effect is attached.
- The synchronizer explicitly removes legacy v0.2.x Product Effects before updating the parent Item, repairing worlds that serialized `duration.value = null`.
- Curated Learn Recipe Activity IDs use the old stable-ID behavior when already valid and a deterministic 16-character alphanumeric fallback for readable Curated Recipe IDs.
- All 15 recipes craft in 10 seconds. Prepared Product price is 2x the live value of its ingredients.
- Added `Materials (229) / Curated Products (15)` catalog tabs, three Foundry Core Product icon choices, and `Restore Curated Culinary Defaults`.
- Restore recreates missing official content, repairs culture-folder placement, and preserves GM-authored presentation/Recipe changes when a previous official baseline is available.
- Fixed the Materials `Reset to Curated Defaults` post-dialog null-button error by capturing the triggering control before awaiting confirmation.
- No Crafting Project, Harvest, generation, material-drop, learning/unlearning, or publication mechanics from v0.1.0 were redesigned.

## v0.1.0 — Stable Foundation

v0.1.0 consolidates the live-validated Crafting Core foundation without introducing a new crafting mechanic after the v0.0.24 test cycle. The Recipe knowledge lifecycle is now treated as stable: private Builder drafts are separate from authoritative published sources, the **Crafting Core - Learn Sources** Compendium is the source of truth, the Knowledge Base manages those published Items, Characters can learn/unlearn reliably, published updates refresh learned Recipes, and Unpublish removes the Recipe from Characters while preserving already-started Project snapshots.

Release polish includes moving **Publish / Update Published Source** into the Builder footer beside **Save Draft**, preserving the deliberate `Save Draft -> Publish` authoring flow. Game Settings now also presents **More from Hammer-PvP** alongside the existing Support the Creator entry so GMs can discover complementary Hammer-PvP modules without adding another functional dependency.

Documentation is refreshed for the stable release, including the complete PDF manual in `docs/`, a direct README link, and updated public module-page copy. No Project progress math, harvesting RNG, material economy, crafting checks, or generation rules are retuned in this release.

## 0.0.24
- UI/safety polish only; no crafting, Project, Harvest, publication, knowledge identity, or material-economy mechanics were changed.
- Moved **Unlearn** from the full-width bottom action to a small contextual button in the selected Recipe header. Active Projects show the same compact control disabled with an explanatory tooltip.
- Replaced typed `I AGREE` for Character **Unlearn** with a lightweight **I agree** checkbox confirmation.
- Fixed `Recipe Forgotten` result layering by awaiting the Character sheet re-render before opening the result dialog, so the feedback is presented in the foreground.
- Strengthened **Unpublish** as the global destructive action: Knowledge Base now requires typed `I AGREE` before the authoritative Learn Sources entry can be removed.
- Added **Support the Creator** directly to Foundry's Game Settings entry for Crafting Core, immediately above **Configure Crafting Core**, with a **Buy Me a Coffee** button pointing to `https://buymeacoffee.com/hammer.pvp`. The support promotion no longer consumes space inside the Crafting Core settings application.

## 0.0.23
- Fixed learned Recipe deletion on Character Actors. Crafting Core now uses Foundry's explicit nested-object deletion operator for `flags.dnd5e-crafting-core.learnedRecipes.<recipeId>` instead of relying on an object merge with the Recipe key omitted.
- **Unlearn Recipe** now verifies the persisted Actor flags before reporting success. If either current or legacy knowledge still contains the Recipe ID, the operation fails visibly instead of showing a false `Recipe Forgotten` result.
- **Unpublish / direct deletion from Learn Sources** now removes orphaned learned Recipe IDs with the same verified deletion path during knowledge reconciliation. This fixes ghost Recipes that remained on Character sheets after the authoritative Compendium source had been removed.
- GM startup reconciliation now repairs Characters already affected by the v0.0.21/v0.0.22 ghost-knowledge bug by physically removing learned Recipe IDs that no longer have an authoritative source in `Crafting Core — Learn Sources`.
- Active Crafting Projects remain untouched and continue using their frozen Recipe snapshot.
- This is intentionally a narrow persistence fix. Direct Compendium-to-Actor `Outdated` investigation and Unlearn UI redesign are deferred so the confirmed deletion bug can be validated independently.

## 0.0.22
- Added a dedicated **Knowledge Base** workspace to the Crafting Core GM application. Drafts and published Knowledge Sources are now clearly separated without creating a second authoritative database.
- **Crafting Core — Learn Sources remains the canonical published database.** The Knowledge Base reads and manages that Compendium directly; internal publication metadata, the client-readable fingerprint cache, and Actor learned snapshots are explicitly derived state.
- Published sources can be selected in Knowledge Base and opened with **Edit as Draft / Continue Editing**. If the Builder draft was previously deleted, Crafting Core reconstructs it from the published Compendium snapshot while preserving the stable Recipe ID and published source identity.
- Added **Unpublish** to Knowledge Base. It removes the authoritative Compendium Item, reconciles Builder publication metadata, removes learned knowledge from Characters, and preserves already-active Projects through their frozen snapshots.
- Fixed the live v0.0.21 publication regression where a successful Compendium update could be reported as `D&D5e did not create the published Knowledge Source.` Crafting Core no longer treats the return value of `updateDocuments()` as proof of success; it re-reads Learn Sources and verifies the persisted post-condition instead.
- Republishing continues to update the same managed Compendium Item in place. A successful update is verified by stable Recipe ID and the persisted Recipe definition, so a fresh drag-and-drop copy matches the current published fingerprint and remains learnable.
- The publication cache is rebuilt from Learn Sources after every successful publish and during reconciliation. A stale cache never defines the canonical Recipe.
- Actor learned Recipe snapshots remain as materialized read copies because Players may not have permission to read the private Compendium directly. They are refreshed from the persisted Compendium snapshot, not from the Builder draft.
- Draft navigation now shows **Draft only**, **Published · Up to date**, or **Published · Changes pending** based on the actual Compendium state. Editing a published Recipe does not affect Players until **Update Published Source** is used.
- Preserved v0.0.21 stale-view protection, outdated/orphan Knowledge Source validation, Unlearn flow, startup reconciliation, and frozen active Project behavior.
- No material costs, Project progression, rest cadence, Extra Effort, Harvest, gathering, or material-generation mathematics were changed.

## 0.0.21
- Stabilized the **Knowledge Lifecycle** around the private `Crafting Core — Learn Sources` Compendium as the publication authority.
- Republishing a Recipe continues updating the same managed Knowledge Source in place and now records a compact published-revision fingerprint used to validate distributed copies.
- Characters who already know a Recipe are reconciled to the newly published snapshot. Partial Actor/index synchronization no longer reports publication itself as failed; the GM receives an explicit **Published — Sync Pending** result and startup reconciliation retries the remaining work.
- The Character Crafting tab now preserves the Recipe revision currently being inspected. If a newer revision is published, **Craft** / **Start Project** first reloads the Recipe and stops before any roll, material consumption, reservation, or Project progress; the player must review and click again.
- Added **Unlearn Recipe** for Character owners and GMs with typed `I AGREE` confirmation. A Recipe cannot be manually forgotten while its own Crafting Project is active.
- Deleting the authoritative published Knowledge Source from `Learn Sources` now unpublishes that stable Recipe ID, removes it from Characters who knew it, clears stale Builder publication metadata, and makes distributed copies orphaned.
- Outdated distributed copies are blocked before consumption when their stored Recipe snapshot no longer matches the current published revision. Orphaned copies are also blocked before consumption.
- Added GM-startup reconciliation to rebuild the publication index from the private Compendium, repair missed learned-Recipe updates, forget unpublished knowledge, and recover from interrupted synchronization.
- Active Crafting Projects remain isolated from Knowledge lifecycle changes: they continue using their frozen Recipe snapshot even if the Recipe is later updated, forgotten through unpublication, or its Builder draft is deleted.
- No Crafting Project progression, material reservation, rest cadence, Extra Effort, Harvest, gathering, or material-generation mathematics were changed.

## 0.0.20a
- Simplified Extra Effort failure configuration in the Recipe Builder.
- Removed the redundant `No Extra Progress` / `Regress Progress` radio choice.
- A failed Extra Effort now reads naturally: it always grants no extra progress; an optional `Lose Progress on Failure` checkbox enables regression.
- When regression is enabled, `Progress Lost on Failure` configures the amount.
- No mechanics changed: existing `noProgress` / `regress` project data remains fully compatible.

## 0.0.20
- Added **Extra Effort** for Crafting Projects. A Recipe can allow one optional second work attempt after each normal Work Attempt.
- Extra Effort uses its own GM-configured D&D5e check: Ability, Skill, Tool, or Saving Throw, with an independent DC.
- Successful Extra Effort grants configurable extra Work Progress (default +1). Failure defaults to no extra progress and can optionally regress a configured number of Work Periods. Extra Effort never consumes or reserves materials a second time.
- Extra Effort is cycle-safe: it unlocks only after the normal Work Attempt, can be used once for that Work Period, expires when the next compatible rest unlocks normal work, and becomes available again only after that next normal Work Attempt.
- Added Player Visibility controls for Extra Effort, its check, DC, and failure consequence. Published Knowledge Sources and the Character Crafting tab follow the same visibility rules.
- Added centered **Crafting Core result dialogs** with an explicit OK button for Work Period success/failure, Extra Effort success/failure, Final Check outcomes, Project failure, and successful Project completion. Dialog facts respect Player Visibility.
- Successful completion now clearly reports the crafted Item, output quantity, and that it was added to the Character inventory.
- Learning rejection now opens a centered Crafting Core dialog explaining why the Character cannot learn the Recipe; hidden requirements remain hidden. Rejected learning still does not consume the Knowledge Source.
- Added forward-only **Crafting Material auto-stacking**. When a Crafting Core material enters an Actor from the Materials Compendium, Item Piles, or Crafting Core output, stable `materialId` + container context is used to add to an existing stack instead of relying on the new Embedded Item UUID.
- No historical inventory migration/consolidation is performed. Existing duplicate stacks remain valid, and the already-live-tested Ingredient Resolver continues summing them correctly.
- Preserved the v0.0.19f2 generated-loot Item Piles pipeline and the live-validated Short/Long Rest Project progression semantics.

## 0.0.19f2
- Rebuilt the generated Item Pile population fix **from the clean v0.0.19f baseline**; no code from the unsuccessful f1 attempts was reused.
- Updated the generated-loot bridge for the current Item Piles `createItemPile()` return shape, which provides `{ tokenUuid, actorUuid }` rather than the older documented string-only result.
- Generated loot now uses a two-step transaction: create an empty hidden Item Pile, resolve the created Token via `tokenUuid`, then populate its synthetic Actor through the already-proven `game.itempiles.API.addItems()` path.
- Every generated material is passed to `addItems()` as `{ item, quantity }`, with the cloned D&D5e Item held at quantity 1 so Item Piles owns stack quantity.
- Added post-population validation against the generated Preview using stable Crafting Core material IDs and quantities. An incomplete pile is treated as a failure instead of a successful partial result.
- Failed or incomplete generated piles are removed through Item Piles `deleteItemPile()` when available, preventing empty/partial loot tokens from being left on the Scene.
- The same shared fix applies to drag-to-scene and the hidden Scene-center fallback for Creature Harvest, Environment Gathering, and Game Hunt.
- No changes to generation chances, Attempts, Game Hunt yield, dropdown UX, Harvest rarity pools, Essence rules, or Crafting Projects.

## 0.0.19f
- Converted Generate Materials checkbox multi-selects into true anchored **popover/dropdown controls**. Biomes, Resources, Abundance, Creature Types, Harvest Profiles, and Essence Affinities now open over the Application instead of expanding/reflowing the window.
- Applied the same popover interaction to Harvest Profile rarity-pool material selection, establishing the shared rule that selector dropdowns must not distort Application layout.
- Added a draggable **Generated Loot** card to non-empty Generate Materials previews when Item Piles is active. Dragging the card onto the viewed Scene creates the Item Pile at the exact drop coordinates.
- Generated Item Piles now spawn **Hidden** by default so the GM can prepare gathering/hunting results during RP and reveal them later.
- Kept **Create Hidden at Scene Center** only as a secondary fallback; drag-to-scene is the primary Item Piles workflow.
- Preserved all v0.0.19e generation mathematics, mixed-biome/resource behavior, abundance handling, attempts, Game Hunt yield, Harvest pools, and Crafting Project mechanics.
- Test checklist remains a separate validation artifact and is not bundled in the GitHub/Foundry runtime ZIP.

## 0.0.19e
- Reworked **Generate Materials** into a shared multi-selection gathering tool for manual Creature Harvest, Environment Gathering, and Game Hunt.
- Added checkbox multi-select fields using the same compact interaction language as Harvest Profile rarity pools.
- Manual Creature Harvest can mix Creature Types and Harvest Profiles in one generation while preserving Essence affinity selection and Sources/Bodies as the attempt count.
- Environment Gathering now supports up to 3 Biomes, multiple Resource Categories, up to 2 Abundance bands, and explicit Gather Attempts.
- Mixed Environment generation chooses from the selected biome/resource context per discovery; selecting more categories expands variety instead of multiplying loot linearly.
- Game Hunt now supports up to 3 Biomes and up to 2 Abundance bands in one generation; Hunt Attempts remain the number of hunting opportunities.
- Added direct **Create Item Pile** output when Item Piles is active. The generated pile is created on the viewed Scene and uses the highest-quantity generated material as its visual when possible.
- Renamed Materials **Create / Sync Materials** to **Sync Catalog** and added a distinct **Reset to Curated Defaults** action. Sync preserves GM overrides; Reset deliberately restores every built-in curated material and rarity economy while preserving registered custom materials.
- Compacted Creature Scanner pool/candidate/Essence/Pinpoint counters and slightly tightened Harvest Profile editor spacing.
- Test checklists are no longer packaged in the GitHub/Foundry runtime ZIP; the current checklist is delivered separately for manual validation.

## 0.0.19d

Harvest variety and Game Hunt expansion on the stable v0.0.19 line. Crafting Projects, Progress Checks, Knowledge, Item Piles gear handling, and normalization are otherwise unchanged.

- Replaced scanned Harvest Profiles' old one-material-per-slot model with four **multi-material rarity pools**: Common, Uncommon, Rare, and Very Rare / Legendary. The separate fifth **Essence Pool** and GM Pinpoint Overrides remain independent.
- Each rarity pool now uses a checkbox multi-select. A successful pool produces **exactly one** of its selected materials, chosen with equal probability. Adding candidates increases variety without increasing the number of drops from that rarity.
- Added an automatic migration for stored legacy Harvest Profiles. Existing single-material slots are grouped into their matching rarity pools while preserving pool chances and non-default quantity overrides where possible.
- Reworked Creature Scanner normalization to populate several plausible candidates per rarity from D&D5e anatomy, creature type, natural attacks/features, magical signals, rarity, and specialty requirements. Scanner rows now show both active-pool count and total candidate count.
- Improved natural anatomy inference for NPCs whose Beak, Claw, Bite, Talon, Sting, or similar anatomy exists only in native Weapon/Activity data. Flying creatures with explicit avian anatomy can infer feathers/wings without treating incidental spell text as morphology.
- Expanded Monstrosity bridge materials with **Monstrous Flesh, Monstrous Blood, Monster Fang, Monstrous Bone, Monstrous Eye, and Monstrous Gland** so rich anatomy no longer collapses into only Hide/Arcane Organ. `Monstrous Venom Gland` still requires venom/poison evidence, and `Arcane Organ` requires an arcane signal.
- Added **Game Hunt** as a third manual material-generation origin alongside Creature Harvest and Environment Gathering. It is pool-based and never requires an Actor/Token target.
- Added 21 Game Hunt materials across seven species: Rabbit, Hare, Game Bird, Wild Boar, Wild Goat, Deer, and Elk. Every species has **Basic (Common), Rich (Rare), and Premium (Very Rare)** meat.
- Game Hunt Abundance now controls three separate pressures: chance to find game, Small/Medium/Large prey distribution, and Basic/Rich/Premium quality distribution. Prey size is rolled before species so the configured size weights remain stable even when a biome contains different numbers of species.
- Game Hunt materials live in dedicated nested Materials Compendium folders: **Gathering → Game Hunt → Small Game / Medium Game / Large Game**. Standard Environment Gathering excludes these categories.
- Expanded the curated Material Catalog from **202 to 229 built-ins** and bumped the catalog schema to version **8**.
- Every built-in material still has exactly three Foundry Core icon candidates with one curated default. All icon paths are references to native `icons/...` assets; Crafting Core bundles no Foundry artwork.
- Extra Effort remains reserved for v0.0.20.

## 0.0.19c

Cultivated/Domestic and Profession & Trade catalog expansion on the stable v0.0.19 line. Crafting Projects, Creature Harvest, Scanner, Essence, Item Piles, and gear normalization are unchanged.

- Expanded the built-in curated Material Catalog from **165 to 202 materials**.
- Added a dedicated **Profession & Trade — Cultivated & Domestic** group with 17 farm/orchard/apiary staples: Wheat, Corn, Barley, Rice, Oats, Potato, Onion, Garlic, Carrot, Cabbage, Peas, Beans, Apple, Grapes, Milk, Eggs, and Honey. These are vendor/farm materials and are not Environment Gathering results.
- Added **Wild Foraging** to Environment Gathering with Wild Berries, Wild Nuts, and **Wild Honey**. Wild Honey is distinct from cultivated Honey and currently belongs to Forest gathering.
- Refined fungus distribution by biome so the resource remains discoverable without making every biome equivalent: Forest has one dependable fungus, Mountain four, Cave five, Swamp three, Grassland one very-rare fungus, with additional Underdark/Ravine/Desert presence where appropriate.
- Added **Elven Root** to the Roots pool, complementing Elvenleaf Herb and giving Forest/Ravine exploration another distinct botanical resource.
- Expanded **Alchemy** with Alcohol, Distilled Extract, Binding Agent, and Alchemical Catalyst alongside the existing Alchemical Solvent and Refined Pigment.
- Expanded **General Materials** with Thread, Cloth, Twine, and Wax. Fine Cloth remains the higher-tier textile and shared materials can be reused across Leatherworking and other Recipes.
- Added a dedicated **Gemcutting & Crystals** Profession group. Rough Gemstone can now progress conceptually to Cut Gemstone and Perfect Gemstone; Raw Crystal can progress to Refined Crystal and Perfected Crystal.
- Expanded **Metalworking** with Copper Ingot, Gold Ingot, Mithral Ingot, and Adamantine Ingot. Coal remains a gathered mineral fuel; Charcoal remains a separate processed/trade fuel. Steel remains a processed alloy material intended for a simple Iron Ingot + carbon-source refinement Recipe rather than any fictional Steel Ore.
- Preserved GM-authored Recipes as the authority for actual refinement ratios; v0.0.19c adds the material endpoints but does not auto-create refinery Recipes.
- Every one of the **202** built-in materials has exactly three Foundry Core icon candidates and one curated default. All 202 shipped defaults use distinct icon paths, and all referenced paths were validated against the supplied Core Icons archive. No Foundry artwork is bundled.
- Reworked Materials search so typing filters the already-rendered catalog in place. Search no longer rerenders on each keystroke, preserving focus, caret, scroll position, and open groups for normal human typing speed. Search text includes material name, ID, nature, category, tags, and biomes.
- Bumped the built-in Material Catalog schema to version **7**.
- Game Hunt remains reserved for v0.0.19d. Extra Effort remains reserved for v0.0.20.

## 0.0.19b

Environment Catalog and icon-curation refinement on the stable v0.0.19 line. Crafting Projects, Harvest, Scanner, Essence, Item Piles, and gear normalization are not changed.

- Expanded the built-in curated Material Catalog from **132 to 165 materials**.
- Expanded Environment Gathering to **51** curated records across Flora, Roots, Fungi, Wood & Resin, and **Minerals & Geological**.
- Added new wild Flora: `Wild Sage`, `Bitterleaf`, `Silverleaf`, `Thornvine`, and `Moonwort`.
- Added new Fungi: `Cavecap Mushroom`, `Bitter Fungus`, `Glowcap Fungus`, `Embercap Mushroom`, `Ghost Fungus`, and `Mycelial Cluster`.
- Added new Roots: `Common Root`, `Bitter Root`, `Medicinal Root`, `Cave Root`, and `Arcane Root`.
- Added Wood & Resin depth: `Softwood Timber`, `Hardwood Timber`, `Ironwood Timber`, `Sticky Resin`, `Amber Resin`, and `Enchanted Resin` in addition to the existing Aromatic Resin.
- Expanded Minerals & Geological with `Coal`, `Quartz Cluster`, `Rough Gemstone`, `Obsidian`, `Sulfur`, `Gold Ore`, `Mithral Ore`, `Adamantine Ore`, and `Gem-Bearing Geode`.
- Broadened biome metadata so Environment resources can overlap naturally. Forest/Grassland/Coast/Arctic/etc. can expose geological resources where configured instead of treating resource families as biome-exclusive.
- Kept `Steel Ingot` as a processed trade material rather than inventing a Steel Ore. The expanded raw ore catalog is intended to support later refinement Recipes and alloy chains.
- Added the small leather refinement requested before the larger v0.0.19c trade expansion: `Leather Piece` (Common) and `Refined Leather` (Rare), complementing the existing `Leather Straps`.
- Preserved the v0.0.19a three-candidate icon UI for every material; all 165 built-ins have exactly three native Foundry Core `icons/...` candidates and one preselected default.
- Refined live-feedback icon defaults and candidate logic, including Neural Fragment, Primal Beast Essence, Arcane Gear, Arcane Conductor, Runic Core, Giant/Corrupted Marrow, Masterwork Component, Psychic/Radiant/Necrotic Essence, Arcane Crystal, Salt, Seasonings, and Charcoal.
- Added default-selection de-duplication by choosing equivalent second/third candidates when a strong image had already been used elsewhere. The shipped v0.0.19b defaults now use distinct icon paths across all 165 built-ins while still keeping three semantically valid choices per material.
- Added a safe v0.0.19a → v0.0.19b curated-icon migration. Untouched old curated defaults advance to the refined default, but any explicit GM icon override or unrelated direct Compendium image remains authoritative.
- Hardened inline icon selection failure handling: the row keeps/restores its last saved radio state without forcing a full catalog rerender.
- Bumped the built-in Material Catalog schema to version **6**.
- Cultivated/Domestic + broad Profession & Trade expansion remains v0.0.19c. Game Hunt remains v0.0.19d.

## 0.0.19a

Material Catalog visual-curation build on top of the mechanically stable v0.0.19 line. No Crafting Project, Harvest, Scanner, Essence, Item Piles, or normalization logic is changed.

- Added a curated Foundry Core icon shortlist for all **132 existing built-in materials**. Every curated material has exactly **three** candidate `icons/...` paths and one preselected default.
- Crafting Core references Foundry Core artwork by path only; no Core image file is copied or redistributed inside the module.
- Reworked the GM Materials table for visual curation: widened the application, removed the redundant **Nature** column from rows already grouped by source/category, tightened utility columns, and added three clickable icon previews per curated material.
- Icon choices use an exclusive radio-style selection because one material can have only one active presentation icon. Selecting a candidate saves immediately to the material override and updates the managed Compendium Item without rerendering the entire catalog.
- Added a safe visual migration for legacy managed materials that still use the generic brown Crafting Core pouch. On upgrade, those generic icons move to the curated default while any GM-assigned non-default image is preserved.
- Direct Compendium image edits are also respected. If a managed Item already uses a custom non-default image, the table keeps that image as one of the three visible choices rather than silently replacing it.
- Reset Curated Default now returns a built-in material to its v0.0.19a curated icon instead of the legacy generic pouch.
- This build deliberately does **not** add the Environment/Game Hunt/Cultivated catalog expansion yet. Those remain staged for v0.0.19b–v0.0.19d as previously scoped.

## 0.0.19

Crafting Projects & Rest Progress development release. The validated Harvest pipeline remains untouched.

- Added a persistent **Crafting Project** mode alongside legacy seconds-based Timed crafting. A Project tracks required/completed Work Periods and uses either Long-Rest or Short-Rest cadence.
- **Start Project is the first Work Attempt.** Starting during downtime can immediately produce the first point of progress; a one-period Project can therefore complete during its initial work.
- Completed compatible rests do not advance crafting automatically. They unlock exactly one new Work opportunity: Long-Rest Projects require a Long Rest, while Short-Rest Projects accept either a Short or Long Rest. The player can spend that opportunity later through **Work on Project**.
- Limited each Character to one active Project while still allowing every known Recipe to remain browsable for planning. A second Project cannot start until the current one completes or is cancelled.
- Ingredients are **reserved at Project start** and stored with the Project snapshot, so they cannot be reused by another craft. Cancelling returns all still-reserved materials. A Project also freezes its Recipe snapshot so later GM edits do not retroactively change work already underway.
- Added optional **Progress Checks** using native D&D5e Ability, Skill, Tool, or Saving Throw rolls. They can occur Every Work Period or only when crossing the Project midpoint.
- Progress Check failure has three exclusive outcomes: **No Progress**, **Regress Progress** by a GM-configured number of Work Periods, or **Fail Project**. Material loss exists only inside Fail Project and can optionally destroy a configured percentage of the reserved materials; otherwise the materials return.
- Extended the existing **Final Crafting Check** to Project crafting without replacing its v0.0.18 roll flow. A failed Final Check may stay ready for a later attempt, regress the Project by a configured number of Work Periods, or fail the Project with optional material loss. A retry that stays ready requires a new compatible rest and cannot be spammed.
- Relevant-proficiency **Automatic Success** continues to apply to the Final Crafting Check; Progress Checks remain their own Recipe-defined work tests.
- Rebuilt the Character Crafting tab as a two-column profession workspace: persistent Recipe list on the left and a larger selected-Recipe/Project detail panel on the right with thematic information blocks, progress state, reserved materials and contextual controls.
- Restored the live inventory **`N×` craftable count** beside known Recipes. It remains independently hideable through Player Visibility.
- Added Project visibility controls for current progress, cadence/time, Progress Check, Progress DC and Progress-failure consequences. Hidden mechanics remain enforced without exposing their details in Project chat messages.
- Fixed Knowledge Source republication so it is **idempotent**. Updating or renaming a published Recipe preserves the same managed Compendium document when possible, reconciles its contents, removes old Crafting Core learning Activities, and leaves exactly one canonical `Learn Recipe` Activity. Republishing also repairs previously duplicated Activities.
- Kept existing Timed Recipes backward compatible. Existing Player Visibility, Learning Access, native **Learn** button, full Skill/Tool labels, Recipe descriptions, scroll preservation, and v0.0.18a UI fixes remain in place.
- **Extra Effort is not included** in this release and remains reserved for v0.0.20. Harvest, Creature Scanner, Essence, Item Piles corpse loot, and gear normalization were not changed.

## 0.0.18a

Crafting Resolution polish release. No v0.0.19 Crafting Projects behavior is included.

- Added **Player Visibility** controls to the Recipe Builder so the GM decides whether players see output, ingredients, ingredient quantities, relevant proficiencies, attempt policy, Crafting Check, DC, failure consequence, exact failure percentage, seconds-based crafting time, and the optional Recipe description. Hidden mechanics remain enforced internally.
- Added an optional GM-authored **Additional Description** field. Published Knowledge Sources now build their Description automatically from the Recipe snapshot, including visible ingredients and other mechanics rather than requiring the GM to duplicate recipe data manually.
- Added **Learning Access** with **Follow Crafting Eligibility** and **Anyone Can Learn**. Follow Crafting Eligibility blocks a Character before the native activity is used when the Recipe requires proficiencies the Character does not satisfy, so a rejected Manual/Recipe is not consumed or destroyed.
- Scoped the native D&D5e Knowledge Source usage button from **Use Ability** to **Learn** for Crafting Core learning Activities only.
- Resolved Skill/Tool presentation through D&D5e display labels. Internal IDs such as `smith` remain stored for logic but player/GM UI now displays names such as **Smith's Tools**.
- Cleaned the Character Crafting tab: removed the redundant tiny output line under the Recipe name, removed craft-count prefixes from the Recipe selector, and made all detail rows obey Player Visibility.
- Crafting failure chat/notifications now honor hidden DC and material-loss settings, and hidden ingredient names are not exposed by missing-material transaction errors.
- Preserved the Recipe Builder content scroll position across Item drops and other local rerenders so adding Ingredients or Output no longer jumps the workbench to the top.
- Tightened Recipe sidebar row sizing/highlight layout so the active selection follows the actual Recipe row instead of a displaced button box.
- Existing v0.0.18 Recipes remain compatible. Older Recipes without visibility metadata default to their previous visible behavior, while proficiency-gated Recipes without explicit Learning Access default to following crafting eligibility.
- Harvest, Creature Scanner, Essence, Item Piles corpse loot, and normalization remain untouched from the validated v0.0.17 baseline. Rest-based Crafting Projects remain reserved for v0.0.19.

## 0.0.18

Recipe Crafting Resolution development release.

- Added optional per-Recipe **Relevant Proficiencies** using native D&D5e Skills and Tools. Recipes can configure one or two proficiencies and resolve them as **Any** or **All**.
- Added configurable attempt policy: **Anyone** may attempt or the crafter must satisfy the relevant proficiency rule.
- Added configurable proficient behavior: qualifying crafters may **Roll Normally** or receive **Automatic Success**. This supports recipes where an untrained character may risk an attempt while a trained crafter succeeds automatically.
- Added optional native D&D5e **Crafting Checks** selected from Ability Checks, Skills, Tool Checks, or Saving Throws, with a GM-configured DC from 1 to 40.
- Crafting Checks are rolled on the crafting user's client through the D&D5e 5.3.3 roll APIs. The active GM validates the flagged chat roll before committing inventory or result changes.
- Added configurable **material loss on failed Crafting Check**. The GM can disable loss entirely or choose 0–100% with a 5% slider. Loss is applied independently to each required ingredient using round-up quantities; any positive percentage can therefore consume a single rare ingredient.
- A failed Crafting Check never creates the output Item and never starts a crafting job. Only the configured failed-material share is consumed.
- Existing Recipes remain backward compatible: recipes without Crafting Resolution settings require no check and retain the v0.0.17 automatic-success behavior.
- Existing seconds-based Crafting Time remains unchanged in this release. Rest-based Crafting Projects are intentionally reserved for v0.0.19.
- No Harvest, Creature Scanner, Essence, Item Piles corpse-loot, or normalization pipeline behavior was changed.

## 0.0.17

Immersive corpse-loot normalization hotfix + optional Firearm homebrew.

- Kept v0.0.16 as the stable baseline and left its live-validated **Remove All Existing Items** and **Keep All Existing Items** paths unchanged.
- Fixed duplicate physical gear in **Keep Physical Gear / Remove Natural & Features**. Crafting Core no longer re-adds gear that Item Piles already transferred; it removes only disallowed live transferable entries and appends generated Harvest.
- Fixed duplicate equivalent gear in **Normalize from Compendiums** (for example Light Hammer, Hide Armor, Scimitar, Leather Armor, or Mace stacks). Normalize now snapshots the live transferable corpse inventory, removes those current Item Piles IDs while `deleteWhenEmpty` is temporarily disabled, and then inserts exactly one final normalized gear + Harvest payload.
- Normalization still resolves every source Item before corpse conversion and preserves the source stack quantity. Unique/stat-block gear that resolves to a different base item continues to be replaced normally (for example Holy Mace -> Mace).
- Added rollback protection for the two immersive mutation paths: if the post-cleanup add fails, Crafting Core attempts to restore the exact transferable corpse snapshot before invoking the existing Item Piles revert fallback.
- Added optional **Homebrew — Convert Firearms to Random Crossbows**, disabled by default and applied only in Normalize mode. A detected Firearm stack becomes one randomly chosen Hand Crossbow, Light Crossbow, or Heavy Crossbow stack, resolved through the configured normalization compendiums in priority order.
- Firearm detection prefers structured D&D5e weapon data (including the Firearm property) with conservative weapon-only identity fallbacks. If the first randomly selected crossbow is unavailable, the other two are tried before the firearm is discarded as unmatched.
- The Firearm homebrew preserves the original stack quantity and marks converted loot with Crafting Core normalization metadata.

## 0.0.16

Stable-baseline Token Harvest rebuild.

- Rebuilt Token Harvest from the user-validated v0.0.9 baseline instead of carrying forward the experimental v0.0.11-v0.0.15 corpse-pile pipeline.
- Restored the known-good explicit GM Token HUD flow from v0.0.10: scanned Harvest Profile -> shared generation rules -> Item Piles corpse conversion -> addItems().
- Token HUD now uses the compact Font Awesome shopping-bag glyph as the loot action. Harvest remains fully manual and supports multiple selected dead/elegible Tokens.
- Restored Manual Creature Harvest Essence Affinity controls with 45% Arcane / 55% selected specific Essences and the 50% Arcane fallback when no affinity is selected.
- Added four Existing NPC Loot modes: Normalize from Compendiums, Remove All Existing Items, Keep Physical Gear / Remove Natural & Features, and Keep All Existing Items.
- Added up to four ordered Item Compendium normalization sources. The UI presents Source first and Pack second for clearer selection.
- Normalization reads only Items that the active Item Piles D&D5e integration considers transferable, then resolves safe base matches by identifier/base item or exact normalized name + Item type. No fuzzy matching is used.
- Normalization, Remove All, and Keep Physical now use Item Piles' own addItems(..., { removeExistingActorItems: true }) transaction to replace old corpse loot and insert final gear + Crafting Core Harvest atomically. Crafting Core no longer calls removeItems() as a separate cleanup phase.
- Keep All leaves Item Piles' converted corpse inventory untouched and only appends Crafting Core Harvest.
- Corpse conversion temporarily disables deleteWhenEmpty and single-item image/name replacement, preserves the original Token appearance, and restores the Item Piles default deleteWhenEmpty behavior after a successful inventory transaction.
- Failed addItems transactions attempt to revert the Token from Item Piles and never mark the corpse as harvested.
- Added lightweight console timing for the Item Piles transaction to help identify live integration stalls without delaying gameplay.

## 0.0.9

Essence Harvest Layer development release.

- Expanded the built-in curated Material Catalog from 121 to 132 materials with 11 Uncommon Essence materials: Arcane, Acid, Cold, Flame, Force, Lightning, Necrotic, Poison, Psychic, Radiant, and Thunder Essence.
- Promoted the previous Undead-only `Necrotic Essence` record into the universal Essence family while preserving its stable material ID, and added a new `Necrotic Residue` Undead material so four-slot Undead profile completeness is preserved.
- Added a dedicated fifth Harvest Profile slot for Essence. The existing four automatic physical/thematic material slots remain unchanged, and Pinpoint Overrides remain separate extra rolls.
- Extended Actor Analyzer v2 with structured Essence-affinity inference from non-spell Attack/Save/Damage Activities plus native D&D5e damage resistance and immunity data.
- Physical damage types (bludgeoning, piercing, slashing) are excluded from Essence affinity. Prepared spells alone do not define harvest affinity.
- Actors with one or more supported affinities roll the fifth slot as 45% Arcane Essence / 55% specific Essence. When several specific affinities exist, the 55% side is weighted by supporting Actor evidence.
- Actors with no supported non-physical affinity roll the fifth slot as 50% Arcane Essence / 50% no Essence.
- Essence selection is rolled per harvested source at generation time rather than being permanently fixed during scanning, preserving the intended long-term material economy.
- Existing v0.0.8 Harvest Profiles remain valid and keep Essence disabled until they are rescanned or individually reanalyzed; no affinity is invented during migration.
- Added Essence visibility to the Creature Scanner and Harvest Profile Editor, including inferred damage affinities and the active Arcane/specific distribution.
- Bumped the built-in Material Catalog schema to version 4.

## 0.0.8

Actor Analyzer Intelligence & Scanner Settings development release.

- Rebuilt the Actor Analyzer around evidence strength rather than one flat text corpus. Identity/type data, structural features, attack/body signals, equipment, and incidental spell text now have distinct roles.
- Weak spell/item language such as `spirit`, `spectral`, `phantom`, or `incorporeal` no longer classifies a creature's morphology by itself.
- Strong incorporeal classification now requires explicit identity (Ghost/Specter/Wraith/Banshee/Phantom/etc.) or a structural feature such as `Incorporeal Movement`.
- Corporeal Undead fallback was strengthened so Lich, Mummy Lord, Death Knight, Undead Knight, Zombie, Ghoul, Vampire, Wight, Revenant, and similar sources can resolve physical remains instead of being reduced to spirit-only loot by incidental spell names.
- Skeleton/Demilich-style identities remain bone-focused; true incorporeal Undead continue to exclude physical anatomy.
- Generalized the same evidence hierarchy to all creature families. Constructs no longer invent metal/mechanical anatomy when their material is unknown; stone, crystal, flesh, and metal/mechanical forms require supporting evidence. Elemental and amorphous structural signals were tightened similarly.
- Added a deterministic second-pass family fallback for empty automatic slots: after preferred rarity/anatomy selection, an empty slot may use another unused coherent material from the same creature family at the same-or-lower tier. This improves four-slot completion without inventing anatomy or promoting ordinary sources into higher rarities.
- Added generic Undead fallback materials `Funerary Dust` (Common) and `Necrotic Essence` (Uncommon). This raises the built-in curated catalog from 119 to 121 materials and gives incorporeal Undead at least one additional coherent loot path without fake flesh/bone tags.
- Bumped the built-in Material Catalog schema to version 3 for the internal test line. No general migration layer is included yet.
- Added a dedicated GM-only `Game Settings → Crafting Core` submenu for Creature Scanner source configuration.
- Scanner sources are selected at the package/source level: selecting a module/system automatically includes only its compatible Actor Compendiums. World Actor Compendiums remain individually selectable.
- Added ordered source priority. The saved order is retained in Scanner metadata for future equivalent-creature resolution without introducing premature complex deduplication.
- Removed Compendium selection from the Creature Scanner itself. The Scanner now shows a compact configured-source summary and devotes the main window to profiles/results.
- Fixed Scanner search focus loss: typing no longer rerenders on every keystroke. Search applies on Enter, the magnifying-glass button, or blur; Clear is explicit.
- Expanded the Recipe Builder's dedicated Recipes column again (380px default) and increased the default GM window width so saved Recipes have substantially more readable space.
- Item Piles, Token HUD, corpse conversion, automatic death handling, Region/Vendor generation, and Knowledge Codex remain outside this release.

## 0.0.7

Creature Scanner & Actor Analyzer development release.

- Added a GM-only `Creature Scanner` for selecting and scanning D&D5e Actor Compendiums without modifying source Actors or source packs.
- Scanner uses Compendium indexes to pre-filter NPC candidates before loading full Actor documents in small batches for detailed analysis.
- Added deterministic Actor anatomy inference from native D&D5e creature type, subtype/name, movement, embedded Item names, Activities, and attack/damage signals.
- Added generic fantasy anatomy tags including flesh, blood, bone, hide, claw, fang, beak, feather, scale, horn, venom, wing, shell, eye, tentacle, incorporeal, amorphous, plant, mechanical, metal, mineral, and crystal.
- Added conservative Undead handling so skeletal, fleshy, and incorporeal sources do not receive incompatible anatomy requirements.
- Added conservative Construct handling for flesh, stone/mineral, crystal, metal/mechanical, and generic constructs.
- Added persistent per-Actor Harvest Profiles stored as Crafting Core world metadata keyed to the source Actor UUID.
- Added deterministic four-slot automatic profiles: Common; Common/Uncommon; Rare; and a high tier that resolves to Very Rare by default or Legendary for sources signaled by CR 17+, Legendary Actions/Resistance, or Lair data.
- Automatic material selection only uses curated materials whose anatomy requirements are satisfied by the analyzed Actor. Empty slots are allowed when no compatible material exists.
- Added Harvest Profile Editor with GM control over each automatic material, per-profile chance, quantity formula, and editable anatomy tags.
- Added `Pinpoint Overrides` for boss/quest materials. Overrides are extra rolls, default to 100%, do not consume one of the four automatic slots, and survive Actor reanalysis.
- Added profile search/filter, individual reanalysis, and profile deletion. Reanalysis rebuilds automatic analysis/slots from the current source Actor while preserving Pinpoint Overrides.
- Added a shared `generateHarvestProfile()` rules path to `MaterialGenerationService` so the next Token HUD / Item Piles patch can use these stored profiles without creating a second loot engine.
- Expanded the Recipe Builder sidebar to a wider dedicated Recipes area and compacted GM tool launchers into a 2x2 block so saved Recipes receive substantially more usable space.
- Item Piles, Token HUD, corpse conversion, automatic death handling, Region/Vendor generation, and Knowledge Codex remain outside this release.
- No general-purpose migration work is included during the current internal test phase.

## 0.0.6

Rarity & Harvest Profile Foundation development release.

- Expanded Crafting Core material rarity to the complete D&D5e ladder used by the project: Common, Uncommon, Rare, Very Rare, and Legendary.
- Added `Uncommon` and `Very Rare` to the Material Catalog editor, rarity filter, economy defaults, Compendium Item rarity metadata, and generator preview.
- Added a purple Very Rare presentation tier and distinct Common/Uncommon/Rare/Legendary rarity colors.
- Revised all 119 built-in curated materials without changing the catalog size, distributing Creature Harvest, Gathering, and Profession / Trade records across the five rarity tiers.
- Updated default material economy/drop chances to Common 65%, Uncommon 35%, Rare 15%, Very Rare 5%, Legendary 1%; default GP values are 5 / 25 / 100 / 500 / 1,000 respectively and remain GM-editable.
- Preserved the established maximum of four automatic Creature Harvest candidate materials per source.
- Replaced the old `2 Common + 1 Rare + 1 Legendary` layout with four slot pools: `Common`, `Common or Uncommon`, `Rare`, and `Very Rare or Legendary`.
- Slot selection remains unique per source and each selected material still performs its own configured chance and quantity roll.
- Kept manual Undead anatomy profiles and Environment Gathering behavior intact.
- Bumped the built-in Material Catalog schema to version 2 so stale curated Compendium records synchronize before being used as generated loot sources.
- No general-purpose release migration layer is included during this internal development phase.

## 0.0.5

Generator UX Refinement development release.

- Changed manual material generation to a preview-first workflow: `Generate Materials` now rolls/populates the result in memory and writes nothing to the Item Directory.
- Added explicit `Create Loot Folder`, which materializes the exact current preview without rerolling.
- `Generate Again` replaces the preview and remains non-destructive until the GM accepts a result.
- Added a direct `Generate` launcher beside the main `Crafting Core` Item Directory launcher so the GM can reach the session-facing tool in one click.
- Exposed `openGenerator()` on the module API for integrations/console use.
- Compactified the Generate Materials window for notebook-sized displays: reduced header/config spacing, reduced default window size, and reserved the available height for results.
- Made the generated-items list independently scrollable while keeping result actions visible.
- Refined the Recipe Builder draft sidebar to consume the remaining sidebar height and show scrolling only when saved drafts actually overflow.
- Kept all v0.0.4 generation rules unchanged: Creature Harvest profiles, 2 Common + 1 Rare + 1 Legendary candidate slots, chance/quantity behavior, Environment Biome/Resource/Abundance logic, and Material Catalog metadata remain the same.

## 0.0.4

Material Generation Foundation development release.

- Added one GM-only `Generate Materials` tool with dynamic Source / Origin modes.
- Added manual `Creature Harvest` generation by Creature Type, optional coarse Profile, and number of independent Sources / Bodies.
- Creature Harvest selects up to 2 Common, 1 Rare and 1 Legendary material slots per source, then applies each material's configured drop chance and quantity formula.
- Added initial Undead manual profiles: General, Fleshy, Skeletal and Incorporeal.
- Added `Environment Gathering` generation by Biome, Resource category and Abundance.
- Biome and Resource choices are derived from Material Catalog metadata, not hard-coded encounter tables.
- Added Scarce / Normal / Rich / Abundant yield controls without changing material rarity.
- Materials do not need to be used by an existing Recipe to participate in generation.
- Added silent chance/quantity rolls and aggregation of duplicate material results.
- Added `Crafting Core — Generated Loot` world Item folder output with one timestamped subfolder per successful manual generation.
- Generated Items are cloned from the private Materials Compendium and preserve native D&D5e Trade Good data and Crafting Core metadata.
- Empty rolls create no empty folder.
- Added one-time Compendium library presentation migration: root `Crafting Core` folder defaults to `#8de901`, and Crafting Core-created folder structures default to Manual sorting while preserving later GM changes.
- Exposed the reusable material-generation service through the module API for future Token HUD / Item Piles output integration.

## 0.0.3

- Hotfix: GM launcher no longer depends on `game.craftingCore` being initialized; API exposure now happens before optional init steps and init failures are isolated for diagnostics.

Library & Publication Foundation development release.

- Added private GM-only `Crafting Core — Learn Sources` world Compendium.
- Added top-level `Crafting Core` Compendium Directory folder.
- Reinforced managed Compendium ownership so PLAYER, TRUSTED and ASSISTANT roles have no access.
- Changed Recipe Builder lifecycle to Draft → Publish to Compendium → optional draft deletion.
- Published Recipe/Formula/Blueprint/Manual Items now contain complete frozen Recipe snapshots.
- Learned Recipes are persisted as complete Character Actor knowledge, independent from Builder drafts and physical Knowledge Sources.
- Republishing a retained draft refreshes the learned snapshot for Characters who already know that recipe.
- Added migration of legacy v0.0.1/v0.0.2 Actor knowledge and existing Knowledge Items where the old Recipe is still available.
- Knowledge Source rarity now always inherits the crafted output Item rarity.
- Knowledge Source GP price now follows D&D5e 5.3.3 magic crafting costs: 50 / 200 / 2,000 / 20,000 / 100,000 gp through Legendary.
- Organized the Materials Compendium into Creature Harvest, Gathering, and Profession / Trade folder trees.
- Explicitly labeled the 119 default records as the Crafting Core Built-in Curated Catalog rather than imported book content.
- Added Material Catalog search and filters for family, nature, and rarity.
- Added individual material editor for icon, family, nature, category, rarity, chance, quantity, value, tags, anatomy requirements, and biomes.
- Added persistent built-in material overrides and reset-to-curated-default support.
- Preserved custom registered materials and their folder organization.

## 0.0.2

Material Foundation development release.

- Added `Crafting Core — Materials` world Compendium creation and synchronization.
- Added built-in Creature Harvest, Gathering, and Profession / Trade material catalog.
- Added native D&D5e Loot → Trade Good material creation.
- Added stable material IDs and future Harvest/Gathering metadata flags.
- Added configurable Common / Rare / Legendary default GP value and drop chance.
- Added custom Item registration into the Materials Compendium.
- Added agreed default Core Data icons for Recipe, Formula, Manual, and Blueprint knowledge Items.
- Changed icon File Picker starting location to Core Data `icons/`.
- Added craft-count prefixes to the Character Sheet recipe dropdown.
- Added frozen result snapshots to recipes so complete Item definitions are reproduced reliably.
- Fixed Recipe Builder sidebar selection/scroll alignment.

## 0.0.1

Initial development release.

- Added GM Recipe Builder.
- Added Item drag-and-drop for 1..N consumed requirements and one crafted result.
- Added per-recipe real-time crafting duration.
- Added Recipe/Blueprint/Formula knowledge Item generation.
- Added `Learn Recipe` Utility Activity integration with D&D5e 5.3.3.
- Added Actor-bound known recipe persistence.
- Added integrated Crafting tab to the official D&D5e Character Sheet.
- Added GM-authoritative crafting requests, material validation, material consumption, persistent crafting jobs, and result delivery.
- Adopted the established Character Builder / Item Creator visual family.
