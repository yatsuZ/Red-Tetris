import { HASH_INCREMENT, UINT32_MAX } from '../constants/rng.js';

/**
 * Retourne un entier aléatoire entre min (inclus) et max (inclus)
 */
export function getRandomInt(min: number, max: number): number {
	min = Math.ceil(min);
	max = Math.floor(max);
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Génère une seed (graine) : un entier aléatoire entre 0 et 2³² − 1 (entier 32 bits non signé)
 */
export function generateSeed(): number {
	return getRandomInt(0, UINT32_MAX);
}

/**
 * Hache un entier en un autre entier (algorithme inspiré de mulberry32), en manipulant les bits.
 * Règle : une même entrée donne toujours la même sortie (déterministe).
 *
 * Opérateurs utilisés :
 * - `^`   XOR : 1 si les deux bits sont différents, sinon 0
 * - `|`   OR : 1 si au moins un des deux bits vaut 1
 * - `>>>` décale les bits vers la droite, les cases vides à gauche sont remplies de 0
 * - `Math.imul` multiplication 32 bits (ce qui dépasse 32 bits est jeté)
 *
 * @param n valeur d'entrée
 * @returns un entier 32 bits non signé, entre 0 et 2³² − 1
 */
export function hashU32(n: number): number {
	// un OR avec 0 convertit n en entier 32 bits (décimales coupées, dépassement jeté)
	n |= 0;
	n = (n + HASH_INCREMENT) | 0;

	let t = Math.imul(n ^ (n >>> 15), 1 | n);

	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

	// >>> 0 relit les 32 bits comme un entier non signé (jamais négatif)
	return (t ^ (t >>> 14)) >>> 0;
}

// export function getRandomFloat(min: number, max: number): number {
//   return Math.random() * (max - min) + min;
// }
