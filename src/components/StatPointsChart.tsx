import type { StatPoints } from '../types';

interface NatureEffect {
  up: keyof StatPoints;
  down: keyof StatPoints;
}

const NATURE_EFFECTS: Record<string, NatureEffect | null> = {
  Hardy: null,
  Lonely: { up: 'atk', down: 'def' },
  Brave: { up: 'atk', down: 'spe' },
  Adamant: { up: 'atk', down: 'spa' },
  Naughty: { up: 'atk', down: 'spd' },
  Bold: { up: 'def', down: 'atk' },
  Docile: null,
  Relaxed: { up: 'def', down: 'spe' },
  Impish: { up: 'def', down: 'spa' },
  Lax: { up: 'def', down: 'spd' },
  Timid: { up: 'spe', down: 'atk' },
  Hasty: { up: 'spe', down: 'def' },
  Serious: null,
  Jolly: { up: 'spe', down: 'spa' },
  Naive: { up: 'spe', down: 'spd' },
  Modest: { up: 'spa', down: 'atk' },
  Mild: { up: 'spa', down: 'def' },
  Quiet: { up: 'spa', down: 'spe' },
  Bashful: null,
  Rash: { up: 'spa', down: 'spd' },
  Calm: { up: 'spd', down: 'atk' },
  Gentle: { up: 'spd', down: 'def' },
  Sassy: { up: 'spd', down: 'spe' },
  Careful: { up: 'spd', down: 'spa' },
  Quirky: null,
};

const STAT_ROWS: Array<{ key: keyof StatPoints; label: string; shortLabel: string }> = [
  { key: 'hp', label: 'HP', shortLabel: 'HP' },
  { key: 'atk', label: 'Attack', shortLabel: 'Atk' },
  { key: 'def', label: 'Defense', shortLabel: 'Def' },
  { key: 'spa', label: 'Sp. Atk', shortLabel: 'SpA' },
  { key: 'spd', label: 'Sp. Def', shortLabel: 'SpD' },
  { key: 'spe', label: 'Speed', shortLabel: 'Spe' },
];

const MAX_PER_STAT = 32;
const TOTAL_POOL = 66;

export function getNatureEffect(nature?: string): NatureEffect | null {
  if (!nature) return null;
  const cleaned = nature.trim().split(/\s+/)[0];
  const key = cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
  return NATURE_EFFECTS[key] ?? null;
}

export function formatNatureSummary(nature?: string): string | null {
  const effect = getNatureEffect(nature);
  if (!effect) return null;
  const upLabel = STAT_ROWS.find((s) => s.key === effect.up)?.label ?? effect.up;
  const downLabel = STAT_ROWS.find((s) => s.key === effect.down)?.label ?? effect.down;
  return `+${upLabel} / −${downLabel}`;
}

/**
 * Fallback parser so legacy string spreads (either 66-point SP or 510-point EVs)
 * convert cleanly into the 66-point / max-32 Champions format.
 */
export function resolveStatPoints(statPoints?: StatPoints, evSpread?: string): StatPoints | null {
  let base: StatPoints | null = null;

  if (statPoints) {
    base = {
      hp: Math.max(0, Number(statPoints.hp) || 0),
      atk: Math.max(0, Number(statPoints.atk) || 0),
      def: Math.max(0, Number(statPoints.def) || 0),
      spa: Math.max(0, Number(statPoints.spa) || 0),
      spd: Math.max(0, Number(statPoints.spd) || 0),
      spe: Math.max(0, Number(statPoints.spe) || 0),
    };
  } else if (evSpread) {
    const parsed: StatPoints = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    const regex = /(\d+)\s*(hp|atk|attack|def|defense|spa|sp\.?\s*a(?:tk)?|spd|sp\.?\s*d(?:ef)?|spe|speed)/gi;
    let match: RegExpExecArray | null;
    let matched = false;
    while ((match = regex.exec(evSpread)) !== null) {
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
    if (matched) base = parsed;
  }

  if (!base) return null;

  const keys: Array<keyof StatPoints> = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  const values = keys.map((k) => base![k]);
  const sum = values.reduce((a, b) => a + b, 0);
  const maxVal = Math.max(...values);

  // Convert legacy 510/252 EV scale into Champions 66/32 Stat Points
  if (sum > TOTAL_POOL || maxVal > MAX_PER_STAT) {
    for (const k of keys) {
      const ev = base[k];
      base[k] = ev <= 0 ? 0 : Math.min(MAX_PER_STAT, Math.floor((ev - 4) / 8) + 1);
    }
  } else {
    for (const k of keys) {
      base[k] = Math.min(MAX_PER_STAT, Math.round(base[k]));
    }
  }

  // Ensure exact cap <= 66
  let adjustedSum = keys.reduce((acc, k) => acc + base![k], 0);
  while (adjustedSum > TOTAL_POOL) {
    const largest = keys.reduce((best, k) => (base![k] > base![best] ? k : best), keys[0]);
    if (base[largest] <= 0) break;
    base[largest] -= 1;
    adjustedSum -= 1;
  }

  return base;
}

export function formatStatPointsSummary(points: StatPoints): string {
  return STAT_ROWS.filter((row) => points[row.key] > 0)
    .map((row) => `${points[row.key]} ${row.shortLabel}`)
    .join(' / ');
}

interface StatPointsChartProps {
  statPoints?: StatPoints;
  evSpread?: string;
  nature?: string;
}

export function StatPointsChart({ statPoints, evSpread, nature }: StatPointsChartProps) {
  const resolved = resolveStatPoints(statPoints, evSpread);
  const natureEffect = getNatureEffect(nature);

  if (!resolved) {
    return null;
  }

  const totalUsed = STAT_ROWS.reduce((sum, row) => sum + resolved[row.key], 0);
  const remaining = Math.max(0, TOTAL_POOL - totalUsed);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-0.5">
          <h4 className="font-display text-lg font-semibold text-slate-900">
            Stat Point allocation
          </h4>
          <p className="text-xs text-slate-500">
            Champions uses 66 total Stat Points (max 32 per stat)
          </p>
        </div>
        <div className="font-mono text-xs tabular-nums text-slate-700">
          <span className="font-semibold text-slate-900">{totalUsed}</span>
          <span className="text-slate-400"> / {TOTAL_POOL} pts</span>
          {remaining > 0 && (
            <span className="text-slate-500 ml-2">({remaining} open)</span>
          )}
        </div>
      </div>

      <div className="space-y-2.5" role="list" aria-label="Stat point distribution out of 32 max per stat">
        {STAT_ROWS.map((row) => {
          const value = resolved[row.key];
          const pct = Math.min(100, (value / MAX_PER_STAT) * 100);
          const isBoosted = natureEffect?.up === row.key;
          const isLowered = natureEffect?.down === row.key;

          const barColor = value > 0 ? 'bg-blue-700' : 'bg-transparent';

          return (
            <div
              key={row.key}
              role="listitem"
              className="grid grid-cols-[92px_1fr_54px] sm:grid-cols-[110px_1fr_64px] items-center gap-3"
            >
              {/* Stat Name + Nature Modifier */}
              <div className="flex items-center justify-between gap-1 text-xs sm:text-sm min-w-0">
                <span className={value > 0 ? 'font-semibold text-slate-900' : 'text-slate-500'}>
                  {row.label}
                </span>
                {isBoosted && (
                  <span
                    className="font-mono text-[11px] font-semibold text-emerald-700 shrink-0"
                    title="Boosted by nature (+10%)"
                  >
                    +10%
                  </span>
                )}
                {isLowered && (
                  <span
                    className="font-mono text-[11px] font-semibold text-rose-700 shrink-0"
                    title="Lowered by nature (−10%)"
                  >
                    −10%
                  </span>
                )}
              </div>

              {/* Horizontal Track with subtle quarter ticks (8 / 16 / 24 / 32) */}
              <div className="relative h-5 rounded-md bg-slate-100 overflow-hidden">
                {[25, 50, 75].map((tick) => (
                  <span
                    key={tick}
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 w-px bg-white/80 pointer-events-none z-10"
                    style={{ left: `${tick}%` }}
                  />
                ))}
                <div
                  className={`h-full rounded-md transition-all duration-300 ${barColor}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Numeric Allocation Readout */}
              <div className="text-right font-mono text-xs tabular-nums whitespace-nowrap">
                <span className={value > 0 ? 'font-semibold text-slate-900' : 'text-slate-400'}>
                  {value}
                </span>
                <span className="text-slate-400">/{MAX_PER_STAT}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Subtle Axis Scale Row */}
      <div className="grid grid-cols-[92px_1fr_54px] sm:grid-cols-[110px_1fr_64px] items-center gap-3 -mt-1">
        <div />
        <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 tabular-nums px-0.5">
          <span>0</span>
          <span>8</span>
          <span>16</span>
          <span>24</span>
          <span>32</span>
        </div>
        <div />
      </div>
    </div>
  );
}
