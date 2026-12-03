import type { DesignMeta } from '../shared';

export const meta: DesignMeta<'namma'> = {
	id: 'namma',
	label: 'Namma',
	// Keep these in sync with the color table in `src/app.html`.
	themeColors: { light: '#f6efe0', dark: '#0b1a1b' },
	themeCopy: {
		toLight: 'Switch to filter coffee',
		toDark: 'Switch to monsoon night',
		light: 'Filter coffee',
		dark: 'Monsoon night',
	},
};
