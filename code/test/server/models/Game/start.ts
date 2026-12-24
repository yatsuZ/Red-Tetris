import { expect, it } from 'vitest';
import { Game } from '../../../../src/server/models/Game.js';
import { MethodResult } from '../../../../src/server/constants/board.js';
import { GameMode, GameStatus } from '../../../../src/server/constants/game.js';
import { showGame } from '../../helpers/showGame.js';

const SHOW_LOGS = false;

// Room avec des joueurs d'ids 1 à nPlayers, le joueur 1 est l'host
function makeRoom(nPlayers: number): Game {
	const game = Game.create('room42');
	for (let id = 1; id <= nPlayers; id++) game.addPlayer(id, 'Joueur' + id);
	return game;
}

function startsRound(nPlayers: number, mode: GameMode) {
	// Préparation
	const game = makeRoom(nPlayers);

	// Action
	const res = game.start(1);
	if (SHOW_LOGS) showGame(`start à ${nPlayers}`, game);

	// Vérification : tout le monde est vivant avec la même première pièce
	expect(res).toBe(MethodResult.SUCCESS);
	expect(game.status).toBe(GameStatus.PLAYING);
	expect(game.mode).toBe(mode);
	expect(game.players).toHaveLength(nPlayers);
	const firstShape = game.players[0]!.activePiece!.shape;
	for (const player of game.players) {
		expect(player.isAlive).toBe(true);
		expect(player.seedPiece).toBe(game.seedPiece);
		expect(player.activePiece!.shape).toBe(firstShape);
	}
}

function onlyHost() {
	// Préparation
	const game = makeRoom(2);
	const before = game.toData();

	// Action / Vérification
	expect(game.start(2)).toBe(MethodResult.FAIL);
	expect(game.start(99)).toBe(MethodResult.FAIL);
	expect(game.toData()).toEqual(before);
}

function emptyRoom() {
	expect(Game.create('room42').start(1)).toBe(MethodResult.FAIL);
}

function alreadyPlaying() {
	// Préparation
	const game = makeRoom(2);
	game.start(1);
	const before = game.toData();

	// Action / Vérification : la manche en cours n'est pas touchée
	expect(game.start(1)).toBe(MethodResult.FAIL);
	expect(game.toData()).toEqual(before);
}

function restarts() {
	// Préparation : une manche terminée, avec un terrain sali
	const game = makeRoom(3);
	game.start(1);
	const firstSeed = game.seedPiece;
	game.players[0]!.board.addPenalty();
	game.players[0]!.isAlive = false;
	game.removePlayer(3);
	expect(game.status).toBe(GameStatus.FINISHED);
	if (SHOW_LOGS) showGame('manche 1 terminée', game);

	// Action
	const res = game.start(1);
	if (SHOW_LOGS) showGame('manche 2 lancée', game);

	// Vérification : mêmes joueurs, tout le reste est neuf
	expect(res).toBe(MethodResult.SUCCESS);
	expect(game.status).toBe(GameStatus.PLAYING);
	expect(game.seedPiece).not.toBe(firstSeed);
	expect(game.players.map((player) => player.name)).toEqual(['Joueur1', 'Joueur2']);
	expect(game.players[0]!.isAlive).toBe(true);
	expect(game.players[0]!.board.getSpectrum()).toEqual(Array(10).fill(0));
}

export function testStart(): void {
	it.each([
		[1, GameMode.SOLO],
		[2, GameMode.MULTIPLAYER],
		[5, GameMode.MULTIPLAYER],
	])('start           : %i joueur(s) → mode %s', startsRound);
	it('start           : FAIL si le demandeur n’est pas l’host', onlyHost);
	it('start           : FAIL si la room est vide', emptyRoom);
	it('start           : FAIL si une manche est déjà en cours', alreadyPlaying);
	it('start           : relance une manche toute neuve', restarts);
}
