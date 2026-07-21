import { brandColors } from './brand';

export const colors = {
  // Light — admin light console (canvas #F0F3FA, accent #0045DD)
  light: {
    background: brandColors.canvas,
    foreground: '#0F172A',
    card: '#FFFFFF',
    'card-foreground': '#0F172A',
    popover: '#FFFFFF',
    'popover-foreground': '#0F172A',
    primary: brandColors.primary,
    'primary-foreground': '#FFFFFF',
    secondary: '#E8EDFA',
    'secondary-foreground': brandColors.primaryDark,
    muted: '#E8EDFA',
    'muted-foreground': '#64748B',
    accent: '#E8EDFA',
    'accent-foreground': brandColors.primaryDark,
    destructive: '#EF4444',
    'destructive-foreground': '#FFFFFF',
    success: '#16A34A',
    'success-foreground': '#FFFFFF',
    warning: '#F59E0B',
    'warning-foreground': '#0F172A',
    border: brandColors.border,
    input: '#C9D4EA',
    ring: brandColors.primary,
  },
  // Dark — admin dark console (canvas #010000, card #121212, accent #0045DD)
  dark: {
    background: brandColors.ink,
    foreground: '#F1F5F9',
    card: brandColors.cardDark,
    'card-foreground': '#F1F5F9',
    popover: brandColors.cardDark,
    'popover-foreground': '#F1F5F9',
    primary: brandColors.primary,
    'primary-foreground': '#FFFFFF',
    secondary: '#1A1A1A',
    'secondary-foreground': '#E2E8F0',
    muted: '#1A1A1A',
    'muted-foreground': '#94A3B8',
    accent: '#1A1A1A',
    'accent-foreground': '#E2E8F0',
    destructive: '#F87171',
    'destructive-foreground': '#FFFFFF',
    success: '#4ADE80',
    'success-foreground': '#010000',
    warning: '#FBBF24',
    'warning-foreground': '#010000',
    border: brandColors.borderDark,
    input: 'rgba(255, 255, 255, 0.10)',
    ring: brandColors.primary,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  full: 9999,
};

export const fontSize = {
  xs: 10,
  sm: 11,
  base: 12,
  md: 13,
  lg: 14,
  xl: 16,
  '2xl': 18,
  '3xl': 20,
  '4xl': 24,
};
