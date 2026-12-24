import { expect, it } from 'vitest';
import { Game } from '../../../../src/server/models/Game.js';
import { MethodResult } from '../../../../src/server/constants/board.js';
import { GameStatus } from '../../../../src/server/constants/game.js';
import { showGame } from '../../helpers/showGame.js';

const SHOW_LOGS = false;

// Room avec des joueurs d'ids 1 à nPlayers, le joueur 1 est l'host
function makeRoom(nPlayers: number): Game {
	const game = Game.create('room42');
	for (let id = 1; id <= nPlayers; id++) game.addPlayer(id, 'Joueur' + id);
	return game;
}

function removesPlayer() {
	// Préparation
	const game = makeRoom(3);

	// Action
	const res = game.removePlayer(2);

	// Vérification : l'host ne change pas
	expect(res).toBe(MethodResult.SUCCESS);
	expect(game.players.map((player) => player.id)).toEqual([1, 3]);
	expect(game.hostId).toBe(1);
}

function hostLeaves() {
	// Préparation
	const game = makeRoom(3);
	if (SHOW_LOGS) showGame("avant le départ de l'host", game);

	// Action
	game.removePlayer(1);
	if (SHOW_LOGS) showGame("après le départ de l'host", game);

	// Vérification : le plus ancien restant devient host
	expect(game.hostId).toBe(2);
}

function lastLeaves() {
	// Préparation
	const game = makeRoom(1);

	// Action
	game.removePlayer(1);

	// Vérification : room vide, toujours en attente, et le prochain arrivé redevient host
	expect(game.players).toEqual([]);
	expect(game.hostId).toBeNull();
	expect(game.status).toBe(GameStatus.WAITING);
	game.addPlayer(7);
	expect(game.hostId).toBe(7);
}

function unknownPlayer() {
	// Préparation
	const game = makeRoom(2);
	const before = game.toData();

	// Action / Vérification
	expect(game.removePlayer(99)).toBe(MethodResult.FAIL);
	expect(game.toData()).toEqual(before);
}

function multiContinues() {
	// Préparation
	const game = makeRoom(3);
	game.start(1);

	// Action
	game.removePlayer(3);

	// Vérification : encore deux vivants, la manche continue
	expect(game.status).toBe(GameStatus.PLAYING);
	expect(game.getWinner()).toBeNull();
}

function multiEnds() {
	// Préparation : trois joueurs, le 2 est déjà mort
	const game = makeRoom(3);
	game.start(1);
	game.players[1]!.isAlive = false;

	// Action
	game.removePlayer(1);
	if (SHOW_LOGS) showGame('il ne reste que le joueur 3 vivant', game);

	// Vérification
	expect(game.status).toBe(GameStatus.FINISHED);
	expect(game.getWinner()?.id).toBe(3);
}

function soloEnds() {
	// Préparation
	const game = makeRoom(1);
	game.start(1);

	// Action
	game.removePlayer(1);

	// Vérification
	expect(game.status).toBe(GameStatus.FINISHED);
	expect(game.getWinner()).toBeNull();
}

export function testRemovePlayer(): void {
	it('removePlayer    : retire le joueur demandé', removesPlayer);
	it('removePlayer    : le plus ancien remplace l’host', hostLeaves);
	it('removePlayer    : room vide, plus d’host', lastLeaves);
	it('removePlayer    : FAIL si le joueur est inconnu', unknownPlayer);
	it('removePlayer    : la manche continue s’il reste deux vivants', multiContinues);
	it('removePlayer    : le dernier vivant gagne la manche', multiEnds);
	it('removePlayer    : le départ du joueur solo termine la manche', soloEnds);
}
