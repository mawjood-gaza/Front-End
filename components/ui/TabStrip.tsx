export type TabStripItem<K extends string> = {
  key: K;
  label: string;
  count?: number;
};

export function TabStrip<K extends string>({
  tabs,
  active: activeKey,
  ariaLabel,
  onChange,
}: {
  tabs: TabStripItem<K>[];
  active: K;
  ariaLabel: string;
  onChange: (key: K) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="scrollbar-none flex w-full items-center gap-1 overflow-x-auto border-b border-border-subtle"
    >
      {tabs.map((tab) => {
        const active = activeKey === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={`relative inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 px-3.5 text-label whitespace-nowrap transition-colors ${
              active
                ? "text-text-primary"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span className={active ? "text-text-primary" : "text-text-secondary"}>
                {tab.count}
              </span>
            )}
            {active && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-action-primary" />
            )}
          </button>
        );
      })}
    </div>
  );
}
