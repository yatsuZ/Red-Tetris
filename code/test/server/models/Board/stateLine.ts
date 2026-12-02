import { expect, it } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { LineState } from '../../../../src/server/constants/board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { showBoard } from '../../../../src/server/utils/showBoard.js';

const SHOW_LOGS = false;
const SHOW_BOARD = false;

const LINE_SELECT = 1;

function stateLine_error() {
	// Préparation
	const board = Board.create();

	// Action
	const results = board.stateLine(-1);

	// Vérification
	expect(results).toBe(LineState.ERROR);
}

function stateLine_empty() {
	// Préparation
	const board = Board.create();

	// Action
	const results = board.stateLine(LINE_SELECT);

	// Vérification
	expect(results).toBe(LineState.EMPTY);
}

// la dernière colonne est vide
function stateLine_partial() {
	// Préparation
	const board = Board.create();
	const piece = new Piece('O', { row: LINE_SELECT, col: 1 });

	// Préparation — on remplit partiellement la ligne
	for (let i = 0; i < 4; i++) {
		board.addPiece(piece, piece.position);
		piece.position.col += 2;
	}
	piece.position.col -= 1;
	board.addPiece(piece, piece.position);

	// Action
	const results = board.stateLine(LINE_SELECT);

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
	// Vérification
	expect(results).toBe(LineState.PARTIAL);
}

function stateLine_full() {
	// Préparation
	const board = Board.create();
	const piece = new Piece('O', { row: LINE_SELECT, col: 1 });

	// Préparation — on remplit toute la ligne
	for (let i = 0; i < 5; i++) {
		board.addPiece(piece, piece.position);
		piece.position.col += 2;
	}

	// Action
	const results = board.stateLine(LINE_SELECT);

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
	// Vérification
	expect(results).toBe(LineState.FULL);
}

export function testStateLine(): void {
	it('LineState ERROR   : Error ligne non existante', stateLine_error);
	it('LineState EMPTY   : La ligne est vide', stateLine_empty);
	it('LineState PARTIAL : La ligne est partiellement remplie', stateLine_partial);
	it('LineState FULL    : La ligne est remplie', stateLine_full);
}
