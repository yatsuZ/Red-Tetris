import type { IPiece, MatrixBin, PieceData, Position } from '../types/IPiece.js';
import { SHAPES } from '../constants/shapes.js';

export class Piece implements IPiece {
	// =====================================================
	// Attributs
	// =====================================================

	readonly shape: IPiece['shape'];
	orientation: IPiece['orientation'];
	position: Position;

	// =====================================================
	// Création / accès
	// =====================================================

	// Position par défaut en (0, 0) : le board donne la vraie position au moment du spawn
	constructor(shape: IPiece['shape'], position: Position = { row: 0, col: 0 }, orientation: 0 | 1 | 2 | 3 = 0) {
		this.shape = shape;
		this.orientation = orientation;
		this.position = { ...position };
	}

	static fromData(data: PieceData): Piece {
		return new Piece(data.shape, data.position, data.orientation);
	}

	toData(): PieceData {
		return {
			shape: this.shape,
			orientation: this.orientation,
			position: { ...this.position },
		};
	}

	getWidth(): number {
		const matrix = this.getMatrix();
		return matrix[0]?.length === undefined ? -1 : matrix[0].length;
	}

	getHeight(): number {
		return this.getMatrix().length;
	}

	clone(): Piece {
		return Piece.fromData(this.toData());
	}

	getMatrix(): MatrixBin {
		return SHAPES[this.shape][this.orientation];
	}

	// =====================================================
	// Mouvement
	// =====================================================

	rotate(): void {
		this.orientation = ((this.orientation + 1) % 4) as 0 | 1 | 2 | 3;
	}
}
