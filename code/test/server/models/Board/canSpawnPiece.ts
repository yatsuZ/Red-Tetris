import { describe, it, expect, vi, afterEach } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { showBoard } from '../../../../src/server/utils/showBoard.js';
import { MethodResult } from '../../../../src/server/constants/board.js';

const SHOW_LOGS = false;
const SHOW_BOARD = false;

function validSpawn() {
	// Préparation
	const board = Board.create();
	const piece = new Piece('O', { row: 0, col: 0 });

	if (SHOW_LOGS) {
		console.log(`=== canSpawnPiece O ===`);
		if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
	}

	// Action
	const res = board.canSpawnPiece(piece);

	// Vérification
	expect(res).toBe(MethodResult.SUCCESS);
}

function invalidSpawn() {
	// Préparation
	const board = Board.create();
	const piece = new Piece('O', { row: 1, col: 4 });

	board.addPiece(piece, { row: 1, col: 4 });

	if (SHOW_LOGS) {
		console.log(`=== canSpawnPiece O ===`);
		if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
	}

	// Action
	const res = board.canSpawnPiece(piece);

	// Vérification
	expect(res).toBe(MethodResult.FAIL);
}

function errorGetWidth() {
	describe('Échec de getWidth sur la pièce', () => {
		afterEach(() => {
			vi.restoreAllMocks(); // remet les vraies méthodes après chaque test
		});

		it('renvoie ERROR si la largeur de la pièce vaut -1', () => {
			// Préparation
			const board = Board.create();
			const piece = new Piece('O', { row: 0, col: 0 });

			if (SHOW_LOGS) {
				console.log(`=== canSpawnPiece O ===`);
				if (SHOW_BOARD) showBoard(board.grid, 'ASCII');
			}

			// À partir d'ici, piece.getWidth() renvoie -1
			vi.spyOn(piece, 'getMatrix').mockReturnValue([]);

			// Action
			const res = board.canSpawnPiece(piece);

			// Vérification
			expect(res).toBe(MethodResult.ERROR);
		});
	});
}

export function testCanSpawnPiece(): void {
	it('Spawn valide   : res SUCCESS', validSpawn);
	it('Spawn invalide : res FAIL', invalidSpawn);
	errorGetWidth();
}
