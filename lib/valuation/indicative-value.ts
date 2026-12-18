/**
 * Indicative private-sale guide from vehicle class, age and mileage.
 * One midpoint for an identified passenger car or supported light van.
 * Trucks, buses, specialist vehicles, agricultural vehicles and
 * unidentified models are not priced. Not market evidence and not the
 * researched valuation database.
 *
 * Anchors are calibrated to nearly-new UK used asking prices (late 2026
 * AutoTrader-style medians), then age retention and mileage are applied.
 * A private-sale haircut keeps the figure below typical dealer asks.
 */

const DEFAULT_YEAR = 2026;

/**
 * Nearly-new used asking midpoint for the class, in pounds.
 * Calibrated December 2026 from UK advert medians (not RRP).
 */
const CLASS_ANCHORS: ReadonlyArray<{ pattern: RegExp; anchorGbp: number }> = [
  { pattern: /\b(tepee|multispace|tourneo|caravelle|zafira|galaxy|s max|smax|touran|sharan|scenic|c max|cmax|b max|bmax|verso|picasso|5008|alhambra)\b/, anchorGbp: 22000 },
  { pattern: /\b(transit|sprinter|crafter|boxer|relay|movano|master|iveco|ducato|vivaro|trafic|dispatch|expert|proace|berlingo|partner|caddy|combo|doblo|kangoo|nv200)\b/, anchorGbp: 24000 },
  { pattern: /\b(ranger|hilux|l200|navara|amarok|d max|dmax)\b/, anchorGbp: 30000 },
  { pattern: /\b(range rover sport|range rover evoque|discovery sport|x5|x7|gle|gls|q7|q8|xc90|land cruiser|cayenne|touareg)\b/, anchorGbp: 52000 },
  { pattern: /\brange rover\b/, anchorGbp: 60000 },
  { pattern: /\b(glc|x3|x4|q5|xc60|macan|discovery|cx 60|model y)\b/, anchorGbp: 42000 },
  { pattern: /\b(gla|glb|x1|q3|xc40|tiguan|rav4|rav 4|cr v|crv|kodiaq|sorento|santa fe|cx 5)\b/, anchorGbp: 28000 },
  { pattern: /\b(qashqai|juke|kuga|3008|2008|karoq|ateca|kamiq|t roc|troc|t cross|tcross|captur|mokka|stonic|arona|vitara|asx|cx 3|cx 30|duster|kona|niro|sportage|tucson|kadjar|grandland|crossland|500x|renegade|compass|yeti|countryman)\b/, anchorGbp: 23000 },
  { pattern: /\b(id 3|id 4|id 5|enyaq|born|ev6|ioniq|leaf|bz4x|ex30)\b/, anchorGbp: 24000 },
  { pattern: /\b(aygo|citigo|picanto|i10|108|c1|mii|adam|fortwo|forfour|sandero)\b/, anchorGbp: 12000 },
  { pattern: /\bup\b/, anchorGbp: 11000 },
  { pattern: /\b(fiesta|corsa|polo|clio|yaris|ibiza|swift|c3|208|fabia|jazz|micra|i20|panda|rio|mazda2|baleno)\b/, anchorGbp: 15000 },
  { pattern: /\b500\b/, anchorGbp: 12000 },
  { pattern: /\b(passat|mondeo|superb|insignia|octavia|camry|avensis|mazda6|accord)\b/, anchorGbp: 24000 },
  { pattern: /\b(5 series|e class|a6|xf)\b/, anchorGbp: 40000 },
  { pattern: /\b(3 series|4 series|c class|a4|a5|model 3)\b/, anchorGbp: 34000 },
  { pattern: /\b(1 series|2 series|a class|a3|a1|cla|mini)\b/, anchorGbp: 25000 },
  { pattern: /\b(golf|focus|astra|civic|ceed|leon|308|mazda3|mazda 3|corolla|megane|i30|auris|scala|c4|tipo|pulsar)\b/, anchorGbp: 22000 },
  { pattern: /\b(mx 5|mx5)\b/, anchorGbp: 26000 },
  { pattern: /\bprius\b/, anchorGbp: 22000 },
  { pattern: /\b(tx4|txe|tx2)\b/, anchorGbp: 38000 },
];

const MAKE_ANCHORS: ReadonlyArray<{ pattern: RegExp; anchorGbp: number }> = [
  { pattern: /\b(land rover)\b/, anchorGbp: 40000 },
  { pattern: /\b(porsche)\b/, anchorGbp: 45000 },
  { pattern: /\b(bmw|mercedes|audi|lexus|jaguar|volvo)\b/, anchorGbp: 32000 },
  { pattern: /\btesla\b/, anchorGbp: 32000 },
  { pattern: /\bmini\b/, anchorGbp: 22000 },
];

/**
 * Remaining share of the nearly-new used anchor by full years of age.
 * Steeper mid-life drop than the previous RRP-based curve, aligned to
 * late-2026 UK advert medians for common models.
 */
const RETENTION_BY_AGE = [
  1.0, 0.9, 0.82, 0.74, 0.66, 0.58, 0.52, 0.46, 0.41, 0.36,
  0.31, 0.27, 0.24, 0.21, 0.19, 0.17, 0.15, 0.14, 0.13, 0.12,
  0.11, 0.1, 0.095, 0.09, 0.085, 0.08,
];

/** Indicative figure is private-sale style, below typical dealer asking. */
const PRIVATE_SALE_FACTOR = 0.9;

/** About 4% of value per 10,000 miles above or below the age expectation. */
const MILEAGE_SENSITIVITY_PER_10K = 0.04;

export type IndicativeValueInput = {
  make?: string | null;
  model?: string | null;
  year?: number | null;
  mileage?: number | null;
  fuelType?: string | null;
  vehicleCategory?: "standard" | "public_service" | "specialist" | null;
};

export type IndicativeValue = {
  amountGbp: number;
};

export function indicativeVehicleValue(
  input: IndicativeValueInput,
  options?: { nowYear?: number },
): IndicativeValue | null {
  const nowYear = options?.nowYear ?? DEFAULT_YEAR;
  if (input.vehicleCategory === "public_service" || input.vehicleCategory === "specialist") {
    return null;
  }
  if (!normalise(input.make ?? "") || isUnidentifiedModel(input.model)) return null;

  const blob = normalise(`${input.make ?? ""} ${input.model ?? ""}`);
  if (!blob || isIneligibleVehicle(blob)) return null;

  const year = input.year;
  if (year == null || !Number.isFinite(year) || year < 1975 || year > nowYear + 1) {
    return null;
  }

  const age = Math.max(0, nowYear - year);
  const taxi = isTaxi(blob);
  const classic = classicMid(blob, year);
  let amount: number;

  if (classic != null) {
    amount = classic;
  } else if (year < 1988) {
    amount = 4500;
  } else {
    const anchor = classAnchor(blob, taxi);
    amount = anchor * retention(age);
    if (isPureElectric(input.fuelType) && age >= 4) amount *= 0.8;
    amount *= PRIVATE_SALE_FACTOR;
  }

  // Same expected annual miles for private and taxi. Taxi history is a
  // separate haircut; high miles must not look "light" for a cab.
  amount *= mileageFactor(age, input.mileage);
  if (taxi) amount *= 0.72;
  if (classic == null && year >= 1988) amount = Math.max(amount, 1200);

  return {
    amountGbp: roundHundred(amount),
  };
}

export function formatIndicativeGbp(amountGbp: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(amountGbp);
}

function normalise(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isUnidentifiedModel(model: string | null | undefined): boolean {
  const key = normalise(model ?? "");
  if (!key) return true;
  return /^(?:unknown|unidentified|not known|n a|na|none|null|other)(?: (?:unknown|unidentified|not known|n a|na|none|null|other))*$/.test(key);
}

/** Trucks, buses and other vehicles that must not use a car or van guide. */
function isIneligibleVehicle(blob: string): boolean {
  return isUnpriced(blob) || isHeavyCommercial(blob) || isAgricultural(blob);
}

function isUnpriced(blob: string): boolean {
  return /\b(buses?|coaches?|tram|motorcycle|motorbike|scooter|moped|quad|tractor|excavator|forklift|digger|telehandler|ambulance|fire engine|fire appliance|hgv|lorry|trucks?|actros|ferrari|lamborghini|mclaren|bentley|rolls royce|aston martin|bugatti|enviro\d*|streetlite|streetdeck|gemini|routemaster|citaro|metrodecker)\b/.test(blob)
    || (/\bporsche\b/.test(blob) && /\b911\b/.test(blob));
}

/**
 * Heavy commercials are rejected before any car or van anchor.
 * Light vans such as Sprinter, Transit and Trafic are not in this list.
 */
function isHeavyCommercial(blob: string): boolean {
  return /\b(daf|scania|fuso|econic|atego|axor|arocs|antos|unimog|zetros|stralis|trakker|eurocargo|dennis eagle)\b/.test(blob)
    || /\bs way\b/.test(blob)
    || /\bman\b/.test(blob)
    || (/\bvolvo\b/.test(blob) && /\b(fh|fm|fmx|fe|fl)\b/.test(blob))
    || (/\biveco\b/.test(blob) && /\b(stralis|trakker|eurocargo|s way)\b/.test(blob))
    || (/\bford\b/.test(blob) && /\bcargo\b/.test(blob))
    || /\b(horse ?box|refuse|dustcart|road sweeper|gully)\b/.test(blob);
}

function isAgricultural(blob: string): boolean {
  return /\b(combine|harvester|agricultural|john deere|new holland|massey ferguson|fendt|case ih|claas|kubota|jcb)\b/.test(blob);
}

function isTaxi(blob: string): boolean {
  return /\b(taxi|hackney|tx4|txe|tx2|black cab|private hire)\b/.test(blob)
    || /\b(levc|lti)\b/.test(blob);
}

function classicMid(blob: string, year: number): number | null {
  if (year <= 2005 && /\bmx 5\b|\bmx5\b|\bmiata\b|\beunos\b/.test(blob)) return 9000;
  if (year <= 1994 && /\b205\b/.test(blob) && /\bgti\b/.test(blob)) return 18000;
  if (year <= 1992 && /\bgolf\b/.test(blob) && /\bgti\b/.test(blob)) return 14000;
  if (year >= 1982 && year <= 1991 && /\bbmw\b/.test(blob) && /\b(3 series|318|320|325|m3)\b/.test(blob)) return 15000;
  if (year <= 2015 && /\bdefender\b/.test(blob)) return 22000;
  if (year >= 1999 && year <= 2009 && /\bs2000\b/.test(blob)) return 19000;
  if (year <= 2002 && /\bsupra\b/.test(blob)) return 28000;
  if (year < 2001 && /\bmini\b/.test(blob)) return 11000;
  return null;
}

function classAnchor(blob: string, taxi: boolean): number {
  for (const entry of CLASS_ANCHORS) {
    if (entry.pattern.test(blob)) return entry.anchorGbp;
  }
  const series = seriesAnchor(blob);
  if (series != null) return series;
  for (const entry of MAKE_ANCHORS) {
    if (entry.pattern.test(blob)) return entry.anchorGbp;
  }
  return taxi ? 28000 : 18000;
}

function seriesAnchor(blob: string): number | null {
  if (/\bbmw\b/.test(blob)) {
    if (/\b[78]\d{2}[a-z]?\b/.test(blob)) return 52000;
    if (/\b[56]\d{2}[a-z]?\b/.test(blob)) return 40000;
    if (/\b[34]\d{2}[a-z]?\b/.test(blob)) return 34000;
    if (/\b[12]\d{2}[a-z]?\b/.test(blob)) return 25000;
  }
  if (/\bmercedes\b/.test(blob)) {
    if (/\bs\s?\d{3}\b/.test(blob)) return 60000;
    if (/\be\s?\d{3}\b/.test(blob)) return 40000;
    if (/\bc\s?\d{3}\b/.test(blob)) return 34000;
    if (/\ba\s?\d{3}\b/.test(blob)) return 25000;
  }
  return null;
}

function retention(age: number): number {
  if (age <= 0) return RETENTION_BY_AGE[0];
  if (age >= RETENTION_BY_AGE.length) return RETENTION_BY_AGE[RETENTION_BY_AGE.length - 1];
  return RETENTION_BY_AGE[age];
}

function mileageFactor(age: number, mileage: number | null | undefined): number {
  if (mileage == null || !Number.isFinite(mileage) || mileage < 0) return 1;
  const expected = Math.max(age, 1) * 8000;
  const factor = 1 - ((mileage - expected) / 10000) * MILEAGE_SENSITIVITY_PER_10K;
  return Math.min(1.08, Math.max(0.62, factor));
}

function isPureElectric(fuelType: string | null | undefined): boolean {
  const fuel = (fuelType ?? "").toLowerCase();
  if (!fuel.includes("electric")) return false;
  return !fuel.includes("hybrid") && !fuel.includes("petrol") && !fuel.includes("diesel");
}

function roundHundred(amount: number): number {
  return Math.max(800, Math.round(amount / 100) * 100);
}
