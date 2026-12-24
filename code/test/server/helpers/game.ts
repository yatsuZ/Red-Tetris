import { Game } from '../../../src/server/models/Game.js';
import { Piece } from '../../../src/server/models/Piece.js';
import type { IPlayer } from '../../../src/server/types/IPlayer.js';

// Manche lancée avec des joueurs d'ids 1 à nPlayers, le joueur 1 est l'host
export function startGame(nPlayers: number): Game {
	const game = Game.create('room42');
	for (let id = 1; id <= nPlayers; id++) game.addPlayer(id, 'Joueur' + id);
	game.start(1);
	return game;
}

// Remplit les nLines lignes du bas sauf la colonne 1, et place un I vertical au-dessus de cette colonne :
// un hard drop supprime alors nLines lignes (4 maximum)
export function prepareClear(player: IPlayer, nLines: number): void {
	const bottom = player.board.realHeight - 2;
	for (let i = 0; i < nLines; i++) player.board.createPartialLine(bottom - i, 1);

	const piece = new Piece('I', { row: 1, col: 1 });
	while (piece.getWidth() !== 1) piece.rotate();
	player.activePiece = piece;
}

// Pose une colonne de blocs du sol jusqu'à la hauteur voulue
export function fillColumn(player: IPlayer, col: number, height: number): void {
	const ground = player.board.realHeight - 1;
	for (let i = 1; i <= height; i++) player.board.addPiece(new Piece('.'), { row: ground - i, col });
}
