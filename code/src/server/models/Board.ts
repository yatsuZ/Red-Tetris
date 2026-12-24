import {
	CollisionState,
	CellType,
	DEFAULT_HEIGHT_BOARD,
	DEFAULT_WIDTH_BOARD,
	BoardInitError,
	MethodResult,
	LineState,
} from '../constants/board.js';
import type { BoardData, IBoard, CellMatrix } from '../types/IBoard.js';
import type { IPiece, Matrix, Position } from '../types/IPiece.js';
import { isBoardEmpty, isBoardFull } from '../utils/boardState.js';
import { getRandomInt } from '../utils/rng.js';

export class Board implements IBoard {
	// =====================================================
	// Attributs
	// =====================================================

	readonly realHeight: number;
	readonly realWidth: number;
	readonly height: number;
	readonly width: number;
	highestPoint: number;
	grid: CellMatrix;

	// =====================================================
	// Création / accès
	// =====================================================

	private constructor(data: BoardData) {
		this.height = data.height;
		this.width = data.width;
		this.realHeight = data.realHeight;
		this.realWidth = data.realWidth;
		this.highestPoint = data.highestPoint;
		this.grid = data.grid.map((row) => [...row]);
	}

	static create(height: number = DEFAULT_HEIGHT_BOARD, width: number = DEFAULT_WIDTH_BOARD): Board {
		if (height < 4) throw new Error(BoardInitError.DEFAULT + BoardInitError.HEIGHT_LOW);
		else if (height > 80) throw new Error(BoardInitError.DEFAULT + BoardInitError.HEIGHT_HIGH);
		else if (width < 4) throw new Error(BoardInitError.DEFAULT + BoardInitError.WIDTH_LOW);
		else if (width > 40) throw new Error(BoardInitError.DEFAULT + BoardInitError.WIDTH_HIGH);
		else if (height < width) throw new Error(BoardInitError.DEFAULT + BoardInitError.WIDTH_HEIGHT);

		const realHeight = height + 4;
		const realWidth = width + 2;
		const board = new Board({
			height,
			width,
			realHeight,
			realWidth,
			highestPoint: height,
			grid: [],
		});
		board.grid = board.initGrid();
		return board;
	}

	static fromData(data: BoardData): Board {
		return new Board(data);
	}

	initGrid(): CellMatrix {
		return Array.from({ length: this.realHeight }, (_, i) =>
			Array.from({ length: this.realWidth }, (_, j) => {
				if (j === 0 || j === this.realWidth - 1 || i === this.realHeight - 1 || i === 0) return CellType.WALL;
				return CellType.EMPTY;
			}),
		);
	}

	clone(): Board {
		return Board.fromData(this.toData());
	}

	getMatrix(): CellMatrix {
		return this.grid.map((row) => [...row]);
	}

	toData(): BoardData {
		return {
			realHeight: this.realHeight,
			realWidth: this.realWidth,
			height: this.height,
			width: this.width,
			highestPoint: this.highestPoint,
			grid: this.getMatrix(),
		};
	}

	// =====================================================
	// Pièces
	// =====================================================

	getSpawnPosition(piece: IPiece): Position | null {
		const pieceWidth = piece.getWidth();
		if (pieceWidth === -1) return null;

		// Pièce centrée horizontalement (arrondi vers la droite), sur la première ligne jouable
		const remainingSpace = this.width - pieceWidth;
		const leftMargin = Math.ceil(remainingSpace / 2);
		return { row: 1, col: 1 + leftMargin };
	}

	canSpawnPiece(piece: IPiece): MethodResult {
		const spawnPosition = this.getSpawnPosition(piece);
		if (spawnPosition === null) return MethodResult.ERROR;

		return this.canAddPiece(piece, spawnPosition).result;
	}

	canAddPiece(piece: IPiece, pos: Position): { matrix: Matrix<CollisionState>; result: MethodResult } {
		let result = MethodResult.SUCCESS;
		const pieceMatrix = piece.getMatrix();

		const matrix: Matrix<CollisionState> = pieceMatrix.map((pieceRow, i) =>
			pieceRow.map((cell, j) => {
				if (cell !== 1) return CollisionState.NO_COLLISION;

				const r = pos.row + i;
				const c = pos.col + j;
				const boardRow = this.grid[r];

				if (boardRow === undefined || boardRow[c] === undefined) {
					result = MethodResult.ERROR;
					return CollisionState.OUT_BOARD;
				}

				const boardCell = boardRow[c];
				if (boardCell === CellType.WALL) {
					result = MethodResult.FAIL;

					return r === this.realHeight - 1 ? CollisionState.GROUND_COLLISION : CollisionState.SIDE_COLLISION;
				}
				if (boardCell === CellType.PIECE) {
					result = MethodResult.FAIL;
					return CollisionState.PIECE_COLLISION;
				}
				// Une ligne de pénalité agit comme un sol surélevé
				if (boardCell === CellType.PENALTY) {
					result = MethodResult.FAIL;
					return CollisionState.GROUND_COLLISION;
				}
				return CollisionState.NO_COLLISION;
			}),
		);

		return { matrix, result };
	}

	addPiece(piece: IPiece, pos: Position): MethodResult {
		const matrix = piece.getMatrix();

		for (let i = 0; i < matrix.length; i++) {
			const pieceRow = matrix[i]!;
			for (let j = 0; j < pieceRow.length; j++) {
				if (pieceRow[j] !== 1) continue;
				const r = pos.row + i;
				const c = pos.col + j;
				const boardRow = this.grid[r];
				if (boardRow === undefined || boardRow[c] === undefined)
					throw new Error(`addPiece: out of bounds write at (${r}, ${c})`);
				boardRow[c] = CellType.PIECE;
			}
		}
		piece.position = { ...pos };
		return MethodResult.SUCCESS;
	}

	positionHardDrop(piece: IPiece, pos: Position): { pos: Position | null; result: MethodResult } {
		let check = this.canAddPiece(piece, pos);
		if (check.result !== MethodResult.SUCCESS) return { pos: null, result: check.result };
		let landing = pos;
		while (check.result === MethodResult.SUCCESS) {
			landing = { row: landing.row + 1, col: landing.col };
			check = this.canAddPiece(piece, landing);
		}
		return { pos: { row: landing.row - 1, col: landing.col }, result: MethodResult.SUCCESS };
	}

	positionRotate(piece: IPiece, newOrientation: IPiece['orientation']): { pos: Position | null; result: MethodResult }
	{
		const rotated = piece.clone();
		rotated.orientation = newOrientation;

		if (this.canAddPiece(piece, piece.position).result === MethodResult.ERROR) return { pos: null, result: MethodResult.ERROR };

		const diffWidth = piece.getWidth() - rotated.getWidth();
		const diffHeight = piece.getHeight() - rotated.getHeight();
		const row = piece.position.row + Math.trunc(diffHeight / 2);
		const col = piece.position.col + Math.trunc(diffWidth / 2);

		const maxShift = Math.max(Math.abs(diffWidth), Math.abs(diffHeight), 1);
		const candidates: Position[] = [{ row, col }];
		for (let shift = 1; shift <= maxShift; shift++) {
			candidates.push({ row, col: col - shift });
			candidates.push({ row, col: col + shift });
			candidates.push({ row: row - shift, col });
			candidates.push({ row: row + shift, col });
		}

		for (const pos of candidates) {
			if (this.canAddPiece(rotated, pos).result === MethodResult.SUCCESS)
				return { pos, result: MethodResult.SUCCESS };
		}
		return { pos: null, result: MethodResult.FAIL };
	}

	// =====================================================
	// Lignes
	// =====================================================

	clearLine(indexLine: number, checkBounds: boolean = true): MethodResult {
		if (checkBounds) {
			if (indexLine <= 0 || indexLine >= this.realHeight - 1) return MethodResult.ERROR;
		}
		const row = this.grid[indexLine];
		if (row === undefined) return MethodResult.ERROR;

		row.forEach((_, indexColumn) => {
			if (indexColumn === 0 || indexColumn === this.realWidth - 1) return;

			row[indexColumn] = CellType.EMPTY;
		});

		return MethodResult.SUCCESS;
	}

	clearLines(indexLines: number[]): { indexLine: number; result: MethodResult }[] {
		return indexLines.map((index) => {
			const result = this.clearLine(index);
			return { indexLine: index, result };
		});
	}

	stateLine(indexLine: number): LineState {
		const row = this.grid[indexLine];

		// Impossible de vérifier les murs
		if (indexLine <= 0 || indexLine >= this.realHeight - 1 || row === undefined || row[1] == undefined)
			return LineState.ERROR;

		const firstCellType = row[1];
		for (let index = 1; index < row.length - 1; index++) {
			const element = row[index];
			if (element !== firstCellType) return LineState.PARTIAL;
		}

		return firstCellType === CellType.EMPTY ? LineState.EMPTY : LineState.FULL;
	}

	stateLines(indexLines: number[]): { indexLine: number; state: LineState }[] {
		return indexLines.map((index) => {
			const res = this.stateLine(index);
			return { indexLine: index, state: res };
		});
	}

	createPartialLine(indexLine: number, indexEmptyColumn: number = getRandomInt(1, this.realWidth - 2)): MethodResult {
		if (
			indexEmptyColumn < 1 ||
			indexEmptyColumn >= this.realWidth ||
			indexLine < 1 ||
			indexLine >= this.realHeight - 1
		)
			return MethodResult.ERROR;
		const row = this.grid[indexLine] as CellType[];
		const stateRow = this.stateLine(indexLine);

		if (stateRow === LineState.EMPTY) {
			for (let i = 1; i < this.realWidth - 1; i++) {
				if (i !== indexEmptyColumn) row[i] = CellType.PIECE;
			}
		} else return MethodResult.FAIL;
		return MethodResult.SUCCESS;
	}

	createPenaltyLine(indexLine: number): MethodResult {
		if (indexLine < 1 || indexLine >= this.realHeight - 1) return MethodResult.ERROR;
		if (this.stateLine(indexLine) !== LineState.EMPTY) return MethodResult.FAIL;

		const row = this.grid[indexLine] as CellType[];
		for (let i = 1; i < this.realWidth - 1; i++) row[i] = CellType.PENALTY;
		return MethodResult.SUCCESS;
	}

	lineCellRise(): MethodResult {
		// Les pénalités restent toujours au fond : la ligne apparaît juste au-dessus de la plus haute
		let targetLine = this.realHeight - 2;
		while (targetLine >= 1 && this.grid[targetLine]![1] === CellType.PENALTY) targetLine--;
		if (targetLine < 1) return MethodResult.FAIL;

		const shift = this.shiftLinesUp(targetLine);
		if (shift !== MethodResult.SUCCESS) return shift;
		// Fait apparaître une nouvelle ligne avec une colonne vide
		return this.createPartialLine(targetLine);
	}

	addPenalty(): MethodResult {
		const shift = this.shiftLinesUp();
		if (shift !== MethodResult.SUCCESS) return shift;
		// Fait apparaître une ligne de pénalité pleine en bas
		return this.createPenaltyLine(this.realHeight - 2);
	}

	// Fait monter d'un cran les lignes non vides de 1 à lastLine pour libérer lastLine (par défaut la ligne du bas).
	// Les lignes sous lastLine ne bougent pas. Retourne FAIL si la première ligne jouable est occupée (game over)
	private shiftLinesUp(lastLine: number = this.realHeight - 2): MethodResult {
		for (let i = 1; i <= lastLine; i++) {
			const row = this.grid[i];
			const stateRow = this.stateLine(i);
			const stateRowAbove = this.stateLine(i - 1);
			if (i === 1 && (stateRow === LineState.FULL || stateRow === LineState.PARTIAL)) return MethodResult.FAIL;
			if (
				row &&
				stateRowAbove === LineState.EMPTY &&
				(stateRow === LineState.FULL || stateRow === LineState.PARTIAL)
			) {
				for (let j = 1; j < this.realWidth - 1; j++) {
					(this.grid[i - 1] as CellType[])[j] = row[j] as CellType;
					row[j] = CellType.EMPTY;
				}
			}
		}
		return MethodResult.SUCCESS;
	}

	lineCellFall(): MethodResult {
		let same = true;
		if (isBoardFull(this) || isBoardEmpty(this)) return MethodResult.FAIL;
		for (let i = this.realHeight - 3; i > 0; i--) {
			const row = this.grid[i];
			const stateRow = this.stateLine(i);
			const stateRowBelow = this.stateLine(i + 1);
			if (
				row &&
				stateRowBelow === LineState.EMPTY &&
				(stateRow === LineState.FULL || stateRow === LineState.PARTIAL)
			) {
				same = false;
				for (let j = 1; j < this.realWidth - 1; j++) {
					(this.grid[i + 1] as CellType[])[j] = row[j] as CellType;
					row[j] = CellType.EMPTY;
				}
			}
		}
		if (same) return MethodResult.FAIL;
		return MethodResult.SUCCESS;
	}

	isHiddenLine(indexLine: number): boolean {
		// Les lignes jouables vont de 1 à realHeight - 2, seules les height dernières sont visibles
		const firstVisibleLine = this.realHeight - 1 - this.height;
		return indexLine >= 1 && indexLine < firstVisibleLine;
	}

	getRandomLine(piece?: IPiece): number {
		if (piece === undefined) return getRandomInt(1, this.realHeight - 2);
		return getRandomInt(1, this.realHeight - piece.getHeight() - 1);
	}

	// =====================================================
	// Colonnes
	// =====================================================

	highestPointColumn(indexColumn: number): number {
		if (indexColumn <= 0 || indexColumn >= this.realWidth - 1) return -1;

		for (let index = 0; index < this.realHeight - 1; index++) {
			if (this.grid[index] === undefined) return -1;
			const cell = (this.grid[index] as CellType[])[indexColumn];
			if (cell === CellType.PIECE || cell === CellType.PENALTY) return index;
		}
		return this.realHeight - 1;
	}

	highestPointsColumns(indexColumns: number[]): { indexColumn: number; highestPoint: number }[] {
		return indexColumns.map((index) => {
			const res = this.highestPointColumn(index);
			return { indexColumn: index, highestPoint: res };
		});
	}

	getRandomColumn(piece?: IPiece): number {
		if (piece === undefined) return getRandomInt(1, this.realWidth - 2);
		return getRandomInt(1, this.realWidth - piece.getWidth() - 1);
	}

	getSpectrum(): number[] {
		const groundRow = this.realHeight - 1;
		const columns = Array.from({ length: this.width }, (_, i) => i + 1);

		// Convertit chaque index de ligne en hauteur depuis le sol (-1 = erreur, conservé tel quel)
		return this.highestPointsColumns(columns).map(({ highestPoint }) =>
			highestPoint === -1 ? -1 : groundRow - highestPoint,
		);
	}
}
