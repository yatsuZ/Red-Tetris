import { expect, it, vi } from 'vitest';
import { Player } from '../../../../src/server/models/Player.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { NEXT_SHAPES_COUNT } from '../../../../src/server/constants/player.js';
import { MethodResult } from '../../../../src/server/constants/board.js';

const SHOW_LOGS = false;

function firstPiece() {
	// Préparation
	const player = Player.create(1, 42);
	const before = [...player.nextShapes];

	// Action
	const res = player.nextPiece();

	if (SHOW_LOGS) {
		console.log(`avant : ${before.join(' ')}`);
		console.log(`activePiece : ${player.activePiece?.shape} en ${JSON.stringify(player.activePiece?.position)}`);
		console.log(`après : ${player.nextShapes.join(' ')}`);
	}

	// Vérification — la 1ʳᵉ shape devient la pièce en jeu, les autres avancent d'un cran
	expect(res).toBe(MethodResult.SUCCESS);
	expect(player.activePiece).toBeInstanceOf(Piece);
	expect(player.activePiece!.shape).toBe(before[0]);
	expect(player.nextShapes.slice(0, NEXT_SHAPES_COUNT - 1)).toEqual(before.slice(1));
	expect(player.nextShapes).toHaveLength(NEXT_SHAPES_COUNT);
	expect(player.indexPiece).toBe(1);
}

function spawnPosition() {
	// Préparation
	const player = Player.create(1, 42);

	// Action
	player.nextPiece();

	// Vérification — la pièce est placée à la position de spawn du board
	const piece = player.activePiece!;
	expect(piece.position).toEqual(player.board.getSpawnPosition(piece));
	expect(piece.orientation).toBe(0);
}

function sameSequence() {
	// Préparation — deux joueurs, même seed
	const a = Player.create(1, 42);
	const b = Player.create(2, 42);

	// Action — 20 pièces chacun
	const shapesA: string[] = [];
	const shapesB: string[] = [];
	for (let i = 0; i < 20; i++) {
		a.nextPiece();
		b.nextPiece();
		shapesA.push(a.activePiece!.shape);
		shapesB.push(b.activePiece!.shape);
	}

	if (SHOW_LOGS) console.log(`suite : ${shapesA.join(' ')}`);

	// Vérification
	expect(shapesA).toEqual(shapesB);
}

function spawnBlocked() {
	// Préparation — les deux premières lignes jouables pleines : aucune pièce ne peut apparaître
	const player = Player.create(1, 42);
	for (const row of [1, 2]) {
		for (let col = 1; col < player.board.realWidth - 1; col++) player.board.grid[row]![col] = 1;
	}

	// Action
	const res = player.nextPiece();

	// Vérification — la pièce est quand même en jeu, mais c'est game over
	expect(res).toBe(MethodResult.FAIL);
	expect(player.isAlive).toBe(false);
	expect(player.activePiece).not.toBeNull();
}

function emptyNextShapes() {
	// Préparation — nextShapes vide (données corrompues)
	const data = Player.create(1, 42).toData();
	const player = Player.fromData({ ...data, nextShapes: [] });

	// Action
	const res = player.nextPiece();

	// Vérification
	expect(res).toBe(MethodResult.ERROR);
	expect(player.activePiece).toBeNull();
	expect(player.indexPiece).toBe(0);
}

function noSpawnPosition() {
	// Préparation — le board ne trouve pas de position de spawn (impossible avec les vraies formes : on le force)
	const player = Player.create(1, 42);
	vi.spyOn(player.board, 'getSpawnPosition').mockReturnValue(null);

	// Action
	const res = player.nextPiece();

	// Vérification — ERROR, pas de pièce en jeu, l'index n'avance pas
	expect(res).toBe(MethodResult.ERROR);
	expect(player.activePiece).toBeNull();
	expect(player.indexPiece).toBe(0);
	expect(player.isAlive).toBe(true);
}

export function testNextPiece(): void {
	it('La 1ʳᵉ shape devient la pièce en jeu, une nouvelle est ajoutée', firstPiece);
	it('La pièce est placée à la position de spawn', spawnPosition);
	it('Même seed → même suite de pièces', sameSequence);
	it('Spawn bloqué : FAIL et isAlive à false', spawnBlocked);
	it('nextShapes vide : ERROR', emptyNextShapes);
	it('Pas de position de spawn : ERROR', noSpawnPosition);
}
