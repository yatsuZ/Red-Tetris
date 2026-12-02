import { expect, it } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { LineState } from '../../../../src/server/constants/board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { showBoard } from '../../../../src/server/utils/showBoard.js';

const SHOW_LOGS = false;
const SHOW_BOARD = false;

const FULL = [1, 4, 8, 9, 10, 17, 19, 20, 22];
const PARTIAL = [3, 7, 11, 16, 18, 21];
const EMPTY = [2, 5, 6, 12, 13, 14, 15];
const ERROR = [-1, 0, 23, 24, 25];

// Place les pièces sur le terrain
function placePiece(board: Board) {
	const piece = new Piece('.', { row: 1, col: 1 });

	for (let i = 1; i < board.realWidth - 1; i++) {
		for (let j = 1; j < board.realHeight; j++) {
			if (FULL.includes(j)) board.addPiece(piece, { row: j, col: i });
			else if (PARTIAL.includes(j)) {
				if (i != board.realWidth - 2) board.addPiece(piece, { row: j, col: i });
			}
		}
	}
}

// results attendue
// Lignes remplies entièrement : 1 4 8 9 10 17 19 20 22
// Lignes remplies partiellement : 3 7 11 16 18 21
// Lignes laissées vides : 2 5 6 12 13 14 15
// Lignes invalides : -1 0 23 24 25
function stateLines() {
	// Préparation
	const board = Board.create();
	const Lines_Verif = [
		-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
	];

	// Préparation — on place les pièces
	placePiece(board);

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');

	// Action
	const results = board.stateLines(Lines_Verif);

	// Vérification
	for (const lineResult of results) {
		if (FULL.includes(lineResult.indexLine)) expect(lineResult.state).toBe(LineState.FULL);
		else if (PARTIAL.includes(lineResult.indexLine)) expect(lineResult.state).toBe(LineState.PARTIAL);
		else if (EMPTY.includes(lineResult.indexLine)) expect(lineResult.state).toBe(LineState.EMPTY);
		else if (ERROR.includes(lineResult.indexLine)) expect(lineResult.state).toBe(LineState.ERROR);
	}
}

export function testStateLines(): void {
	it('StateLines    : Vérifie plusieurs lignes à la fois', stateLines);
}
