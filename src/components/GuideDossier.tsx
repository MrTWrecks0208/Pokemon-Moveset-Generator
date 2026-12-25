import { Bookmark, ArrowRight, RotateCcw, AlertCircle, ShieldAlert } from 'lucide-react';
import type { GuideResponse } from '../types';
import { ASSETS, findPokemonByName } from '../data/catalog';
import { CategoryGlyph, SpeciesEmblem, TypeGlyph, TypeLine } from './TypeEmblem';
import { StatPointsChart, formatNatureSummary } from './StatPointsChart';

interface GuideDossierProps {
  guide: GuideResponse | null;
  isLoading: boolean;
  error: string | null;
  pokemonLabel: string;
  formatLabel: string;
  isSaved: boolean;
  onToggleSave: () => void;
  onPivotPokemon: (name: string) => void;
  onRetry: () => void;
  onBackToOverview: () => void;
}

export function GuideDossier({
  guide,
  isLoading,
  error,
  pokemonLabel,
  formatLabel,
  isSaved,
  onToggleSave,
  onPivotPokemon,
  onRetry,
  onBackToOverview,
}: GuideDossierProps) {
  if (isLoading) {
    return (
      <article
        aria-busy="true"
        aria-label={`Loading guide for ${pokemonLabel}`}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-slate-200/80 animate-pulse shrink-0" />
          <div className="space-y-2.5 flex-1">
            <div className="h-6 w-48 bg-slate-200/90 rounded animate-pulse" />
            <div className="h-3.5 w-36 bg-slate-200/70 rounded animate-pulse" />
          </div>
        </div>
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-11 w-full bg-slate-100/90 rounded-lg animate-pulse" />
          ))}
        </div>
        <p className="text-xs text-slate-500">
          Loading {pokemonLabel} for {formatLabel}…
        </p>
      </article>
    );
  }

  if (error) {
    return (
      <section role="alert" className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Couldn’t load {pokemonLabel}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{error}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Try again
              </button>
              <button
                type="button"
                onClick={onBackToOverview}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!guide) return null;

  const isIneligible = guide.eligibilityStatus === 'Ineligible in Format';
  const entryMeta = findPokemonByName(guide.pokemon);
  const displayDex = guide.dexNumber || entryMeta?.dex || 0;

  const pressureLabelColor = (pressure: string) => {
    if (pressure === 'Hard Counter') return 'text-red-700';
    if (pressure === 'Soft Counter') return 'text-amber-700';
    return 'text-slate-500';
  };

  // Combine strategy cleanly into one tight, easy-to-read paragraph block
  const strategySentences = [
    guide.strategy.gameplan,
    guide.strategy.positioning,
    guide.strategy.resourceManagement,
  ]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(' ');

  return (
    <article className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Compact Header */}
      <header className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-slate-50 via-white to-slate-100">
        <img
          src={ASSETS.dossierTexture}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/80 to-white/70 pointer-events-none"
        />

        <div className="relative p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <SpeciesEmblem name={guide.pokemon} dex={displayDex} types={guide.types} size="lg" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{guide.formatName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">#{String(displayDex).padStart(3, '0')}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 truncate">
                {guide.pokemon}
              </h2>
              <TypeLine types={guide.types} size="sm" />
            </div>
          </div>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onToggleSave}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                isSaved
                  ? 'bg-blue-700 border-blue-700 text-white hover:bg-blue-800'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Only show eligibility alert if ineligible in a special cup */}
      {isIneligible && (
        <div className="mx-6 sm:mx-7 mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200/80 flex items-start gap-2.5 text-sm text-red-900">
          <ShieldAlert className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="font-semibold">Not eligible in {guide.formatName}:</strong>{' '}
            {guide.eligibilityNote}
          </span>
        </div>
      )}

      <div className="p-6 sm:p-7 space-y-8">
        {/* 1. Best Moveset (+ Side-by-side Stat Point Allocation for Champions) */}
        <section aria-labelledby="moveset-heading">
          {guide.game === 'champions' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Held item & Ability + Best Moveset */}
              <div className="lg:col-span-6 space-y-4">
                {(guide.build.heldItem || guide.build.ability) && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-slate-700 pb-3 border-b border-slate-200">
                    {guide.build.heldItem && (
                      <span>
                        <span className="text-slate-500">Held item:</span>{' '}
                        <strong className="font-semibold text-slate-900">{guide.build.heldItem}</strong>
                      </span>
                    )}
                    {guide.build.ability && (
                      <span>
                        <span className="text-slate-500">Ability:</span>{' '}
                        <strong className="font-semibold text-slate-900">{guide.build.ability}</strong>
                      </span>
                    )}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 id="moveset-heading" className="font-display text-lg font-semibold text-slate-900">
                      Best moveset
                    </h3>
                    <span className="text-xs text-slate-500">4 moves</span>
                  </div>

                  <ul className="divide-y divide-slate-100 border-t border-b border-slate-200">
                    {guide.moveset.map((move) => (
                      <li key={`${move.category}-${move.name}`} className="py-3 space-y-1">
                        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <TypeGlyph type={move.type} size={13} className="shrink-0" />
                            <span className="text-sm font-semibold text-slate-900">{move.name}</span>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 whitespace-nowrap">
                            <span className="text-slate-400">{move.type}</span>
                            <span className="text-slate-300" aria-hidden="true">·</span>
                            <CategoryGlyph category={move.category} size={13} className="shrink-0" />
                            <span>{move.category}</span>
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed pl-[21px]">
                          {move.reason}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right Column: Nature + Stat Point Allocation */}
              <div className="lg:col-span-6 space-y-4">
                {guide.build.nature && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-slate-700 pb-3 border-b border-slate-200">
                    <span>
                      <span className="text-slate-500">Nature:</span>{' '}
                      <strong className="font-semibold text-slate-900">{guide.build.nature}</strong>
                      {formatNatureSummary(guide.build.nature) && (
                        <span className="font-mono text-xs text-slate-500 ml-1">
                          ({formatNatureSummary(guide.build.nature)})
                        </span>
                      )}
                    </span>
                  </div>
                )}

                <StatPointsChart
                  statPoints={guide.build.statPoints}
                  evSpread={guide.build.evSpread}
                  nature={guide.build.nature}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 id="moveset-heading" className="font-display text-lg font-semibold text-slate-900">
                  Best moveset
                </h3>
                <span className="text-xs text-slate-500">1 Fast · 2 Charged</span>
              </div>

              <ul className="divide-y divide-slate-100 border-t border-b border-slate-200">
                {guide.moveset.map((move) => (
                  <li key={`${move.category}-${move.name}`} className="py-3 space-y-1">
                    <div className="flex items-center gap-2">
                      <TypeGlyph type={move.type} size={13} />
                      <span className="text-sm font-semibold text-slate-900">{move.name}</span>
                      <span className="text-xs text-slate-400">
                        {move.type} · {move.category}
                        {move.isLegacy ? ' · Elite TM' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed pl-[21px]">
                      {move.reason}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-700 pt-1">
                {guide.build.recommendedForm && (
                  <span>
                    <span className="text-slate-500">Form:</span>{' '}
                    <strong className="font-semibold text-slate-900">
                      {guide.build.recommendedForm}
                    </strong>
                  </span>
                )}
                {guide.build.optimalIvs && (
                  <span>
                    <span className="text-slate-500">Best IVs:</span>{' '}
                    <strong className="font-mono font-semibold text-slate-900 tabular-nums">
                      {guide.build.optimalIvs}
                    </strong>
                  </span>
                )}
                {guide.build.targetCpAndLevel && (
                  <span>
                    <span className="text-slate-500">Target:</span>{' '}
                    <strong className="font-mono font-semibold text-slate-900 tabular-nums">
                      {guide.build.targetCpAndLevel}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          )}
        </section>

        {/* 2. Best Teammates */}
        <section aria-labelledby="teammates-heading" className="space-y-3.5 pt-2 border-t border-slate-100">
          <h3 id="teammates-heading" className="font-display text-lg font-semibold text-slate-900">
            Best teammates
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            {guide.teammates.map((partner) => {
              const meta = findPokemonByName(partner.name);
              return (
                <button
                  key={partner.name}
                  type="button"
                  onClick={() => onPivotPokemon(partner.name)}
                  className="group flex items-start gap-3 text-left py-2 border-b border-slate-100 hover:border-blue-300 transition-colors cursor-pointer"
                >
                  <SpeciesEmblem
                    name={partner.name}
                    dex={meta?.dex ?? 0}
                    types={partner.types}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                        {partner.name}
                      </span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-700 shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                    <TypeLine types={partner.types} size="sm" />
                    <p className="text-xs text-slate-600 leading-relaxed pt-0.5">
                      {partner.synergy}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Key Counters */}
        <section aria-labelledby="counters-heading" className="space-y-3.5 pt-2 border-t border-slate-100">
          <h3 id="counters-heading" className="font-display text-lg font-semibold text-slate-900">
            Counters
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            {guide.counters.map((counter) => {
              const meta = findPokemonByName(counter.name);
              return (
                <button
                  key={counter.name}
                  type="button"
                  onClick={() => onPivotPokemon(counter.name)}
                  className="group flex items-start gap-3 text-left py-2 border-b border-slate-100 hover:border-blue-300 transition-colors cursor-pointer"
                >
                  <SpeciesEmblem
                    name={counter.name}
                    dex={meta?.dex ?? 0}
                    types={counter.types}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                        {counter.name}
                      </span>
                      <span
                        className={`text-[11px] font-medium whitespace-nowrap ${pressureLabelColor(
                          counter.pressure
                        )}`}
                      >
                        {counter.pressure}
                      </span>
                    </div>
                    <TypeLine types={counter.types} size="sm" />
                    <p className="text-xs text-slate-600 leading-relaxed pt-0.5">
                      {counter.howToPlay}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Strategy */}
        <section aria-labelledby="strategy-heading" className="space-y-2.5 pt-2 border-t border-slate-100">
          <h3 id="strategy-heading" className="font-display text-lg font-semibold text-slate-900">
            Strategy
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            {strategySentences}
          </p>
        </section>
      </div>
    </article>
  );
}
