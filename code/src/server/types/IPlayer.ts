import type { MethodResult } from '../constants/board.js';
import type { DirectionOfRotation, PieceMove } from '../constants/player.js';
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

	// pièce en jeu (celle qui tombe)
	activePiece: PieceData | null;
	// shape mise de côté (la position/rotation sont remises à zéro au hold)
	heldShape: PieceShape | null;
	// un seul hold autorisé par pièce, remis à true quand une nouvelle pièce arrive
	canHold: boolean;
	// les NEXT_SHAPES_COUNT prochaines pièces, pour l'affichage
	nextShapes: PieceShape[];
	// index dans la suite de pièces : nextShapes[i] = pieceAt(indexPiece + i)
	indexPiece: number;
};

export interface IPlayer extends PlayerData {
	board: IBoard;
	activePiece: IPiece | null;

	// =====================================================
	// Création / accès
	// =====================================================

	toData(): PlayerData;
	clone(): IPlayer;

	// =====================================================
	// Action jeux
	// =====================================================

	// Passe à la pièce suivante : nextShapes[0] devient activePiece (à la position de spawn) et une nouvelle shape est ajoutée.
	// Si la pièce ne peut pas apparaître : isAlive passe à false (game over) et retourne FAIL
	nextPiece(): MethodResult;
	// Échange activePiece et heldShape (la nouvelle pièce active repart au spawn). Si heldShape est null : on passe à la pièce suivante.
	// Interdit si canHold est false
	holdPiece(): MethodResult;
	// Déplace la pièce
	movePiece(action: PieceMove): MethodResult;
	// Tourne la pièce
	rotatePiece(direction: DirectionOfRotation): MethodResult;
	// Pose la pièce, supprime les lignes remplies, remet canHold à true et passe à la pièce suivante.
	// Game over (isAlive à false, retourne FAIL) si la pièce suivante ne peut pas apparaître (block out),
	// ou si la pièce est posée entièrement dans la zone cachée sans supprimer de ligne (lock out)
	lockPiece(): {res: MethodResult, nDelLine: number};
	// Ajoute des lignes de pénalité au fond du terrain, la pièce active monte avec lui si besoin.
	// Si le terrain ou la pièce n'a plus la place de monter : isAlive passe à false (game over) et retourne FAIL
	receivePenalties(nPenalties: number): MethodResult;
}
