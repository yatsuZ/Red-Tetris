import { expect, it } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { CellType } from '../../../../src/server/constants/board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { showBoard } from '../../../../src/server/utils/showBoard.js';

const SHOW_BOARD = false;

// Pose un bloc d'une cellule à la hauteur voulue (1 = juste au-dessus du sol)
function addBlock(board: Board, col: number, height: number): void {
	const row = board.realHeight - 1 - height;
	board.addPiece(new Piece('.', { row: 0, col: 0 }), { row, col });
}

function show(board: Board): void {
	if (!SHOW_BOARD) return;
	showBoard(board.grid, 'ASCII');
	console.log('spectre =', board.getSpectrum());
}

function onEmptyBoard(height: number, width: number) {
	// Préparation
	const board = Board.create(height, width);

	// Action
	const spectrum = board.getSpectrum();

	// Vérification : une valeur par colonne jouable, toutes à 0
	expect(spectrum).toEqual(Array(width).fill(0));
	show(board);
}

function differentHeights() {
	// Préparation : du sol jusqu'à la première ligne, première et dernière colonnes comprises
	const board = Board.create();
	const maxHeight = board.realHeight - 2;
	addBlock(board, 1, 1);
	addBlock(board, 2, 3);
	addBlock(board, 5, 10);
	addBlock(board, board.width, maxHeight);

	// Action
	const spectrum = board.getSpectrum();

	// Vérification
	expect(spectrum).toEqual([1, 3, 0, 0, 10, 0, 0, 0, 0, maxHeight]);
	show(board);
}

function ignoresHoles() {
	// Préparation : mêmes sommets, colonne 1 avec un trou, colonne 2 pleine
	const board = Board.create();
	addBlock(board, 1, 1);
	addBlock(board, 1, 4);
	for (let height = 1; height <= 4; height++) addBlock(board, 2, height);

	// Action
	const spectrum = board.getSpectrum();

	// Vérification : le trou ne change rien
	expect(spectrum).toEqual([4, 4, 0, 0, 0, 0, 0, 0, 0, 0]);
	show(board);
}

function countsPenalties() {
	// Préparation : un bloc au sol, puis deux pénalités qui le font monter
	const board = Board.create();
	addBlock(board, 3, 1);
	board.addPenalty();
	board.addPenalty();

	// Action
	const spectrum = board.getSpectrum();

	// Vérification
	expect(spectrum).toEqual([2, 2, 3, 2, 2, 2, 2, 2, 2, 2]);
	show(board);
}

function ignoresSpawnCells() {
	// Préparation : une cellule SPAWN n'est pas un bloc posé
	const board = Board.create();
	board.grid[1]![4] = CellType.SPAWN;

	// Action / Vérification
	expect(board.getSpectrum()).toEqual(Array(board.width).fill(0));
	show(board);
}

function doesNotModifyBoard() {
	// Préparation
	const board = Board.create();
	addBlock(board, 4, 2);
	const before = board.toData();

	// Action
	board.getSpectrum();

	// Vérification
	expect(board.toData()).toEqual(before);
}

function errorWhenGridIncomplete() {
	// Préparation : il manque les lignes du bas
	const data = Board.create().toData();
	const board = Board.fromData({ ...data, grid: data.grid.slice(0, 10) });

	// Action
	const spectrum = board.getSpectrum();

	// Vérification : -1 conservé, pas converti en hauteur
	expect(spectrum).toEqual(Array(board.width).fill(-1));
}

export function testGetSpectrum(): void {
	it.each([
		[20, 10],
		[4, 4],
		[80, 40],
	])('getSpectrum     : board vide %i×%i, que des 0', onEmptyBoard);
	it('getSpectrum     : hauteur de chaque colonne depuis le sol', differentHeights);
	it('getSpectrum     : les trous sont ignorés', ignoresHoles);
	it('getSpectrum     : les pénalités comptent comme des blocs', countsPenalties);
	it('getSpectrum     : les cellules SPAWN ne comptent pas', ignoresSpawnCells);
	it('getSpectrum     : ne modifie pas le board', doesNotModifyBoard);
	it('getSpectrum     : -1 si la grille est incomplète', errorWhenGridIncomplete);
}
