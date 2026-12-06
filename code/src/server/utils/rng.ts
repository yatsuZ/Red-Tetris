import { UINT32_MAX } from "../constants/rng.js";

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
	return (getRandomInt(0, UINT32_MAX - 1));
}


// export function getRandomFloat(min: number, max: number): number {
//   return Math.random() * (max - min) + min;
// }
