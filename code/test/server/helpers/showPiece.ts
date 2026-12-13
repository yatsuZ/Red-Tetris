import { MethodResult } from '../../../src/server/constants/board.js';
import type { IBoard } from '../../../src/server/types/IBoard.js';
import type { IPiece } from '../../../src/server/types/IPiece.js';
import { showBoard } from '../../../src/server/utils/showBoard.js';

// Affiche le terrain avec la pièce dessinée dessus (la pièce "flotte" : elle n'est pas dans la grille).
// Travaille sur des copies : ni le terrain ni la pièce ne sont modifiés.
export function showPiece(board: IBoard, piece: IPiece | null, title: string): void {
	const p = piece
		? `${piece.shape} orientation ${piece.orientation} en (row:${piece.position.row} col:${piece.position.col})`
		: 'aucune pièce';
	console.log(`=== ${title} : ${p} ===`);

	const view = board.clone();
	if (piece && view.canAddPiece(piece, piece.position).result === MethodResult.SUCCESS)
		view.addPiece(piece.clone(), piece.position);
	showBoard(view.grid, 'ASCII');
}
