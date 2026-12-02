import { expect, it } from 'vitest';
import { getRandomInt } from '../../../../src/server/utils/rng.js';
import { Board } from '../../../../src/server/models/Board.js';
import { CellType, DEFAULT_HEIGHT_BOARD, DEFAULT_WIDTH_BOARD } from '../../../../src/server/constants/board.js';

function sameData() {
	// Préparation
	const original = Board.create();
	// Action
	const clone = original.clone();
	// Vérification
	expect(clone.toData()).toEqual(original.toData());
}

function differentInstance() {
	// Préparation
	const original = Board.create();
	// Action
	const clone = original.clone();
	// Vérification
	expect(clone).not.toBe(original);
}

function matrixIsolation() {
	// Préparation
	const original = Board.create();
	const clone = original.clone();
	// Action — modifier une cellule intérieure (vide) du clone
	clone.grid[1]![1] = CellType.WALL;
	// Vérification — l'original ne doit pas être affecté
	expect(original.grid[1]![1]).toBe(CellType.EMPTY);
}

function cloneCustomSize(w: number, h: number) {
	// Préparation
	const original = Board.create(h, w);
	// Action
	const clone = original.clone();
	// Vérification
	expect(clone.toData()).toEqual(original.toData());
}

export function testClone(): void {
	const w = getRandomInt(4, 40);
	const h = w * 2;

	it.each([{ displayH: DEFAULT_HEIGHT_BOARD, displayW: DEFAULT_WIDTH_BOARD }])(
		"Clone a les mêmes données que l'original (h: $displayH, w: $displayW)",
		sameData,
	);

	it('Clone retourne une instance differente', differentInstance);

	it("Clone est une copie profonde (modifier le clone ne touche pas l'original)", matrixIsolation);

	it.each([{ h, w }])('Clone fonctionne avec dimensions custom (h: $h, w: $w)', () => cloneCustomSize(w, h));
}
