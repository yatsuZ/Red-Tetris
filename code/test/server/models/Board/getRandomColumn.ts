import { afterEach, expect, it, vi } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { CellType, MethodResult } from '../../../../src/server/constants/board.js';
import type { IPiece } from '../../../../src/server/types/IPiece.js';
import { allPiecesRotations } from '../../helpers/pieces.js';

const DRAWS = 1000;

function columnMinMaxWithPiece({ piece }: { piece: IPiece }) {
	const board = Board.create();

	vi.spyOn(Math, 'random').mockReturnValue(0);
	expect(board.getRandomColumn(piece)).toBe(1);

	vi.spyOn(Math, 'random').mockReturnValue(0.9999);
	expect(board.getRandomColumn(piece)).toBe(board.realWidth - piece.getWidth() - 1);
}

function columnInBoundsWithPiece({ piece }: { piece: IPiece }) {
	for (let i = 0; i < DRAWS; i++) {
		const board = Board.create();
		const indexColumn = board.getRandomColumn(piece);
		expect(Number.isInteger(indexColumn)).toBeTruthy();
		expect(indexColumn).toBeGreaterThanOrEqual(1);
		expect(indexColumn).toBeLessThanOrEqual(board.realWidth - piece.getWidth() - 1);
		expect(board.canAddPiece(piece, { row: 1, col: indexColumn }).result).toBe(MethodResult.SUCCESS);
	}
}

export function testGetRandomColumn() {
	afterEach(() => vi.restoreAllMocks());

	it(`Reste dans les bornes (${DRAWS} tirages)`, () => {
		for (let i = 0; i < DRAWS; i++) {
			const board = Board.create();
			const indexColumn = board.getRandomColumn();
			expect(Number.isInteger(indexColumn)).toBeTruthy();
			expect(indexColumn).toBeGreaterThanOrEqual(1);
			expect(indexColumn).toBeLessThanOrEqual(board.realWidth - 2);
			expect((board.grid[1] as CellType[])[indexColumn]).toBe(CellType.EMPTY);
		}
	});

	it("L'aléatoire est bien borné (min / max)", () => {
		const board = Board.create();

		vi.spyOn(Math, 'random').mockReturnValue(0);
		expect(board.getRandomColumn()).toBe(1);

		vi.spyOn(Math, 'random').mockReturnValue(0.9999);
		expect(board.getRandomColumn()).toBe(board.realWidth - 2);
	});

	const allPieces = allPiecesRotations();
	it.each(allPieces)('Shape $shape — rotation $arrow - borné (min / max)', columnMinMaxWithPiece);
	it.each(allPieces)(
		`Shape $shape — rotation $arrow - reste dans les bornes (${DRAWS} tirages)`,
		columnInBoundsWithPiece,
	);
}
