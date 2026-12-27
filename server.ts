import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const POKEMON_TYPES = [
  'Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice',
  'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug',
  'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy',
] as const;

const VALID_TYPE_MAP = new Map<string, string>(
  POKEMON_TYPES.map((t) => [t.toLowerCase(), t])
);

const VALID_STATUSES = [
  'Meta Staple',
  'Strong Pick',
  'Niche Option',
  'Off-Meta',
  'Ineligible in Format',
] as const;

const VALID_ROLES = [
  'Lead',
  'Safe Swap',
  'Closer',
  'Pivot',
  'Corebreaker',
  'Support',
  'Sweeper',
] as const;

const VALID_CATEGORIES = ['Fast', 'Charged', 'Physical', 'Special', 'Status'] as const;
const VALID_PRESSURES = ['Hard Counter', 'Soft Counter', 'Check'] as const;
const VALID_FORMS = ['Normal', 'Shadow', 'Either'] as const;

function normalizeType(value: unknown): string {
  if (typeof value !== 'string') return 'Normal';
  return VALID_TYPE_MAP.get(value.trim().toLowerCase()) ?? 'Normal';
}

function normalizeTypes(value: unknown): string[] {
  if (!Array.isArray(value) || value.length === 0) return ['Normal'];
  const cleaned = value.map(normalizeType).slice(0, 2);
  return Array.from(new Set(cleaned));
}

function pickAllowed<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  if (typeof value !== 'string') return fallback;
  const lower = value.trim().toLowerCase();
  return allowed.find((item) => item.toLowerCase() === lower) ?? fallback;
}

function normalizeStatPoints(
  rawPoints: unknown,
  evSpreadFallback: unknown
): { hp: number; atk: number; def: number; spa: number; spd: number; spe: number } | undefined {
  const keys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
  let result: { hp: number; atk: number; def: number; spa: number; spd: number; spe: number } | null = null;

  if (rawPoints && typeof rawPoints === 'object') {
    const obj = rawPoints as Record<string, unknown>;
    const candidate = {
      hp: Math.max(0, Math.round(Number(obj.hp) || 0)),
      atk: Math.max(0, Math.round(Number(obj.atk) || 0)),
      def: Math.max(0, Math.round(Number(obj.def) || 0)),
      spa: Math.max(0, Math.round(Number(obj.spa) || 0)),
      spd: Math.max(0, Math.round(Number(obj.spd) || 0)),
      spe: Math.max(0, Math.round(Number(obj.spe) || 0)),
    };
    if (keys.some((k) => candidate[k] > 0)) {
      result = candidate;
    }
  }

  if (!result && typeof evSpreadFallback === 'string' && evSpreadFallback.trim()) {
    const parsed = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    const regex = /(\d+)\s*(hp|atk|attack|def|defense|spa|sp\.?\s*a(?:tk)?|spd|sp\.?\s*d(?:ef)?|spe|speed)/gi;
    let match: RegExpExecArray | null;
    let matched = false;
    while ((match = regex.exec(evSpreadFallback)) !== null) {
      matched = true;
      const val = parseInt(match[1], 10);
      const token = match[2].toLowerCase().replace(/[^a-z]/g, '');
      if (token === 'hp') parsed.hp = val;
      else if (token === 'atk' || token === 'attack') parsed.atk = val;
      else if (token === 'def' || token === 'defense') parsed.def = val;
      else if (token.startsWith('spa')) parsed.spa = val;
      else if (token.startsWith('spd')) parsed.spd = val;
      else if (token === 'spe' || token === 'speed') parsed.spe = val;
    }
    if (matched) result = parsed;
  }

  if (!result) return undefined;

  const total = keys.reduce((sum, k) => sum + result![k], 0);
  const maxStat = Math.max(...keys.map((k) => result![k]));

  // Automatically convert any legacy 510/252 EV numbers to Champions 66/32 Stat Points
  if (total > 66 || maxStat > 32) {
    for (const k of keys) {
      const ev = result[k];
      result[k] = ev <= 0 ? 0 : Math.min(32, Math.floor((ev - 4) / 8) + 1);
    }
  } else if (total > 0 && total < 24) {
    // Handle under-scaled drafts (e.g. { spa: 4, spe: 4 }) by scaling proportionally to 66 (max 32 each)
    const activeKeys = keys.filter((k) => result![k] > 0);
    const scale = 66 / total;
    for (const k of keys) {
      result[k] = result[k] > 0 ? Math.min(32, Math.round(result[k] * scale)) : 0;
    }
    let scaledSum = keys.reduce((sum, k) => sum + result![k], 0);
    if (scaledSum < 66) {
      const fillOrder = ['hp', 'spd', 'def', 'spe', 'atk', 'spa'] as const;
      for (const k of [...activeKeys, ...fillOrder]) {
        if (scaledSum >= 66) break;
        const room = 32 - result[k];
        if (room > 0) {
          const add = Math.min(room, 66 - scaledSum);
          result[k] += add;
          scaledSum += add;
        }
      }
    }
  } else {
    for (const k of keys) {
      result[k] = Math.min(32, Math.max(0, result[k]));
    }
  }

  // Clamp total strictly to 66 max
  let adjustedTotal = keys.reduce((sum, k) => sum + result![k], 0);
  while (adjustedTotal > 66) {
    const largest = keys.reduce((best, k) => (result![k] > result![best] ? k : best), keys[0]);
    if (result[largest] <= 0) break;
    result[largest] -= 1;
    adjustedTotal -= 1;
  }

  return result;
}

function isExcludedInChampions(name: string): boolean {
  const lower = name.trim().toLowerCase();
  const blockedFragments = [
    'flutter mane',
    'iron hands',
    'iron bundle',
    'raging bolt',
    'iron crown',
    'iron valiant',
    'roaring moon',
    'iron treads',
    'sandy shocks',
    'great tusk',
    'scream tail',
    'brute bonnet',
    'slither wing',
    'iron jugulis',
    'iron moth',
    'iron thorns',
    'walking wake',
    'iron leaves',
    'gouging fire',
    'iron boulder',
    'koraidon',
    'miraidon',
    'amoonguss',
    'foongus',
    'urshifu',
    'landorus',
    'tornadus',
    'thundurus',
    'enamorus',
    'cresselia',
    'ursaluna bloodmoon',
    'bloodmoon ursaluna',
    'chien-pao',
    'chi-yu',
    'ting-lu',
    'wo-chien',
    'ogerpon',
    'okidogi',
    'munkidori',
    'fezandipiti',
    'pecharunt',
    'terapagos',
    'tapu ',
    'zacian',
    'zamazenta',
    'kyogre',
    'groudon',
    'rayquaza',
    'mewtwo',
    'lugia',
    'ho-oh',
    'dialga',
    'palkia',
    'giratina',
    'kyurem',
    'reshiram',
    'zekrom',
    'xerneas',
    'yveltal',
    'zygarde',
    'solgaleo',
    'lunala',
    'necrozma',
    'eternatus',
    'calyrex',
    'arceus',
  ];
  return blockedFragments.some((frag) => lower.includes(frag));
}

function normalizeGuide(raw: Record<string, unknown>, game: 'champions' | 'gbl', requestedPokemon: string): Record<string, unknown> {
  const build = (raw.build && typeof raw.build === 'object' ? raw.build : {}) as Record<string, unknown>;
  const moveset = Array.isArray(raw.moveset) ? raw.moveset : [];
  const teammates = Array.isArray(raw.teammates) ? raw.teammates : [];
  const counters = Array.isArray(raw.counters) ? raw.counters : [];
  const strategy = (raw.strategy && typeof raw.strategy === 'object' ? raw.strategy : {}) as Record<string, unknown>;
  const normalizedStatPoints =
    game === 'champions' ? normalizeStatPoints(build.statPoints, build.evSpread) : undefined;

  const pokemonName = typeof raw.pokemon === 'string' ? raw.pokemon.trim() : requestedPokemon;
  const targetExcluded =
    game === 'champions' && (isExcludedInChampions(pokemonName) || isExcludedInChampions(requestedPokemon));

  const filteredTeammates = teammates
    .map((p) => {
      const partner = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
      return {
        name: typeof partner.name === 'string' ? partner.name.trim() : '',
        types: normalizeTypes(partner.types),
        role: '',
        synergy: typeof partner.synergy === 'string' ? partner.synergy : '',
      };
    })
    .filter((p) => Boolean(p.name) && (game !== 'champions' || !isExcludedInChampions(p.name)))
    .slice(0, 4);

  const filteredCounters = counters
    .map((c) => {
      const counter = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
      return {
        name: typeof counter.name === 'string' ? counter.name.trim() : '',
        types: normalizeTypes(counter.types),
        pressure: pickAllowed(counter.pressure, VALID_PRESSURES, 'Check'),
        threat: '',
        howToPlay: typeof counter.howToPlay === 'string' ? counter.howToPlay : '',
      };
    })
    .filter((c) => Boolean(c.name) && (game !== 'champions' || !isExcludedInChampions(c.name)))
    .slice(0, 4);

  return {
    pokemon: pokemonName,
    dexNumber: typeof raw.dexNumber === 'number' && Number.isFinite(raw.dexNumber) ? Math.round(raw.dexNumber) : 0,
    types: normalizeTypes(raw.types),
    eligibilityStatus: targetExcluded
      ? 'Ineligible in Format'
      : pickAllowed(raw.eligibilityStatus, VALID_STATUSES, 'Strong Pick'),
    eligibilityNote: targetExcluded
      ? `${pokemonName} is not in the active Pokémon Champions Regulation M-D roster.`
      : typeof raw.eligibilityNote === 'string'
      ? raw.eligibilityNote
      : '',
    roleHeadline: typeof raw.roleHeadline === 'string' ? raw.roleHeadline : 'Competitive Specialist',
    overview: typeof raw.overview === 'string' ? raw.overview : '',
    build: {
      ability: typeof build.ability === 'string' && build.ability.trim() ? build.ability.trim() : undefined,
      heldItem: typeof build.heldItem === 'string' && build.heldItem.trim() ? build.heldItem.trim() : undefined,
      nature: typeof build.nature === 'string' && build.nature.trim() ? build.nature.trim() : undefined,
      statPoints: normalizedStatPoints,
      evSpread: typeof build.evSpread === 'string' && build.evSpread.trim() ? build.evSpread.trim() : undefined,
      recommendedForm: build.recommendedForm ? pickAllowed(build.recommendedForm, VALID_FORMS, 'Normal') : undefined,
      optimalIvs: typeof build.optimalIvs === 'string' && build.optimalIvs.trim() ? build.optimalIvs.trim() : undefined,
      targetCpAndLevel: typeof build.targetCpAndLevel === 'string' && build.targetCpAndLevel.trim() ? build.targetCpAndLevel.trim() : undefined,
      primaryRole: pickAllowed(build.primaryRole, VALID_ROLES, 'Pivot'),
    },
    moveset: moveset.slice(0, 4).map((m) => {
      const move = (m && typeof m === 'object' ? m : {}) as Record<string, unknown>;
      return {
        name: typeof move.name === 'string' ? move.name : 'Unknown Move',
        type: normalizeType(move.type),
        category: pickAllowed(move.category, VALID_CATEGORIES, 'Charged'),
        powerOrEnergy: '',
        role: '',
        reason: typeof move.reason === 'string' ? move.reason : '',
        isLegacy: Boolean(move.isLegacy),
      };
    }),
    alternateMoves: [],
    teammates: filteredTeammates,
    counters: filteredCounters,
    strategy: {
      gameplan: typeof strategy.gameplan === 'string' ? strategy.gameplan : '',
      positioning: '',
      resourceManagement: '',
      matchupTips: [],
      teamArchetypes: [],
    },
  };
}

const guideSchema = {
  type: 'object',
  properties: {
    pokemon: { type: 'string' },
    dexNumber: { type: 'integer' },
    types: { type: 'array', items: { type: 'string' } },
    eligibilityStatus: { type: 'string' },
    eligibilityNote: { type: 'string' },
    roleHeadline: { type: 'string' },
    build: {
      type: 'object',
      properties: {
        ability: { type: 'string' },
        heldItem: { type: 'string' },
        nature: { type: 'string' },
        statPoints: {
          type: 'object',
          properties: {
            hp: { type: 'integer' },
            atk: { type: 'integer' },
            def: { type: 'integer' },
            spa: { type: 'integer' },
            spd: { type: 'integer' },
            spe: { type: 'integer' },
          },
          required: ['hp', 'atk', 'def', 'spa', 'spd', 'spe'],
        },
        recommendedForm: { type: 'string' },
        optimalIvs: { type: 'string' },
        targetCpAndLevel: { type: 'string' },
      },
    },
    moveset: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          type: { type: 'string' },
          category: { type: 'string' },
          reason: { type: 'string' },
          isLegacy: { type: 'boolean' },
        },
        required: ['name', 'type', 'category', 'reason'],
      },
    },
    teammates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          types: { type: 'array', items: { type: 'string' } },
          synergy: { type: 'string' },
        },
        required: ['name', 'types', 'synergy'],
      },
    },
    counters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          types: { type: 'array', items: { type: 'string' } },
          pressure: { type: 'string' },
          howToPlay: { type: 'string' },
        },
        required: ['name', 'types', 'pressure', 'howToPlay'],
      },
    },
    strategy: {
      type: 'object',
      properties: {
        gameplan: { type: 'string' },
      },
      required: ['gameplan'],
    },
  },
  required: [
    'pokemon',
    'dexNumber',
    'types',
    'eligibilityStatus',
    'eligibilityNote',
    'roleHeadline',
    'build',
    'moveset',
    'teammates',
    'counters',
    'strategy',
  ],
};

// Format-specific rules context so recommendations stay grounded in 2026 competitive reality
const CHAMPIONS_LEGAL_POOL =
  'Incineroar, Rillaboom, Heatran, Sneasler, Basculegion, Dondozo, Tatsugiri, Archaludon, Gholdengo, Kingambit, Farigiraf, Whimsicott, Grimmsnarl, Maushold, Pelipper, Torkoal, Talonflame, Corviknight, Indeedee, Annihilape, Garchomp, Dragonite, Dragapult, Tyranitar, Excadrill, Baxcalibur, Salamence, Hisuian Samurott, Hisuian Arcanine, Galarian Slowking, Galarian Weezing, Regieleki, Regidrago, Registeel, Regirock, Regice, Latias, Latios, Cobalion, Terrakion, Virizion, Mimikyu, Primarina, Garganacl, Ceruledge, Armarouge, Skeledirge, Meowscarada, Tinkaton, Gliscor, Weavile, Togekiss, Volcarona, Hydreigon, Rotom Wash, Rotom Heat, Cinderace, Inteleon, Pawmot, Flamigo, Toxtricity, Clefable, Wigglytuff, Mega Charizard X, Mega Charizard Y, Mega Kangaskhan, Mega Gengar, Mega Salamence, Mega Metagross, Mega Mawile, Mega Lucario Z, Mega Garchomp Z, Mega Blaziken, Mega Swampert, Mega Sceptile, Mega Gardevoir, Mega Lopunny, Mega Scizor, Mega Tyranitar, Mega Gyarados, Mega Venusaur, Mega Blastoise, Mega Absol Z, Mega Heatran, Mega Tatsugiri, Mega Golisopod, Mega Baxcalibur';

const CHAMPIONS_EXCLUSIONS =
  'STRICTLY NOT IN POKÉMON CHAMPIONS — NEVER recommend any of these as teammates or counters: Flutter Mane, ALL Paradox Pokémon (Iron Hands, Iron Bundle, Raging Bolt, Iron Crown, Iron Valiant, Roaring Moon, Iron Treads, Sandy Shocks, Walking Wake, Gouging Fire, Koraidon, Miraidon), Amoonguss, Urshifu (Rapid or Single Strike), Landorus, Tornadus, Thundurus, Enamorus, Ogerpon, Treasures of Ruin (Chien-Pao, Chi-Yu, Ting-Lu, Wo-Chien), Tapu Koko/Fini/Lele/Bulu, Cresselia, Ursaluna Bloodmoon, or restricted cover Legendaries (Zacian, Zamazenta, Calyrex, Kyogre, Groudon, Rayquaza, Dialga, Palkia, Giratina, Lunala, Solgaleo, Necrozma, Mewtwo, Lugia, Ho-Oh, Yveltal, Xerneas, Zygarde, Eternatus).';

const FORMAT_CONTEXT: Record<string, string> = {
  'champions-doubles':
    `Pokémon Champions (2026 standalone competitive platform, Regulation Set M-D). Format: Double Battles (Bring 6, Pick 4, Level 50). Key mechanic: Mega Evolution (one per battle; requires Mega Stone). Uses 66 total Stat Points (max 32 per stat). No Terastallization or Dynamax. ${CHAMPIONS_EXCLUSIONS} Pick ALL teammates and counters ONLY from the real Champions M-D roster such as: ${CHAMPIONS_LEGAL_POOL}.`,
  'champions-singles':
    `Pokémon Champions (2026 standalone competitive platform, Regulation Set M-D). Format: Single Battles (Bring 6, Pick 3, Level 50). Key mechanic: Mega Evolution (one per battle; requires Mega Stone). Uses 66 total Stat Points (max 32 per stat). ${CHAMPIONS_EXCLUSIONS} Pick ALL teammates and counters ONLY from the real Champions M-D roster such as: ${CHAMPIONS_LEGAL_POOL}.`,
  great:
    'Pokémon GO Battle League — Open Great League. CP Cap: 1500. All Pokémon types allowed. 3v3 real-time format with 2 shields per player. Prioritize stat product (low Attack, high Defense/HP IVs), energy pacing, move counting, safe swap utility, and current meta staples like Clodsire, Azumarill, Mandibuzz, Feraligatr, Gastrodon, Annihilape, Talonflame, Wigglytuff, Dunsparce, Diggersby.',
  ultra:
    'Pokémon GO Battle League — Open Ultra League. CP Cap: 2500. All types allowed. Bulk-heavy 3v3 format with 2 shields. Prioritize XL bulk picks and coverage against Giratina Altered, Cresselia, Skeledirge, Tapu Fini, Virizion, Feraligatr, Zygarde Complete, Annihilape, Ampharos, Poliwrath, Bellibolt.',
  master:
    'Pokémon GO Battle League — Open Master League. No CP Cap. Lv 50/51 maxed hundos (15/15/15 IVs). High stat power meta featuring Zygarde Complete, Necrozma Dusk Mane, Necrozma Dawn Wings, Palkia Origin, Dialga Origin, Ho-Oh, Landorus Therian, Rhyperior, Mewtwo, Primarina, Florges, Kyogre, Yveltal, Zacian, Zamazenta.',
  holiday:
    'Pokémon GO Battle League — Holiday Cup (Great League Edition, 1500 CP cap). Allowed types: Normal, Ice, Fairy, Flying, and Ghost (dual-types permitted if at least one type matches). Top staples include Mimikyu, Froslass, Drifblim, Wigglytuff, Alolan Ninetales, Dunsparce, Vigoroth, Diggersby, Greedent, Furret, Charizard, Talonflame, Shadow Abomasnow, Mandibuzz. Only recommend teammates and counters legal under this cup.',
  halloween:
    'Pokémon GO Battle League — Halloween Cup (Great League Edition, 1500 CP cap). Allowed types: Poison, Bug, Ghost, Dark, and Fairy. Top staples include Clodsire, Azumarill, Mandibuzz, Toxapex, Greninja, Golbat, Alolan Ninetales, Skeledirge, Drapion, Golurk, Malamar, Wigglytuff, Charjabug. Only recommend legal teammates and counters.',
  love:
    'Pokémon GO Battle League — Love Cup (Great League Edition, 1500 CP cap). Only red and pink Pokémon are eligible. Top staples include Medicham, Clefable, Lickitung, Ariados, Talonflame, Charizard, Scolipede, Alomomola, Magcargo, Milotic, Wigglytuff, Scizor, Slowbro. Only recommend legal teammates and counters.',
  fantasy:
    'Pokémon GO Battle League — Fantasy Cup (Great League Edition, 1500 CP cap). Allowed types: Dragon, Steel, and Fairy. Meta revolves around Azumarill, Tapu Fini, Turtonator, Empoleon, Lucario, Alolan Sandslash, Weezing Galarian, Cobalion, Ferrothorn, Flygon, Altaria, Dragonair, Registeel. Only recommend legal teammates and counters.',
  little:
    'Pokémon GO Battle League — Little Cup (500 CP cap). Must be able to evolve and never have evolved before (standard Little Cup rules). Meta staples include Bronzor, Wynaut, Cottonee, Deino, Marill, Ducklett, Wooper, Smeargle/Shuckle excluded if banned. Only recommend legal Little Cup Pokémon.',
  sunshine:
    'Pokémon GO Battle League — Sunshine Cup (Great League Edition, 1500 CP cap). Allowed types: Normal, Fire, Grass, and Ground. Top staples include Diggersby, Talonflame, Charizard, Gligar, Swampert, Whiscash, Gastrodon, Vigoroth, Dunsparce, Serperior, Jumpluff, Skeledirge, Turtonator. Only recommend legal teammates and counters.',
  retro:
    'Pokémon GO Battle League — Retro Cup (Great League Edition, 1500 CP cap). Dark, Steel, and Fairy types are BANNED (dual-types containing any of those are ineligible). Staples include Froslass, Altaria, Lickitung, Feraligatr, Clodsire (without Dark/Steel/Fairy—legal!), Talonflame, Dragonair, Gligar, Trevenant, Annihilape, Cresselia. Only recommend legal teammates and counters.',
  catch:
    'Pokémon GO Battle League — Catch Cup (Great League Edition, 1500 CP cap). Only Pokémon caught during the current GBL season are eligible (Mythicals often restricted depending on season). Focus on accessible, high-value spawns and easy builds like Clodsire, Feraligatr, Gastrodon, Mandibuzz, Wigglytuff, Dunsparce, Talonflame, Annihilape, Skeledirge.',
  evolution:
    'Pokémon GO Battle League — Evolution Cup (Great League Edition, 1500 CP cap). Only middle-stage evolutions (have evolved once and can evolve again) are eligible. Staples include Vigoroth, Dragonair, Golbat, Haunter, Zweilous, Dusclops, Hakamo-o, Arctibax, Charjabug, Chansey, Sealeo, Machoke. Only recommend legal middle-stage teammates and counters.',
};

interface CacheEntry {
  data: Record<string, unknown>;
  expiresAt: number;
}

const guideCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const unfenced = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  try {
    return JSON.parse(unfenced) as Record<string, unknown>;
  } catch {
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error('Could not parse structured guide JSON from model output.');
  }
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/guide', async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const game = body.game === 'champions' ? 'champions' : body.game === 'gbl' ? 'gbl' : null;
    const subFormat = typeof body.subFormat === 'string' ? body.subFormat.trim().toLowerCase() : '';
    const pokemon = typeof body.pokemon === 'string' ? body.pokemon.trim().slice(0, 80) : '';
    const battleStyle = body.battleStyle === 'singles' ? 'singles' : 'doubles';
    const variant = typeof body.variant === 'string' ? body.variant.trim().slice(0, 30) : '';

    if (!game || !pokemon) {
      res.status(400).json({ error: 'Please select a game format and a Pokémon.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'API key is not configured. Check your Settings > Secrets panel.' });
      return;
    }

    const formatKey = game === 'champions' ? `champions-${battleStyle}` : (subFormat || 'great');
    const formatContext = FORMAT_CONTEXT[formatKey] ?? FORMAT_CONTEXT.great;
    const cacheKey = `${game}|${formatKey}|${variant.toLowerCase()}|${pokemon.toLowerCase()}`;
    const cached = guideCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.data);
      return;
    }

    const systemInstruction = [
      'You are an expert competitive Pokémon analyst covering Pokémon Champions (VGC Doubles & Singles with Mega Evolution) and Pokémon GO Battle League (Great, Ultra, Master, and Special Cups).',
      'Return strictly factual, concise JSON matching the schema — zero fluff.',
      'eligibilityStatus must be one of: "Meta Staple", "Strong Pick", "Niche Option", "Off-Meta", "Ineligible in Format". If ineligible in a restricted cup, explain briefly in eligibilityNote.',
      'For GO Battle League: moveset has 3 items (1 category="Fast" + 2 category="Charged"). Set isLegacy=true for Elite TM/exclusive moves. Fill build.recommendedForm ("Normal", "Shadow", or "Either"), build.optimalIvs, and build.targetCpAndLevel.',
      'For Pokémon Champions: moveset has 4 items (category: "Physical", "Special", or "Status"). Fill build.ability, build.heldItem, build.nature, and build.statPoints ({ hp, atk, def, spa, spd, spe }) summing to EXACTLY 66 Stat Points with max 32 per stat (e.g. sweeper: { hp: 2, atk: 0, def: 0, spa: 32, spd: 0, spe: 32 }; bulky pivot: { hp: 32, atk: 0, def: 14, spa: 0, spd: 18, spe: 2 }).',
      'Include 4 legal teammates (1 short synergy sentence each), 4 legal counters (pressure: "Hard Counter", "Soft Counter", or "Check" + 1 short howToPlay sentence each), and 1 tight strategy.gameplan paragraph (2–3 crisp sentences total). Keep every move reason to 1 short sentence.',
    ].join(' ');

    const variantClause =
      game === 'gbl' && variant
        ? `Form focus: ${variant}.`
        : game === 'champions'
        ? `Battle format: ${battleStyle === 'doubles' ? 'Singles (3v3)' : 'Doubles (4v4)'}.`
        : '';

    const prompt = [
      `Analyze "${pokemon}" for:`,
      formatContext,
      variantClause,
    ]
      .filter(Boolean)
      .join('\n');

    const runInteraction = async () => {
      const interaction = await Promise.race([
        ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          system_instruction: systemInstruction,
          input: prompt,
          generation_config: {
            thinking_level: 'minimal',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: guideSchema,
          },
          store: false,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('UPSTREAM_TIMEOUT')), 15000)
        ),
      ]);

      const outputText = interaction.output_text;
      if (!outputText) {
        throw new Error('EMPTY_OUTPUT');
      }
      return normalizeGuide(extractJsonObject(outputText), game, pokemon);
    };

    let parsed: Record<string, unknown>;
    try {
      parsed = await runInteraction();
    } catch (firstErr) {
      const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
      if (
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('403') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('429')
      ) {
        throw firstErr;
      }
      parsed = await runInteraction();
    }

    const result = {
      ...parsed,
      game,
      formatName:
        game === 'champions'
          ? `Pokémon Champions · ${battleStyle === 'doubles' ? 'Doubles' : 'Singles'}`
          : getFormatLabel(formatKey),
      battleStyle: game === 'champions' ? battleStyle : undefined,
      variant: game === 'gbl' && variant ? variant : undefined,
      generatedAt: new Date().toISOString(),
    };

    guideCache.set(cacheKey, {
      data: result,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Guide generation error:', message);
    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
      res.status(403).json({
        error: 'Unable to authenticate with the strategy service. Please verify your API key in Settings > Secrets.',
      });
      return;
    }
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      res.status(429).json({
        error: 'Request limit reached. Please wait a moment and try again.',
      });
      return;
    }
    res.status(500).json({
      error: 'Could not generate this matchup guide right now. Please try again.',
    });
  }
});

function getFormatLabel(key: string): string {
  const labels: Record<string, string> = {
    great: 'Great League',
    ultra: 'Ultra League',
    master: 'Master League',
    holiday: 'Holiday Cup',
    halloween: 'Halloween Cup',
    love: 'Love Cup',
    fantasy: 'Fantasy Cup',
    little: 'Little Cup',
    sunshine: 'Sunshine Cup',
    retro: 'Retro Cup',
    catch: 'Catch Cup',
    evolution: 'Evolution Cup',
  };
  return labels[key] ?? 'Great League';
}

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Battle Codex server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
