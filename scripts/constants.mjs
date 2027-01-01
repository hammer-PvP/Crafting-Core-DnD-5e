export const MODULE_ID = "dnd5e-crafting-core";
export const MODULE_TITLE = "Crafting Core (DnD 5e)";
export const MODULE_VERSION = "0.8.0";

export const SETTINGS = Object.freeze({
  RECIPES: "recipes",
  RECIPES_BACKUP: "recipesBackup",
  WORLD_RECORD: "worldRecord",
  TIDY_TAB_OFFERED: "tidyTabOffered",
  KNOWLEDGE_INDEX: "knowledgeIndex",
  MATERIAL_ECONOMY: "materialEconomy",
  MATERIAL_OVERRIDES: "materialOverrides",
  MATERIAL_CATALOG_SOURCE: "materialCatalogSource",
  HARVEST_PROFILES: "harvestProfiles",
  SCANNER_SOURCES: "scannerSources",
  HARVEST_PROFILES_BACKUP: "harvestProfilesBackup",
  CREATURE_SCAN_STATE: "creatureScanState",
  GEAR_NORMALIZATION: "gearNormalization",
  CURATED_CONTENT_STATE: "curatedContentState",
  CURATED_ALCHEMY_STATE: "curatedAlchemyState",
  CURATED_EQUIPMENT_STATE: "curatedEquipmentState",
  PRODUCT_SOURCE_STATE: "productSourceState",
  MAINTENANCE_STATE: "maintenanceState",
  CONTENT_ARCHITECTURE_STATE: "contentArchitectureState",
  CANONICAL_ASSET_MIGRATION: "canonicalAssetMigration",
  DOWNTIME_ACTIVE: "downtimeActive",
  DOWNTIME_FILTERS: "downtimeFilters",
  WORKSTATION_REQUESTS: "workstationRequests",
  WORKSTATION_ACCESS: "workstationAccessByActor"
});

export const FLAGS = Object.freeze({
  // Legacy v0.0.1/v0.0.2 knowledge flag. Kept for migration/backward compatibility.
  KNOWN_RECIPES: "knownRecipes",
  // v0.0.3+ self-contained Actor knowledge store: { [recipeId]: { recipe, learnedAt, ... } }.
  LEARNED_RECIPES: "learnedRecipes",
  CRAFTING_JOB: "craftingJob",
  DOWNTIME: "downtime",
  CRAFTING_ROLL: "craftingRoll",
  SOURCE_UUID: "sourceUuid",
  KNOWLEDGE_RECIPE_ID: "knowledgeRecipeId",
  KNOWLEDGE_ACTIVITY: "knowledgeActivity",
  KNOWLEDGE_RECIPE_SNAPSHOT: "knowledgeRecipeSnapshot",
  KNOWLEDGE_SOURCE_TYPE: "knowledgeSourceType",
  KNOWLEDGE_PUBLISHED: "knowledgePublished",
  KNOWLEDGE_PUBLISHED_AT: "knowledgePublishedAt",
  MATERIAL: "material",
  MATERIAL_ID: "materialId",
  MATERIAL_FAMILY: "materialFamily",
  MATERIAL_NATURE: "materialNature",
  MATERIAL_CATEGORY: "materialCategory",
  MATERIAL_RARITY: "materialRarity",
  MATERIAL_CHANCE: "materialChance",
  MATERIAL_QUANTITY: "materialQuantity",
  MATERIAL_TAGS: "materialTags",
  MATERIAL_REQUIRES: "materialRequires",
  MATERIAL_BIOMES: "materialBiomes",
  MATERIAL_SOURCE_TYPES: "materialSourceTypes",
  MATERIAL_SOURCE_RULES: "materialSourceRules",
  MATERIAL_PROCESSED_FROM: "materialProcessedFrom",
  MATERIAL_VENDOR_AVAILABILITY: "materialVendorAvailability",
  MATERIAL_CREATURE_SOURCES: "materialCreatureSources",
  MATERIAL_MANAGED: "materialManaged",
  MATERIAL_CATALOG_VERSION: "materialCatalogVersion",
  CURATED: "curated",
  CURATED_ID: "curatedId",
  CURATED_KIND: "curatedKind",
  CURATED_VERSION: "curatedVersion",
  CURATED_BASELINE: "curatedBaseline",
  PRODUCT: "product",
  PRODUCT_ID: "productId",
  PRODUCT_CATEGORY: "productCategory",
  PRODUCT_SUBCATEGORY: "productSubcategory",
  PRODUCT_CULTURE: "productCulture",
  PRODUCT_RARITY: "productRarity",
  PRODUCT_MEAL_TYPE: "productMealType",
  PRODUCT_TIER: "productTier",
  PRODUCT_DRINK_TYPE: "productDrinkType",
  PRODUCT_EFFECT_FAMILY: "productEffectFamily",
  PRODUCT_YIELD: "productYield",
  PRODUCT_MANAGED: "productManaged",
  PRODUCT_CANONICAL_SOURCE: "productCanonicalSource",
  PRODUCT_MIRROR: "productMirror",
  PRODUCT_SOURCE_UUID: "productSourceUuid",
  PRODUCT_SOURCE_NAME: "productSourceName",
  PRODUCT_SOURCE_FINGERPRINT: "productSourceFingerprint",
  PRODUCT_IDENTITY_FINGERPRINT: "productIdentityFingerprint",
  PRODUCT_SYNC_STATUS: "productSyncStatus",
  PRODUCT_SYNCED_AT: "productSyncedAt",
  CURATED_FOOD_STATE: "curatedFoodState",
  ARTISAN_SIGNATURE: "artisanSignature",
  ARTISAN_SIGNATURE_POSITION: "artisanSignaturePosition",
  ARTISAN_BASE_NAME: "artisanBaseName",
  CONTENT_PACK_ID: "contentPackId",
  CONTENT_ORIGIN: "contentOrigin",
  PACK_CUSTOMIZED: "packCustomized",
  PRODUCT_COPY_FINGERPRINT: "productCopyFingerprint"
});

export const DEFAULT_MATERIAL_ICON = "icons/containers/bags/coinpouch-simple-leather-silver-brown.webp";
export const FALLBACK_ITEM_ICON = "icons/svg/item-bag.svg";
export const FILE_PICKER_ROOT = "icons/";

export const KNOWLEDGE_ICONS = Object.freeze({
  Recipe: "icons/sundries/documents/document-gold.webp",
  Formula: "icons/sundries/scrolls/scroll-bound-leather-tan.webp",
  Manual: "icons/sundries/books/book-tooled-silver-blue.webp",
  Blueprint: "icons/commodities/tech/blueprint.webp"
});

export const DEFAULT_KNOWLEDGE_ICON = KNOWLEDGE_ICONS.Recipe;

// D&D5e 2024 magic-item crafting gold costs. Crafting Core uses the
// output Item's rarity to price its permanent Knowledge Source.
export const KNOWLEDGE_PRICE_BY_RARITY = Object.freeze({
  "": 0,
  common: 50,
  uncommon: 200,
  rare: 2000,
  veryRare: 20000,
  legendary: 100000,
  artifact: 100000
});

export const SOCKET_CHANNEL = `module.${MODULE_ID}`;
