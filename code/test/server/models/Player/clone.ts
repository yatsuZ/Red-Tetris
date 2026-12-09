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
		activePiece: { shape: 'S', orientation: 0, position: { row: 2, col: 4 } },
		heldShape: 'O',
		canHold: false,
		nextShapes: ['I', 'J', 'L', 'O', 'T'],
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
	expect(clone.activePiece).not.toBe(original.activePiece);
	expect(clone.nextShapes).not.toBe(original.nextShapes);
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

function nextShapesIsolation() {
	// Préparation
	const original = makePlayer();
	const clone = original.clone();
	// Action
	clone.nextShapes.shift();
	// Vérification
	expect(original.nextShapes).toEqual(['I', 'J', 'L', 'O', 'T']);
}

function pieceIsolation() {
	// Préparation
	const original = makePlayer();
	const clone = original.clone();
	// Action
	clone.activePiece!.rotate();
	// Vérification
	expect(original.activePiece!.orientation).toBe(0);
}

function primitivesIsolation() {
	// Préparation
	const original = makePlayer();
	const clone = original.clone();
	// Action
	clone.name = 'Autre';
	clone.isAlive = false;
	clone.indexPiece = 10;
	clone.heldShape = 'T';
	clone.canHold = true;
	// Vérification
	expect(original.name).toBe('Clone');
	expect(original.isAlive).toBe(true);
	expect(original.indexPiece).toBe(3);
	expect(original.heldShape).toBe('O');
	expect(original.canHold).toBe(false);
}

export function testClone(): void {
	it("Clone a les mêmes données que l'original", sameData);
	it('Clone retourne des instances différentes (player, board, pièces)', differentInstances);
	it("Modifier le board du clone ne touche pas l'original", boardIsolation);
	it("Modifier les pièces du clone ne touche pas l'original", pieceIsolation);
	it("Modifier nextShapes du clone ne touche pas l'original", nextShapesIsolation);
	it("Modifier les attributs simples du clone ne touche pas l'original", primitivesIsolation);
}
