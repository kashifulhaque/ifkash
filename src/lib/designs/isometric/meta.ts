import type { DesignMeta } from '../shared';

export const meta: DesignMeta<'isometric'> = {
	id: 'isometric',
	label: 'Isometric',
	// Keep these in sync with the color table in `src/app.html`.
	themeColors: { light: '#e3ebe6', dark: '#0f1b26' },
	themeCopy: {
		toLight: 'Switch to daylight',
		toDark: 'Switch to after hours',
		light: 'Daylight',
		dark: 'After hours',
	},
};
