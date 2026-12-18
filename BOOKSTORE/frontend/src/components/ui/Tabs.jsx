import { motion } from 'motion/react';

export function Tabs({ tabs, activeTab, onChange, layoutId = 'active-tab-pill' }) {
  return (
    <div className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-ivory-dark/70 p-1">
      {tabs.map((tab) => {
        const isActive = tab.value === activeTab;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={`relative inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              isActive ? 'text-white' : 'text-slate-muted hover:text-slate'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-md bg-violet shadow-xs"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
