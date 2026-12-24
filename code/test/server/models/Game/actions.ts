import { expect, it } from 'vitest';
import { Game } from '../../../../src/server/models/Game.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { MethodResult } from '../../../../src/server/constants/board.js';
import { GameStatus } from '../../../../src/server/constants/game.js';
import { DirectionOfRotation, PieceMove } from '../../../../src/server/constants/player.js';
import { fillColumn, startGame } from '../../helpers/game.js';
import { showPiece } from '../../helpers/showPiece.js';

const SHOW_LOGS = false;

function onlyMovesThatPlayer() {
	// Préparation : un T au milieu du terrain
	const game = startGame(2);
	const player = game.players[0]!;
	player.activePiece = new Piece('T', { row: 5, col: 4 });
	const other = game.players[1]!.toData();

	// Action / Vérification
	expect(game.movePiece(1, PieceMove.LEFT)).toBe(MethodResult.SUCCESS);
	expect(player.activePiece.position).toEqual({ row: 5, col: 3 });
	expect(game.movePiece(1, PieceMove.RIGHT)).toBe(MethodResult.SUCCESS);
	expect(game.movePiece(1, PieceMove.DOWN)).toBe(MethodResult.SUCCESS);
	expect(player.activePiece.position).toEqual({ row: 6, col: 4 });
	expect(game.rotatePiece(1, DirectionOfRotation.RIGHT)).toBe(MethodResult.SUCCESS);
	expect(player.activePiece.orientation).toBe(1);

	// L'autre joueur n'a pas bougé
	expect(game.players[1]!.toData()).toEqual(other);
}

function hardDropLocks() {
	// Préparation
	const game = startGame(1);
	const player = game.players[0]!;
	player.activePiece = new Piece('O', { row: 1, col: 1 });
	const nextShape = player.nextShapes[0];

	// Action
	const res = game.movePiece(1, PieceMove.HARD_DROP);
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, 'après un hard drop');

	// Vérification : verrouillée tout de suite, la suivante est en jeu
	expect(res).toBe(MethodResult.SUCCESS);
	expect(player.board.getSpectrum()).toEqual([2, 2, 0, 0, 0, 0, 0, 0, 0, 0]);
	expect(player.activePiece.shape).toBe(nextShape);
}

function softDropDoesNotLock() {
	// Préparation : une pièce posée au sol
	const game = startGame(1);
	const player = game.players[0]!;
	const piece = new Piece('O', { row: player.board.realHeight - 3, col: 1 });
	player.activePiece = piece;

	// Action / Vérification : c'est le tick qui verrouille
	expect(game.movePiece(1, PieceMove.DOWN)).toBe(MethodResult.FAIL);
	expect(player.activePiece).toBe(piece);
}

function holds() {
	// Préparation
	const game = startGame(1);
	const player = game.players[0]!;
	const shape = player.activePiece!.shape;

	// Action / Vérification : une seule fois par pièce
	expect(game.holdPiece(1)).toBe(MethodResult.SUCCESS);
	expect(player.heldShape).toBe(shape);
	expect(game.holdPiece(1)).toBe(MethodResult.FAIL);
}

function holdCanKill() {
	// Préparation : le haut du terrain est bouché
	const game = startGame(2);
	const player = game.players[0]!;
	for (let col = 4; col <= 7; col++) fillColumn(player, col, player.board.realHeight - 2);

	// Action
	game.holdPiece(1);

	// Vérification
	expect(player.isAlive).toBe(false);
	expect(game.status).toBe(GameStatus.FINISHED);
	expect(game.getWinner()?.id).toBe(2);
}

function refused(_why: string, makeGame: () => Game, playerId: number) {
	// Préparation
	const game = makeGame();
	const before = game.toData();

	// Action / Vérification
	expect(game.movePiece(playerId, PieceMove.LEFT)).toBe(MethodResult.FAIL);
	expect(game.rotatePiece(playerId, DirectionOfRotation.LEFT)).toBe(MethodResult.FAIL);
	expect(game.holdPiece(playerId)).toBe(MethodResult.FAIL);
	expect(game.toData()).toEqual(before);
}

function notStarted(): Game {
	const game = Game.create('room42');
	game.addPlayer(1);
	return game;
}

function withDeadPlayer(): Game {
	const game = startGame(3);
	game.players[0]!.isAlive = false;
	return game;
}

export function testActions(): void {
	it('actions         : ne touchent que le joueur demandé', onlyMovesThatPlayer);
	it('actions         : HARD_DROP verrouille tout de suite', hardDropLocks);
	it('actions         : DOWN au sol ne verrouille pas', softDropDoesNotLock);
	it('actions         : holdPiece, une fois par pièce', holds);
	it('actions         : holdPiece peut tuer si le haut est bouché', holdCanKill);
	it.each<[string, () => Game, number]>([
		['aucune manche en cours', notStarted, 1],
		['joueur absent de la room', () => startGame(2), 99],
		['joueur mort', withDeadPlayer, 1],
	])('actions         : FAIL si %s', refused);
}
