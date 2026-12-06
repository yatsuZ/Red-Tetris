import { expect, it } from 'vitest';
import { Piece } from '../../../../src/server/models/Piece.js';
import type { PieceData } from '../../../../src/server/types/IPiece.js';
import { ALL_SHAPES } from '../../../../src/server/constants/shapes.js';

function roundTrip(data: PieceData) {
	// Action
	const piece = Piece.fromData(data);
	// Vérification
	expect(piece).toBeInstanceOf(Piece);
	expect(piece.toData()).toEqual(data);
}

function positionIsolation() {
	// Préparation
	const data: PieceData = { shape: 'T', orientation: 1, position: { row: 3, col: 4 } };
	const piece = Piece.fromData(data);
	// Action — modifier la data après la création
	data.position.row = 99;
	// Vérification — la pièce ne doit pas être affectée
	expect(piece.position.row).toBe(3);
}

function fromToData() {
	// Préparation
	const original = new Piece('L', { row: 5, col: 2 }, 2);
	// Action
	const copy = Piece.fromData(original.toData());
	// Vérification
	expect(copy).not.toBe(original);
	expect(copy).toEqual(original);
}

export function testFromData(): void {
	const allData: PieceData[] = ALL_SHAPES.flatMap((shape) =>
		([0, 1, 2, 3] as const).map((orientation) => ({ shape, orientation, position: { row: 2, col: 3 } })),
	);

	it.each(allData)('fromData reconstruit $shape (orientation $orientation)', roundTrip);
	it('Modifier la data après fromData ne touche pas la pièce', positionIsolation);
	it('fromData(toData()) donne une pièce égale mais une instance différente', fromToData);
}
