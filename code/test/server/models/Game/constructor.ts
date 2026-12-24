import { expect, it } from 'vitest';
import { Game } from '../../../../src/server/models/Game.js';
import { Player } from '../../../../src/server/models/Player.js';
import { GameInitError, GameMode, GameStatus } from '../../../../src/server/constants/game.js';
import { UINT32_MAX } from '../../../../src/server/constants/rng.js';
import type { GameData } from '../../../../src/server/types/IGame.js';
import { showGame } from '../../helpers/showGame.js';

const SHOW_LOGS = false;

// Données d'une partie en cours avec deux joueurs
function makeData(): GameData {
	return {
		roomName: 'room42',
		players: [Player.create(1, 1234, 'Alice').toData(), Player.create(2, 1234, 'Bob').toData()],
		hostId: 1,
		status: GameStatus.PLAYING,
		mode: GameMode.MULTIPLAYER,
		seedPiece: 1234,
	};
}

function createDefault() {
	// Action
	const game = Game.create('room42');
	if (SHOW_LOGS) showGame('create', game);

	// Vérification : room vide, en attente, sans host ni mode
	expect(game.roomName).toBe('room42');
	expect(game.players).toEqual([]);
	expect(game.hostId).toBeNull();
	expect(game.status).toBe(GameStatus.WAITING);
	expect(game.mode).toBeNull();
}

function createValidSeed() {
	// Action
	const { seedPiece } = Game.create('room42');

	// Vérification : entier 32 bits non signé
	expect(Number.isInteger(seedPiece)).toBe(true);
	expect(seedPiece).toBeGreaterThanOrEqual(0);
	expect(seedPiece).toBeLessThanOrEqual(UINT32_MAX);
}

function createEmptyRoomName() {
	expect(() => Game.create('')).toThrow(GameInitError.DEFAULT + GameInitError.ROOM_NAME_EMPTY);
}

function fromDataWithPlayers() {
	// Préparation
	const data = makeData();

	// Action
	const game = Game.fromData(data);
	if (SHOW_LOGS) showGame('fromData avec deux joueurs', game);

	// Vérification : les données plates sont devenues de vrais joueurs, dans le même ordre
	for (const player of game.players) expect(player).toBeInstanceOf(Player);
	expect(game.players.map((player) => player.id)).toEqual([1, 2]);
	expect(game.toData()).toEqual(data);
}

function fromDataIsolation() {
	// Préparation
	const data = makeData();
	const game = Game.fromData(data);

	// Action : modifier la data après la création
	data.players[0]!.name = 'Autre';
	data.players.pop();

	// Vérification
	expect(game.players).toHaveLength(2);
	expect(game.players[0]!.name).toBe('Alice');
}

function toDataIsFlat() {
	// Préparation
	const data = makeData();

	// Action : un aller-retour en JSON, comme pour un envoi au client
	const received = JSON.parse(JSON.stringify(Game.fromData(data).toData()));

	// Vérification : rien n'est perdu
	expect(received).toEqual(data);
}

export function testConstructor(): void {
	it('create donne une room vide en attente', createDefault);
	it('create génère une seed valide', createValidSeed);
	it('create refuse un nom de room vide', createEmptyRoomName);
	it('fromData reconstruit les joueurs', fromDataWithPlayers);
	it('Modifier la data après fromData ne touche pas la partie', fromDataIsolation);
	it('toData donne des données plates, envoyables en JSON', toDataIsFlat);
}
