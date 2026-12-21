import { describe, expect, it } from 'vitest';
import { displayIdFor } from '../src/core/hex';

// Display ids ("A1") label columns in bijective base 26. The loop that builds the letters ran
// forever on a column that is not an integer (NaN never drops below zero), and froze Obsidian
// whole. Only a wrong internal call can send one; it must cost a "?" label, not the app.
describe('display ids', () => {
	it('label integer columns as before', () => {
		expect(displayIdFor(0, 0)).toBe('A1');
		expect(displayIdFor(25, 4)).toBe('Z5');
		expect(displayIdFor(26, 0)).toBe('AA1');
		expect(displayIdFor(-1, 5)).toBe('-A6');
	});

	it('return at once for a column that is not an integer', () => {
		expect(displayIdFor(Number.NaN, 0)).toBe('?1');
		expect(displayIdFor(1.5, 0)).toBe('?1');
		expect(displayIdFor(Number.POSITIVE_INFINITY, 0)).toBe('?1');
	});
});
