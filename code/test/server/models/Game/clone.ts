import { expect, it } from 'vitest';
import { Game } from '../../../../src/server/models/Game.js';
import { Player } from '../../../../src/server/models/Player.js';
import { CellType } from '../../../../src/server/constants/board.js';
import { GameMode, GameStatus } from '../../../../src/server/constants/game.js';
import { showGame } from '../../helpers/showGame.js';

const SHOW_LOGS = false;

function makeGame(): Game {
	return Game.fromData({
		roomName: 'clone',
		players: [Player.create(1, 99, 'Alice').toData(), Player.create(2, 99, 'Bob').toData()],
		hostId: 1,
		status: GameStatus.PLAYING,
		mode: GameMode.MULTIPLAYER,
		seedPiece: 99,
	});
}

function sameData() {
	// Préparation
	const original = makeGame();

	// Action
	const clone = original.clone();

	// Vérification
	expect(clone.toData()).toEqual(original.toData());
}

function differentInstances() {
	// Préparation
	const original = makeGame();

	// Action
	const clone = original.clone();

	// Vérification : la partie, la liste et chaque joueur sont distincts
	expect(clone).not.toBe(original);
	expect(clone.players).not.toBe(original.players);
	clone.players.forEach((player, i) => expect(player).not.toBe(original.players[i]));
}

function isolation() {
	// Préparation
	const original = makeGame();
	const before = original.toData();
	const clone = original.clone();

	// Action : tout modifier dans le clone
	clone.players[0]!.board.grid[1]![1] = CellType.PIECE;
	clone.players[0]!.isAlive = false;
	clone.players.pop();
	clone.hostId = 2;
	clone.status = GameStatus.FINISHED;
	clone.mode = null;
	clone.seedPiece = 1;
	if (SHOW_LOGS) {
		showGame('original (ne doit pas bouger)', original);
		showGame('clone modifié', clone);
	}

	// Vérification
	expect(original.toData()).toEqual(before);
}

export function testClone(): void {
	it("Clone a les mêmes données que l'original", sameData);
	it('Clone retourne des instances différentes (partie, joueurs)', differentInstances);
	it("Modifier le clone ne touche pas l'original", isolation);
}
