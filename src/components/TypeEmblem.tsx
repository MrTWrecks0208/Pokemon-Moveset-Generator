import type { MoveRecommendation, PokemonType } from '../types';
import { TYPE_STYLES } from '../data/catalog';

interface TypeGlyphProps {
  type: PokemonType;
  size?: number;
  className?: string;
}

/**
 * Minimal crisp geometric icon per elemental type (no emojis, consistent 16x16 grid).
 */
export function TypeGlyph({ type, size = 12, className = '' }: TypeGlyphProps) {
  const color = TYPE_STYLES[type]?.dot ?? '#64748B';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {type === 'Fire' && (
        <path d="M8.5 1.8c.4 2.3-1.2 3.4-1.2 5.2 0 .9.6 1.6 1.5 1.6 1.3 0 2.1-1.3 1.7-2.9 1.6 1.2 2.5 2.9 2.5 4.6 0 2.5-2 4.5-5 4.5s-5-2-5-4.7c0-2.8 2.2-5 5.5-8.3Z" fill={color} />
      )}
      {type === 'Water' && (
        <path d="M8 1.8C6 5 3.3 7.6 3.3 10.2a4.7 4.7 0 0 0 9.4 0C12.7 7.6 10 5 8 1.8Z" fill={color} />
      )}
      {type === 'Electric' && (
        <path d="M9.4 1.5 3.5 9h4l-.9 5.5L12.5 7h-4l.9-5.5Z" fill={color} />
      )}
      {type === 'Grass' && (
        <path d="M13.2 2.4C7.8 2.4 3.4 5.5 2.8 11.4c-.1.7.4 1.2 1.1 1.1 5.9-.6 9.3-4.9 9.3-10.1Z" fill={color} />
      )}
      {type === 'Ice' && (
        <path d="M8 1.6v12.8M2.5 4.8l11 6.4M13.5 4.8l-11 6.4" stroke={color} strokeWidth="2" strokeLinecap="round" />
      )}
      {type === 'Fighting' && (
        <path d="M4.2 5.5h7.6l1 3.8-3.4 4.2H6.6L3.2 9.3l1-3.8Z" fill={color} />
      )}
      {type === 'Poison' && (
        <path d="M8 2.2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm-2.5 11.4a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm5 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Z" fill={color} />
      )}
      {type === 'Ground' && (
        <path d="M1.8 12.2 6.2 4.5l3 4.8 1.8-2.6 3.2 5.5H1.8Z" fill={color} />
      )}
      {type === 'Flying' && (
        <path d="M2.2 11.5c2.2-5 6.8-8.2 11.6-8.4-1.6 3-4.4 5.4-7.6 6.2 2 .3 4 .1 5.6-.7-1.6 2.9-5 4.5-9.6 2.9Z" fill={color} />
      )}
      {type === 'Psychic' && (
        <path d="M8 2.8a5.2 5.2 0 1 0 0 10.4 5.2 5.2 0 0 0 0-10.4Zm0 2.7a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z" fill={color} />
      )}
      {type === 'Bug' && (
        <path d="M8 3.2c-2.2 0-3.8 2.3-3.8 5.2S5.8 13.6 8 13.6s3.8-2.3 3.8-5.2S10.2 3.2 8 3.2ZM2.5 7h2.3M11.2 7h2.3M2.8 10.5h2M11.2 10.5h2" stroke={color} strokeWidth="1.6" strokeLinecap="round" fill={color} fillOpacity="0.2" />
      )}
      {type === 'Rock' && (
        <path d="M4.6 3.2h6.8l2.4 4.8-3.4 5.2H5.6L2.2 8l2.4-4.8Z" fill={color} />
      )}
      {type === 'Ghost' && (
        <path d="M8 2.2c-2.8 0-4.8 2.1-4.8 5v6.4l2.1-1.5 1.3 1.5L8 12.1l1.4 1.5 1.3-1.5 2.1 1.5V7.2c0-2.9-2-5-4.8-5Zm-1.6 5.1a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Zm3.2 0a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z" fill={color} />
      )}
      {type === 'Dragon' && (
        <path d="M8 1.8 13 6l-1.8 7.5L8 11.2l-3.2 2.3L3 6l5-4.2Z" fill={color} />
      )}
      {type === 'Dark' && (
        <path d="M11.2 2.4a5.8 5.8 0 1 0 2.4 8.5 4.8 4.8 0 0 1-2.4-8.5Z" fill={color} />
      )}
      {type === 'Steel' && (
        <path d="M8 1.9 13.3 5v6L8 14.1 2.7 11V5L8 1.9Zm0 3.2L5.5 6.5v3L8 10.9l2.5-1.4v-3L8 5.1Z" fill={color} />
      )}
      {type === 'Fairy' && (
        <path d="M8 1.5 9.8 6l4.7 2-4.7 2L8 14.5 6.2 10 1.5 8l4.7-2L8 1.5Z" fill={color} />
      )}
      {type === 'Normal' && (
        <circle cx="8" cy="8" r="4.8" stroke={color} strokeWidth="2.2" />
      )}
    </svg>
  );
}

interface CategoryGlyphProps {
  category: MoveRecommendation['category'];
  size?: number;
  className?: string;
}

/**
 * Crisp geometric icon matching classic move category symbols:
 * Physical (impact burst), Special (concentric rings), Status (split disc).
 */
export function CategoryGlyph({ category, size = 13, className = '' }: CategoryGlyphProps) {
  if (category === 'Physical') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <path
          d="M8 1.2 9.9 5.2l4.4-.9-2.2 3.8 2.9 3.3-4.5-.2L8 14.8l-2.5-3.6-4.5.2 2.9-3.3-2.2-3.8 4.4.9L8 1.2Z"
          fill="#C2410C"
        />
        <circle cx="8" cy="8.2" r="2.2" fill="#FDE68A" />
      </svg>
    );
  }

  if (category === 'Special') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <circle cx="8" cy="8" r="6" stroke="#2563EB" strokeWidth="1.7" />
        <circle cx="8" cy="8" r="3.4" stroke="#2563EB" strokeWidth="1.5" />
        <circle cx="8" cy="8" r="1.4" fill="#2563EB" />
      </svg>
    );
  }

  if (category === 'Status') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <circle cx="8" cy="8" r="6" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.4" />
        <path d="M8 2a6 6 0 0 1 0 12 3 3 0 0 1 0-6 3 3 0 0 0 0-6Z" fill="#64748B" />
      </svg>
    );
  }

  return null;
}

interface TypeLineProps {
  types: PokemonType[];
  className?: string;
  size?: 'sm' | 'md';
}

/**
 * Clean unboxed inline type metadata separated by typographic dots (zero pill clutter).
 */
export function TypeLine({ types, className = '', size = 'sm' }: TypeLineProps) {
  return (
    <span className={`inline-flex items-center gap-2 flex-wrap ${className}`}>
      {types.map((t, idx) => (
        <span key={t} className="inline-flex items-center gap-1.5">
          {idx > 0 && (
            <span aria-hidden="true" className="text-slate-300 text-xs">
              /
            </span>
          )}
          <TypeGlyph type={t} size={size === 'sm' ? 11 : 13} />
          <span
            className={
              size === 'sm'
                ? 'text-xs font-medium tracking-tight'
                : 'text-sm font-medium tracking-tight'
            }
            style={{ color: TYPE_STYLES[t]?.text ?? '#334155' }}
          >
            {t}
          </span>
        </span>
      ))}
    </span>
  );
}

interface SpeciesEmblemProps {
  name: string;
  dex: number;
  types: PokemonType[];
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Crisp architectural monogram emblem using real elemental colors and National Dex numeral.
 * Replaces fragile external sprite URLs so imagery never breaks.
 */
export function SpeciesEmblem({ name, dex, types, size = 'md' }: SpeciesEmblemProps) {
  const primary = TYPE_STYLES[types[0] ?? 'Normal'];
  const secondary = TYPE_STYLES[types[1] ?? types[0] ?? 'Normal'];
  const cleanInitials = name
    .replace(/^(Mega|Alolan|Galarian|Hisuian|Paldean|Shadow)\s+/i, '')
    .slice(0, 2)
    .toUpperCase();

  const dimensions =
    size === 'sm'
      ? 'w-9 h-9 rounded-lg text-xs'
      : size === 'lg'
      ? 'w-16 h-16 sm:w-20 sm:h-20 rounded-xl text-2xl'
      : 'w-11 h-11 rounded-lg text-sm';

  return (
    <div
      className={`${dimensions} relative shrink-0 flex items-center justify-center font-display font-bold tracking-tight select-none overflow-hidden border`}
      style={{
        background:
          types.length > 1
            ? `linear-gradient(135deg, ${primary.softBg} 0%, ${secondary.bg} 100%)`
            : primary.softBg,
        borderColor: primary.border,
        color: primary.text,
      }}
      aria-hidden="true"
    >
      <span className="leading-none">{cleanInitials}</span>
      {size === 'lg' && dex > 0 && (
        <span
          className="absolute bottom-1 right-1.5 font-mono text-[10px] font-medium opacity-70 tabular-nums"
          style={{ color: primary.text }}
        >
          {String(dex).padStart(3, '0')}
        </span>
      )}
    </div>
  );
}
