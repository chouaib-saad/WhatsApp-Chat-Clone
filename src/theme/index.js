// Theme exports, typography, and spacing constants
export { darkTheme } from './dark';
export { lightTheme } from './light';
export { chatBackgrounds, getBackgroundStyle } from './backgrounds';

// Typography constants
export const typography = {
    // Headings
    h1: {
        fontSize: 28,
        fontWeight: '700',
        letterSpacing: -0.5,
    },
    h2: {
        fontSize: 24,
        fontWeight: '600',
        letterSpacing: -0.3,
    },
    h3: {
        fontSize: 20,
        fontWeight: '600',
        letterSpacing: -0.2,
    },

    // Body text
    title: {
        fontSize: 18,
        fontWeight: '600',
    },
    subtitle: {
        fontSize: 16,
        fontWeight: '500',
    },
    body: {
        fontSize: 15,
        fontWeight: '400',
    },
    bodySmall: {
        fontSize: 14,
        fontWeight: '400',
    },

    // Captions and labels
    caption: {
        fontSize: 13,
        fontWeight: '400',
    },
    label: {
        fontSize: 12,
        fontWeight: '500',
    },
    timestamp: {
        fontSize: 11,
        fontWeight: '400',
    },
};

// Spacing constants (4px baseline grid)
export const spacing = {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
};

// Border radius constants
export const borderRadius = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    round: 9999,
};

// Shadow styles
export const shadows = {
    small: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    medium: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 4,
    },
    large: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 8,
    },
};

// Touch target minimum (accessibility)
export const TOUCH_TARGET = 44;

// Animation durations
export const animations = {
    fast: 150,
    normal: 300,
    slow: 500,
};
