import { expect, it } from 'vitest';
import { Game } from '../../../../src/server/models/Game.js';
import { Player } from '../../../../src/server/models/Player.js';
import { GameMode, GameStatus } from '../../../../src/server/constants/game.js';

// Partie dans l'état voulu, avec un joueur par valeur de alive (ids 1, 2, 3...)
function makeGame(status: GameStatus, mode: GameMode | null, alive: boolean[]): Game {
	const players = alive.map((isAlive, i) => ({ ...Player.create(i + 1, 42).toData(), isAlive }));
	return Game.fromData({ roomName: 'room42', players, hostId: 1, status, mode, seedPiece: 42 });
}

function winner(status: GameStatus, mode: GameMode | null, alive: boolean[], expected: number | null) {
	expect(makeGame(status, mode, alive).getWinner()?.id ?? null).toBe(expected);
}

export function testGetWinner(): void {
	it.each([
		[GameStatus.FINISHED, GameMode.MULTIPLAYER, [false, true, false], 2],
		[GameStatus.FINISHED, GameMode.MULTIPLAYER, [false, false], null], // morts en même temps
		[GameStatus.FINISHED, GameMode.SOLO, [false], null],
		[GameStatus.PLAYING, GameMode.MULTIPLAYER, [true, true], null],
		[GameStatus.WAITING, null, [true, true], null],
	])('getWinner       : %s, %s, vivants = %j → %s', winner);
}
