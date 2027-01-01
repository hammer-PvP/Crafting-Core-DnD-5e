# Crafting Core (DnD 5e)

**Collect materials. Learn recipes. Craft equipment and consumables. Build projects over time.**

Crafting Core adds a flexible crafting system to D&D 5e in Foundry VTT. Game Masters decide which materials, products, and recipes exist in their world. Players learn recipes and craft directly from their character sheets. Crafting Core also provides tools for gathering resources, harvesting creatures, and managing crafting time during a campaign.

You can start with your own content or install the optional content packs included with the module. **No material or recipe catalog is forced into a new world.**

## What Can Crafting Core Do?

- **Materials and Products:** create or register D&D 5e items for use as ingredients and crafted results.
- **Recipe Builder:** define ingredients, output items, requirements, crafting time, and optional checks.
- **Recipe Knowledge:** publish recipes as learnable items and let characters learn them in-game.
- **Player Crafting:** make quick items or advance persistent projects on the character sheet.
- **Crafting Hours and Downtime:** follow rest-based progress during an adventure or let the GM release a bank of crafting hours.
- **Gathering and Harvesting:** generate resources from environments and creatures, with optional Item Piles support.

## Getting Started — GM

1. **Open the Item Directory** and click **Crafting Core**.
2. Open **World Setup** to choose your sources and this World's materials, and to install ready-made packs. **Open Catalog**, in the Materials step, lets you create or register your own Materials and Products.
3. Return to **Crafting Core**, choose **New Recipe Draft**, and create a recipe using the materials and output item you want.
4. Click **Save Draft** while editing. When the recipe is ready for players, use **Publish to Private Compendium**.
5. Find the published item in **Crafting Core — Learn Sources** and give it to a character. The character uses its **Learn Recipe** activity.
6. Open that character's **Crafting** tab to see the learned recipe and start crafting.

**Tip:** Try one simple recipe first. Add more ingredients, progress checks, and other requirements only when your campaign needs them.

## Materials, Products, and Content Packs

The **Crafting Core Catalog** opens from **World Setup → Materials & Products** and has two areas. Packs are installed in that same step:

| Area | What it is for |
| --- | --- |
| **Materials** | Materials available in the current world. Create new ones or register existing items. |
| **Products** | Items that recipes can produce. Register your own items or use items from installed content. |
| **Content Packs** (in World Setup) | Optional collections the GM can deliberately install or restore. |

Available built-in packs include:

- **Curated Items:** a ready-made, generic material catalog.
- **Hammer — Culinary:** food and drink products with learnable recipes.
- **Hammer — Alchemy & Inscription:** consumables, inks, inscriptions, and their recipes.
- **SRD Equipment Crafting:** equipment products and recipes based on available D&D 5e SRD items, including enhanced equipment variants.
- **PHANTYR:** materials and recipes from the PHANTYR book. It needs the PHANTYR — Mecânicas module, version 1.4.0 or newer.

A World uses Curated Items or PHANTYR, never both. Choose in **World Setup → Materials & Products**. Culinary, Alchemy & Inscription and Equipment also install **Curated Items** when it is missing.

Packs are **optional**. Installing or restoring a pack affects its managed content; it does not replace unrelated items created by the GM. You can also use ordinary D&D 5e items as ingredients without registering every item as a Crafting Core material.

## Culinary Nutrition, Hydration, and Meal Effects — GM

The optional **Hammer — Culinary** pack includes 58 curated Meals and Drinks. On **D&D5e 6.1.0 or later**, these items use the system's native **Nutritious** and **Hydrating** food properties. Their descriptions also explain the benefit naturally and link to the system rules for `&Reference[Malnutrition]` and `&Reference[dehydration]`.

- **Meals:** all provide nourishment. Broths, stews, and complete feasts served with drinks also provide hydration.
- **Non-alcoholic drinks:** all provide hydration; substantial barley, malt, fruit-and-root drinks and certain nectars additionally provide nourishment.
- **Fermented alcoholic drinks:** beer, ale, stout, wine, and mead can provide nourishment, **never hydration**.
- **Distilled spirits:** vodka, whiskey, bourbon, cachaça, and other distilled spirits provide **neither** property.

These are native system properties, **not** a parallel hunger/thirst tracker. Item Creator's existing Curated Food effects use one replacement family (the newest meal replaces the previous meal buff); Curated Alcohol effects have their own replacement family. One Food and one Alcohol benefit may coexist, but eating multiple meals must not stack repeated speed or HP bonuses.

### Update existing Culinary Items safely

After installing the new module version in a World that **already has Hammer — Culinary**:

1. Back up the World and open **World Setup → Materials & Products** as GM.
2. On **Hammer — Culinary**, click **Update Nutrition & Hydration** (not **Restore Defaults**).
3. Confirm the update. It will refresh only existing managed Culinary Products and recognized copies already on Character/NPC inventories, World Items, and unlinked Tokens.
4. Inspect one Meal, one fermented Drink, one distilled Drink, and a complete Feast in the D&D5e Item sheet's **Details → Consumable Properties**.
5. Test consumption and verify the appropriate property/rule links and that a later meal replaces—not adds to—the earlier Food bonus.

The update does **not** recreate intentionally removed Products or change Knowledge, Recipe definitions, Activities, buffs, prices, or your own descriptions. It only replaces a small, tagged dietary paragraph that Crafting Core manages; GM-written text stays in place. Re-running the update is safe and does not create duplicate paragraphs. **Restore Defaults** remains a separate, more invasive action for rebuilding the complete curated content pack. Nothing is rewritten automatically when the World starts.

## Creating a Recipe — GM

Open **Crafting Core → New Recipe Draft** and fill in the sections you need:

1. **Recipe:** name, image, description, and crafting mode.
2. **Who Can Craft:** choose eligible skill or tool proficiencies, access requirements, and any final crafting check.
3. **Ingredients and Result:** choose the items consumed and the item produced. Ingredient groups can be fixed, offer a choice, or allow a mix of equivalent materials.
4. **Crafting Time:** choose a timed craft or a persistent project measured in crafting hours.
5. **Optional Project Rules:** set the rest cadence, progress checks, Extra Effort and failure consequences. For specific milestones, choose whether each stage requires a check, suitable workstation access, or both.
6. **Save Draft**, review it, and **Publish to Private Compendium** when ready.

A saved draft is **not yet available to players**. Editing a published recipe also does not change the live version until you publish its update.

### Project Checks and Workstations

Project recipes may have **no progress checks**, require a check **every crafting hour**, or use **specific milestones**:

- Add a milestone at an **exact crafting hour**, such as **at 5 hours of progress** in a 10-hour project. The checkpoint must be resolved before advancing beyond hour 5; it is not a repeating five-hour interval.
- Choose that milestone's ability, skill, tool, or saving throw and its **Difficulty Class (DC)**.
- Add more milestones with **Add Checkpoint** when needed. Hourly checks are independent of the stage-based option; a station-only stage does not require enabling hourly checks.
- At each milestone, independently enable **Require a Check** and/or **Require Suitable Workstation**. A milestone can require workstation access without any roll, and other milestones in the same recipe do not inherit that requirement. There is **no project-wide workstation setting for new recipes** and no fixed list of station types.
- If a step requires a workstation, the character uses any prior GM authorization. Otherwise a request appears in **Downtime Manager → Workstation Access**; the player can retry after access is granted. A blocked request does not consume time or materials.

A required milestone must be resolved before the project continues past it, including when Extra Effort would otherwise grant additional progress. Extra progress beyond a milestone is held until the check passes. A failed checkpoint follows the configured project failure consequence; retrying a stalled checkpoint requires another work opportunity. Progress-check failure outcomes, Extra Effort, and the optional Final Crafting Check remain separate settings.

**Example:** A 10-hour weapon project may have a Smith's Tools check after 5 hours and a final check at completion. A more elaborate recipe can add further milestones, each with its own check and DC.

## Player Guide — Learning and Crafting

1. Receive a published **Recipe**, **Formula**, **Blueprint**, or **Manual** item from the GM, a merchant, loot, or a compendium.
2. Use **Learn Recipe** on that item.
3. Open the **Crafting** tab on your character sheet and choose the learned recipe.
4. Check the required materials and select among any allowed ingredient alternatives.
5. Start crafting. For a project, the sheet shows progress in **hours**, available actions, and any checks or requirements.
6. Continue until all required work and checks are complete. The crafted item is then added according to the recipe's normal completion process.

**Timed Crafting** uses a short countdown configured in **seconds** (for example, 10 seconds). **Crafting Projects** use **hours**, persist between sessions, remember reserved ingredients, and track their own progress and checks.

## Crafting Hours, Rests, and Downtime

Projects use **crafting hours** as their progress unit. A 4-hour project needs four hours of normal progress, unless its rules grant bonus progress.

**During normal adventures:** each recipe uses its configured rest cadence. A qualifying **Long Rest** or **Short Rest** unlocks the next work opportunity; resting alone does not complete work automatically. **Extra Effort**, when enabled, can add progress after its check.

**During Downtime:** the GM may grant hours to characters and activate **Downtime Mode**. While it is active, characters can spend their credited hours on projects without waiting for rests. Enter **Hours** to work (default 1), or click **MAX** to fill the greatest safe amount before the next checkpoint, the end of the project, or the available balance. A project without progress checks may be finished in a single operation if sufficient credit exists; hourly checks are still rolled separately. **Extra Effort is not available in Downtime**, but it remains available during rest-based crafting when a recipe enables it. Existing recipe checks, workstation requirements and final checks still apply.

### Downtime Manager — GM

Open **Downtime** from the Item Directory.

1. Optionally choose which characters are shown using Actor-folder and Group/Party filters.
2. Check the characters who should receive time, or use **Select All**.
3. Enter a number of hours and click **Grant Hours**. **Each selected character receives that full amount**: selecting three characters and granting 30 hours gives **30 hours to each**, not 10.
4. Click **Activate Downtime** when the campaign reaches a period when those hours may be used.
5. Click **End Downtime** to return to normal rest-based crafting. Unused hours remain stored but unavailable until Downtime is active again.
6. Use **Revoke / Zero Balance**, with confirmation, if you want to cancel unused credits. Already completed crafting and spent hours are not reversed.

The Manager does not need to advance the global game clock to represent a narrative downtime period.

### Workstation Access — GM

Open **Downtime Manager → Workstation Access**. Select eligible characters using the same compact list and folder/group filters, then use **Grant Selected** or **Revoke Selected**. Access is a simple **yes/no permission** for each character; you do not need to create a workstation or choose a type. A character with prior access can complete workstation-required steps immediately, without a request. Other characters may request access while crafting. Their requests stay in this Manager for the GM to **Grant** or **Deny**, including when multiple players are crafting at once. Requests do not open approval dialogs and do not spend crafting hours or materials. Workstation access works in either campaign mode and is not tied to Downtime credits.

## Gathering and Harvesting — GM

Use **Generate** from the Item Directory to open **Generate Materials**. Choose the kind of generation:

- **Environment Gathering:** choose biomes, resource categories, abundance, and attempts.
- **Creature Harvest:** select creature types or existing Harvest Profiles.
- **Game Hunt:** generate resources associated with hunting in selected environments.

Generate a **preview**, review the materials and quantities, then choose where the accepted result goes. You can create World items, or use an Item Pile when the optional **Item Piles** module is available.

For creature-specific harvesting, open **World Setup** and follow its three steps: choose the sources, choose the World's materials, then run **Creature Scan**. Review or edit the result in **Harvest Profiles**, opened from that same step. The scan does not rewrite source creatures.

## Maintenance and Useful Settings — GM

Open **Game Settings → Crafting Core → Configure Crafting Core** to open **World Setup**. It has three steps in order, and each one unlocks the next:

1. **Sources:** choose the Actor compendiums analyzed for harvesting, the Item compendiums used for NPC loot, and how gear an NPC already carries is handled.
2. **Materials & Products:** choose Curated Items or PHANTYR for this World, and install finished Products and their recipes.
3. **Creature Scan:** link the creatures in your sources to their materials. You can restore the previous profiles after a new scan.

**Maintenance**, in the same window, has the administrative tools:

- **Resync Sources, Inventories & Culinary:** manually refresh managed material-source information, recognized canonical images, and the native dietary properties/text of recognized Culinary items in existing inventories. It is not an automatic scan on every login.
- **Organize Equipment Folders:** reorganize managed equipment into the appropriate compendium folders.
- **Recipe Import / Export:** move recipe definitions between worlds, reviewing missing ingredients and conflicts before importing.

In the **Catalog**, use **Validate Catalog** to review content or product-source problems. **Restore** is for deliberately restoring a managed content pack; it is not a routine step every time you open a world.

## Optional Integrations

- **Item Piles:** enables supported physical loot piles and token-harvest destinations.
- **DnD 5e Item Creator:** used by the optional curated food and drink content when its persistent item features are needed.

The core crafting and recipe system can be used without installing every optional integration.

## Help and Documentation

- [Complete Crafting Core Manual](docs/Crafting-Core-Complete-Manual.pdf)
- [Release History and Changes](CHANGELOG.md)
- [Report a Bug or Request a Feature](https://github.com/hammer-PvP/Crafting-Core-DnD-5e/issues)
- [Crafting Core on GitHub](https://github.com/hammer-PvP/Crafting-Core-DnD-5e)

Crafting Core is part of the [Hammer-PvP](https://github.com/hammer-PvP) collection of Foundry VTT projects. If you would like to support its development, visit [Buy Me a Coffee](https://buymeacoffee.com/hammer.pvp).

**License:** see [LICENSE](LICENSE).
