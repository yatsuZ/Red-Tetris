import { CellType, LineState, MethodResult } from '../constants/board.js';
import {
	DirectionOfRotation,
	MAX_NAME_LENGTH,
	NEXT_SHAPES_COUNT,
	PieceMove,
	PlayerInitError,
} from '../constants/player.js';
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
		if (this.activePiece === null) return MethodResult.FAIL;

		const newOrientation = ((this.activePiece.orientation + 4 + direction) % 4) as IPiece['orientation'];
		const rotation = this.board.positionRotate(this.activePiece, newOrientation);
		if (rotation.pos === null) return rotation.result;

		this.activePiece.orientation = newOrientation;
		this.activePiece.position = rotation.pos;
		return MethodResult.SUCCESS;
	}

	lockPiece(): { res: MethodResult; nDelLine: number } {
		if (this.activePiece === null) return { res: MethodResult.FAIL, nDelLine: 0 };

		const piece = this.activePiece;
		const pos = piece.position;

		// La position actuelle doit être valide (sinon état incohérent)
		if (this.board.canAddPiece(piece, pos).result !== MethodResult.SUCCESS)
			return { res: MethodResult.ERROR, nDelLine: 0 };
		// La pièce ne doit plus pouvoir descendre
		if (this.board.canAddPiece(piece, { row: pos.row + 1, col: pos.col }).result === MethodResult.SUCCESS)
			return { res: MethodResult.FAIL, nDelLine: 0 };

		this.board.addPiece(piece, pos);

		// Seules les lignes occupées par la pièce peuvent devenir pleines
		const linesToCheck = Array.from({ length: piece.getHeight() }, (_, i) => pos.row + i);
		const fullLines = this.board
			.stateLines(linesToCheck)
			.filter(({ indexLine, state }) => state === LineState.FULL && this.board.grid[indexLine]![1] === CellType.PIECE)
			.map(({ indexLine }) => indexLine);

		this.board.clearLines(fullLines);
		// Chaque passage de lineCellFall fait descendre d'un cran : un passage par ligne supprimée
		for (let i = 0; i < fullLines.length; i++) this.board.lineCellFall();

		// Lock out : pièce posée entièrement dans la zone cachée, sans supprimer de ligne = game over
		const bottomLine = pos.row + piece.getHeight() - 1;
		if (fullLines.length === 0 && this.board.isHiddenLine(bottomLine)) {
			this.activePiece = null;
			this.isAlive = false;
			return { res: MethodResult.FAIL, nDelLine: 0 };
		}

		this.canHold = true;
		return { res: this.nextPiece(), nDelLine: fullLines.length };
	}

	receivePenalties(nPenalties: number): MethodResult {
		for (let i = 0; i < nPenalties; i++) {
			if (this.board.addPenalty() !== MethodResult.SUCCESS || !this.liftPieceIfBlocked()) {
				this.isAlive = false;
				return MethodResult.FAIL;
			}
		}
		return MethodResult.SUCCESS;
	}

	// Le terrain vient de monter d'une ligne : s'il chevauche la pièce active, elle monte d'une ligne aussi.
	// Retourne false si elle n'a pas la place
	private liftPieceIfBlocked(): boolean {
		if (this.activePiece === null) return true;

		const { row, col } = this.activePiece.position;
		if (this.board.canAddPiece(this.activePiece, { row, col }).result === MethodResult.SUCCESS) return true;

		const lifted: Position = { row: row - 1, col };
		if (this.board.canAddPiece(this.activePiece, lifted).result !== MethodResult.SUCCESS) return false;
		this.activePiece.position = lifted;
		return true;
	}
}
