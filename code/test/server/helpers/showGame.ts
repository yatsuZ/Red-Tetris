import type { GameData } from '../../../src/server/types/IGame.js';

// Affiche un résumé d'une partie : room, état, puis une ligne par joueur
export function showGame(title: string, game: GameData): void {
	const lines = [
		`--- ${title} ---`,
		`room = "${game.roomName}" | status = ${game.status} | mode = ${game.mode} | seed = ${game.seedPiece}`,
	];
	if (game.players.length === 0) lines.push('  (aucun joueur)');
	for (const player of game.players) {
		const host = player.id === game.hostId ? ' [HOST]' : '';
		const alive = player.isAlive ? 'vivant' : 'mort';
		lines.push(
			`  #${player.id} ${player.name}${host} : ${alive}, prochaines pièces = ${player.nextShapes.join(' ')}`,
		);
	}
	console.log(lines.join('\n') + '\n');
}
