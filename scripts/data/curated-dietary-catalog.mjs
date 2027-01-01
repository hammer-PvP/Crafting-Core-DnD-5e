/**
 * Dietary classifications for the optional Hammer — Culinary pack.
 * These describe the native D&D5e 6.1+ food properties, not a custom survival system.
 * Deliberately explicit: ingredients and product names alone must not auto-grant a
 * meal's worth of nourishment, and alcohol must never count as hydrating.
 */
const D = Object.freeze({ N: "nutritious", H: "hydrating" });

const MEALS_WITH_FLUIDS = new Set([
  "forge-stew", "stillleaf-broth", "roadside-stew",
  "hot-stone-feast", "table-of-the-star-roads", "adventurers-breakfast"
]);

const SUBSTANTIAL_NONALCOHOLIC = new Set([
  "barley-water", "harvesters-tonic", "miners-barley-water", "forgecooler",
  "deepwell-tonic", "stonebrew-malt", "underhall-restorative",
  "summer-court-nectar"
]);

const FERMENTED_ALCOHOL_TYPES = new Set([
  "draft-beer", "wine", "ale", "red-wine", "bitter-beer", "stout",
  "light-ale", "light-wine", "herbal-wine", "rose", "mead", "fruit-wine"
]);

// Hand-written, item-specific narrative so the dietary benefit reads as part of
// the original fantasy flavor rather than a repeated mechanical disclaimer.
const DIETARY_FLAVOR = Object.freeze({
  "forge-stew": "Its generous broth replenishes fluids while the meat and vegetables offer a satisfying, nourishing meal.",
  "hot-stone-ribs": "The hearty portion of roast meat provides the sustenance needed for another long shift or march.",
  "khaz-marchbread": "The filling grains provide lasting nourishment in a ration made for days away from home.",
  "miners-hand-pie": "Dense pastry and savory filling make it a substantial meal even far below the surface.",
  "hot-stone-feast": "The feast is served with warm broth and pitchers of fresh drink, providing both a hearty meal and needed fluids.",
  "silverdew-fruits": "The freshly gathered fruit provides light nourishment along with its delicate sweetness.",
  "stillleaf-broth": "Its nourishing roots and fungi are carried in a generous serving of warm, replenishing broth.",
  "lightleaf-cakes": "Though small enough for a travel pouch, these cakes provide dependable nourishment on a long road.",
  "greenway-salad": "The fresh greens and fruit offer a light but nourishing meal without slowing a traveler down.",
  "table-of-the-star-roads": "A light herbal infusion accompanies the varied dishes, offering refreshing fluids alongside a complete meal.",
  "roadside-stew": "Its plentiful broth helps restore fluids, while the slow-cooked ingredients supply filling nourishment.",
  "farmers-pie": "The rich filling and sturdy crust provide a wholesome, sustaining meal after a hard day's work.",
  "messengers-bread": "Its bread and fruit provide nourishment suited to travelers who cannot afford to stop for long.",
  "first-bell-eggs": "Eggs and bread make a nourishing first meal before the demands of the day begin.",
  "adventurers-breakfast": "Served with a fresh drink, this ample breakfast provides the nourishment and fluids needed before setting out.",
  "fresh-cane-juice": "The freshly pressed juice offers a cooling drink to replenish fluids beneath the midday sun.",
  "barley-water": "The cooked grains lend a little sustenance to a drink that also replenishes fluids on the road.",
  "honeyed-apple-cider": "Its fresh apple base makes a pleasant way to replenish fluids on a cold or warm day.",
  "berry-cordial": "Diluted for serving, this bright berry drink refreshes the traveler and helps quench thirst.",
  "harvesters-tonic": "Fruit and root provide restorative nourishment, while the drink itself replenishes fluids during hard labor.",
  "miners-barley-water": "Concentrated barley lends sustaining nourishment to this canteen drink, which also restores fluids.",
  "forgecooler": "The chilled malt and honey offer a little nourishment while the drink replaces fluids lost beside the forge.",
  "deepwell-tonic": "The thick oats and fungus provide nourishment, and the tonic's liquid base helps replenish fluids.",
  "stonebrew-malt": "Its rich malt is substantial enough to nourish the drinker while also satisfying thirst.",
  "underhall-restorative": "Roots and fungus lend nourishment to the restorative drink, which also helps replenish fluids.",
  "silverdew-infusion": "This gentle infusion helps replenish fluids without disturbing the quiet of the morning.",
  "moonberry-tea": "Served warm or cool, the fragrant tea offers welcome refreshment after the day's travels.",
  "greenpath-tonic": "Its fresh apple-and-herb infusion replenishes fluids during long patrols through the woods.",
  "dawnleaf-cordial": "A glass of this clear cordial helps quench thirst at the beginning or end of a celebration.",
  "summer-court-nectar": "The generous fruit and honey provide light nourishment in a nectar that also quenches thirst.",
  "dockside-draft": "Fermented barley contributes a modest measure of nourishment, though this beer does not replace drinking water.",
  "sour-house-red": "Its fermented grapes lend a little nourishment, but the wine is no substitute for water.",
  "roadwarden-ale": "Brewed from grain and honey, this substantial fermented ale provides some nourishment but no hydration.",
  "moonveil-claret": "The fermented fruit carries a little nourishment, though the wine does not meet the need for water.",
  "deepmine-bitter": "The brewed grain offers modest nourishment; miners still need fresh water alongside it.",
  "forgehand-ale": "Fermented barley and honey lend substance to this ale, without making it a source of hydration.",
  "stonebelly-stout": "Its dense fermented grain provides nourishment, but its richness is no substitute for water.",
  "clearforge-reserve": "The light fermented grain lends modest nourishment even though the ale cannot quench a body's need for water.",
  "dewwine": "Despite its delicate taste, the fermented fruit offers only modest nourishment and no hydration.",
  "stillleaf-wine": "The slow-fermented herbs and fruit provide a little nourishment, but not the fluids needed for travel.",
  "starlight-rose": "The fermented grapes lend modest nourishment to the bright wine, without satisfying the need for water.",
  "moonpetal-mead": "The fermented honey provides a little nourishment; a separate drink of water remains essential.",
  "autumn-stillness-vintage": "The fermented fruit carries modest sustenance, though this contemplative wine offers no hydration.",
  "song-of-the-summer-court": "The fermented fruit lends a little nourishment beneath the festivities, but no hydration.",
  "quiet-twilight-nectar": "Fermented honey contributes modest nourishment without making this mead a source of water."
});

export function dietaryProperties(entry) {
  if (entry?.subcategory === "meal") {
    return MEALS_WITH_FLUIDS.has(entry.id) ? [D.N, D.H] : [D.N];
  }
  if (entry?.subcategory === "non-alcoholic-drink") {
    return SUBSTANTIAL_NONALCOHOLIC.has(entry.id) ? [D.N, D.H] : [D.H];
  }
  if (entry?.subcategory === "alcoholic-drink") {
    return FERMENTED_ALCOHOL_TYPES.has(entry.drinkType) ? [D.N] : [];
  }
  return [];
}

/** Preserve unrelated Item properties; dietary ones are managed by this catalog. */
export function mergeDietaryProperties(existing, entry, { supported=true }={}) {
  const source = existing instanceof Set ? [...existing] : existing;
  const prior = Array.isArray(source) ? source.filter(value => typeof value === "string") : [];
  if (!supported) return [...new Set(prior)];
  const foreign = prior.filter(value => value !== D.N && value !== D.H);
  return [...new Set([...foreign, ...dietaryProperties(entry)])];
}

/** A tagged, safely replaceable paragraph; no custom energy/survival counters. */
export function dietaryParagraph(entry) {
  const properties = dietaryProperties(entry);
  if (!properties.length) return "";
  const flavor = DIETARY_FLAVOR[entry.id];
  if (!flavor) throw new Error(`Curated dietary flavor is missing for ${entry.id}.`);
  const refs = [];
  if (properties.includes(D.N)) refs.push("&amp;Reference[Malnutrition]");
  if (properties.includes(D.H)) refs.push("&amp;Reference[dehydration]");
  const rules = refs.length === 2
    ? `See ${refs[0]} and ${refs[1]} for the risks of insufficient food and water.`
    : properties.includes(D.N)
      ? `See ${refs[0]} for the risks of insufficient food.`
      : `See ${refs[0]} for the risks of insufficient water.`;
  return `<p data-crafting-core-dietary="true">${flavor} ${rules}</p>`;
}

const DIETARY_PARAGRAPH_RX = /<p\b[^>]*data-crafting-core-dietary=["']true["'][^>]*>[\s\S]*?<\/p>/gi;
/** Add or replace only our own paragraph, leaving GM-authored descriptions untouched. */
export function mergeDietaryDescription(existing, canonicalParagraph, { remove=false }={}) {
  const original = String(existing ?? "");
  const hasManaged = DIETARY_PARAGRAPH_RX.test(original);
  DIETARY_PARAGRAPH_RX.lastIndex = 0;
  if (hasManaged) {
    const cleaned = original.replace(DIETARY_PARAGRAPH_RX, canonicalParagraph || "");
    return cleaned.trim();
  }
  if (remove || !canonicalParagraph) return original;
  const firstParagraphEnd = original.indexOf("</p>");
  if (firstParagraphEnd < 0) return `${original}${original ? "\n" : ""}${canonicalParagraph}`;
  const index = firstParagraphEnd + 4;
  return `${original.slice(0, index)}${canonicalParagraph}${original.slice(index)}`;
}

export const FERMENTED_DRINK_TYPES = FERMENTED_ALCOHOL_TYPES;
