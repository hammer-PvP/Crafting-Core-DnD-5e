import { PHANTYR_EXCLUDED_TYPES, PHANTYR_LARGE_FALLBACK, PHANTYR_SIZE_UNITS } from "../data/phantyr-catalog.mjs";

const SIZE_ALIASES = Object.freeze({ small: "sm", medium: "med", large: "lg", gargantuan: "grg" });

function normalize(value) {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function values(collection) {
  if (!collection) return [];
  if (typeof collection === "string") return [collection];
  if (typeof collection[Symbol.iterator] === "function") return [...collection].map(String);
  return Object.entries(collection).filter(([, on]) => on === true || on === 1).map(([key]) => key);
}

function hasWord(text, term) {
  const escaped = normalize(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(text);
}

function dealsPoison(actor) {
  for (const item of actor?.items ?? []) {
    if (String(item?.type ?? "") === "spell") continue;
    const base = item.system?.damage?.base;
    const activities = item.system?.activities;
    const rows = typeof activities?.values === "function" ? [...activities.values()] : Object.values(activities ?? {});
    for (const activity of rows) {
      const damage = activity?.damage;
      if (!damage) continue;
      const parts = [...(Array.isArray(damage.parts) ? damage.parts : [])];
      if (damage.includeBase && base) parts.push(base);
      if (parts.some(part => values(part?.types).includes("poison"))) return true;
    }
  }
  return false;
}

/** The few Actor facts PHANTYR needs. No anatomy inference. */
export function phantyrCreatureFacts(actor) {
  const system = actor?.system ?? {};
  const type = system.details?.type ?? {};
  const size = String(system.traits?.size ?? "").toLowerCase();
  const movement = system.attributes?.movement ?? {};
  return {
    name: normalize([actor?.name, type.subtype, type.custom].filter(Boolean).join(" | ")),
    type: String(type.value ?? "").toLowerCase(),
    size: SIZE_ALIASES[size] ?? size,
    fly: Number(movement.speeds?.fly ?? movement.fly ?? 0) > 0,
    cold: [...values(system.traits?.dr?.value), ...values(system.traits?.di?.value)].includes("cold"),
    poison: dealsPoison(actor)
  };
}

export function phantyrUnits(size) {
  return PHANTYR_SIZE_UNITS[size] ?? 1;
}

/**
 * Name first, then type, then size when the creature has no type.
 * @param {object[]} materials Installed PHANTYR entries; each carries its match rule in sourceRules.
 * @returns {{materials: object[], reasons: string[]}}
 */
export function matchPhantyrMaterials(facts, materials=[]) {
  if (PHANTYR_EXCLUDED_TYPES.includes(facts.type)) return { materials: [], reasons: ["Undead and constructs have no PHANTYR creature material."] };
  const candidates = materials.filter(entry => entry.family === "creature" && entry.sourceRules);
  const rule = entry => ({ names: entry.sourceRules.names ?? [], types: entry.sourceRules.types ?? [], condition: entry.sourceRules.condition ?? "" });
  const reasons = [];

  const named = candidates.filter(entry => {
    const { names, types } = rule(entry);
    return names.length && (!types.length || types.includes(facts.type)) && names.some(name => hasWord(facts.name, name));
  });
  if (named.length) reasons.push(`Creature name matched: ${named.map(entry => entry.name).join(", ")}.`);

  const covered = new Set(named.map(entry => entry.category));
  const generic = candidates.filter(entry => {
    const { names, types, condition } = rule(entry);
    return !names.length && types.includes(facts.type) && (!condition || facts[condition]) && !covered.has(entry.category);
  });
  if (generic.length) reasons.push(`Creature type matched: ${generic.map(entry => entry.name).join(", ")}.`);

  const matched = [...named, ...generic];
  if (!matched.length && !facts.type && PHANTYR_LARGE_FALLBACK.sizes.includes(facts.size)) {
    const fallback = candidates.find(entry => entry.id === PHANTYR_LARGE_FALLBACK.materialId);
    if (fallback) {
      matched.push(fallback);
      reasons.push(`No creature type; size matched: ${fallback.name}.`);
    }
  }
  if (!matched.length) reasons.push("No PHANTYR material matches this creature.");
  return { materials: matched, reasons };
}
