import { expect, it } from 'vitest';
import { Player } from '../../../../src/server/models/Player.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import type { IPiece, Position } from '../../../../src/server/types/IPiece.js';
import { CellType, MethodResult } from '../../../../src/server/constants/board.js';
import { PieceMove } from '../../../../src/server/constants/player.js';
import { showPiece } from '../../helpers/showPiece.js';

const SHOW_LOGS = false;

// Board par défaut : lignes jouables 1 à 22 (sol ligne 23), colonnes jouables 1 à 10 (murs col 0 et 11).
// T orientation 0 = 3 de large, 2 de haut :
//   # # #
//   . # .

// Joueur avec une pièce en jeu placée à la main
function makePlayer(
	shape: IPiece['shape'] = 'T',
	position: Position = { row: 5, col: 4 },
	orientation: IPiece['orientation'] = 0,
): Player {
	const player = Player.create(1, 42);
	player.activePiece = new Piece(shape, position, orientation);
	return player;
}

// Lance movePiece, affiche avant/après, et renvoie le résultat
function move(player: Player, action: PieceMove): MethodResult {
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, `avant ${PieceMove[action]}`);
	const res = player.movePiece(action);
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, `après ${PieceMove[action]} (result ${res})`);
	return res;
}

function noActivePiece() {
	// Préparation
	const player = Player.create(1, 42);
	const before = player.toData();

	// Action
	const res = player.movePiece(PieceMove.LEFT);

	// Vérification — refus, rien n'a bougé
	expect(res).toBe(MethodResult.FAIL);
	expect(player.toData()).toEqual(before);
}

function oneStep({ action, row, col }: { action: PieceMove; row: number; col: number }) {
	// Préparation
	const player = makePlayer();

	// Action
	const res = move(player, action);

	// Vérification
	expect(res).toBe(MethodResult.SUCCESS);
	expect(player.activePiece!.position).toEqual({ row, col });
}

function blockedBy({ position, action }: { position: Position; action: PieceMove }) {
	// Préparation
	const player = makePlayer('T', position);

	// Action
	const res = move(player, action);

	// Vérification — refus, la pièce n'a pas bougé
	expect(res).toBe(MethodResult.FAIL);
	expect(player.activePiece!.position).toEqual(position);
}

function blockedByPiece() {
	// Préparation — un bloc posé juste à droite de la pièce (ligne du haut du T)
	const player = makePlayer();
	player.board.grid[5]![7] = CellType.PIECE;

	// Action
	const res = move(player, PieceMove.RIGHT);

	// Vérification
	expect(res).toBe(MethodResult.FAIL);
	expect(player.activePiece!.position).toEqual({ row: 5, col: 4 });
}

function slideToWall() {
	// Préparation
	const player = makePlayer();
	let moves = 0;

	// Action — à gauche jusqu'au mur
	while (move(player, PieceMove.LEFT) === MethodResult.SUCCESS) moves++;

	// Vérification — de col 4 à col 1 : 3 déplacements
	expect(moves).toBe(3);
	expect(player.activePiece!.position.col).toBe(1);
}

function hardDropEmpty() {
	// Préparation
	const player = makePlayer();
	const boardBefore = player.board.toData();

	// Action
	const res = move(player, PieceMove.HARD_DROP);

	// Vérification — posé sur le sol (lignes 21-22), même colonne, terrain pas modifié (pas de verrouillage)
	expect(res).toBe(MethodResult.SUCCESS);
	expect(player.activePiece!.position).toEqual({ row: 21, col: 4 });
	expect(player.board.toData()).toEqual(boardBefore);
}

function hardDropStack() {
	// Préparation — la dernière ligne est pleine
	const player = makePlayer();
	for (let col = 1; col < player.board.realWidth - 1; col++) player.board.grid[22]![col] = CellType.PIECE;

	// Action
	const res = move(player, PieceMove.HARD_DROP);

	// Vérification — posé sur la ligne pleine (lignes 20-21)
	expect(res).toBe(MethodResult.SUCCESS);
	expect(player.activePiece!.position).toEqual({ row: 20, col: 4 });
}

function hardDropInvalid() {
	// Préparation — pièce dans le mur de gauche (position invalide)
	const player = makePlayer('T', { row: 5, col: 0 });

	// Action
	const res = player.movePiece(PieceMove.HARD_DROP);

	// Vérification
	expect(res).toBe(MethodResult.FAIL);
	expect(player.activePiece!.position).toEqual({ row: 5, col: 0 });
}

function unknownAction() {
	// Préparation
	const player = makePlayer();

	// Action — action qui n'existe pas
	const res = player.movePiece(99 as PieceMove);

	// Vérification
	expect(res).toBe(MethodResult.ERROR);
	expect(player.activePiece!.position).toEqual({ row: 5, col: 4 });
}

export function testMovePiece(): void {
	it('Pas de pièce active : FAIL', noActivePiece);
	it.each([
		{ name: 'LEFT', action: PieceMove.LEFT, row: 5, col: 3 },
		{ name: 'RIGHT', action: PieceMove.RIGHT, row: 5, col: 5 },
		{ name: 'DOWN', action: PieceMove.DOWN, row: 6, col: 4 },
	])('Terrain vide : $name', oneStep);
	it.each([
		{ name: 'mur gauche', position: { row: 5, col: 1 }, action: PieceMove.LEFT },
		{ name: 'mur droit', position: { row: 5, col: 8 }, action: PieceMove.RIGHT },
		{ name: 'sol', position: { row: 21, col: 4 }, action: PieceMove.DOWN },
	])('Bloqué par le $name : FAIL', blockedBy);
	it('Bloqué par une pièce posée : FAIL', blockedByPiece);
	it("Glisse jusqu'au mur", slideToWall);
	it('HARD_DROP terrain vide : posé sur le sol, terrain pas modifié', hardDropEmpty);
	it('HARD_DROP sur une ligne pleine', hardDropStack);
	it('HARD_DROP depuis une position invalide : FAIL', hardDropInvalid);
	it('Action inconnue : ERROR', unknownAction);
}
