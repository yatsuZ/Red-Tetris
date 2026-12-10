import { MethodResult } from '../constants/board.js';
import {
	MAX_NAME_LENGTH,
	NEXT_SHAPES_COUNT,
	PlayerInitError,
	PlayerResult,
	type PieceMove,
} from '../constants/player.js';
import { PLAYABLE_SHAPES } from '../constants/shapes.js';
import type { IBoard } from '../types/IBoard.js';
import type { IPiece, PieceShape } from '../types/IPiece.js';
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
	// Retourne GAME_OVER si la pièce ne peut pas apparaître, ERROR si aucune position de spawn
	private spawnActivePiece(shape: PieceShape): PlayerResult {
		const piece = new Piece(shape);
		const spawnPosition = this.board.getSpawnPosition(piece);
		if (spawnPosition === null) return PlayerResult.ERROR;
		piece.position = spawnPosition;
		this.activePiece = piece;

		// Traduit le résultat du board en résultat joueur
		const result = this.board.canSpawnPiece(piece);
		if (result === MethodResult.ERROR) return PlayerResult.ERROR;
		if (result === MethodResult.FAIL) return PlayerResult.GAME_OVER;
		return PlayerResult.SUCCESS;
	}

	nextPiece(): PlayerResult {
		const shape = this.nextShapes.shift();
		if (shape === undefined) return PlayerResult.ERROR;

		const result = this.spawnActivePiece(shape);
		if (result === PlayerResult.ERROR) return PlayerResult.ERROR;

		// Garde toujours NEXT_SHAPES_COUNT pièces à l'avance
		this.nextShapes.push(this.pieceAt(this.indexPiece + NEXT_SHAPES_COUNT));
		this.indexPiece++;

		return result;
	}

	holdPiece(): PlayerResult {
		if (this.canHold === false || this.activePiece === null) return PlayerResult.FAIL;

		const previousHeld = this.heldShape;
		this.heldShape = this.activePiece.shape;
		this.canHold = false;

		if (previousHeld !== null) return this.spawnActivePiece(previousHeld);
		return this.nextPiece();
	}

	movePiece(action: PieceMove): PlayerResult {
		throw new Error('Method not implemented.');
	}
	rotatePiece(): PlayerResult {
		throw new Error('Method not implemented.');
	}
}
