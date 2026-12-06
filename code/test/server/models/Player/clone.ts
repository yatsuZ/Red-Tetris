import { expect, it } from 'vitest';
import { Player } from '../../../../src/server/models/Player.js';
import { Board } from '../../../../src/server/models/Board.js';
import { CellType } from '../../../../src/server/constants/board.js';
import type { PlayerData } from '../../../../src/server/types/IPlayer.js';

function makePlayer(): Player {
	const data: PlayerData = {
		id: 3,
		name: 'Clone',
		isAlive: true,
		board: Board.create().toData(),
		seedPiece: 99,
		currentPiece: { shape: 'S', orientation: 0, position: { row: 2, col: 4 } },
		heldPiece: { shape: 'O', orientation: 0, position: { row: 1, col: 1 } },
		indexPiece: 3,
	};
	return Player.fromData(data);
}

function sameData() {
	// Préparation
	const original = makePlayer();
	// Action
	const clone = original.clone();
	// Vérification
	expect(clone.toData()).toEqual(original.toData());
}

function differentInstances() {
	// Préparation
	const original = makePlayer();
	// Action
	const clone = original.clone();
	// Vérification — le player et ses objets internes sont tous distincts
	expect(clone).not.toBe(original);
	expect(clone.board).not.toBe(original.board);
	expect(clone.currentPiece).not.toBe(original.currentPiece);
	expect(clone.heldPiece).not.toBe(original.heldPiece);
}

function boardIsolation() {
	// Préparation
	const original = makePlayer();
	const clone = original.clone();
	// Action — modifier une cellule du board du clone
	clone.board.grid[1]![1] = CellType.PIECE;
	// Vérification
	expect(original.board.grid[1]![1]).toBe(CellType.EMPTY);
}

function pieceIsolation() {
	// Préparation
	const original = makePlayer();
	const clone = original.clone();
	// Action
	clone.currentPiece!.rotate();
	clone.heldPiece!.position.col = 8;
	// Vérification
	expect(original.currentPiece!.orientation).toBe(0);
	expect(original.heldPiece!.position.col).toBe(1);
}

function primitivesIsolation() {
	// Préparation
	const original = makePlayer();
	const clone = original.clone();
	// Action
	clone.name = 'Autre';
	clone.isAlive = false;
	clone.indexPiece = 10;
	// Vérification
	expect(original.name).toBe('Clone');
	expect(original.isAlive).toBe(true);
	expect(original.indexPiece).toBe(3);
}

export function testClone(): void {
	it("Clone a les mêmes données que l'original", sameData);
	it('Clone retourne des instances différentes (player, board, pièces)', differentInstances);
	it("Modifier le board du clone ne touche pas l'original", boardIsolation);
	it("Modifier les pièces du clone ne touche pas l'original", pieceIsolation);
	it("Modifier les attributs simples du clone ne touche pas l'original", primitivesIsolation);
}
