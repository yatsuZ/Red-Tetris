import { expect, it, vi } from 'vitest';
import { generateSeed, getRandomInt } from '../../../src/server/utils/rng.js';
import { UINT32_MAX } from '../../../src/server/constants/rng.js';

it('getRandomInt', () => {
	for (let i = 0; i < 100; i++) {
		const n = getRandomInt(0, 10);
		expect(n).toBeGreaterThanOrEqual(0);
		expect(n).toBeLessThanOrEqual(10);
		expect(Number.isInteger(n)).toBe(true);
	}
	vi.spyOn(Math, 'random').mockReturnValue(0);
	const minRes = getRandomInt(0, 10);
	expect(minRes).toBe(0); // min

	vi.spyOn(Math, 'random').mockReturnValue(0.9999);
	const maxRes = getRandomInt(0, 10);
	expect(maxRes).toBe(10); // max

	vi.restoreAllMocks();
});

it('generateSeed', () => {
	// Vérification — toujours un entier 32 bits non signé
	for (let i = 0; i < 100; i++) {
		const seed = generateSeed();
		expect(Number.isInteger(seed)).toBe(true);
		expect(seed).toBeGreaterThanOrEqual(0);
		expect(seed).toBeLessThanOrEqual(UINT32_MAX);
	}
	// Math.random au minimum → seed à 0
	vi.spyOn(Math, 'random').mockReturnValue(0);
	expect(generateSeed()).toBe(0);

	// Math.random au maximum → seed à UINT32_MAX (2³² − 1)
	vi.spyOn(Math, 'random').mockReturnValue(0.9999999999);
	expect(generateSeed()).toBe(UINT32_MAX);

	vi.restoreAllMocks();
});
