import { expect, it, vi } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { CellType, MethodResult } from '../../../../src/server/constants/board.js';
import type { IPiece } from '../../../../src/server/types/IPiece.js';
import { ALL_SHAPES, ORIENTATION_SYMBOLS } from '../../../../src/server/constants/shapes.js';
import { Piece } from '../../../../src/server/models/Piece.js';

function rngLineWithPieceMinMax({ piece }: { piece: IPiece }) {
		const board = Board.create();

		vi.spyOn(Math, 'random').mockReturnValue(0);
		const minRes = board.getRandomLine(piece);
		expect(minRes).toBe(1); // min

		vi.spyOn(Math, 'random').mockReturnValue(0.9999);
		const maxRes = board.getRandomLine(piece);
		expect(maxRes).toBe((board.realHeight - piece.getHeight()) - 1); // max

		vi.restoreAllMocks();
}

function rngLineWithPiece100time({ piece }: { piece: IPiece }) {
	for (let i = 0; i < 1000; i++) {
		const board = Board.create();
		const indexLine = board.getRandomLine(piece);
		expect(indexLine).toBeGreaterThanOrEqual(1);
		expect(indexLine).toBeLessThanOrEqual((board.realHeight - piece.getHeight()) - 1);
		expect(Number.isInteger(indexLine)).toBeTruthy();
		expect(board.canAddPiece(piece, { row: indexLine, col: 1}).result).toBe(MethodResult.SUCCESS);
	}
}


export function testGetRandomLine() {
	it('Reste dans les bornes (1000 tirages)', () => {
		for (let i = 0; i < 1000; i++) {
			const board = Board.create();
			const indexLine = board.getRandomLine();
			expect(indexLine).toBeGreaterThanOrEqual(1);
			expect(indexLine).toBeLessThanOrEqual(board.realHeight - 2);
			expect(Number.isInteger(indexLine)).toBeTruthy();
			expect((board.grid[indexLine] as CellType[])[1] as CellType).toBe(CellType.EMPTY);
		}
	});

	it("l'aléatoire est bien borné", () => {
		const board = Board.create();

		vi.spyOn(Math, 'random').mockReturnValue(0);
		const minRes = board.getRandomLine();
		expect(minRes).toBe(1); // min

		vi.spyOn(Math, 'random').mockReturnValue(0.9999);
		const maxRes = board.getRandomLine();
		expect(maxRes).toBe(board.realHeight - 2); // max

		vi.restoreAllMocks();
	});

	const turnCount: (0 | 1 | 2 | 3)[] = [0, 1, 2, 3] as const;

	const allPieces: { 
		piece: IPiece;
		shape: IPiece['shape'];
		arrow: string }[] =
		turnCount.flatMap((tour) =>
			ALL_SHAPES.map((shape) => (
				{
					piece: new Piece(shape, {row : 1, col :1}, tour),
					shape: shape,
					arrow: ORIENTATION_SYMBOLS[tour]
				}
			)),
		);
	it.each(allPieces)("Shape $shape — rotation $arrow - l'aléatoire est bien borné", rngLineWithPiece100time);
	it.each(allPieces)("Shape $shape — rotation $arrow - Reste dans les bornes (1000 tirages) que l'aletoire est bien bornée", rngLineWithPieceMinMax);

}