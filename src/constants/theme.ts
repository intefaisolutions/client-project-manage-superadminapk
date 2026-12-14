// ─── Super Admin Monochromatic Enterprise Theme ──────────────────────────────
// Inspired by the Web Super Admin Panel: Minimalist, Corporate, Modern, Premium.
// ─────────────────────────────────────────────────────────────────────────────

export const PALETTE = {
  // Monochromatic Core
  black: '#0A0A0A',
  charcoal: '#171717',
  darkGrey: '#262626',
  mediumGrey: '#404040',
  mutedGrey: '#737373',
  lightGrey: '#A3A3A3',
  subtleBorder: '#E5E5E5',
  cardBorder: '#EEEEEE',
  softBg: '#F5F5F5',
  lightBg: '#F7F7F7',
  pureWhite: '#FFFFFF',

  // Accent / Status (Subtle & Professional, strictly for semantic badges)
  activePillBg: '#171717',
  activePillText: '#FFFFFF',
  inactivePillBg: '#F5F5F5',
  inactivePillText: '#525252',

  statusActiveBg: '#F0FDF4',
  statusActiveText: '#15803D',
  statusActiveBorder: '#BBF7D0',

  statusInactiveBg: '#FEF2F2',
  statusInactiveText: '#B91C1C',
  statusInactiveBorder: '#FECACA',

  // Focus & Highlights
  accent: '#171717',
  accentSubtle: '#F0F0F0',
};

export const COLORS = {
  // Backward-compatible mappings updated to monochromatic enterprise values
  primary: '#171717',            // Solid Charcoal Black
  primaryHover: '#262626',
  secondary: '#404040',          // Medium Grey
  gradientStart: '#171717',      // Dark Neutral for sleek subtle transitions
  gradientEnd: '#262626',        // Dark Neutral
  background: '#F7F7F7',         // Clean Enterprise Light Grey
  white: '#FFFFFF',
  textDark: '#171717',           // Primary Text (High Contrast)
  textMuted: '#737373',          // Secondary Muted Text
  textLight: '#A3A3A3',          // Placeholder / Subtle text
  inputBg: '#FFFFFF',            // Crisp White Input
  inputBorder: '#E5E5E5',        // Subtle Grey Border
  inputBorderFocus: '#171717',    // Focus High Contrast Border
  error: '#DC2626',              // Semantic Red for errors
  errorBg: '#FEF2F2',
  successBg: '#F0FDF4',
  successText: '#15803D',
  successBorder: '#BBF7D0',
  cardBg: '#FFFFFF',
  cardBorder: '#EBEBEB',
  badgeBg: '#F0F0F0',
  badgeText: '#171717',
  disabledBtn: '#D4D4D4',
  border: '#E5E5E5',
  mutedBg: '#F5F5F5',
  activeBg: '#EAEAEA',
};

export const TYPOGRAPHY = {
  fontFamily: undefined, // Uses native system font (San Francisco on iOS, Roboto on Android)
  sizes: {
    xs: 11,
    sm: 13,
    base: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    display: 28,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    black: '800' as const,
  },
};

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  drawer: {
    shadowColor: '#000',
    shadowOffset: { width: 8, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 16,
  },
};
