import { expect, it } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import type { IPiece, Position } from '../../../../src/server/types/IPiece.js';
import { showBoard } from '../../../../src/server/utils/showBoard.js';
import { CollisionState, MethodResult } from '../../../../src/server/constants/board.js';
import { isBoardEmpty, isBoardFull } from '../../../../src/server/utils/boardState.js';
import { allPiecesRotations } from '../../helpers/pieces.js';

const SHOW_LOGS = false;
const SHOW_BOARD = false;

// Lâche la pièce depuis `start`, vérifie la ligne d'arrivée, puis la pose sur le board.
function dropAndPlace(board: Board, piece: IPiece, start: Position, expectedRow: number) {
	if (SHOW_LOGS) console.log(`=== positionHardDrop ${piece.shape} depuis (row:${start.row} col:${start.col}) ===`);
	const resultHardDrop = board.positionHardDrop(piece, start);

	expect(resultHardDrop.result).toBe(MethodResult.SUCCESS);
	expect(resultHardDrop.pos).not.toBeNull();
	const pos = resultHardDrop.pos as Position;
	expect(pos.row).toBe(expectedRow);
	expect(pos.col).toBe(start.col);

	if (SHOW_LOGS) console.log(`=== canAddPiece ${piece.shape} en (row:${pos.row} col:${pos.col}) ===`);
	const { matrix, result } = board.canAddPiece(piece, pos);
	expect(result).toBe(MethodResult.SUCCESS);
	expect(matrix.flat().every((e) => e === CollisionState.NO_COLLISION)).toBeTruthy();

	board.addPiece(piece, pos);
	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
}

function emptyBoard({ piece }: { piece: IPiece }) {
	const board = Board.create();
	const start: Position = { row: 1, col: board.getRandomColumn(piece) };

	dropAndPlace(board, piece, start, board.realHeight - piece.getHeight() - 1);
}

function fillBoard() {
	const board = Board.create();
	const piece = new Piece('.', { row: 1, col: 1 });

	for (let indexColumn = 1; indexColumn <= board.realWidth - 2; indexColumn++) {
		for (let indexLine = 1; indexLine <= board.realHeight - 2; indexLine++) {
			const start: Position = { row: 1, col: indexColumn };
			dropAndPlace(board, piece, start, board.realHeight - piece.getHeight() - indexLine);
		}
	}
	expect(isBoardFull(board)).toBeTruthy();
}

function stack(cases: { piece: IPiece; expectedRow: number }[]) {
	const board = Board.create();

	cases.forEach(({ piece, expectedRow }, i) => {
		if (SHOW_LOGS) console.log(`=== pièce ${i} : ${piece.shape} ===`);
		dropAndPlace(board, piece, piece.position, expectedRow);
	});
}

function invalidPosition() {
	const board = Board.create();
	const piece = new Piece('.', { row: 0, col: 0 });

	const resultHardDrop = board.positionHardDrop(piece, piece.position);

	expect(resultHardDrop.result).toBe(MethodResult.FAIL);
	expect(resultHardDrop.pos).toBeNull();
}

function justReadNoWrite() {
	const board = Board.create();
	const piece = new Piece('.', { row: 1, col: 1 });

	const resultHardDrop = board.positionHardDrop(piece, piece.position);

	expect(resultHardDrop.result).toBe(MethodResult.SUCCESS);
	expect(resultHardDrop.pos?.row).toBe(board.realHeight - piece.getHeight() - 1);
	expect(resultHardDrop.pos?.col).toBe(piece.position.col);
	expect(isBoardEmpty(board)).toBeTruthy();
}

function errorCases() {
	const board = Board.create();
	const piece = new Piece('.', { row: 500, col: -5 });

	const resultHardDrop = board.positionHardDrop(piece, piece.position);

	expect(resultHardDrop.result).toBe(MethodResult.ERROR);
	expect(resultHardDrop.pos).toBeNull();
}

export function testPositionHardDrop(): void {
	// Board par défaut : realHeight = 24 → le sol est la ligne 23.
	// expectedRow = ligne du HAUT de la pièce une fois posée sur ce qui est déjà en dessous.
	const cases: { piece: IPiece; expectedRow: number }[] = [
		{ piece: new Piece('I', { row: 1, col: 1 }, 2), expectedRow: 22 }, // I couché au sol (hauteur 1)
		{ piece: new Piece('I', { row: 1, col: 1 }, 1), expectedRow: 18 }, // I debout sur le I couché (22 - 4)
		{ piece: new Piece('Z', { row: 1, col: 1 }, 2), expectedRow: 17 }, // bloqué par le I debout en col 1
		{ piece: new Piece('O', { row: 1, col: 1 }, 1), expectedRow: 15 }, // sur le Z (cols 1-2)
		{ piece: new Piece('I', { row: 1, col: 3 }, 2), expectedRow: 17 }, // bloqué par le Z en col 3
		{ piece: new Piece('L', { row: 1, col: 6 }, 3), expectedRow: 16 }, // bloqué par le I couché en col 6
		{ piece: new Piece('T', { row: 1, col: 5 }, 3), expectedRow: 14 }, // entre le I (col 5) et le L (col 6)
	];

	it.each(allPiecesRotations())('Lâché sur terrain vide : forme "$shape" direction $arrow', emptyBoard);
	it('Pièce empilée sur une autre', () => stack(cases));
	it('Position de départ invalide', invalidPosition);
	it("Empile jusqu'à remplir tout le terrain", fillBoard);
	it('Ne modifie pas le terrain', justReadNoWrite);
	it("Situations d'erreur", errorCases);
}
