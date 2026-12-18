"use client";

import { THEMES, textureStyle, type ThemeId } from "@/lib/themes";

interface Props {
  value: ThemeId;
  onChange: (id: ThemeId) => void;
}

export default function ThemePicker({ value, onChange }: Props) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Theme</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {THEMES.map((t) => {
          const selected = t.id === value;
          const c = t.colors;
          const accent = `#${c.accent}`;
          return (
            <label
              key={t.id}
              className="group rp-lift cursor-pointer rounded-xl border-2 bg-white p-3 focus-within:ring-2 focus-within:ring-blue-500 dark:bg-neutral-950"
              style={{
                borderColor: selected ? accent : undefined,
                boxShadow: selected ? `0 0 0 3px ${accent}33` : undefined,
              }}
            >
              <input
                type="radio"
                name="theme"
                value={t.id}
                checked={selected}
                onChange={() => onChange(t.id)}
                className="sr-only"
              />
              <div
                className="relative mb-2 flex h-16 items-end gap-1.5 overflow-hidden rounded-md p-2"
                style={{
                  background: `#${c.bg}`,
                  border: `1px solid #${c.border}`,
                }}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={textureStyle(t)}
                />
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1 rounded px-1 text-[11px] font-bold leading-4"
                  style={{
                    color: accent,
                    border: `1px solid ${accent}`,
                    fontFamily: `${t.headingFont}, system-ui, sans-serif`,
                    background: `#${c.bg}`,
                  }}
                >
                  Aa
                </span>
                {[c.accent, c.accent2 ?? c.text, c.muted].map((color, i) => (
                  <span
                    key={i}
                    className="relative h-2 rounded-full transition-transform duration-200 group-hover:scale-y-150 group-hover:scale-x-110"
                    style={{
                      width: [32, 48, 24][i],
                      background: `#${color}`,
                      transitionDelay: `${i * 50}ms`,
                    }}
                  />
                ))}
              </div>
              <div className="text-sm font-medium">{t.name}</div>
              <div className="text-xs text-neutral-500">{t.blurb}</div>
              <div className="mt-1 text-[11px] font-medium" style={{ color: accent }}>
                {t.useFor}
              </div>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
