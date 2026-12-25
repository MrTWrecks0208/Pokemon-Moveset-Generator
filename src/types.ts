export type GameMode = 'champions' | 'gbl';
export type ChampionsBattleStyle = 'doubles' | 'singles';
export type PokemonType =
  | 'Normal'
  | 'Fire'
  | 'Water'
  | 'Electric'
  | 'Grass'
  | 'Ice'
  | 'Fighting'
  | 'Poison'
  | 'Ground'
  | 'Flying'
  | 'Psychic'
  | 'Bug'
  | 'Rock'
  | 'Ghost'
  | 'Dragon'
  | 'Dark'
  | 'Steel'
  | 'Fairy';

export type GblLeagueId =
  | 'great'
  | 'ultra'
  | 'master'
  | 'holiday'
  | 'halloween'
  | 'love'
  | 'fantasy'
  | 'little'
  | 'sunshine'
  | 'retro'
  | 'catch'
  | 'evolution';

export interface FormatDefinition {
  id: GblLeagueId | 'champions-doubles' | 'champions-singles';
  game: GameMode;
  name: string;
  shortName: string;
  capLabel: string;
  category: 'Core' | 'Special Cup';
  allowedTypes?: PokemonType[];
  summary: string;
  rulesNote: string;
  featuredPokemon: string[];
}

export interface PokemonEntry {
  dex: number;
  name: string;
  types: PokemonType[];
  region?: string;
  isMega?: boolean;
  isShadowEligible?: boolean;
}

export interface MoveRecommendation {
  name: string;
  type: PokemonType;
  category: 'Fast' | 'Charged' | 'Physical' | 'Special' | 'Status';
  powerOrEnergy: string;
  role: string;
  reason: string;
  isLegacy?: boolean;
}

export interface PartnerRecommendation {
  name: string;
  types: PokemonType[];
  role: string;
  synergy: string;
}

export interface CounterRecommendation {
  name: string;
  types: PokemonType[];
  pressure: 'Hard Counter' | 'Soft Counter' | 'Check';
  threat: string;
  howToPlay: string;
}

export interface StatPoints {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface GuideResponse {
  pokemon: string;
  dexNumber: number;
  types: PokemonType[];
  game: GameMode;
  formatName: string;
  battleStyle?: ChampionsBattleStyle;
  variant?: string;
  eligibilityStatus: 'Meta Staple' | 'Strong Pick' | 'Niche Option' | 'Off-Meta' | 'Ineligible in Format';
  eligibilityNote: string;
  roleHeadline: string;
  overview: string;
  build: {
    // Champions fields
    ability?: string;
    heldItem?: string;
    nature?: string;
    statPoints?: StatPoints;
    evSpread?: string;
    megaNote?: string;
    // GBL fields
    recommendedForm?: 'Normal' | 'Shadow' | 'Either';
    formNote?: string;
    optimalIvs?: string;
    targetCpAndLevel?: string;
    primaryRole?: 'Lead' | 'Safe Swap' | 'Closer' | 'Pivot' | 'Corebreaker' | 'Support' | 'Sweeper';
  };
  moveset: MoveRecommendation[];
  alternateMoves: Array<{
    name: string;
    type: PokemonType;
    replaces: string;
    whenToUse: string;
  }>;
  teammates: PartnerRecommendation[];
  counters: CounterRecommendation[];
  strategy: {
    gameplan: string;
    positioning: string;
    resourceManagement: string;
    matchupTips: string[];
    teamArchetypes: string[];
  };
  generatedAt: string;
}

export interface SavedGuideRecord {
  id: string;
  game: GameMode;
  subFormat: string;
  formatLabel: string;
  battleStyle?: ChampionsBattleStyle;
  variant?: string;
  pokemon: string;
  types: PokemonType[];
  dexNumber: number;
  roleHeadline: string;
  savedAt: string;
  guide: GuideResponse;
}
