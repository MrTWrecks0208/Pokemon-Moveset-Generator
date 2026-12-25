import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type {
  ChampionsBattleStyle,
  GameMode,
  GblLeagueId,
  GuideResponse,
  SavedGuideRecord,
} from './types';
import { ASSETS, getFormatById } from './data/catalog';
import { Header } from './components/Header';
import { FormatControls } from './components/FormatControls';
import { FormatShowcase } from './components/FormatShowcase';
import { GuideDossier } from './components/GuideDossier';
import { SavedView } from './components/SavedView';

const STORAGE_SAVED_KEY = 'battle-codex-saved-v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<'builder' | 'formats' | 'saved' | 'about'>('builder');
  const [game, setGame] = useState<GameMode>('gbl');
  const [battleStyle, setBattleStyle] = useState<ChampionsBattleStyle>('doubles');
  const [gblLeague, setGblLeague] = useState<GblLeagueId>('holiday');
  const [gblVariant, setGblVariant] = useState<'Auto' | 'Normal' | 'Shadow'>('Auto');

  const [selectedPokemon, setSelectedPokemon] = useState<string>('');
  const [guide, setGuide] = useState<GuideResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [savedGuides, setSavedGuides] = useState<SavedGuideRecord[]>(() =>
    loadJson<SavedGuideRecord[]>(STORAGE_SAVED_KEY, [])
  );

  const searchInputRef = useRef<HTMLInputElement>(null);
  const dossierRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const memoryCacheRef = useRef<Map<string, GuideResponse>>(new Map());

  const activeFormat = useMemo(
    () => getFormatById(game, game === 'champions' ? battleStyle : gblLeague),
    [game, battleStyle, gblLeague]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedGuides));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedGuides]);

  const buildCacheKey = useCallback(
    (targetGame: GameMode, sub: string, style: ChampionsBattleStyle, variant: string, pokemon: string) =>
      `${targetGame}|${targetGame === 'champions' ? style : sub}|${targetGame === 'gbl' ? variant : ''}|${pokemon.trim().toLowerCase()}`,
    []
  );

  const fetchGuide = useCallback(
    async (
      targetPokemon: string,
      opts?: {
        gameOverride?: GameMode;
        styleOverride?: ChampionsBattleStyle;
        leagueOverride?: GblLeagueId;
        variantOverride?: 'Auto' | 'Normal' | 'Shadow';
        scrollToDossier?: boolean;
      }
    ) => {
      const cleaned = targetPokemon.trim();
      if (!cleaned) return;

      const targetGame = opts?.gameOverride ?? game;
      const targetStyle = opts?.styleOverride ?? battleStyle;
      const targetLeague = opts?.leagueOverride ?? gblLeague;
      const targetVariant = opts?.variantOverride ?? gblVariant;

      setActiveSection('builder');
      setSelectedPokemon(cleaned);
      setError(null);

      const cacheKey = buildCacheKey(targetGame, targetLeague, targetStyle, targetVariant, cleaned);
      const cached = memoryCacheRef.current.get(cacheKey);

      if (opts?.scrollToDossier !== false && dossierRef.current) {
        const top = dossierRef.current.getBoundingClientRect().top + window.scrollY - 88;
        if (window.scrollY > top + 40 || window.scrollY < top - 320) {
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
      }

      if (cached) {
        setGuide(cached);
        setIsLoading(false);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      let timedOut = false;
      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 25000);

      setIsLoading(true);
      setGuide(null);

      try {
        const response = await fetch('/api/guide', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            game: targetGame,
            subFormat: targetGame === 'gbl' ? targetLeague : targetStyle,
            battleStyle: targetGame === 'champions' ? targetStyle : undefined,
            variant: targetGame === 'gbl' && targetVariant !== 'Auto' ? targetVariant : undefined,
            pokemon: cleaned,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || 'Could not load this guide right now.');
        }

        const typedGuide = data as GuideResponse;
        memoryCacheRef.current.set(cacheKey, typedGuide);
        setGuide(typedGuide);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') {
          if (timedOut) {
            setError('This lookup took too long to respond. Please try again.');
          }
          return;
        }
        const message = err instanceof Error ? err.message : 'Something went wrong loading this guide.';
        setError(message);
      } finally {
        window.clearTimeout(timeoutId);
        if (abortRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    [game, battleStyle, gblLeague, gblVariant, buildCacheKey]
  );

  const handleChangeGame = (nextGame: GameMode) => {
    if (nextGame === game) return;
    setGame(nextGame);
    if (selectedPokemon) {
      fetchGuide(selectedPokemon, {
        gameOverride: nextGame,
        styleOverride: battleStyle,
        leagueOverride: gblLeague,
        scrollToDossier: false,
      });
    }
  };

  const handleChangeBattleStyle = (nextStyle: ChampionsBattleStyle) => {
    if (nextStyle === battleStyle && game === 'champions') return;
    setBattleStyle(nextStyle);
    if (selectedPokemon && game === 'champions') {
      fetchGuide(selectedPokemon, {
        gameOverride: 'champions',
        styleOverride: nextStyle,
        scrollToDossier: false,
      });
    }
  };

  const handleChangeGblLeague = (nextLeague: GblLeagueId) => {
    if (nextLeague === gblLeague && game === 'gbl') return;
    setGblLeague(nextLeague);
    if (selectedPokemon && game === 'gbl') {
      fetchGuide(selectedPokemon, {
        gameOverride: 'gbl',
        leagueOverride: nextLeague,
        scrollToDossier: false,
      });
    }
  };

  const handleSelectFormatFromDirectory = (
    targetGame: GameMode,
    sub: GblLeagueId | ChampionsBattleStyle
  ) => {
    setGame(targetGame);
    if (targetGame === 'champions') {
      setBattleStyle(sub as ChampionsBattleStyle);
    } else {
      setGblLeague(sub as GblLeagueId);
    }
    setSelectedPokemon('');
    setGuide(null);
    setError(null);
    setActiveSection('builder');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentSaveId = useMemo(() => {
    if (!guide) return '';
    return buildCacheKey(
      guide.game,
      guide.game === 'gbl' ? gblLeague : battleStyle,
      battleStyle,
      gblVariant,
      guide.pokemon
    );
  }, [guide, gblLeague, battleStyle, gblVariant, buildCacheKey]);

  const isCurrentSaved = useMemo(
    () => savedGuides.some((s) => s.id === currentSaveId),
    [savedGuides, currentSaveId]
  );

  const handleToggleSave = () => {
    if (!guide) return;
    if (isCurrentSaved) {
      setSavedGuides((prev) => prev.filter((s) => s.id !== currentSaveId));
      return;
    }
    const record: SavedGuideRecord = {
      id: currentSaveId,
      game: guide.game,
      subFormat: guide.game === 'gbl' ? gblLeague : battleStyle,
      formatLabel: activeFormat.name,
      battleStyle: guide.battleStyle,
      variant: guide.game === 'gbl' ? gblVariant : undefined,
      pokemon: guide.pokemon,
      types: guide.types,
      dexNumber: guide.dexNumber,
      roleHeadline: guide.roleHeadline,
      savedAt: new Date().toISOString(),
      guide,
    };
    setSavedGuides((prev) => [record, ...prev]);
  };

  const handleOpenSaved = (record: SavedGuideRecord) => {
    setGame(record.game);
    if (record.game === 'champions') {
      setBattleStyle(record.battleStyle ?? 'doubles');
    } else {
      setGblLeague(record.subFormat as GblLeagueId);
      setGblVariant((record.variant as 'Auto' | 'Normal' | 'Shadow') ?? 'Auto');
    }
    setSelectedPokemon(record.pokemon);
    setGuide(record.guide);
    setError(null);
    setIsLoading(false);
    setActiveSection('builder');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFocusSearch = () => {
    setActiveSection('builder');
    requestAnimationFrame(() => {
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => searchInputRef.current?.focus(), 200);
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900">
      <Header
        activeSection={activeSection}
        savedCount={savedGuides.length}
        onNavigate={(section) => {
          setActiveSection(section);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onFocusSearch={handleFocusSearch}
      />

      <main className="flex-1 max-w-[1080px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Compact Editorial Hero Split (shown when on Builder landing without an active dossier) */}
        {activeSection === 'builder' && !selectedPokemon && !isLoading && !error && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-4">
              <p className="text-xs font-medium text-slate-500">
                Pokémon Champions · GO Battle League · Special Cups
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Competitive movesets, built for every format
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
                Switch between Pokémon Champions and GO Battle League—including Great, Ultra, Master, and rotating cups like Holiday Cup—to get optimal movesets, best teammates, key counters, and practical match strategy.
              </p>
            </div>
            <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-full bg-slate-100">
              <img
                src={ASSETS.heroArena}
                alt="Architectural tabletop competitive battle stadium with cobalt court lines"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>
          </section>
        )}

        {/* Format & Pokémon Selection Toolbar (visible on Builder and Formats) */}
        {(activeSection === 'builder' || activeSection === 'formats') && (
          <FormatControls
            game={game}
            battleStyle={battleStyle}
            gblLeague={gblLeague}
            activeFormat={activeFormat}
            selectedPokemonName={selectedPokemon}
            isLoading={isLoading}
            searchInputRef={searchInputRef}
            onChangeGame={handleChangeGame}
            onChangeBattleStyle={handleChangeBattleStyle}
            onChangeGblLeague={handleChangeGblLeague}
            onSelectPokemon={(name) => fetchGuide(name)}
          />
        )}

        {/* Builder Workspace (centered full-width under controls) */}
        {activeSection === 'builder' && (
          <div ref={dossierRef} className="min-w-0 space-y-6">
            {selectedPokemon || isLoading || error ? (
              <>
                <GuideDossier
                  guide={guide}
                  isLoading={isLoading}
                  error={error}
                  pokemonLabel={selectedPokemon}
                  formatLabel={activeFormat.name}
                  isSaved={isCurrentSaved}
                  onToggleSave={handleToggleSave}
                  onPivotPokemon={(name) => fetchGuide(name)}
                  onRetry={() => fetchGuide(selectedPokemon, { scrollToDossier: false })}
                  onBackToOverview={() => {
                    setSelectedPokemon('');
                    setGuide(null);
                    setError(null);
                  }}
                />
                {!isLoading && !error && guide && (
                  <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                    <span>
                      Viewing {guide.pokemon} in {guide.formatName}. Switch format controls above to compare builds.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPokemon('');
                        setGuide(null);
                        setError(null);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      Browse all picks
                    </button>
                  </div>
                )}
              </>
            ) : (
              <FormatShowcase
                game={game}
                activeFormat={activeFormat}
                onSelectPokemon={(name) => fetchGuide(name)}
                onSelectFormat={handleSelectFormatFromDirectory}
              />
            )}
          </div>
        )}

        {/* Formats Directory View */}
        {activeSection === 'formats' && (
          <FormatShowcase
            game={game}
            activeFormat={activeFormat}
            showDirectory
            onSelectPokemon={(name) => fetchGuide(name)}
            onSelectFormat={handleSelectFormatFromDirectory}
          />
        )}

        {/* Saved Builds View */}
        {activeSection === 'saved' && (
          <SavedView
            savedGuides={savedGuides}
            onOpenSaved={handleOpenSaved}
            onRemoveSaved={(id) => setSavedGuides((prev) => prev.filter((s) => s.id !== id))}
            onStartBuilding={() => setActiveSection('builder')}
          />
        )}

        {/* About View */}
        {activeSection === 'about' && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8 max-w-3xl mx-auto">
            <div className="space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                About Battle Codex
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Battle Codex is a focused strategy reference for competitive Pokémon players moving between Pokémon Champions and Pokémon GO Battle League.
              </p>
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-200">
              <div className="py-5 space-y-1.5">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Pokémon Champions coverage
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Covers both Doubles (VGC, Bring 6 Pick 4) and Singles (Bring 6 Pick 3) at Level 50, including Mega Evolution Stone options, optimal abilities, natures, EV spreads, redirection/speed-control synergies, and Mega pacing advice.
                </p>
              </div>
              <div className="py-5 space-y-1.5">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  GO Battle League &amp; Special Cups
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Supports Great League (1500 CP), Ultra League (2500 CP), Master League (uncapped), plus rotating special cups including Holiday Cup, Halloween Cup, Love Cup, Fantasy Cup, Little Cup, Sunshine Cup, Retro Cup, Catch Cup, and Evolution Cup. Guides highlight Fast and Charged moves, Elite TM/Legacy labels, rank-1 PvP IV targets, and Normal vs Shadow comparisons.
                </p>
              </div>
              <div className="py-5 space-y-1.5">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Core pivoting &amp; saved builds
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Click any recommended teammate or counter inside a dossier to pivot immediately into its build for the same format. Bookmark favorite builds to keep them stored locally in your browser.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1080px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Battle Codex · Competitive Pokémon reference guide</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => {
                setActiveSection('formats');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-slate-900 cursor-pointer"
            >
              Formats
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection('saved');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-slate-900 cursor-pointer"
            >
              Saved builds
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection('about');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-slate-900 cursor-pointer"
            >
              About
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
