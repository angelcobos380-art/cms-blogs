import { describe, expect, it } from 'vitest';
import { DEFAULT_TEMPLATE_TOKENS } from '../schemas/template.schema';
import { checkTemplateContrast, contrastRatio } from './contrast';

describe('contrast utils', () => {
  it('computes high contrast for black on white', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBe(21);
  });

  it('flags low contrast combinations below 4.5', () => {
    const lowContrastTokens = {
      ...DEFAULT_TEMPLATE_TOKENS,
      colors: {
        ...DEFAULT_TEMPLATE_TOKENS.colors,
        text: '#777777',
        background: '#888888',
      },
    };
    const checks = checkTemplateContrast(lowContrastTokens);
    const textCheck = checks.find((c) => c.id === 'text');
    expect(textCheck?.pass).toBe(false);
  });
});
