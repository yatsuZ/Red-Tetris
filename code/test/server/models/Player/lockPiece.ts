import { expect, it } from 'vitest';
import { Player } from '../../../../src/server/models/Player.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import type { IPiece, Position } from '../../../../src/server/types/IPiece.js';
import { CellType, LineState, MethodResult } from '../../../../src/server/constants/board.js';
import { PieceMove } from '../../../../src/server/constants/player.js';
import type { IBoard } from '../../../../src/server/types/IBoard.js';
import { showBoard } from '../../../../src/server/utils/showBoard.js';

const SHOW_LOGS = false;

// Board par défaut : lignes jouables 1 à 22 (sol ligne 23), colonnes jouables 1 à 10 (murs col 0 et 11).
// O = 2×2, I orientation 1 = vertical (1 de large, 4 de haut).
const BOTTOM = 22;

// Joueur avec une pièce en jeu placée à la main
function makePlayer(
	shape: IPiece['shape'] = 'O',
	position: Position = { row: BOTTOM - 1, col: 1 },
	orientation: IPiece['orientation'] = 0,
): Player {
	const player = Player.create(1, 42);
	player.activePiece = new Piece(shape, position, orientation);
	return player;
}

// Remplit une ligne de PIECE, sauf les colonnes indiquées
function fillLine(player: Player, row: number, exceptCols: number[] = []): void {
	const line = player.board.grid[row] as CellType[];
	for (let col = 1; col <= player.board.width; col++) if (!exceptCols.includes(col)) line[col] = CellType.PIECE;
}

// Affiche le board avec la pièce en jeu dessinée en X (les blocs posés sont des O).
// Contrairement à showPiece, la pièce est dessinée même si elle chevauche un bloc : la case en collision garde le bloc (O, #…).
// Travaille sur une copie : le board n'est pas modifié.
function showLock(board: IBoard, piece: IPiece | null, title: string): void {
	const p = piece
		? `${piece.shape} orientation ${piece.orientation} en (row:${piece.position.row} col:${piece.position.col})`
		: 'aucune pièce';
	console.log(`=== ${title} : ${p} ===`);

	const grid = board.getMatrix();
	if (piece) {
		piece.getMatrix().forEach((pieceRow, i) =>
			pieceRow.forEach((cell, j) => {
				const row = grid[piece.position.row + i];
				const col = piece.position.col + j;
				if (cell === 1 && row !== undefined && row[col] === CellType.EMPTY) row[col] = CellType.SPAWN;
			}),
		);
	}
	showBoard(grid, 'ASCII');
}

// Lance lockPiece, affiche avant/après, et renvoie le résultat
function lock(player: Player, title: string): { res: MethodResult; nDelLine: number } {
	if (SHOW_LOGS) showLock(player.board, player.activePiece, `avant lockPiece — ${title}`);
	const result = player.lockPiece();
	// Après : refus → même pièce au même endroit ; pose → nouvelle pièce au spawn
	if (SHOW_LOGS)
		showLock(player.board, player.activePiece, `après lockPiece — ${title} (res ${result.res}, nDelLine ${result.nDelLine})`);
	return result;
}

// Vérifie que toutes les lignes jouables de 1 à lastRow sont vides
function expectEmptyUntil(player: Player, lastRow: number): void {
	for (let row = 1; row <= lastRow; row++) expect(player.board.stateLine(row)).toBe(LineState.EMPTY);
}

// =====================================================
// Refus
// =====================================================

function noActivePiece() {
	// Préparation
	const player = Player.create(1, 42);
	const before = player.toData();

	// Action
	const result = player.lockPiece();

	// Vérification — refus, rien n'a bougé
	expect(result).toEqual({ res: MethodResult.FAIL, nDelLine: 0 });
	expect(player.toData()).toEqual(before);
}

function canStillFall() {
	// Préparation : pièce en l'air
	const player = makePlayer('T', { row: 5, col: 4 });
	const before = player.toData();

	// Action
	const result = lock(player, 'pièce en l’air');

	// Vérification — refus, rien n'a bougé
	expect(result).toEqual({ res: MethodResult.FAIL, nDelLine: 0 });
	expect(player.toData()).toEqual(before);
}

function invalidPosition() {
	// Préparation : un bloc sous une case de la pièce (état incohérent)
	const player = makePlayer('O', { row: BOTTOM - 1, col: 1 });
	(player.board.grid[BOTTOM] as CellType[])[1] = CellType.PIECE;
	const before = player.toData();

	// Action
	const result = lock(player, 'pièce qui chevauche un bloc');

	// Vérification — erreur, rien n'a bougé
	expect(result).toEqual({ res: MethodResult.ERROR, nDelLine: 0 });
	expect(player.toData()).toEqual(before);
}

// =====================================================
// Pose sans ligne
// =====================================================

function lockWithoutLine() {
	// Préparation : O posé au sol
	const player = makePlayer('O', { row: BOTTOM - 1, col: 1 });
	const expectedShape = player.nextShapes[0];
	const indexBefore = player.indexPiece;

	// Action
	const result = lock(player, 'O au sol');

	// Vérification — la pièce est dans la grille
	expect(result).toEqual({ res: MethodResult.SUCCESS, nDelLine: 0 });
	for (const row of [BOTTOM - 1, BOTTOM])
		for (const col of [1, 2]) expect(player.board.grid[row]![col]).toBe(CellType.PIECE);
	// La pièce suivante est arrivée au spawn
	expect(player.activePiece!.shape).toBe(expectedShape);
	expect(player.activePiece!.position).toEqual(player.board.getSpawnPosition(player.activePiece!));
	expect(player.indexPiece).toBe(indexBefore + 1);
	expect(player.isAlive).toBe(true);
}

function lockAfterHardDrop() {
	// Préparation : vraie pièce au spawn, lâchée
	const player = Player.create(1, 42);
	player.nextPiece();
	player.movePiece(PieceMove.HARD_DROP);

	// Action
	const result = lock(player, 'après hard drop');

	// Vérification
	expect(result).toEqual({ res: MethodResult.SUCCESS, nDelLine: 0 });
	expect(player.board.stateLine(BOTTOM)).toBe(LineState.PARTIAL);
}

// =====================================================
// Suppression de lignes
// =====================================================

function clearOneLine() {
	// Préparation : ligne du bas pleine sauf sous le O
	const player = makePlayer('O', { row: BOTTOM - 1, col: 1 });
	fillLine(player, BOTTOM, [1, 2]);

	// Action
	const result = lock(player, '1 ligne');

	// Vérification — le haut du O est descendu en bas
	expect(result).toEqual({ res: MethodResult.SUCCESS, nDelLine: 1 });
	expect(player.board.grid[BOTTOM]!.slice(1, -1)).toEqual([1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
	expectEmptyUntil(player, BOTTOM - 1);
}

function clearTwoLines() {
	// Préparation : deux lignes du bas pleines sauf sous le O
	const player = makePlayer('O', { row: BOTTOM - 1, col: 1 });
	fillLine(player, BOTTOM, [1, 2]);
	fillLine(player, BOTTOM - 1, [1, 2]);

	// Action
	const result = lock(player, '2 lignes');

	// Vérification — board vide
	expect(result).toEqual({ res: MethodResult.SUCCESS, nDelLine: 2 });
	expectEmptyUntil(player, BOTTOM);
}

function clearFourLines() {
	// Préparation : 4 lignes pleines sauf la colonne 10, un bloc posé au-dessus
	const player = makePlayer('I', { row: BOTTOM - 3, col: 10 }, 1);
	for (let row = BOTTOM - 3; row <= BOTTOM; row++) fillLine(player, row, [10]);
	(player.board.grid[BOTTOM - 4] as CellType[])[1] = CellType.PIECE;

	// Action
	const result = lock(player, '4 lignes avec un I');

	// Vérification — le bloc du dessus est descendu de 4 lignes
	expect(result).toEqual({ res: MethodResult.SUCCESS, nDelLine: 4 });
	expect(player.board.grid[BOTTOM]!.slice(1, -1)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
	expectEmptyUntil(player, BOTTOM - 1);
}

function clearNonContiguousLines() {
	// Préparation : lignes 19, 20, 22 pleines sauf col 10 ; ligne 21 a en plus un trou en col 5
	const player = makePlayer('I', { row: BOTTOM - 3, col: 10 }, 1);
	for (let row = BOTTOM - 3; row <= BOTTOM; row++) fillLine(player, row, [10]);
	(player.board.grid[BOTTOM - 1] as CellType[])[5] = CellType.EMPTY;

	// Action
	const result = lock(player, 'lignes non contiguës');

	// Vérification — seule la ligne 21 reste, descendue tout en bas avec son trou
	expect(result).toEqual({ res: MethodResult.SUCCESS, nDelLine: 3 });
	expect(player.board.grid[BOTTOM]!.slice(1, -1)).toEqual([1, 1, 1, 1, 0, 1, 1, 1, 1, 1]);
	expectEmptyUntil(player, BOTTOM - 1);
}

// =====================================================
// Pénalités
// =====================================================

function penaltyNeverCleared() {
	// Préparation : pénalité au fond, ligne au-dessus pleine sauf sous le O
	const player = makePlayer('O', { row: BOTTOM - 2, col: 1 });
	player.board.addPenalty();
	fillLine(player, BOTTOM - 1, [1, 2]);

	// Action
	const result = lock(player, 'ligne pleine au-dessus d’une pénalité');

	// Vérification — la ligne est supprimée, la pénalité reste au fond
	expect(result).toEqual({ res: MethodResult.SUCCESS, nDelLine: 1 });
	expect(player.board.grid[BOTTOM]!.slice(1, -1).every((c) => c === CellType.PENALTY)).toBe(true);
	expect(player.board.grid[BOTTOM - 1]!.slice(1, -1)).toEqual([1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
	expectEmptyUntil(player, BOTTOM - 2);
}

function landOnPenalty() {
	// Préparation : O posé directement sur une pénalité
	const player = makePlayer('O', { row: BOTTOM - 2, col: 4 });
	player.board.addPenalty();

	// Action
	const result = lock(player, 'O posé sur une pénalité');

	// Vérification — rien de supprimé, pénalité intacte
	expect(result).toEqual({ res: MethodResult.SUCCESS, nDelLine: 0 });
	expect(player.board.grid[BOTTOM]!.slice(1, -1).every((c) => c === CellType.PENALTY)).toBe(true);
	expect(player.board.grid[BOTTOM - 1]![4]).toBe(CellType.PIECE);
}

// =====================================================
// Hold et game over
// =====================================================

function resetsCanHold() {
	// Préparation : le joueur a déjà utilisé son hold
	const player = makePlayer();
	player.canHold = false;

	// Action
	lock(player, 'canHold remis à true');

	// Vérification
	expect(player.canHold).toBe(true);
}

function gameOverOnNextSpawn() {
	// Préparation : le haut du board est bouché, O posé au sol
	const player = makePlayer('O', { row: BOTTOM - 1, col: 1 });
	fillLine(player, 1, [10]);
	fillLine(player, 2, [10]);

	// Action
	const result = lock(player, 'spawn bloqué');

	// Vérification — la pièce est posée mais la suivante ne peut pas apparaître
	expect(result).toEqual({ res: MethodResult.FAIL, nDelLine: 0 });
	expect(player.isAlive).toBe(false);
	expect(player.board.grid[BOTTOM]![1]).toBe(CellType.PIECE);
}

export function testLockPiece(): void {
	it('lockPiece : FAIL sans pièce active, rien ne bouge', noActivePiece);
	it('lockPiece : FAIL si la pièce peut encore descendre, rien ne bouge', canStillFall);
	it('lockPiece : ERROR si la pièce chevauche un bloc, rien ne bouge', invalidPosition);
	it('lockPiece : pose sans ligne, la pièce suivante arrive', lockWithoutLine);
	it('lockPiece : fonctionne après un hard drop', lockAfterHardDrop);
	it('lockPiece : supprime 1 ligne', clearOneLine);
	it('lockPiece : supprime 2 lignes', clearTwoLines);
	it('lockPiece : supprime 4 lignes et fait descendre le reste', clearFourLines);
	it('lockPiece : supprime des lignes non contiguës', clearNonContiguousLines);
	it('lockPiece : ne supprime jamais une pénalité', penaltyNeverCleared);
	it('lockPiece : se pose sur une pénalité', landOnPenalty);
	it('lockPiece : remet canHold à true', resetsCanHold);
	it('lockPiece : game over si la pièce suivante ne peut pas apparaître', gameOverOnNextSpawn);
}
