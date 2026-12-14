import { expect, it } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { CellType, MethodResult, LineState } from '../../../../src/server/constants/board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { showBoard } from '../../../../src/server/utils/showBoard.js';
import { getRandomInt } from '../../../../src/server/utils/rng.js';
import { allLinesAre } from '../../../../src/server/utils/boardState.js';

const SHOW_LOGS = false;
const SHOW_BOARD = false;

function filledWithlineCellRiseEmpty() {
	// Préparation
	const board = Board.create();

	for (let i = 0; i < board.realHeight; i++) {
		const res = board.lineCellRise();
		if (i >= board.realHeight - 2) expect(res).toBe(MethodResult.FAIL);
		else {
			if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
			expect(res).toBe(MethodResult.SUCCESS);
		}
	}
	expect(allLinesAre(board, LineState.PARTIAL)).toBe(true);
}

function filledWithlineCellRise() {
	// Préparation
	const board = Board.create();
	const piece = new Piece('O', { row: 0, col: 0 });

	board.addPiece(piece, { row: 21, col: 1 });

	for (let i = 0; i < board.realHeight; i++) {
		const res = board.lineCellRise();
		if (i >= board.realHeight - 4) expect(res).toBe(MethodResult.FAIL);
		else {
			if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
			expect(res).toBe(MethodResult.SUCCESS);
		}
	}
	expect(allLinesAre(board, LineState.PARTIAL)).toBe(true);
}

function failFilledWithlineCellRise() {
	// Préparation
	const board = Board.create();
	const piece = new Piece('O', { row: 0, col: 0 });

	board.addPiece(piece, { row: 1, col: 1 });
	const res = board.lineCellRise();
	expect(res).toBe(MethodResult.FAIL);
	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
}

function bottomLineHasOneHole() {
	// Préparation
	const board = Board.create();
	const bottom = board.realHeight - 2;

	// Action
	const res = board.lineCellRise();

	// Vérification : une seule case vide, le reste en PIECE, le reste du board vide
	expect(res).toBe(MethodResult.SUCCESS);
	const cells = (board.grid[bottom] as CellType[]).slice(1, -1);
	expect(cells.filter((c) => c === CellType.EMPTY).length).toBe(1);
	expect(cells.filter((c) => c === CellType.PIECE).length).toBe(board.width - 1);
	for (let i = 1; i < bottom; i++) expect(board.stateLine(i)).toBe(LineState.EMPTY);
}

function stackShiftedByOne() {
	// Préparation : une pile de pièces au sol
	const board = Board.create();
	const bottom = board.realHeight - 2;
	board.addPiece(new Piece('O', { row: 0, col: 0 }), { row: bottom - 1, col: 1 });
	board.addPiece(new Piece('O', { row: 0, col: 0 }), { row: bottom - 3, col: 1 });
	const before = board.getMatrix();

	// Action
	board.lineCellRise();

	// Vérification : chaque ligne jouable au-dessus du bas = l'ancienne ligne du dessous
	for (let i = 1; i < bottom; i++) expect(board.grid[i]).toEqual(before[i + 1]);
	expect(board.stateLine(bottom)).toBe(LineState.PARTIAL);
}

function riseAbovePenalty() {
	// Préparation : deux lignes de pénalité au fond
	const board = Board.create();
	const bottom = board.realHeight - 2;
	board.addPenalty();
	board.addPenalty();

	// Action
	const res = board.lineCellRise();

	// Vérification : les pénalités restent au fond, la ligne avec trou apparaît juste au-dessus
	expect(res).toBe(MethodResult.SUCCESS);
	for (const r of [bottom, bottom - 1])
		expect((board.grid[r] as CellType[]).slice(1, -1).every((c) => c === CellType.PENALTY)).toBe(true);
	expect(board.stateLine(bottom - 2)).toBe(LineState.PARTIAL);
	expect(board.stateLine(bottom - 3)).toBe(LineState.EMPTY);

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
}

function riseKeepsStackAbovePenalty() {
	// Préparation : une pénalité au fond, une pièce posée dessus
	const board = Board.create();
	const bottom = board.realHeight - 2;
	board.addPenalty();
	board.addPiece(new Piece('O', { row: 0, col: 0 }), { row: bottom - 2, col: 3 });

	// Action
	board.lineCellRise();

	// Vérification : pénalité au fond, ligne avec trou au-dessus, la pièce est montée d'un cran
	expect((board.grid[bottom] as CellType[]).slice(1, -1).every((c) => c === CellType.PENALTY)).toBe(true);
	expect(board.stateLine(bottom - 1)).toBe(LineState.PARTIAL);
	expect((board.grid[bottom - 1] as CellType[]).includes(CellType.PENALTY)).toBe(false);
	for (const r of [bottom - 3, bottom - 2]) expect(board.grid[r]![3]).toBe(CellType.PIECE);

	if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
}

function failWhenOnlyPenalty() {
	// Préparation : le board est entièrement rempli de pénalités
	const board = Board.create();
	for (let i = 0; i < board.realHeight - 2; i++) board.addPenalty();
	const before = board.getMatrix();

	// Action / Vérification
	expect(board.lineCellRise()).toBe(MethodResult.FAIL);
	expect(board.getMatrix()).toEqual(before);
}

function failKeepsGridIntact() {
	// Préparation : une pièce sur la première ligne jouable
	const board = Board.create();
	board.addPiece(new Piece('O', { row: 0, col: 0 }), { row: 1, col: 4 });
	const before = board.getMatrix();

	// Action / Vérification
	expect(board.lineCellRise()).toBe(MethodResult.FAIL);
	expect(board.getMatrix()).toEqual(before);
}

export function testLineCellRise(): void {
	it('lineCellRise    : les ligne monte jusqua n en plus pouvoir', filledWithlineCellRiseEmpty);
	it('lineCellRise    : les ligne font monter avec des ligne pres existante', filledWithlineCellRise);
	it('lineCellRise    : Élément déjà au sommet', failFilledWithlineCellRise);
	it('lineCellRise    : la ligne du bas a exactement un trou', bottomLineHasOneHole);
	it('lineCellRise    : la pile monte d’exactement une ligne', stackShiftedByOne);
	it('lineCellRise    : apparaît au-dessus des lignes de pénalité', riseAbovePenalty);
	it('lineCellRise    : la pile au-dessus des pénalités monte, les pénalités restent au fond', riseKeepsStackAbovePenalty);
	it('lineCellRise    : FAIL si le board n’est que des pénalités, grille intacte', failWhenOnlyPenalty);
	it('lineCellRise    : FAIL laisse la grille intacte', failKeepsGridIntact);
}
