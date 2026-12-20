/** The aubergine black behind everything, also used as dark text on light colors. Keep in sync with --color-ink in globals.css. */
export const INK = "#14101f";
const WHITE = "#ffffff";
const BLACK = "#000000";
const AA_TEXT = 4.5;

/** Archivo is also the body font, so the heading version is set wide and heavy. */
export const DISPLAY_FONTS = {
  archivo: { family: "var(--font-archivo)", weight: "800", stretch: "125%" },
  bricolage: { family: "var(--font-bricolage)", weight: "800", stretch: "100%" },
  bebas: { family: "var(--font-bebas)", weight: "400", stretch: "100%" },
} as const;

export type DisplayFont = keyof typeof DISPLAY_FONTS;
export type Theme = { accent: string; displayFont: DisplayFont };

export const DEFAULT_THEME: Theme = { accent: "#ffd60a", displayFont: "archivo" };

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #rrggbb colors, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * Text color that meets WCAG AA on the given background.
 * Pure black is the last resort: for any color, black or white always reaches 4.5:1.
 */
export function readableTextOn(background: string): string {
  return (
    [INK, WHITE].find((text) => contrastRatio(background, text) >= AA_TEXT) ?? BLACK
  );
}

/** The accent comes from the admin and ends up in a style attribute, so only #rrggbb is accepted. */
export function themeToCssVars(theme: Theme): Record<`--${string}`, string> {
  const accent = /^#[0-9a-f]{6}$/i.test(theme.accent)
    ? theme.accent.toLowerCase()
    : DEFAULT_THEME.accent;

  const font = DISPLAY_FONTS[theme.displayFont] ?? DISPLAY_FONTS.archivo;

  return {
    "--accent": accent,
    "--on-accent": readableTextOn(accent),
    "--accent-on-ink": contrastRatio(accent, INK) >= AA_TEXT ? accent : WHITE,
    "--display-font": font.family,
    "--display-weight": font.weight,
    "--display-stretch": font.stretch,
  };
}
