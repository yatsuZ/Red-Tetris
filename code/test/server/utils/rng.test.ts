import { expect, it, vi } from 'vitest';
import { generateSeed, getRandomInt, hashU32 } from '../../../src/server/utils/rng.js';
import { UINT32_MAX } from '../../../src/server/constants/rng.js';

const SHOW_LOGS = false;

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

it('hashU32 : déterministe (même entrée → même sortie)', () => {
	for (const n of [0, 1, 42, 123456, UINT32_MAX]) {
		const first = hashU32(n);
		const second = hashU32(n);
		if (SHOW_LOGS) console.log(`hashU32(${n}) = ${first} puis ${second}`);
		expect(second).toBe(first);
	}
});

it('hashU32 : valeurs de référence (identiques à mulberry32 de bryc)', () => {
	// Source : mulberry32 original de bryc (https://github.com/bryc/code/blob/master/jshash/PRNGs.md)
	// Valeurs obtenues avec mulberry32(n)() * 2³², c'est-à-dire le premier tirage, sans la division finale
	const expected: [number, number][] = [
		[0, 1144304738],
		[1, 2693262067],
		[42, 2581720956],
		[UINT32_MAX, 3850105811],
	];
	for (const [n, value] of expected) {
		if (SHOW_LOGS) console.log(`hashU32(${n}) = ${hashU32(n)} (attendu: ${value})`);
		expect(hashU32(n)).toBe(value);
	}
});

it('hashU32 : toujours un entier 32 bits non signé', () => {
	for (let n = 0; n < 1000; n++) {
		const h = hashU32(n);
		expect(Number.isInteger(h)).toBe(true);
		expect(h).toBeGreaterThanOrEqual(0);
		expect(h).toBeLessThanOrEqual(UINT32_MAX);
	}
	// Entrées hors 32 bits : négatif, décimal, trop grand → résultat toujours valide
	for (const n of [-1, 3.7, 2 ** 40]) {
		const h = hashU32(n);
		if (SHOW_LOGS) console.log(`hashU32(${n}) = ${h}`);
		expect(Number.isInteger(h)).toBe(true);
		expect(h).toBeGreaterThanOrEqual(0);
		expect(h).toBeLessThanOrEqual(UINT32_MAX);
	}
});

it('hashU32 : répartition équilibrée sur 7 pièces', () => {
	// 7000 entrées qui se suivent → environ 1000 par pièce attendu
	const counts = [0, 0, 0, 0, 0, 0, 0];
	for (let n = 0; n < 7000; n++) counts[hashU32(n) % 7]!++;
	if (SHOW_LOGS) console.log(`répartition % 7 : ${counts.join(' ')} (attendu: ~1000 chacun)`);
	for (const count of counts) {
		expect(count).toBeGreaterThan(800);
		expect(count).toBeLessThan(1200);
	}
});

it('hashU32 : effet avalanche (entrées voisines → sorties très différentes)', () => {
	// Compte les bits différents entre hashU32(n) et hashU32(n + 1)
	// Une suite imprévisible change environ la moitié des 32 bits (~16)
	let totalDiffBits = 0;
	const samples = 1000;
	for (let n = 0; n < samples; n++) {
		const diff = (hashU32(n) ^ hashU32(n + 1)) >>> 0;
		totalDiffBits += diff.toString(2).split('1').length - 1;
	}
	const average = totalDiffBits / samples;
	if (SHOW_LOGS) console.log(`bits différents en moyenne : ${average.toFixed(2)} / 32 (attendu: ~16)`);
	expect(average).toBeGreaterThan(14);
	expect(average).toBeLessThan(18);
});

it('hashU32 : plus longue série de la même pièce', () => {
	// Probabilité que les k − 1 pièces suivantes soient identiques à la première : (1/7)^(k − 1)
	// ex : 4 d'affilée ≈ 1/343, 30 d'affilée ≈ 3 × 10⁻²⁵ (impossible en pratique)
	// Sur 100 000 pièces, la plus longue série attendue est d'environ 6
	const total = 100000;
	let longest = 1;
	let current = 1;
	for (let n = 1; n < total; n++) {
		if (hashU32(n) % 7 === hashU32(n - 1) % 7) current++;
		else current = 1;
		longest = Math.max(longest, current);
	}
	if (SHOW_LOGS) console.log(`plus longue série sur ${total} pièces : ${longest} (attendu: ~6)`);
	expect(longest).toBeLessThan(10);
});
