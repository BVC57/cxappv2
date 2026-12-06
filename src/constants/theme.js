import { Dimensions, PixelRatio, Platform } from "react-native";

const { width: WINDOW_WIDTH, height: WINDOW_HEIGHT } = Dimensions.get("window");

// Baseline mobile design dimensions (iPhone 14 / modern Android standard)
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

const rawScale = WINDOW_WIDTH / BASE_WIDTH;
// Clamp scaling so UI looks consistent and identical across small (320px), standard (390px), and large (430px+) phones
const RESPONSIVE_SCALE = Math.max(0.86, Math.min(1.08, rawScale));

/**
 * ============================================================================
 * CENTRAL THEME CONTROLS
 * Change values here to update fonts, colors, buttons, paddings, and margins
 * across EVERY screen in the mobile application from one single file.
 * ============================================================================
 */
export const THEME_CONTROLS = {
  // Global font adjustment: change fontScale (e.g. 1.08 / 0.92) or fontOffset (e.g. +2 / -2)
  fontScale: 1,
  fontOffset: 0,

  // Global spacing (padding / margin / gap) multiplier (e.g. 0.9 for tighter, 1.1 for looser)
  spacingScale: 1,

  // Global element sizing (buttons, inputs, icons, avatars) multiplier
  sizeScale: 1,

  // Global border radius multiplier
  radiusScale: 1
};

export const SCREEN_WIDTH = WINDOW_WIDTH;
export const SCREEN_HEIGHT = WINDOW_HEIGHT;
export const IS_SMALL_DEVICE = WINDOW_WIDTH < 360;
export const IS_LARGE_DEVICE = WINDOW_WIDTH >= 420;

/**
 * Responsive font size helper controlled by THEME_CONTROLS
 */
export const rf = (size) => {
  const scaled = size * RESPONSIVE_SCALE * THEME_CONTROLS.fontScale + THEME_CONTROLS.fontOffset;
  return Math.max(10, Math.round(PixelRatio.roundToNearestPixel(scaled)));
};

/**
 * Responsive spacing / padding / margin helper controlled by THEME_CONTROLS
 */
export const rs = (size) => {
  const scaled = size * RESPONSIVE_SCALE * THEME_CONTROLS.spacingScale;
  return Math.round(PixelRatio.roundToNearestPixel(scaled));
};

/**
 * Responsive component size (buttons, avatars, icons) helper controlled by THEME_CONTROLS
 */
export const rz = (size) => {
  const scaled = size * RESPONSIVE_SCALE * THEME_CONTROLS.sizeScale;
  return Math.round(PixelRatio.roundToNearestPixel(scaled));
};

/**
 * Responsive border radius helper controlled by THEME_CONTROLS
 */
export const rb = (size) => {
  if (size >= 999) return 999;
  const scaled = size * RESPONSIVE_SCALE * THEME_CONTROLS.radiusScale;
  return Math.round(PixelRatio.roundToNearestPixel(scaled));
};

/**
 * Responsive percentage width helper
 */
export const wp = (percent) => Math.round((WINDOW_WIDTH * percent) / 100);
export const hp = (percent) => Math.round((WINDOW_HEIGHT * percent) / 100);

/**
 * ============================================================================
 * CENTRAL COLOR PALETTE
 * ============================================================================
 */
export const colors = {
  // Brand & Primary
  primary: "#16a34a",
  primaryDark: "#15803d",
  primaryLight: "#22c55e",
  primarySoft: "#ecfdf3",
  primaryTint: "#dcfce7",
  primaryBorder: "#bbf7d0",

  // Page & Card Surfaces
  bg: "#f6fff8",
  bgAlt: "#fcfffd",
  card: "#ffffff",
  surface: "#f8fafc",
  surfaceSoft: "#f3fdf6",
  inputBg: "#ffffff",
  overlay: "rgba(15,23,42,0.52)",

  // Typography
  text: "#0f172a",
  textSecondary: "#334155",
  muted: "#64748b",
  placeholder: "#94a3b8",
  inverseText: "#ffffff",

  // Borders & Dividers
  border: "#d9f6e4",
  borderLight: "#e6f0e8",
  borderNeutral: "#e2e8f0",
  divider: "#edf2f7",

  // Semantic Status
  danger: "#e11d48",
  dangerLight: "#ef4444",
  dangerSoft: "#fff1f2",
  dangerText: "#b91c1c",
  warning: "#f59e0b",
  warningSoft: "#fff7ed",
  warningText: "#c2410c",
  info: "#2563eb",
  infoSoft: "#eff6ff",
  infoText: "#1d4ed8",
  purple: "#8b5cf6",
  purpleSoft: "#f5f3ff",
  successText: "#166534",

  // Header & Navigation
  headerBg: "rgba(255,255,255,0.96)",
  headerBorder: "#e4f2e8",
  tabBarBg: "#ffffff",
  tabBarBorder: "#e6f0e8",
  tabInactive: "#64748b"
};

/**
 * ============================================================================
 * CENTRAL FONT SIZES
 * ============================================================================
 */
export const fontSize = {
  xxs: rf(10),
  xs: rf(11),
  sm: rf(12),
  md: rf(13),
  base: rf(14),
  lg: rf(15),
  xl: rf(17),
  title: rf(19),
  heading: rf(22),
  hero: rf(25),
  display: rf(28)
};

/**
 * ============================================================================
 * CENTRAL SPACING (PADDING, MARGIN, GAPS) — Tightened across all screens
 * ============================================================================
 */
export const spacing = {
  xxs: rs(4),
  xs: rs(6),
  sm: rs(10),
  md: rs(12),
  lg: rs(16),
  xl: rs(20),
  xxl: rs(24)
};

export const padding = {
  screenX: rs(14),
  screenTop: rs(8),
  screenBottom: rs(14),
  card: rs(14),
  cardCompact: rs(11),
  section: rs(14),
  inputX: rs(12),
  inputY: rs(10),
  chipX: rs(10),
  chipY: rs(6)
};

export const margin = {
  xs: rs(6),
  sm: rs(10),
  md: rs(12),
  lg: rs(16),
  section: rs(12)
};

/**
 * ============================================================================
 * CENTRAL LAYOUT & INSET DEFAULTS
 * ============================================================================
 */
export const layout = {
  screenPaddingX: padding.screenX,
  screenGapTop: padding.screenTop,
  screenGapBottom: padding.screenBottom,
  cardPadding: padding.card,
  cardPaddingCompact: padding.cardCompact,
  cardGap: rs(10),
  sectionGap: rs(12),
  headerHeight: rz(52),
  headerButtonSize: rz(40),
  headerAvatarSize: rz(40),
  tabBarHeight: rz(56),
  inputHeight: rz(48),
  inputPaddingX: padding.inputX
};

/**
 * ============================================================================
 * CENTRAL BORDER RADII
 * ============================================================================
 */
export const radius = {
  xs: rb(8),
  sm: rb(10),
  md: rb(14),
  lg: rb(18),
  xl: rb(22),
  xxl: rb(26),
  pill: 999
};

/**
 * ============================================================================
 * CENTRAL COMPONENT & ICON SIZES
 * ============================================================================
 */
export const sizes = {
  iconXs: rz(14),
  iconSm: rz(16),
  iconMd: rz(20),
  iconLg: rz(22),
  iconXl: rz(26),
  avatarSm: rz(38),
  avatarMd: rz(44),
  avatarLg: rz(74)
};

/**
 * ============================================================================
 * CENTRAL BUTTON STYLES
 * ============================================================================
 */
export const buttons = {
  primaryBg: colors.primary,
  primaryText: colors.inverseText,
  secondaryBg: colors.card,
  secondaryBorder: colors.border,
  secondaryText: colors.text,
  dangerBg: colors.danger,
  dangerText: colors.inverseText,
  disabledOpacity: 0.55,
  height: rz(46),
  heightSm: rz(40),
  heightLg: rz(50),
  radius: radius.md,
  paddingX: rs(14),
  fontSize: fontSize.base,
  fontSizeLg: fontSize.lg
};

/**
 * ============================================================================
 * CENTRAL SHADOWS
 * ============================================================================
 */
export const shadows = {
  card: Platform.select({
    ios: {
      shadowColor: "#0f172a",
      shadowOpacity: 0.05,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 }
    },
    android: {
      elevation: 2
    },
    default: {}
  }),
  soft: Platform.select({
    ios: {
      shadowColor: "#0f172a",
      shadowOpacity: 0.04,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 }
    },
    android: {
      elevation: 1
    },
    default: {}
  })
};

const theme = {
  THEME_CONTROLS,
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
  IS_SMALL_DEVICE,
  IS_LARGE_DEVICE,
  rf,
  rs,
  rz,
  rb,
  wp,
  hp,
  colors,
  fontSize,
  spacing,
  padding,
  margin,
  layout,
  radius,
  sizes,
  buttons,
  shadows
};

export default theme;
