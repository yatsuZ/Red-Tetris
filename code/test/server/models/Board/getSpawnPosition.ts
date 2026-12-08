import { expect, it, vi } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import type { PieceShape, Position } from '../../../../src/server/types/IPiece.js';

const SHOW_LOGS = false;

function spawnByShape({ shape, expected }: { shape: PieceShape; expected: Position }) {
	// Préparation — board par défaut (largeur 10, colonnes jouables de 1 à 10)
	const board = Board.create();
	const piece = new Piece(shape);

	// Action
	const pos = board.getSpawnPosition(piece);

	if (SHOW_LOGS) console.log(`${shape} (largeur ${piece.getWidth()}) → ${JSON.stringify(pos)}`);

	// Vérification
	expect(pos).toEqual(expected);
}

function spawnRotated() {
	// Préparation — I vertical : largeur 1
	const board = Board.create();
	const piece = new Piece('I', undefined, 1);

	// Action
	const pos = board.getSpawnPosition(piece);

	// Vérification — centré comme une pièce de largeur 1
	expect(pos).toEqual({ row: 1, col: 6 });
}

function invalidWidth() {
	// Préparation — getWidth() renvoie -1 si la matrice est vide
	const board = Board.create();
	const piece = new Piece('O');
	vi.spyOn(piece, 'getMatrix').mockReturnValue([]);

	// Action
	const pos = board.getSpawnPosition(piece);

	// Vérification
	expect(pos).toBeNull();
	vi.restoreAllMocks();
}

function doesNotModify() {
	// Préparation
	const board = Board.create();
	const piece = new Piece('T', { row: 7, col: 3 });
	const gridBefore = board.getMatrix();

	// Action
	board.getSpawnPosition(piece);

	// Vérification — ni la grille ni la pièce ne bougent
	expect(board.grid).toEqual(gridBefore);
	expect(piece.position).toEqual({ row: 7, col: 3 });
}

export function testGetSpawnPosition(): void {
	// Largeur 10 : col = 1 + ceil((10 − largeurPièce) / 2)
	const cases: { shape: PieceShape; expected: Position }[] = [
		{ shape: 'I', expected: { row: 1, col: 4 } }, // largeur 4
		{ shape: 'J', expected: { row: 1, col: 5 } }, // largeur 3
		{ shape: 'L', expected: { row: 1, col: 5 } },
		{ shape: 'O', expected: { row: 1, col: 5 } }, // largeur 2
		{ shape: 'S', expected: { row: 1, col: 5 } },
		{ shape: 'T', expected: { row: 1, col: 5 } },
		{ shape: 'Z', expected: { row: 1, col: 5 } },
		{ shape: '.', expected: { row: 1, col: 6 } }, // largeur 1
	];
	it.each(cases)('$shape : spawn en ($expected.row, $expected.col)', spawnByShape);
	it('I vertical (largeur 1) : centré', spawnRotated);
	it('Largeur invalide : null', invalidWidth);
	it('Ne modifie ni la grille ni la pièce', doesNotModify);
}
