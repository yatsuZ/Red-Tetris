import { expect, it } from 'vitest';
import { Player } from '../../../../src/server/models/Player.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { CellType, MethodResult } from '../../../../src/server/constants/board.js';
import { fillColumn } from '../../helpers/game.js';
import { showPiece } from '../../helpers/showPiece.js';

const SHOW_LOGS = false;

// Joueur avec un O en haut à gauche, posé sur une colonne : le spawn (au milieu) reste libre
function makePlayer(row: number): Player {
	const player = Player.create(1, 42);
	fillColumn(player, 1, player.board.realHeight - 1 - (row + 2));
	player.activePiece = new Piece('O', { row, col: 1 });
	return player;
}

function entirelyHidden() {
	// Préparation : le O occupe les lignes 1 et 2
	const player = makePlayer(1);
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, 'O entièrement caché');

	// Action
	const result = player.lockPiece();

	// Vérification : mort alors que la pièce suivante avait la place d'apparaître
	expect(result).toEqual({ res: MethodResult.FAIL, nDelLine: 0 });
	expect(player.isAlive).toBe(false);
	expect(player.activePiece).toBeNull();
	expect(player.board.grid[1]![1]).toBe(CellType.PIECE);
}

function partlyVisible() {
	// Préparation : le O occupe les lignes 2 et 3, la 3 est visible
	const player = makePlayer(2);
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, 'O à moitié visible');

	// Action
	const result = player.lockPiece();

	// Vérification
	expect(result.res).toBe(MethodResult.SUCCESS);
	expect(player.isAlive).toBe(true);
}

function savedByClearedLine() {
	// Préparation : la ligne 2 est pleine sauf les colonnes 1 et 2, le O la complète
	const player = makePlayer(1);
	for (let col = 3; col <= player.board.width; col++) player.board.grid[2]![col] = CellType.PIECE;
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, 'O caché, mais complète la ligne 2');

	// Action
	const result = player.lockPiece();

	// Vérification
	expect(result).toEqual({ res: MethodResult.SUCCESS, nDelLine: 1 });
	expect(player.isAlive).toBe(true);
}

export function testLockOut(): void {
	it('lock out        : pièce entièrement cachée, le joueur meurt', entirelyHidden);
	it('lock out        : pièce en partie visible, le joueur survit', partlyVisible);
	it('lock out        : sauvé si la pièce supprime une ligne', savedByClearedLine);
}
