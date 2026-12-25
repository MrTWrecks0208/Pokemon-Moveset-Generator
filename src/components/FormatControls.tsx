import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ArrowRight, X } from 'lucide-react';
import type { ChampionsBattleStyle, FormatDefinition, GameMode, GblLeagueId, PokemonEntry } from '../types';
import { GBL_FORMATS, POKEMON_ROSTER, isEligibleInFormat } from '../data/catalog';
import { SpeciesEmblem, TypeLine } from './TypeEmblem';

interface FormatControlsProps {
  game: GameMode;
  battleStyle: ChampionsBattleStyle;
  gblLeague: GblLeagueId;
  activeFormat: FormatDefinition;
  selectedPokemonName: string;
  isLoading: boolean;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onChangeGame: (game: GameMode) => void;
  onChangeBattleStyle: (style: ChampionsBattleStyle) => void;
  onChangeGblLeague: (league: GblLeagueId) => void;
  onSelectPokemon: (name: string) => void;
}

export function FormatControls({
  game,
  battleStyle,
  gblLeague,
  activeFormat,
  selectedPokemonName,
  isLoading,
  searchInputRef,
  onChangeGame,
  onChangeBattleStyle,
  onChangeGblLeague,
  onSelectPokemon,
}: FormatControlsProps) {
  const [query, setQuery] = useState(selectedPokemonName);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(selectedPokemonName);
  }, [selectedPokemonName]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const coreGblFormats = useMemo(() => GBL_FORMATS.filter((f) => f.category === 'Core'), []);
  const specialGblFormats = useMemo(() => GBL_FORMATS.filter((f) => f.category === 'Special Cup'), []);

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    let pool: PokemonEntry[];
    if (!trimmed) {
      // Prioritize format featured picks first
      const featuredSet = new Set(activeFormat.featuredPokemon.map((n) => n.toLowerCase()));
      const featured = activeFormat.featuredPokemon
        .map((n) => POKEMON_ROSTER.find((p) => p.name.toLowerCase() === n.toLowerCase()))
        .filter((p): p is PokemonEntry => Boolean(p));
      const others = POKEMON_ROSTER.filter((p) => !featuredSet.has(p.name.toLowerCase()) && isEligibleInFormat(p, activeFormat));
      pool = [...featured, ...others].slice(0, 10);
    } else {
      pool = POKEMON_ROSTER.filter(
        (p) =>
          (activeFormat.game !== 'champions' || isEligibleInFormat(p, activeFormat)) &&
          (p.name.toLowerCase().includes(trimmed) ||
            p.types.some((t) => t.toLowerCase().includes(trimmed)) ||
            String(p.dex).padStart(3, '0').includes(trimmed))
      )
        .sort((a, b) => {
          const aExact = a.name.toLowerCase().startsWith(trimmed) ? 0 : 1;
          const bExact = b.name.toLowerCase().startsWith(trimmed) ? 0 : 1;
          if (aExact !== bExact) return aExact - bExact;
          const aElig = isEligibleInFormat(a, activeFormat) ? 0 : 1;
          const bElig = isEligibleInFormat(b, activeFormat) ? 0 : 1;
          return aElig - bElig;
        })
        .slice(0, 10);
    }
    return pool;
  }, [query, activeFormat]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, activeFormat.id]);

  function handleSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    setIsOpen(false);
    onSelectPokemon(cleaned);
  }

  function handlePickSuggestion(name: string) {
    setQuery(name);
    setIsOpen(false);
    onSelectPokemon(name);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % Math.max(suggestions.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + Math.max(suggestions.length, 1)) % Math.max(suggestions.length, 1));
    } else if (e.key === 'Enter' && isOpen && suggestions[highlightedIndex]) {
      // Only override submit if user actively highlighted something different from empty or matches typed
      const typed = query.trim().toLowerCase();
      const pick = suggestions[highlightedIndex];
      if (!typed || pick.name.toLowerCase().includes(typed)) {
        e.preventDefault();
        handlePickSuggestion(pick.name);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  }

  return (
    <section
      id="builder-controls"
      aria-label="Format and Pokémon selection"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Row 1: Format Selector + Secondary Battle Mode / League Selector (Centered) */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-center gap-5 sm:gap-6">
        <div className="flex flex-col items-center space-y-1.5">
          <div className="text-xs font-medium text-slate-500">Format</div>
          <div
            role="tablist"
            aria-label="Format"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={game === 'champions'}
              onClick={() => onChangeGame('champions')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                game === 'champions'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pokémon Champions
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={game === 'gbl'}
              onClick={() => onChangeGame('gbl')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                game === 'gbl'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              GO Battle League
            </button>
          </div>
        </div>

        {/* Sub-selector for Champions Battle Style OR Core GBL Leagues */}
        {game === 'champions' ? (
          <div className="flex flex-col items-center space-y-1.5">
            <div className="text-xs font-medium text-slate-500">Battle mode</div>
            <div
              role="tablist"
              aria-label="Champions battle mode"
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={battleStyle === 'doubles'}
                onClick={() => onChangeBattleStyle('doubles')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  battleStyle === 'doubles'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Doubles (VGC)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={battleStyle === 'singles'}
                onClick={() => onChangeBattleStyle('singles')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  battleStyle === 'singles'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Singles
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-1.5">
            <div className="text-xs font-medium text-slate-500">League</div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div
                role="tablist"
                aria-label="Core GO Battle Leagues"
                className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
              >
                {coreGblFormats.map((fmt) => {
                  const id = fmt.id as GblLeagueId;
                  const active = gblLeague === id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onChangeGblLeague(id)}
                      className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {fmt.shortName}
                    </button>
                  );
                })}
              </div>

              <label className="sr-only" htmlFor="special-cup-select">
                Special Cup
              </label>
              <select
                id="special-cup-select"
                value={specialGblFormats.some((f) => f.id === gblLeague) ? gblLeague : ''}
                onChange={(e) => {
                  if (e.target.value) {
                    onChangeGblLeague(e.target.value as GblLeagueId);
                  }
                }}
                className={`h-10 px-3 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  specialGblFormats.some((f) => f.id === gblLeague)
                    ? 'bg-blue-50 border-blue-200 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <option value="">Special Cups…</option>
                {specialGblFormats.map((fmt) => (
                  <option key={fmt.id} value={fmt.id}>
                    {fmt.name} ({fmt.capLabel.replace(' Cap', '')})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Special cup quick-select row when in GBL */}
      {game === 'gbl' && (
        <div className="flex items-center justify-center flex-wrap gap-1.5 pt-3 border-t border-slate-100">
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0 mr-1">
            Special cups:
          </span>
          {specialGblFormats.map((fmt) => {
            const id = fmt.id as GblLeagueId;
            const active = gblLeague === id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => onChangeGblLeague(id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {fmt.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Row 2: Centered Pokémon Search Input */}
      <div className="pt-4 border-t border-slate-100 space-y-2.5">
        <div ref={containerRef} className="relative max-w-2xl mx-auto w-full">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onFocus={() => setIsOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setIsOpen(true);
                }}
                onKeyDown={handleKeyDown}
                placeholder={
                  game === 'champions'
                    ? 'Search any Pokémon or Mega (e.g. Incineroar, Mega Charizard Y)…'
                    : `Search any Pokémon for ${activeFormat.name} (e.g. ${activeFormat.featuredPokemon[0]})…`
                }
                aria-label="Search Pokémon"
                aria-expanded={isOpen}
                aria-autocomplete="list"
                className="w-full h-11 pl-10 pr-9 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('');
                    searchInputRef.current?.focus();
                    setIsOpen(true);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-700 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={!query.trim() || isLoading}
              className="h-11 px-5 inline-flex items-center gap-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <span>{isLoading ? 'Loading…' : 'Get Guide'}</span>
              {!isLoading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
            </button>
          </form>

          {/* Search dropdown */}
          {isOpen && (
            <div
              role="listbox"
              aria-label="Matching Pokémon"
              className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden max-h-[340px] overflow-y-auto"
            >
              {suggestions.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {suggestions.map((entry, index) => {
                    const eligible = isEligibleInFormat(entry, activeFormat);
                    const isHighlighted = index === highlightedIndex;
                    return (
                      <button
                        key={`${entry.dex}-${entry.name}`}
                        type="button"
                        role="option"
                        aria-selected={isHighlighted}
                        onMouseEnter={() => setHighlightedIndex(index)}
                        onClick={() => handlePickSuggestion(entry.name)}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                          isHighlighted ? 'bg-slate-50' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SpeciesEmblem name={entry.name} dex={entry.dex} types={entry.types} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900 truncate">
                                {entry.name}
                              </span>
                              <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                                #{String(entry.dex).padStart(3, '0')}
                              </span>
                            </div>
                            <TypeLine types={entry.types} size="sm" className="mt-0.5" />
                          </div>
                        </div>
                        <span
                          className={`text-xs whitespace-nowrap shrink-0 ${
                            eligible ? 'text-slate-400' : 'text-amber-700 font-medium'
                          }`}
                        >
                          {eligible ? (entry.isMega ? 'Mega' : '') : 'Restricted'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 text-sm text-slate-600 flex items-center justify-between gap-3">
                  <span>No preset match for “{query.trim()}”.</span>
                  <button
                    type="button"
                    onClick={() => handleSubmit()}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                  >
                    Analyze anyway →
                  </button>
                </div>
              )}
              {query.trim() && suggestions.length > 0 && !suggestions.some((s) => s.name.toLowerCase() === query.trim().toLowerCase()) && (
                <button
                  type="button"
                  onClick={() => handleSubmit()}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-blue-700 bg-blue-50/60 hover:bg-blue-50 border-t border-slate-100 cursor-pointer"
                >
                  Analyze custom entry: “{query.trim()}”
                </button>
              )}
            </div>
          )}
        </div>

        {/* Quiet Centered Active Format Summary */}
        <div className="flex items-center justify-center gap-2 text-xs text-slate-500 flex-wrap text-center">
          <span className="font-medium text-slate-700">{activeFormat.name}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{activeFormat.capLabel}</span>
          {activeFormat.allowedTypes && (
            <>
              <span aria-hidden="true">·</span>
              <span>{activeFormat.allowedTypes.join(', ')}</span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
