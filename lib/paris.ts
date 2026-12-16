import { PARIS_STREETS } from "@/lib/paris-streets";

const STOP = new Set([
  "rue", "avenue", "boulevard", "bd", "place", "quai", "impasse", "passage", "allee", "cour", "cite", "villa", "square",
  "route", "chemin", "voie", "de", "du", "des", "la", "le", "les", "et", "au", "aux", "sur", "sous", "en", "d", "l", "st", "saint",
]);

// Neighbourhoods and landmarks inside the 20 arrondissements. Matched as whole phrases.
const LANDMARKS = [
  "canal saint martin", "canal st martin", "quai de valmy", "quai de jemmapes",
  "quartier latin", "latin quarter", "saint germain des pres", "st germain des pres",
  "montmartre", "butte montmartre", "pigalle", "place pigalle", "abbesses", "moulin rouge",
  "le marais", "marais", "bastille", "place de la bastille", "oberkampf", "belleville", "menilmontant",
  "butte aux cailles", "montparnasse", "les halles", "beaubourg", "centre pompidou", "pompidou",
  "tuileries", "ile de la cite", "ile saint louis", "ile st louis", "notre dame", "sacre coeur",
  "pere lachaise", "cimetiere du pere lachaise", "palais royal", "musee d orsay", "musee dorsay",
  "hotel de ville", "sainte chapelle", "arc de triomphe", "place de l etoile", "trocadero", "champ de mars",
  "tour eiffel", "eiffel tower", "hotel des invalides", "les invalides", "opera garnier", "palais garnier",
  "place vendome", "place de la concorde", "jardin du luxembourg", "luxembourg gardens",
  "place de la nation", "place de la republique", "saint sulpice", "saint michel", "pantheon", "sorbonne",
  "chatelet", "pont neuf", "pont des arts", "le sentier", "batignolles", "place de clichy", "porte de clichy",
  "bercy", "bercy village", "auteuil", "passy", "chaillot", "madeleine", "quartier du marais",
].sort((a, b) => b.length - a.length);

// A named town or suburb in the remainder of an address means it is not intra-muros Paris.
const OUT_OF_AREA = [
  "rouen", "lyon", "marseille", "lille", "bordeaux", "toulouse", "nantes", "strasbourg", "nice", "rennes",
  "grenoble", "dijon", "tours", "orleans", "le havre", "amiens", "reims", "london", "brussels", "bruxelles",
  "amsterdam", "geneva", "geneve", "normandy", "normandie", "giverny", "fontainebleau", "chartres", "provins",
  "auvers", "saint denis", "boulogne", "neuilly", "vincennes", "montreuil", "montrouge", "levallois",
  "courbevoie", "nanterre", "versailles", "disneyland", "beauvais", "champagne", "loire", "antwerp", "bruges",
].sort((a, b) => b.length - a.length);

const STREET_INDEX = new Map<string, string[]>();

function distinctiveToken(name: string): string {
  const parts = name.split(" ").filter((part) => part && !STOP.has(part));
  parts.sort((a, b) => b.length - a.length);
  return parts[0] || name.split(" ").at(-1) || name;
}

for (const name of PARIS_STREETS.split("\n")) {
  if (!name) continue;
  const key = distinctiveToken(name);
  const bucket = STREET_INDEX.get(key);
  if (bucket) bucket.push(name);
  else STREET_INDEX.set(key, [name]);
}

export function normalizePlace(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/['’]/g, " ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

function hasPhrase(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

function hasParisPostcode(text: string): boolean {
  return /\b75(?:000|116|0(?:0[1-9]|1\d|20))\b/.test(text);
}

function hasArrondissement(text: string): boolean {
  return /\b(?:1er|1st|2nd|3rd|(?:[4-9]|1\d|20)th|(?:[1-9]|1\d|20)\s?(?:er|e|eme))\s+arr(?:ondissement)?\b/.test(text)
    || /\barr(?:ondissement)?\s+(?:1er|[1-9]|1\d|20)\b/.test(text)
    || /\b(?:i{1,3}|iv|vi{0,3}|ix|xi{0,3}|xiv|xv|xvi{0,3}|xix|xx)e?\s+arrondissement\b/.test(text);
}

function hasOutOfArea(text: string): boolean {
  return OUT_OF_AREA.some((place) => hasPhrase(text, place));
}

function longestStreet(text: string): string {
  let best = "";
  const seen = new Set<string>();
  for (const token of text.split(" ")) {
    if (!token || STOP.has(token)) continue;
    const bucket = STREET_INDEX.get(token);
    if (!bucket) continue;
    for (const name of bucket) {
      if (seen.has(name) || name.length <= best.length) continue;
      seen.add(name);
      if (hasPhrase(text, name)) best = name;
    }
  }
  return best;
}

// Intra-muros Paris: postcode, arrondissement, landmark, or a City of Paris street.
// An out-of-area town left over after the street name is removed stays unpriced.
export function isParisIntraMuros(value: string): boolean {
  const text = normalizePlace(value);
  if (!text) return false;
  if (hasParisPostcode(text) || hasArrondissement(text)) return true;
  if (hasLandmark(text) && !hasOutOfArea(text)) return true;
  const street = longestStreet(text);
  if (!street) return false;
  const rest = ` ${text} `.replace(` ${street} `, " ");
  return !hasOutOfArea(rest);
}

function hasLandmark(text: string): boolean {
  return LANDMARKS.some((place) => hasPhrase(text, place));
}
