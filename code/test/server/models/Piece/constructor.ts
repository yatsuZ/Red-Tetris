import { expect, it } from 'vitest';
import { Piece } from '../../../../src/server/models/Piece.js';
import { type IPiece, type PieceData, type Position } from '../../../../src/server/types/IPiece.js';
import { getRandomInt } from '../../../../src/server/utils/rng.js';
import { ALL_SHAPES, ORIENTATION_SYMBOLS } from '../../../../src/server/constants/shapes.js';

function defaut({
	shape,
	position,
	rotation,
}: {
	shape: IPiece['shape'];
	position: Position;
	rotation: 0 | 1 | 2 | 3;
}) {
	// Préparation
	const piece = new Piece(shape, position, rotation);
	// Action — (ici rien, on teste juste l'état initial)

	// Vérification
	const ref: PieceData = {
		shape: shape,
		orientation: rotation,
		position: position,
	};
	expect(piece.toData()).toEqual(ref);
}

function defaultPosition() {
	// Préparation — sans position ni orientation
	const piece = new Piece('T');

	// Vérification — position (0, 0) et orientation 0 par défaut
	expect(piece.position).toEqual({ row: 0, col: 0 });
	expect(piece.orientation).toBe(0);
}

export function testConstructor(): void {
	it('Sans position : (0, 0) et orientation 0 par défaut', defaultPosition);

	const randomRotation: 0 | 1 | 2 | 3 = (getRandomInt(0, 3) % 4) as 0 | 1 | 2 | 3;

	const randomPos: Position = { row: getRandomInt(-100, 100), col: getRandomInt(-100, 100) };

	const allParams: { shape: IPiece['shape']; position: Position; rotation: 0 | 1 | 2 | 3; initialArrow: string }[] =
		ALL_SHAPES.map((shape) => ({
			shape,
			position: randomPos,
			rotation: randomRotation,
			initialArrow: ORIENTATION_SYMBOLS[randomRotation],
		}));

	it.each(allParams)('Shape $shape en ($position.row, $position.col) — orientation de départ $initialArrow', defaut);
}
