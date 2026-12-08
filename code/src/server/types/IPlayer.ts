import type { MethodResult } from '../constants/board.js';
import type { PieceMove } from '../constants/player.js';
import type { BoardData, IBoard } from './IBoard.js';
import type { IPiece, PieceData, PieceShape } from './IPiece.js';

// =====================================================
// Attributs
// =====================================================

export type PlayerData = {
	readonly id: number;
	name: string; // maximum 10 char
	isAlive: boolean;

	board: BoardData;

	readonly seedPiece: number;
	currentPiece: PieceData | null;
	heldPiece: PieceData | null;
	indexPiece: number;
};

export interface IPlayer extends PlayerData {
	board: IBoard;
	currentPiece: IPiece | null;
	heldPiece: IPiece | null;

	// =====================================================
	// Création / accès
	// =====================================================

	toData(): PlayerData;
	clone(): IPlayer;

	// =====================================================
	// Action jeux
	// =====================================================

	// Récupère la pièce suivante pour currentPiece
	nextPiece(): MethodResult;
	// Échange currentPiece et heldPiece. Si heldPiece est null : currentPiece va dans heldPiece et on passe à la pièce suivante
	holdPiece(): MethodResult;
	// Déplace la pièce
	movePiece(action: PieceMove): MethodResult;
	// Tourne la pièce
	rotatePiece(): MethodResult;
}
