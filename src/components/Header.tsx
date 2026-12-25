interface HeaderProps {
  activeSection: 'builder' | 'formats' | 'saved' | 'about';
  savedCount: number;
  onNavigate: (section: 'builder' | 'formats' | 'saved' | 'about') => void;
  onFocusSearch: () => void;
}

export function Header({ activeSection, savedCount, onNavigate, onFocusSearch }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1080px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('builder')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded"
        >
          Battle Codex
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {[
            { id: 'builder' as const, label: 'Builder' },
            { id: 'formats' as const, label: 'Formats' },
            { id: 'saved' as const, label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved' },
            { id: 'about' as const, label: 'About' },
          ].map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded ${
                  isActive ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onFocusSearch}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            Analyze Pokémon
          </button>
        </div>
      </div>

      {/* Compact mobile nav row */}
      <nav className="flex md:hidden items-center gap-5 px-4 pb-2.5 overflow-x-auto no-scrollbar text-xs font-medium border-t border-slate-100 pt-2">
        {[
          { id: 'builder' as const, label: 'Builder' },
          { id: 'formats' as const, label: 'Formats' },
          { id: 'saved' as const, label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved' },
          { id: 'about' as const, label: 'About' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`whitespace-nowrap shrink-0 cursor-pointer py-0.5 ${
              activeSection === item.id
                ? 'text-blue-700 font-semibold'
                : 'text-slate-600'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
