import { expect, it } from 'vitest';
import { Piece } from '../../../../src/server/models/Piece.js';
import { type IPiece, type PieceData, type Position } from '../../../../src/server/types/IPiece.js';
import { getRandomInt } from '../../../../src/server/utils/rng.js';
import { Board } from '../../../../src/server/models/Board.js';
import type { BoardData, CellMatrix } from '../../../../src/server/types/IBoard.js';
import {
	CELL_EMOJI,
	CellType,
	DEFAULT_HEIGHT_BOARD,
	DEFAULT_WIDTH_BOARD,
	BoardInitError,
	EXAMPLE_BOARD_MATRIX,
} from '../../../../src/server/constants/board.js';

function defaut() {
	// Préparation
	const terrain = Board.create();
	// Action — (ici rien, on teste juste l'état initial)

	// Vérification
	const ref: BoardData = {
		width: DEFAULT_WIDTH_BOARD,
		height: DEFAULT_HEIGHT_BOARD,
		realHeight: DEFAULT_HEIGHT_BOARD + 4,
		realWidth: DEFAULT_WIDTH_BOARD + 2,
		highestPoint: DEFAULT_HEIGHT_BOARD,
		grid: [...EXAMPLE_BOARD_MATRIX],
	};
	expect(terrain.toData()).toEqual(ref);
}

function init(width: number, height: number) {
	const terrain: Board = Board.create(height, width);
	const ref: BoardData = {
		width: width,
		height: height,
		realHeight: height + 4,
		realWidth: width + 2,
		highestPoint: height,
		grid: [...terrain.getMatrix()],
	};
	expect(terrain.toData()).toEqual(ref);
}

export function testConstructor(): void {
	const heightTooSmall: number = getRandomInt(-100, 3);
	const heightTooHigh: number = getRandomInt(81, 100);
	const widthTooSmall: number = getRandomInt(-100, 3);
	const widthTooHigh: number = getRandomInt(41, 100);
	const w = getRandomInt(4, 40);
	const h = w * 2;

	it.each([{ displayH: DEFAULT_HEIGHT_BOARD, displayW: DEFAULT_WIDTH_BOARD }])(
		'Génération Board par défaut (h: $displayH, w: $displayW)',
		defaut,
	);
	it.each([{ h: h, w: w }])('Génération Board par défaut (h: $h, w: $w)', () => {
		init(w, h);
	});

	it.each([
		[heightTooSmall, 10, BoardInitError.HEIGHT_LOW], // [hauteur, largeur, erreur attendue]
		[heightTooHigh, 10, BoardInitError.HEIGHT_HIGH],
		[20, widthTooSmall, BoardInitError.WIDTH_LOW],
		[20, widthTooHigh, BoardInitError.WIDTH_HIGH],
		[20, 40, BoardInitError.WIDTH_HEIGHT], // height < width
	])('Doit throw la bonne erreur pour h:%i, w:%i', (h, w, specificError) => {
		expect(() => Board.create(h, w)).toThrow(BoardInitError.DEFAULT + specificError);
	});
}
