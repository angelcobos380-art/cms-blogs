import type { TemplateTokens } from '../types/template.types';

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  return null;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const fg = hexToRgb(foregroundHex);
  const bg = hexToRgb(backgroundHex);
  if (!fg || !bg) return 0;

  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 10) / 10;
}

export interface ContrastCheck {
  id: string;
  label: string;
  ratio: number;
  pass: boolean;
}

export function checkTemplateContrast(tokens: TemplateTokens): ContrastCheck[] {
  const pairs = [
    { id: 'text', label: 'Texto / Fondo', fg: tokens.colors.text, bg: tokens.colors.background },
    {
      id: 'muted',
      label: 'Secundario / Fondo',
      fg: tokens.colors.textMuted,
      bg: tokens.colors.background,
    },
    { id: 'link', label: 'Enlaces / Fondo', fg: tokens.colors.link, bg: tokens.colors.background },
  ];

  return pairs.map((pair) => {
    const ratio = contrastRatio(pair.fg, pair.bg);
    return {
      id: pair.id,
      label: pair.label,
      ratio,
      pass: ratio >= 4.5,
    };
  });
}
