import { expect, it } from 'vitest';
import { Game } from '../../../../src/server/models/Game.js';

const SHOW_LOGS = false;

function givesOthers() {
	// Préparation : Bob a une ligne de pénalité, Chloe est morte
	const game = Game.create('room42');
	game.addPlayer(1, 'Alice');
	game.addPlayer(2, 'Bob');
	game.addPlayer(3, 'Chloe');
	game.players[1]!.board.addPenalty();
	game.players[2]!.isAlive = false;

	// Action
	const opponents = game.getOpponents(1);
	if (SHOW_LOGS) console.log("Ce qu'Alice voit :", opponents);

	// Vérification
	expect(opponents).toEqual([
		{ id: 2, name: 'Bob', isAlive: true, spectrum: Array(10).fill(1) },
		{ id: 3, name: 'Chloe', isAlive: false, spectrum: Array(10).fill(0) },
	]);
}

function aloneInRoom() {
	// Préparation
	const game = Game.create('room42');
	game.addPlayer(1);

	// Vérification
	expect(game.getOpponents(1)).toEqual([]);
}

export function testGetOpponents(): void {
	it('getOpponents    : nom, état et spectre des autres joueurs', givesOthers);
	it('getOpponents    : vide si on est seul', aloneInRoom);
}
