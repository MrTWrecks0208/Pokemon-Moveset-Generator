import { ArrowRight } from 'lucide-react';
import type { ChampionsBattleStyle, FormatDefinition, GameMode, GblLeagueId } from '../types';
import { ASSETS, CHAMPIONS_FORMATS, GBL_FORMATS, findPokemonByName } from '../data/catalog';
import { SpeciesEmblem, TypeLine } from './TypeEmblem';

interface FormatShowcaseProps {
  game: GameMode;
  activeFormat: FormatDefinition;
  showDirectory?: boolean;
  onSelectPokemon: (name: string) => void;
  onSelectFormat: (game: GameMode, subFormat: GblLeagueId | ChampionsBattleStyle) => void;
}

export function FormatShowcase({
  game,
  activeFormat,
  showDirectory = false,
  onSelectPokemon,
  onSelectFormat,
}: FormatShowcaseProps) {
  return (
    <div className="space-y-10">
      {/* Top Format Picks Grid */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-100 pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{game === 'champions' ? 'Pokémon Champions' : 'GO Battle League'}</span>
              <span aria-hidden="false">·</span>
              <span className="font-mono tabular-nums">{activeFormat.capLabel}</span>
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {activeFormat.name} meta picks
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              {activeFormat.summary}
            </p>
          </div>
          <p className="text-xs text-slate-500 max-w-xs sm:text-right leading-relaxed shrink-0">
            {activeFormat.rulesNote}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
          {activeFormat.featuredPokemon.map((name) => {
            const entry = findPokemonByName(name);
            const types = entry?.types ?? ['Normal'];
            const dex = entry?.dex ?? 0;
            return (
              <button
                key={name}
                type="button"
                onClick={() => onSelectPokemon(name)}
                className="group flex items-center justify-between gap-3 text-left py-2 border-b border-slate-100 hover:border-blue-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <SpeciesEmblem name={name} dex={dex} types={types} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                        {name}
                      </span>
                      {dex > 0 && (
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                          #{String(dex).padStart(3, '0')}
                        </span>
                      )}
                    </div>
                    <TypeLine types={types} size="sm" className="mt-0.5" />
                  </div>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-slate-300 group-hover:text-blue-700 group-hover:translate-x-0.5 transition-all shrink-0"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Two-Column Editorial Format Cards */}
      <section aria-label="Supported competitive formats" className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <button
          type="button"
          onClick={() => onSelectFormat('champions', 'doubles')}
          className="group bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden text-left flex flex-col transition-colors cursor-pointer"
        >
          <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100 relative">
            <img
              src={ASSETS.championsCard}
              alt="Tactical aluminum and sapphire glass battle tokens representing Pokémon Champions"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs text-slate-500">Doubles (VGC) · Singles · Mega Evolution</div>
              <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                Pokémon Champions
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Level 50 builds with Mega Stone timing, EV spreads, ability picks, and turn-by-turn Doubles or Singles gameplans.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
              <span>Explore Champions picks</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectFormat('gbl', 'holiday')}
          className="group bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden text-left flex flex-col transition-colors cursor-pointer"
        >
          <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100 relative">
            <img
              src={ASSETS.gblCard}
              alt="Minimalist outdoor battle skyway terrace representing Pokémon GO Battle League"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs text-slate-500">Great · Ultra · Master · Holiday Cup &amp; more</div>
              <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                GO Battle League
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Fast and Charged move recommendations, rank-1 PvP IV spreads, Shadow comparisons, and shield pacing across core and special cups.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
              <span>Explore Holiday Cup &amp; leagues</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </div>
        </button>
      </section>

      {/* Full Format Directory */}
      {showDirectory && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h3 className="font-display text-xl font-bold text-slate-900">All supported formats</h3>
            <p className="text-sm text-slate-600">
              Jump straight into any Pokémon Champions battle style, core league, or rotating special cup.
            </p>
          </div>

          <div className="divide-y divide-slate-100 border-t border-slate-200">
            {[...CHAMPIONS_FORMATS, ...GBL_FORMATS].map((fmt) => (
              <div
                key={fmt.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-sm text-slate-900">{fmt.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{fmt.capLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{fmt.category}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600">{fmt.rulesNote}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (fmt.game === 'champions') {
                      onSelectFormat('champions', fmt.id === 'champions-singles' ? 'singles' : 'doubles');
                    } else {
                      onSelectFormat('gbl', fmt.id as GblLeagueId);
                    }
                  }}
                  className="self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Open format</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
