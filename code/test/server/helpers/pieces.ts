import { Piece } from '../../../src/server/models/Piece.js';
import type { IPiece } from '../../../src/server/types/IPiece.js';
import { ALL_ORIENTATIONS, ALL_SHAPES, ORIENTATION_SYMBOLS } from '../../../src/server/constants/shapes.js';

export type PieceCase = {
	piece: IPiece;
	shape: IPiece['shape'];
	arrow: string;
};

// Toutes les formes × toutes les orientations, avec des pièces neuves à chaque appel.
export function allPiecesRotations(): PieceCase[] {
	return ALL_ORIENTATIONS.flatMap((orientation) =>
		ALL_SHAPES.map((shape) => ({
			piece: new Piece(shape, { row: 1, col: 1 }, orientation),
			shape,
			arrow: ORIENTATION_SYMBOLS[orientation],
		})),
	);
}
