import { expect, it } from 'vitest';
import { GameStatus } from '../../../../src/server/constants/game.js';
import { PieceMove } from '../../../../src/server/constants/player.js';
import { fillColumn, prepareClear, startGame } from '../../helpers/game.js';
import { showPiece } from '../../helpers/showPiece.js';

const SHOW_LOGS = false;

function sendsLinesMinusOne(nLines: number, nPenalties: number) {
	// Préparation
	const game = startGame(3);
	prepareClear(game.players[0]!, nLines);
	if (SHOW_LOGS)
		showPiece(game.players[0]!.board, game.players[0]!.activePiece, `prêt à supprimer ${nLines} ligne(s)`);

	// Action
	game.movePiece(1, PieceMove.HARD_DROP);
	if (SHOW_LOGS) showPiece(game.players[1]!.board, game.players[1]!.activePiece, 'un adversaire après');

	// Vérification : chaque adversaire reçoit tout, le joueur ne reçoit rien (il lui reste le bout du I)
	expect(game.players[0]!.board.getSpectrum()).toEqual([4 - nLines, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
	for (const opponent of game.players.slice(1))
		expect(opponent.board.getSpectrum()).toEqual(Array(10).fill(nPenalties));
}

function sentByTick() {
	// Préparation : le I est déjà au fond, le prochain tick le verrouille
	const game = startGame(2);
	const player = game.players[0]!;
	prepareClear(player, 3);
	player.movePiece(PieceMove.HARD_DROP);

	// Action
	game.tick();

	// Vérification
	expect(game.players[1]!.board.getSpectrum()).toEqual(Array(10).fill(2));
}

function deadReceivesNothing() {
	// Préparation
	const game = startGame(3);
	game.players[1]!.isAlive = false;
	prepareClear(game.players[0]!, 4);

	// Action
	game.movePiece(1, PieceMove.HARD_DROP);

	// Vérification
	expect(game.players[1]!.board.getSpectrum()).toEqual(Array(10).fill(0));
	expect(game.players[2]!.board.getSpectrum()).toEqual(Array(10).fill(3));
}

function killsWhenBoardIsFull() {
	// Préparation : une colonne de l'adversaire touche déjà le haut
	const game = startGame(2);
	const opponent = game.players[1]!;
	fillColumn(opponent, 1, opponent.board.realHeight - 2);
	prepareClear(game.players[0]!, 2);

	// Action
	game.movePiece(1, PieceMove.HARD_DROP);

	// Vérification
	expect(opponent.isAlive).toBe(false);
	expect(game.status).toBe(GameStatus.FINISHED);
	expect(game.getWinner()?.id).toBe(1);
}

export function testPenalties(): void {
	it.each([
		[1, 0],
		[2, 1],
		[3, 2],
		[4, 3],
	])('pénalités       : %i ligne(s) supprimée(s) → %i pénalité(s) par adversaire', sendsLinesMinusOne);
	it('pénalités       : envoyées aussi quand c’est le tick qui verrouille', sentByTick);
	it('pénalités       : un joueur mort n’en reçoit pas', deadReceivesNothing);
	it('pénalités       : terrain plein, l’adversaire meurt', killsWhenBoardIsFull);
}
