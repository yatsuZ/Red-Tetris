import { MethodResult } from '../constants/board.js';
import { DirectionOfRotation, MAX_NAME_LENGTH, NEXT_SHAPES_COUNT, PieceMove, PlayerInitError } from '../constants/player.js';
import { PLAYABLE_SHAPES } from '../constants/shapes.js';
import type { IBoard } from '../types/IBoard.js';
import type { IPiece, PieceShape, Position } from '../types/IPiece.js';
import type { IPlayer, PlayerData } from '../types/IPlayer.js';
import { hashU32 } from '../utils/rng.js';
import { Board } from './Board.js';
import { Piece } from './Piece.js';

export class Player implements IPlayer {
	// =====================================================
	// Attributs
	// =====================================================

	readonly id: number;
	name: string; // maximum 10 char
	isAlive: boolean;

	board: IBoard;

	readonly seedPiece: number;
	activePiece: IPiece | null;
	heldShape: PieceShape | null;
	canHold: boolean;
	nextShapes: PieceShape[];
	indexPiece: number;

	// =====================================================
	// Création / accès
	// =====================================================

	private constructor(data: PlayerData) {
		this.id = data.id;
		this.name = data.name;
		this.isAlive = data.isAlive;
		this.seedPiece = data.seedPiece;
		this.indexPiece = data.indexPiece;
		this.nextShapes = [...data.nextShapes];
		this.heldShape = data.heldShape;
		this.canHold = data.canHold;

		this.board = Board.fromData(data.board);
		this.activePiece = data.activePiece ? Piece.fromData(data.activePiece) : null;
	}

	static create(id: number, seedPiece: number, name: string = 'Guest_' + id): Player {
		if (name.length <= 0) throw new Error(PlayerInitError.DEFAULT + PlayerInitError.NAME_SHORT);
		else if (name.length > MAX_NAME_LENGTH) throw new Error(PlayerInitError.DEFAULT + PlayerInitError.NAME_LONG);
		const player = new Player({
			id: id,
			name: name,
			isAlive: true,
			board: Board.create().toData(),
			seedPiece: seedPiece,
			activePiece: null,
			heldShape: null,
			canHold: true,
			nextShapes: [],
			indexPiece: 0,
		});
		// Remplit les prochaines pièces à partir de la seed
		player.nextShapes = Array.from({ length: NEXT_SHAPES_COUNT }, (_, i) => player.pieceAt(i));
		return player;
	}

	static fromData(data: PlayerData): Player {
		return new Player(data);
	}

	toData(): PlayerData {
		return {
			id: this.id,
			name: this.name,
			isAlive: this.isAlive,
			board: this.board.toData(),
			seedPiece: this.seedPiece,
			activePiece: this.activePiece ? this.activePiece.toData() : null,
			heldShape: this.heldShape,
			canHold: this.canHold,
			nextShapes: [...this.nextShapes],
			indexPiece: this.indexPiece,
		};
	}

	clone(): Player {
		return Player.fromData(this.toData());
	}
	// =====================================================
	// Action jeux
	// =====================================================

	private pieceAt(index: number): PieceShape {
		const draw: number = hashU32(this.seedPiece + index) % PLAYABLE_SHAPES.length;
		return PLAYABLE_SHAPES[draw]!;
	}

	// Crée une nouvelle pièce à partir de la shape, la place au spawn et en fait l'activePiece.
	// Si la pièce ne peut pas apparaître : isAlive passe à false (game over) et retourne FAIL.
	// Retourne ERROR si aucune position de spawn
	private spawnActivePiece(shape: PieceShape): MethodResult {
		const piece = new Piece(shape);
		const spawnPosition = this.board.getSpawnPosition(piece);
		if (spawnPosition === null) return MethodResult.ERROR;
		piece.position = spawnPosition;
		this.activePiece = piece;

		const result = this.board.canSpawnPiece(piece);
		if (result === MethodResult.FAIL) this.isAlive = false;
		return result;
	}

	nextPiece(): MethodResult {
		const shape = this.nextShapes.shift();
		if (shape === undefined) return MethodResult.ERROR;

		const result = this.spawnActivePiece(shape);
		if (result === MethodResult.ERROR) return MethodResult.ERROR;

		// Garde toujours NEXT_SHAPES_COUNT pièces à l'avance
		this.nextShapes.push(this.pieceAt(this.indexPiece + NEXT_SHAPES_COUNT));
		this.indexPiece++;

		return result;
	}

	holdPiece(): MethodResult {
		if (this.canHold === false || this.activePiece === null) return MethodResult.FAIL;

		const previousHeld = this.heldShape;
		this.heldShape = this.activePiece.shape;
		this.canHold = false;

		if (previousHeld !== null) return this.spawnActivePiece(previousHeld);
		return this.nextPiece();
	}

	movePiece(action: PieceMove): MethodResult {
		if (this.activePiece === null) return MethodResult.FAIL;


		let newPosition: Position = { ...this.activePiece.position };
		switch (action) {
			case PieceMove.LEFT:
				newPosition.col -= 1;
				break;
			case PieceMove.RIGHT:
				newPosition.col += 1;
				break;
			case PieceMove.DOWN:
				newPosition.row += 1;
				break;
			case PieceMove.HARD_DROP: {
				const drop = this.board.positionHardDrop(this.activePiece, newPosition);
				if (drop.pos === null) return drop.result;
				newPosition = drop.pos;
				break;
			}
			default:
				return MethodResult.ERROR;
		}

		const result = this.board.canAddPiece(this.activePiece, newPosition).result;
		if (result !== MethodResult.SUCCESS) return result;

		this.activePiece.position = newPosition;
		return MethodResult.SUCCESS;
	}

	rotatePiece(direction: DirectionOfRotation): MethodResult {
		if (this.activePiece === null || this.board.canAddPiece(this.activePiece, this.activePiece.position).result !== MethodResult.SUCCESS) return MethodResult.FAIL;

		const oldOrientation = this.activePiece.orientation;
		const newOrientation = ((oldOrientation + 4 + direction) % 4) as typeof oldOrientation;
		this.activePiece.orientation = newOrientation;

		const result = this.board.canAddPiece(this.activePiece, this.activePiece.position).result;
		if (result !== MethodResult.SUCCESS) {
			this.activePiece.orientation = oldOrientation;
			return result;
		}

		return MethodResult.SUCCESS;
	}
}
