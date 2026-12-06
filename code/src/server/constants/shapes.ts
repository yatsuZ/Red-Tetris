import type { PieceShape, Rotations } from '../types/IPiece.js';

export const PLAYABLE_SHAPES: PieceShape[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

export const SPECIAL_SHAPES: PieceShape[] = ['.'];

export const ALL_SHAPES: PieceShape[] = [...PLAYABLE_SHAPES, ...SPECIAL_SHAPES];


export const SHAPES: Record<PieceShape, Rotations> = {
	I: [[[1, 1, 1, 1]], [[1], [1], [1], [1]], [[1, 1, 1, 1]], [[1], [1], [1], [1]]],
	J: [
		[
			[1, 0, 0],
			[1, 1, 1],
		],
		[
			[1, 1],
			[1, 0],
			[1, 0],
		],
		[
			[1, 1, 1],
			[0, 0, 1],
		],
		[
			[0, 1],
			[0, 1],
			[1, 1],
		],
	],
	L: [
		[
			[0, 0, 1],
			[1, 1, 1],
		],
		[
			[1, 0],
			[1, 0],
			[1, 1],
		],
		[
			[1, 1, 1],
			[1, 0, 0],
		],
		[
			[1, 1],
			[0, 1],
			[0, 1],
		],
	],
	O: [
		[
			[1, 1],
			[1, 1],
		],
		[
			[1, 1],
			[1, 1],
		],
		[
			[1, 1],
			[1, 1],
		],
		[
			[1, 1],
			[1, 1],
		],
	],
	S: [
		[
			[0, 1, 1],
			[1, 1, 0],
		],
		[
			[1, 0],
			[1, 1],
			[0, 1],
		],
		[
			[0, 1, 1],
			[1, 1, 0],
		],
		[
			[1, 0],
			[1, 1],
			[0, 1],
		],
	],
	T: [
		[
			[1, 1, 1],
			[0, 1, 0],
		],
		[
			[0, 1],
			[1, 1],
			[0, 1],
		],
		[
			[0, 1, 0],
			[1, 1, 1],
		],
		[
			[1, 0],
			[1, 1],
			[1, 0],
		],
	],
	Z: [
		[
			[1, 1, 0],
			[0, 1, 1],
		],
		[
			[0, 1],
			[1, 1],
			[1, 0],
		],
		[
			[1, 1, 0],
			[0, 1, 1],
		],
		[
			[0, 1],
			[1, 1],
			[1, 0],
		],
	],
	'.': [[[1]], [[1]], [[1]], [[1]]],
};

export const ORIENTATION_SYMBOLS = ['→', '↓', '←', '↑'] as const;

export const ALL_ORIENTATIONS = [0, 1, 2, 3] as const;
