import { expect, it } from 'vitest';
import { Game } from '../../../../src/server/models/Game.js';
import { MethodResult } from '../../../../src/server/constants/board.js';
import { showGame } from '../../helpers/showGame.js';

const SHOW_LOGS = false;

// Room avec Alice (1, host), Bob (2) et Chloe (3)
function makeRoom(): Game {
	const game = Game.create('room42');
	game.addPlayer(1, 'Alice');
	game.addPlayer(2, 'Bob');
	game.addPlayer(3, 'Chloe');
	return game;
}

function givesRole() {
	// Préparation
	const game = makeRoom();
	if (SHOW_LOGS) showGame('Alice est host', game);

	// Action
	const res = game.transferHost(1, 3);
	if (SHOW_LOGS) showGame('Alice donne son rôle à Chloe', game);

	// Vérification : seul l'host change, et c'est lui qui peut démarrer
	expect(res).toBe(MethodResult.SUCCESS);
	expect(game.hostId).toBe(3);
	expect(game.players.map((player) => player.id)).toEqual([1, 2, 3]);
	expect(game.start(1)).toBe(MethodResult.FAIL);
	expect(game.start(3)).toBe(MethodResult.SUCCESS);
}

function newHostLeaves() {
	// Préparation
	const game = makeRoom();
	game.transferHost(1, 3);

	// Action
	game.removePlayer(3);

	// Vérification : le rôle revient au plus ancien
	expect(game.hostId).toBe(1);
}

function refused(playerId: number, newHostId: number) {
	// Préparation
	const game = makeRoom();

	// Action / Vérification
	expect(game.transferHost(playerId, newHostId)).toBe(MethodResult.FAIL);
	expect(game.hostId).toBe(1);
}

export function testTransferHost(): void {
	it('transferHost    : le nouvel host peut démarrer, plus l’ancien', givesRole);
	it('transferHost    : si le nouvel host part, le plus ancien le remplace', newHostLeaves);
	it.each([
		[2, 3], // le demandeur n'est pas l'host
		[2, 2], // un joueur ne peut pas se nommer host lui-même
		[1, 99], // le nouvel host n'est pas dans la room
	])('transferHost    : FAIL si %i donne le rôle à %i', refused);
}
