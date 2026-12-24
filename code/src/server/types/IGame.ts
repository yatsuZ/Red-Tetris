import type { MethodResult } from '../constants/board.js';
import type { GameMode, GameStatus } from '../constants/game.js';
import type { DirectionOfRotation, PieceMove } from '../constants/player.js';
import type { IPlayer, PlayerData } from './IPlayer.js';

// =====================================================
// Attributs
// =====================================================

export type GameData = {
	// nom de la room, celui de l'URL : /<room>/<player_name>
	readonly roomName: string;

	// joueurs de la room, dans leur ordre d'arrivée
	players: PlayerData[];
	// id du joueur qui peut démarrer / relancer la partie, null si la room est vide
	hostId: number | null;

	status: GameStatus;
	// fixé par start selon le nombre de joueurs, ne change pas si un joueur part en pleine manche.
	// null tant qu'aucune manche n'a été lancée
	mode: GameMode | null;

	// seed commune à tous les joueurs (même suite de pièces), change à chaque manche
	seedPiece: number;
};

// Ce qu'un joueur voit d'un adversaire
export type OpponentView = {
	id: number;
	name: string;
	isAlive: boolean;
	// hauteur de chaque colonne, voir IBoard.getSpectrum
	spectrum: number[];
};

export interface IGame extends GameData {
	players: IPlayer[];

	// =====================================================
	// Création / accès
	// =====================================================

	toData(): GameData;
	clone(): IGame;

	// =====================================================
	// Joueurs
	// =====================================================

	// Ajoute un joueur à la room, le premier arrivé devient host.
	// FAIL si une manche est en cours ou si l'id est déjà dans la room. Lance une erreur si le nom est invalide.
	// S'il arrive après la fin d'une manche, isAlive reste à false jusqu'au prochain start
	addPlayer(playerId: number, name?: string): MethodResult;
	// Retire un joueur, même en pleine manche. Si c'était l'host, le plus ancien joueur restant le remplace.
	// FAIL si le joueur n'est pas dans la room
	removePlayer(playerId: number): MethodResult;
	// L'host (playerId) donne son rôle à un autre joueur, possible à tout moment.
	// FAIL si le demandeur n'est pas l'host ou si le nouvel host n'est pas dans la room
	transferHost(playerId: number, newHostId: number): MethodResult;
	// Donne le nom et le spectre de tous les autres joueurs
	getOpponents(playerId: number): OpponentView[];

	// =====================================================
	// Partie
	// =====================================================

	// Démarre ou relance une manche : nouvelle seed, joueurs recréés avec un terrain vide, mode SOLO ou MULTIPLAYER.
	// FAIL si le demandeur n'est pas l'host ou si une manche est déjà en cours
	start(playerId: number): MethodResult;
	// Un pas de gravité pour chaque joueur vivant : la pièce descend d'une ligne, ou se verrouille si elle est posée.
	// Lance une erreur si l'état d'un joueur est incohérent (bug) : à attraper par GameManager
	tick(): void;
	// Donne le dernier joueur vivant d'une manche terminée, null sinon (toujours null en mode SOLO)
	getWinner(): IPlayer | null;

	// =====================================================
	// Actions d'un joueur
	// =====================================================

	// Passent par Game et non par Player : verrouiller une pièce peut envoyer des pénalités aux adversaires
	// et terminer la manche. FAIL si aucune manche n'est en cours, ou si le joueur est mort ou absent de la room

	// Déplace la pièce du joueur. HARD_DROP la verrouille immédiatement
	movePiece(playerId: number, action: PieceMove): MethodResult;
	// Tourne la pièce du joueur
	rotatePiece(playerId: number, direction: DirectionOfRotation): MethodResult;
	// Met la pièce du joueur de côté
	holdPiece(playerId: number): MethodResult;
}
