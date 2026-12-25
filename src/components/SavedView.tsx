import { ArrowRight, Trash2 } from 'lucide-react';
import type { SavedGuideRecord } from '../types';
import { SpeciesEmblem, TypeLine } from './TypeEmblem';

interface SavedViewProps {
  savedGuides: SavedGuideRecord[];
  onOpenSaved: (record: SavedGuideRecord) => void;
  onRemoveSaved: (id: string) => void;
  onStartBuilding: () => void;
}

export function SavedView({
  savedGuides,
  onOpenSaved,
  onRemoveSaved,
  onStartBuilding,
}: SavedViewProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Saved builds
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Builds you bookmark stay saved on this browser for quick reference between matches.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 tabular-nums">
          {savedGuides.length} {savedGuides.length === 1 ? 'build' : 'builds'}
        </span>
      </div>

      {savedGuides.length === 0 ? (
        <div className="py-12 text-center space-y-4">
          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              No saved builds yet
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Select Pokémon Champions or a GO Battle League cup, analyze a Pokémon, and save the dossier to keep your core movesets handy.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartBuilding}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
          >
            <span>Browse meta picks</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {savedGuides.map((record) => (
            <div
              key={record.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <button
                type="button"
                onClick={() => onOpenSaved(record)}
                className="flex items-center gap-3.5 text-left min-w-0 flex-1 group cursor-pointer"
              >
                <SpeciesEmblem
                  name={record.pokemon}
                  dex={record.dexNumber}
                  types={record.types}
                  size="md"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {record.pokemon}
                    </span>
                    <span className="text-xs text-slate-500">· {record.formatLabel}</span>
                    {record.variant && record.variant !== 'Auto' && (
                      <span className="text-xs text-slate-500">· {record.variant}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <TypeLine types={record.types} size="sm" />
                    <span aria-hidden="true" className="text-slate-300 text-xs">
                      ·
                    </span>
                    <span className="text-xs text-slate-600 truncate">{record.roleHeadline}</span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0 pl-14 sm:pl-0">
                <button
                  type="button"
                  onClick={() => onOpenSaved(record)}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Open
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveSaved(record.id)}
                  aria-label={`Remove ${record.pokemon} saved build`}
                  className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
