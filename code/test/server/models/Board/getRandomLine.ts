import { afterEach, expect, it, vi } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { CellType, MethodResult } from '../../../../src/server/constants/board.js';
import type { IPiece } from '../../../../src/server/types/IPiece.js';
import { allPiecesRotations } from '../../helpers/pieces.js';

const DRAWS = 1000;

function lineMinMaxWithPiece({ piece }: { piece: IPiece }) {
	const board = Board.create();

	vi.spyOn(Math, 'random').mockReturnValue(0);
	expect(board.getRandomLine(piece)).toBe(1);

	vi.spyOn(Math, 'random').mockReturnValue(0.9999);
	expect(board.getRandomLine(piece)).toBe(board.realHeight - piece.getHeight() - 1);
}

function lineInBoundsWithPiece({ piece }: { piece: IPiece }) {
	for (let i = 0; i < DRAWS; i++) {
		const board = Board.create();
		const indexLine = board.getRandomLine(piece);
		expect(Number.isInteger(indexLine)).toBeTruthy();
		expect(indexLine).toBeGreaterThanOrEqual(1);
		expect(indexLine).toBeLessThanOrEqual(board.realHeight - piece.getHeight() - 1);
		expect(board.canAddPiece(piece, { row: indexLine, col: 1 }).result).toBe(MethodResult.SUCCESS);
	}
}

export function testGetRandomLine() {
	afterEach(() => vi.restoreAllMocks());

	it(`Reste dans les bornes (${DRAWS} tirages)`, () => {
		for (let i = 0; i < DRAWS; i++) {
			const board = Board.create();
			const indexLine = board.getRandomLine();
			expect(Number.isInteger(indexLine)).toBeTruthy();
			expect(indexLine).toBeGreaterThanOrEqual(1);
			expect(indexLine).toBeLessThanOrEqual(board.realHeight - 2);
			expect((board.grid[indexLine] as CellType[])[1]).toBe(CellType.EMPTY);
		}
	});

	it("L'aléatoire est bien borné (min / max)", () => {
		const board = Board.create();

		vi.spyOn(Math, 'random').mockReturnValue(0);
		expect(board.getRandomLine()).toBe(1);

		vi.spyOn(Math, 'random').mockReturnValue(0.9999);
		expect(board.getRandomLine()).toBe(board.realHeight - 2);
	});

	const allPieces = allPiecesRotations();
	it.each(allPieces)('Shape $shape — rotation $arrow - borné (min / max)', lineMinMaxWithPiece);
	it.each(allPieces)(
		`Shape $shape — rotation $arrow - reste dans les bornes (${DRAWS} tirages)`,
		lineInBoundsWithPiece,
	);
}
