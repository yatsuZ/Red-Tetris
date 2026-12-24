import { expect, it } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';

function hiddenLines(height: number, width: number) {
	// Préparation
	const board = Board.create(height, width);
	const lines = Array.from({ length: board.realHeight }, (_, i) => i);

	// Action
	const hidden = lines.filter((line) => board.isHiddenLine(line));

	// Vérification : ni le plafond ni le sol, et il reste exactement height lignes visibles
	expect(hidden).toEqual([1, 2]);
	expect(board.realHeight - 2 - hidden.length).toBe(height);
}

export function testIsHiddenLine(): void {
	it.each([
		[20, 10],
		[4, 4],
		[80, 40],
	])('isHiddenLine    : board %i×%i, seules les lignes 1 et 2 sont cachées', hiddenLines);
}
