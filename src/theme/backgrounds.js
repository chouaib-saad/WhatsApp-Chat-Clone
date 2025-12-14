// Chat background presets - Colors, Gradients, and Wallpapers
// Wallpapers use direct image URLs that work on both web and mobile

// Solid colors and gradients
export const chatBackgrounds = [
    { id: 'default', name: 'Default', type: 'solid', value: '#ECE5DD', darkValue: '#0B141A' },
    { id: 'whatsapp', name: 'WhatsApp', type: 'solid', value: '#E5DDD5', darkValue: '#0D1418' },
    { id: 'gradient_green', name: 'Green', type: 'gradient', colors: ['#134E5E', '#71B280'], darkColors: ['#0D3D43', '#2D5233'] },
    { id: 'gradient_blue', name: 'Ocean', type: 'gradient', colors: ['#2193B0', '#6DD5ED'], darkColors: ['#1A6578', '#3A8BA0'] },
    { id: 'gradient_purple', name: 'Purple', type: 'gradient', colors: ['#8E2DE2', '#4A00E0'], darkColors: ['#5A1D90', '#2D0090'] },
    { id: 'gradient_sunset', name: 'Sunset', type: 'gradient', colors: ['#F093FB', '#F5576C'], darkColors: ['#8A4F90', '#8A3040'] },
    { id: 'gradient_dark', name: 'Dark', type: 'gradient', colors: ['#232526', '#414345'], darkColors: ['#1A1B1C', '#2A2C2E'] },
    { id: 'solid_teal', name: 'Teal', type: 'solid', value: '#128C7E', darkValue: '#0D5C53' },
    { id: 'solid_navy', name: 'Navy', type: 'solid', value: '#1A2980', darkValue: '#101A50' },
    { id: 'solid_coral', name: 'Coral', type: 'solid', value: '#FF6B6B', darkValue: '#8B3A3A' },
    { id: 'solid_mint', name: 'Mint', type: 'solid', value: '#98D8AA', darkValue: '#4A7A56' },
    { id: 'solid_lavender', name: 'Lavender', type: 'solid', value: '#E6E6FA', darkValue: '#4A4A6A' },
];

// Default wallpapers with working direct image URLs
export const defaultWallpapers = [
    { id: 'wp_dark1', name: 'Dark Doodle', uri: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800&q=80' },
    { id: 'wp_nature', name: 'Nature', uri: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800&q=80' },
    { id: 'wp_abstract', name: 'Abstract', uri: 'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=800&q=80' },
    { id: 'wp_gradient', name: 'Gradient', uri: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=800&q=80' },
    { id: 'wp_geometric', name: 'Geometric', uri: 'https://images.unsplash.com/photo-1550859492-d5da9d8e45f3?w=800&q=80' },
    { id: 'wp_minimal', name: 'Minimal', uri: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80' },
];

/**
 * Get background style based on ID and theme
 */
export function getBackgroundStyle(backgroundId, isDark = false, customUri = null) {
    // Custom wallpaper
    if (backgroundId === 'custom' && customUri) {
        return { type: 'wallpaper', uri: customUri };
    }

    // Check wallpapers
    const wallpaper = defaultWallpapers.find(wp => wp.id === backgroundId);
    if (wallpaper) {
        return { type: 'wallpaper', uri: wallpaper.uri };
    }

    // Check colors/gradients
    const bg = chatBackgrounds.find(b => b.id === backgroundId) || chatBackgrounds[0];
    if (bg.type === 'gradient') {
        return { type: 'gradient', colors: isDark ? bg.darkColors : bg.colors };
    }
    return { type: 'solid', backgroundColor: isDark ? bg.darkValue : bg.value };
}

export default chatBackgrounds;
