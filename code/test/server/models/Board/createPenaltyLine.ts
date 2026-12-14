import { expect, it } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { CellType, MethodResult, LineState } from '../../../../src/server/constants/board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { showBoard } from '../../../../src/server/utils/showBoard.js';
import { allLinesAre } from '../../../../src/server/utils/boardState.js';

const SHOW_BOARD = false;

// Vérifie qu'une ligne est entièrement PENALTY (murs exclus) et que ses murs sont intacts
function isPenaltyLine(board: Board, indexLine: number): boolean {
	const row = board.grid[indexLine] as CellType[];
	if (row[0] !== CellType.WALL || row[board.realWidth - 1] !== CellType.WALL) return false;
	return row.slice(1, -1).every((cell) => cell === CellType.PENALTY);
}

function filledWithPenaltyLines() {
	// Préparation
	const board = Board.create();

	for (let i = -1; i < board.realHeight + 1; i++) {
		// Action
		const res = board.createPenaltyLine(i);

		// Vérification
		if (i <= 0 || i >= board.realHeight - 1) expect(res).toBe(MethodResult.ERROR);
		else {
			expect(res).toBe(MethodResult.SUCCESS);
			expect(isPenaltyLine(board, i)).toBe(true);
		}
	}

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
	expect(allLinesAre(board, LineState.FULL)).toBe(true);
}

function wallsUntouched() {
	// Préparation
	const board = Board.create();
	const before = board.getMatrix();

	// Action : lignes de murs (plafond, sol) et hors tableau
	const res = [0, board.realHeight - 1, -1, board.realHeight].map((i) => board.createPenaltyLine(i));

	// Vérification
	res.forEach((r) => expect(r).toBe(MethodResult.ERROR));
	expect(board.getMatrix()).toEqual(before);
}

function failOnNonEmptyLine() {
	// Préparation : une pièce sur deux lignes, une ligne partielle, une ligne de pénalité
	const board = Board.create();
	board.addPiece(new Piece('O', { row: 0, col: 0 }), { row: 5, col: 3 });
	board.createPartialLine(10, 1);
	board.createPenaltyLine(15);
	const before = board.getMatrix();

	// Action / Vérification
	for (const i of [5, 6, 10, 15]) expect(board.createPenaltyLine(i)).toBe(MethodResult.FAIL);
	expect(board.getMatrix()).toEqual(before);

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
}

function onlyTargetLine() {
	// Préparation
	const board = Board.create();
	const target = board.realHeight - 2;

	// Action
	board.createPenaltyLine(target);

	// Vérification : seule la ligne visée est modifiée
	for (let i = 1; i < board.realHeight - 1; i++) {
		if (i === target) expect(board.stateLine(i)).toBe(LineState.FULL);
		else expect(board.stateLine(i)).toBe(LineState.EMPTY);
	}
}

export function testCreatePenaltyLine(): void {
	it('createPenaltyLine : remplit toutes les lignes jouables', filledWithPenaltyLines);
	it('createPenaltyLine : ERROR sur les murs et hors tableau, grille intacte', wallsUntouched);
	it('createPenaltyLine : FAIL si la ligne n’est pas vide, grille intacte', failOnNonEmptyLine);
	it('createPenaltyLine : ne modifie que la ligne visée', onlyTargetLine);
}
