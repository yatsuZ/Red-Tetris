import { expect, it } from 'vitest';
import { Game } from '../../../../src/server/models/Game.js';
import { MethodResult } from '../../../../src/server/constants/board.js';
import { GameStatus } from '../../../../src/server/constants/game.js';
import { PlayerInitError } from '../../../../src/server/constants/player.js';
import { showGame } from '../../helpers/showGame.js';

const SHOW_LOGS = false;

function firstIsHost() {
	// Préparation
	const game = Game.create('room42');

	// Action
	const results = [game.addPlayer(5, 'Alice'), game.addPlayer(2, 'Bob'), game.addPlayer(9)];
	if (SHOW_LOGS) showGame('trois joueurs ajoutés, Alice en premier', game);

	// Vérification : ordre d'arrivée gardé, le premier reste host
	expect(results).toEqual([MethodResult.SUCCESS, MethodResult.SUCCESS, MethodResult.SUCCESS]);
	expect(game.players.map((player) => player.name)).toEqual(['Alice', 'Bob', 'Guest_9']);
	expect(game.hostId).toBe(5);
}

function sameSeed() {
	// Préparation
	const game = Game.create('room42');

	// Action
	game.addPlayer(1);
	game.addPlayer(2);

	// Vérification : tous les joueurs ont la seed de la partie
	for (const player of game.players) expect(player.seedPiece).toBe(game.seedPiece);
}

function refusesSameId() {
	// Préparation
	const game = Game.create('room42');
	game.addPlayer(1, 'Alice');

	// Action
	const res = game.addPlayer(1, 'Bob');

	// Vérification
	expect(res).toBe(MethodResult.FAIL);
	expect(game.players.map((player) => player.name)).toEqual(['Alice']);
}

function refusesWhilePlaying() {
	// Préparation
	const game = Game.create('room42');
	game.addPlayer(1);
	game.start(1);

	// Action
	const res = game.addPlayer(2);

	// Vérification
	expect(res).toBe(MethodResult.FAIL);
	expect(game.players).toHaveLength(1);
}

function joinsAfterRound() {
	// Préparation : une manche à deux, gagnée par le joueur 1
	const game = Game.create('room42');
	game.addPlayer(1, 'Alice');
	game.addPlayer(2, 'Bob');
	game.start(1);
	game.removePlayer(2);
	expect(game.status).toBe(GameStatus.FINISHED);

	// Action
	const res = game.addPlayer(3, 'Chloe');
	if (SHOW_LOGS) showGame('Chloe arrive après la fin de la manche', game);

	// Vérification : accepté, mais ne compte pas comme survivant
	expect(res).toBe(MethodResult.SUCCESS);
	expect(game.players[1]!.isAlive).toBe(false);
	expect(game.getWinner()?.id).toBe(1);

	// Action / Vérification : il joue normalement à la manche suivante
	game.start(1);
	expect(game.players.every((player) => player.isAlive)).toBe(true);
}

function invalidName() {
	// Préparation
	const game = Game.create('room42');

	// Action / Vérification : erreur, et la room n'a pas changé
	expect(() => game.addPlayer(1, '')).toThrow(PlayerInitError.DEFAULT + PlayerInitError.NAME_SHORT);
	expect(game.players).toEqual([]);
	expect(game.hostId).toBeNull();
}

export function testAddPlayer(): void {
	it('addPlayer       : le premier arrivé est host', firstIsHost);
	it('addPlayer       : tous les joueurs ont la seed de la partie', sameSeed);
	it('addPlayer       : FAIL si l’id est déjà dans la room', refusesSameId);
	it('addPlayer       : FAIL si une manche est en cours', refusesWhilePlaying);
	it('addPlayer       : accepté après une manche, sans fausser le gagnant', joinsAfterRound);
	it('addPlayer       : erreur si le nom est invalide', invalidName);
}
