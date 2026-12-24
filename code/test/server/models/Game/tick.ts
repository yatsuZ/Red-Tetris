import { expect, it } from 'vitest';
import { Game } from '../../../../src/server/models/Game.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { GameStateError, GameStatus } from '../../../../src/server/constants/game.js';
import { PieceMove } from '../../../../src/server/constants/player.js';
import { fillColumn, startGame } from '../../helpers/game.js';
import { showGame } from '../../helpers/showGame.js';
import { showPiece } from '../../helpers/showPiece.js';

const SHOW_LOGS = false;

function movesEveryoneDown() {
	// Préparation
	const game = startGame(3);
	const before = game.players.map((player) => player.activePiece!.position.row);

	// Action
	game.tick();

	// Vérification
	game.players.forEach((player, i) => expect(player.activePiece!.position.row).toBe(before[i]! + 1));
}

function locksOneTickLater() {
	// Préparation : un O juste au-dessus du sol
	const game = startGame(1);
	const player = game.players[0]!;
	const ground = player.board.realHeight - 1;
	const piece = new Piece('O', { row: ground - 3, col: 4 });
	player.activePiece = piece;

	// Action : la pièce touche le sol
	game.tick();
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, 'tick 1, posée mais pas verrouillée');

	// Vérification : elle peut encore bouger
	expect(player.activePiece).toBe(piece);
	expect(player.board.getSpectrum()).toEqual(Array(10).fill(0));
	game.movePiece(1, PieceMove.LEFT);

	// Action : elle ne peut plus descendre
	game.tick();
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, 'tick 2, verrouillée et nouvelle pièce');

	// Vérification : verrouillée à sa dernière position, la suivante est arrivée
	expect(player.activePiece).not.toBe(piece);
	expect(player.board.getSpectrum()).toEqual([0, 0, 2, 2, 0, 0, 0, 0, 0, 0]);
}

function doesNothingWhenNotPlaying() {
	// Préparation : une manche en attente et une terminée
	const waiting = Game.create('room42');
	waiting.addPlayer(1);
	const finished = startGame(2);
	finished.removePlayer(2);
	expect(finished.status).toBe(GameStatus.FINISHED);

	for (const game of [waiting, finished]) {
		const before = game.toData();
		// Action
		game.tick();
		// Vérification
		expect(game.toData()).toEqual(before);
	}
}

function deadPlayerDoesNotMove() {
	// Préparation
	const game = startGame(3);
	game.players[1]!.isAlive = false;
	const before = game.players[1]!.toData();

	// Action
	game.tick();

	// Vérification
	expect(game.players[1]!.toData()).toEqual(before);
	expect(game.status).toBe(GameStatus.PLAYING);
}

// Fait mourir le joueur au prochain tick : pièce posée sur une pile qui bouche le spawn
function prepareDeath(game: Game, index: number): void {
	const player = game.players[index]!;
	const top = player.board.realHeight - 2;
	for (let col = 4; col <= 7; col++) fillColumn(player, col, top - 1);
	player.activePiece = new Piece('.', { row: 1, col: 5 });
}

function lastAliveWins() {
	// Préparation
	const game = startGame(2);
	prepareDeath(game, 0);

	// Action
	game.tick();
	if (SHOW_LOGS) showGame('le joueur 1 est mort', game);

	// Vérification
	expect(game.status).toBe(GameStatus.FINISHED);
	expect(game.getWinner()?.id).toBe(2);
}

function draw() {
	// Préparation
	const game = startGame(2);
	prepareDeath(game, 0);
	prepareDeath(game, 1);

	// Action
	game.tick();

	// Vérification : morts au même tick, personne ne gagne
	expect(game.status).toBe(GameStatus.FINISHED);
	expect(game.getWinner()).toBeNull();
}

function soloUntilTheEnd() {
	// Préparation
	const game = startGame(1);
	let nTicks = 0;

	// Action : personne ne joue, les pièces s'empilent au milieu
	while (game.status === GameStatus.PLAYING && nTicks < 1000) {
		game.tick();
		nTicks++;
	}
	if (SHOW_LOGS) showPiece(game.players[0]!.board, null, `solo terminé après ${nTicks} ticks`);

	// Vérification
	expect(game.status).toBe(GameStatus.FINISHED);
	expect(game.players[0]!.isAlive).toBe(false);
	expect(game.getWinner()).toBeNull();
}

function errorWhenPieceOutOfBoard() {
	// Préparation : une pièce hors du terrain, impossible en jeu normal
	const game = startGame(1);
	game.players[0]!.activePiece = new Piece('O', { row: 100, col: 100 });

	// Action / Vérification
	expect(() => game.tick()).toThrow(GameStateError.DEFAULT + GameStateError.MOVE_DOWN);
}

function errorWhenNothingToLock() {
	// Préparation : un joueur vivant sans pièce, impossible en jeu normal
	const game = startGame(1);
	game.players[0]!.activePiece = null;

	// Action / Vérification
	expect(() => game.tick()).toThrow(GameStateError.DEFAULT + GameStateError.LOCK);
}

export function testTick(): void {
	it('tick            : fait descendre la pièce de chaque joueur', movesEveryoneDown);
	it('tick            : verrouille un tick après avoir touché le sol', locksOneTickLater);
	it('tick            : ne fait rien si aucune manche n’est en cours', doesNothingWhenNotPlaying);
	it('tick            : un joueur mort ne bouge plus', deadPlayerDoesNotMove);
	it('tick            : le dernier vivant gagne', lastAliveWins);
	it('tick            : morts au même tick, pas de gagnant', draw);
	it('tick            : une partie solo va jusqu’au game over', soloUntilTheEnd);
	it('tick            : erreur si la pièce est hors du terrain', errorWhenPieceOutOfBoard);
	it('tick            : erreur si un joueur vivant n’a pas de pièce', errorWhenNothingToLock);
}
