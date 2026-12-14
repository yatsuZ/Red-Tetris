import { expect, it } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { CellType, MethodResult, LineState } from '../../../../src/server/constants/board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { showBoard } from '../../../../src/server/utils/showBoard.js';
import { allLinesAre } from '../../../../src/server/utils/boardState.js';

const SHOW_BOARD = false;

function isPenaltyLine(board: Board, indexLine: number): boolean {
	const row = board.grid[indexLine] as CellType[];
	return row.slice(1, -1).every((cell) => cell === CellType.PENALTY);
}

function onEmptyBoard() {
	// Préparation
	const board = Board.create();
	const bottom = board.realHeight - 2;

	// Action
	const res = board.addPenalty();

	// Vérification : seule la ligne du bas est une pénalité
	expect(res).toBe(MethodResult.SUCCESS);
	expect(isPenaltyLine(board, bottom)).toBe(true);
	for (let i = 1; i < bottom; i++) expect(board.stateLine(i)).toBe(LineState.EMPTY);

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
}

function filledUntilGameOver() {
	// Préparation
	const board = Board.create();
	const playableLines = board.realHeight - 2;

	// Action / Vérification : autant de SUCCESS que de lignes jouables, puis FAIL
	for (let i = 0; i < playableLines; i++) expect(board.addPenalty()).toBe(MethodResult.SUCCESS);
	expect(board.addPenalty()).toBe(MethodResult.FAIL);

	expect(allLinesAre(board, LineState.FULL)).toBe(true);
	for (let i = 1; i <= playableLines; i++) expect(isPenaltyLine(board, i)).toBe(true);

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
}

function pushesStackUp() {
	// Préparation : une pièce O posée au sol
	const board = Board.create();
	const bottom = board.realHeight - 2;
	board.addPiece(new Piece('O', { row: 0, col: 0 }), { row: bottom - 1, col: 3 });

	// Action
	const res = board.addPenalty();

	// Vérification : la pièce est montée d'une ligne, la pénalité est dessous
	expect(res).toBe(MethodResult.SUCCESS);
	expect(isPenaltyLine(board, bottom)).toBe(true);
	for (const r of [bottom - 2, bottom - 1]) {
		expect(board.grid[r]![3]).toBe(CellType.PIECE);
		expect(board.grid[r]![4]).toBe(CellType.PIECE);
	}
	expect(board.stateLine(bottom - 3)).toBe(LineState.EMPTY);

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
}

function failWhenTopOccupied() {
	// Préparation : une pièce sur la première ligne jouable
	const board = Board.create();
	board.addPiece(new Piece('O', { row: 0, col: 0 }), { row: 1, col: 1 });
	const before = board.getMatrix();

	// Action
	const res = board.addPenalty();

	// Vérification : game over, rien n'a bougé
	expect(res).toBe(MethodResult.FAIL);
	expect(board.getMatrix()).toEqual(before);
}

function mixedWithLineCellRise() {
	// Préparation
	const board = Board.create();
	const bottom = board.realHeight - 2;

	// Action : une ligne avec trou, puis une pénalité par-dessous
	board.lineCellRise();
	const hole = (board.grid[bottom] as CellType[]).indexOf(CellType.EMPTY);
	board.addPenalty();

	// Vérification : la ligne avec trou est montée intacte au-dessus de la pénalité
	expect(isPenaltyLine(board, bottom)).toBe(true);
	expect(board.stateLine(bottom - 1)).toBe(LineState.PARTIAL);
	expect((board.grid[bottom - 1] as CellType[]).indexOf(CellType.EMPTY)).toBe(hole);

	// Action : une nouvelle ligne avec trou apparaît au-dessus de la pénalité
	board.lineCellRise();

	// Vérification : la pénalité reste au fond, la nouvelle ligne est juste au-dessus, l'ancienne encore au-dessus
	expect(isPenaltyLine(board, bottom)).toBe(true);
	expect(board.stateLine(bottom - 1)).toBe(LineState.PARTIAL);
	expect((board.grid[bottom - 2] as CellType[]).indexOf(CellType.EMPTY)).toBe(hole);

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
}

export function testAddPenalty(): void {
	it('addPenalty      : board vide, la pénalité apparaît en bas', onEmptyBoard);
	it('addPenalty      : remplit le board jusqu’au game over', filledUntilGameOver);
	it('addPenalty      : fait monter les pièces existantes', pushesStackUp);
	it('addPenalty      : FAIL si la première ligne est occupée, grille intacte', failWhenTopOccupied);
	it('addPenalty      : fonctionne avec lineCellRise', mixedWithLineCellRise);
}
