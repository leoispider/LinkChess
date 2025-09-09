export const boardThemes: Record<string, { name: string, light: { backgroundColor: string }, dark: { backgroundColor: string } }> = {
    default: {
        name: 'Default',
        light: { backgroundColor: 'hsl(var(--background))' },
        dark: { backgroundColor: 'hsl(var(--primary))' },
    },
    ocean: {
        name: 'Ocean',
        light: { backgroundColor: '#cce5f0' },
        dark: { backgroundColor: '#6ab3d5' },
    },
    forest: {
        name: 'Forest',
        light: { backgroundColor: '#d9e8d6' },
        dark: { backgroundColor: '#8aae84' },
    },
    cherry: {
        name: 'Cherry',
        light: { backgroundColor: '#fbdbe1' },
        dark: { backgroundColor: '#ec627c' },
    },
    classic: {
        name: 'Classic',
        light: { backgroundColor: '#ebecd0' },
        dark: { backgroundColor: '#779556' },
    },
};
