import { expect, it } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import type { IPiece, PieceShape, Position } from '../../../../src/server/types/IPiece.js';
import { showBoard } from '../../../../src/server/utils/showBoard.js';
import { logCollisionMatrix } from '../../../../src/server/utils/showCollision.js';
import { CollisionState, MethodResult } from '../../../../src/server/constants/board.js';
import { ALL_SHAPES, ORIENTATION_SYMBOLS } from '../../../../src/server/constants/shapes.js';
import { isBoardEmpty, isBoardFull } from '../../../../src/server/utils/boardState.js';

const SHOW_LOGS = false;
const SHOW_BOARD = false;

function emptyBoard({ piece }: { piece: IPiece }) {
	// Arrange
	const board = Board.create();
	// const piece = new Piece(shape, { row: 1, col: 1});
	piece.position = { row: 1, col: board.getRandomColumn(piece) }
	// Act
	const resultHardDrop = board.positionHardDrop(piece, piece.position);

	// Assert
	// if (SHOW_LOGS) {console.log(`=== Before canAddPiece ${piece.shape} en (row:${piece.position.row} col:${piece.position.col}) ===`);}
	expect(resultHardDrop.result).toBe(MethodResult.SUCCESS);
	expect(resultHardDrop.pos?.row).toBe((board.realHeight - piece.getHeight()) - 1);
	expect(resultHardDrop.pos?.col).toBe(piece.position.col);
	const pos: Position = resultHardDrop.pos as Position;

	// if (SHOW_LOGS) {console.log(`=== canAddPiece ${piece.shape} en (row:${pos.row} col:${pos.col}) ===`);}

	const { matrix, result } = board.canAddPiece(piece, pos);

	expect(result).toBe(MethodResult.SUCCESS);
	expect(matrix.flat().every((element) => element === CollisionState.NO_COLLISION)).toBeTruthy();

	board.addPiece(piece, pos);
	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
}

function fillBoard() {
	// Arrange
	const board = Board.create();

	const piece = new Piece('.', { row: 1, col: 1 });
	let pos: Position;
	// Act
	for (let indexColumn = 1; indexColumn <= board.realWidth - 2; indexColumn++)
	{
		if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
		for (let indexLine = 1; indexLine <= board.realHeight - 2; indexLine++)
		{
			piece.position.row = 1;
			piece.position.col = indexColumn;
			// if (SHOW_LOGS) {console.log(`=== Before canAddPiece ${piece.shape} en (row:${piece.position.row} col:${piece.position.col}) ===`);}
			const resultHardDrop = board.positionHardDrop(piece, piece.position);

			expect(resultHardDrop.result).toBe(MethodResult.SUCCESS);
			expect(resultHardDrop.pos?.row).toBe((board.realHeight - piece.getHeight()) - indexLine);
			expect(resultHardDrop.pos?.col).toBe(piece.position.col);

			pos = resultHardDrop.pos as Position;
			// if (SHOW_LOGS) {console.log(`=== canAddPiece ${piece.shape} en (row:${pos.row} col:${pos.col}) ===`);}

			let { matrix, result } = board.canAddPiece(piece, pos);

			expect(result).toBe(MethodResult.SUCCESS);
			expect(matrix.flat().every((element) => element === CollisionState.NO_COLLISION)).toBeTruthy();

			board.addPiece(piece, pos);
		}
	}
	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
	expect(isBoardFull(board)).toBeTruthy();
}

function stack(cases : {piece: IPiece; expectedRow: number }[]) {
	// Arrange
	const board = Board.create();

	// Act
	cases.forEach(({ piece, expectedRow }, i) =>
	{
		if (SHOW_LOGS) console.log(`=== pièce ${i} : ${piece.shape} ===`);

		const resultHardDrop = board.positionHardDrop(piece, piece.position);

		expect(resultHardDrop.result).toBe(MethodResult.SUCCESS);
		expect(resultHardDrop.pos?.row).toBe(expectedRow);
		expect(resultHardDrop.pos?.col).toBe(piece.position.col);

		const pos = resultHardDrop.pos as Position;
		const { matrix, result } = board.canAddPiece(piece, pos);

		expect(result).toBe(MethodResult.SUCCESS);
		expect(matrix.flat().every((e) => e === CollisionState.NO_COLLISION)).toBeTruthy();

		board.addPiece(piece, pos);
		if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
	});
}

function invalidPosition() {
	// Arrange
	const board = Board.create();
	const piece = new Piece('.', { row: 0, col: 0});
	// Act
	const resultHardDrop = board.positionHardDrop(piece, piece.position);

	// Assert
	expect(resultHardDrop.result).toBe(MethodResult.FAIL);
	expect(resultHardDrop.pos).toBeNull();
}

function justReadNoWrite() {
	// Arrange
	const board = Board.create();
	const piece = new Piece('.', { row: 1, col: 1});
	// Act
	const resultHardDrop = board.positionHardDrop(piece, piece.position);

	// Assert
	expect(resultHardDrop.result).toBe(MethodResult.SUCCESS);
	expect(resultHardDrop.pos?.row).toBe((board.realHeight - piece.getHeight()) - 1);
	expect(resultHardDrop.pos?.col).toBe(piece.position.col);
	expect(isBoardEmpty(board)).toBeTruthy();
}

function errorCases() {
	// Arrange
	const board = Board.create();
	const piece = new Piece('.', { row: 500, col: -5});
	// Act
	const resultHardDrop = board.positionHardDrop(piece, piece.position);

	// Assert
	expect(resultHardDrop.result).toBe(MethodResult.ERROR);
	expect(resultHardDrop.pos).toBeNull();
}

export function testPositionHardDrop(): void {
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
	const cases: { piece: IPiece; expectedRow: number }[] = [
		{ piece: new Piece('I', { row: 1, col: 1 }, 2), expectedRow: 22 },
		{ piece: new Piece('I', { row: 1, col: 1 }, 1), expectedRow: 18 },
		{ piece: new Piece('Z', { row: 1, col: 1 }, 2), expectedRow: 17 },
		{ piece: new Piece('O', { row: 1, col: 1 }, 1), expectedRow: 15 },
		{ piece: new Piece('I', { row: 1, col: 3 }, 2), expectedRow: 17 },
		{ piece: new Piece('L', { row: 1, col: 6 }, 3), expectedRow: 16 },
		{ piece: new Piece('T', { row: 1, col: 5 }, 3), expectedRow: 14 },
	];


	it.each(allPieces)('On lache sur terrain vide avec la forme "$shape" direction $arrow', emptyBoard );//
	it('Pièce empilée sur une autre', () => stack(cases));
	it('Position de départ invalide', invalidPosition);
	it("Empile jusqu'à remplir tout le terrain", fillBoard);
	it('Ne modifie pas le terrain', justReadNoWrite);
	it("Situations d'erreur", errorCases);
}
