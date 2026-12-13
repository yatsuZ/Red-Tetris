import { expect, it, vi } from 'vitest';
import { Player } from '../../../../src/server/models/Player.js';
import { MethodResult } from '../../../../src/server/constants/board.js';

// Joueur avec une pièce en jeu
function makePlayer(): Player {
	const player = Player.create(1, 42);
	player.nextPiece();
	return player;
}

function noActivePiece() {
	// Préparation — joueur tout juste créé, pas de pièce en jeu
	const player = Player.create(1, 42);
	const before = player.toData();

	// Action
	const res = player.holdPiece();

	// Vérification — refus, rien n'a bougé
	expect(res).toBe(MethodResult.FAIL);
	expect(player.toData()).toEqual(before);
}

function cannotHold() {
	// Préparation
	const player = makePlayer();
	player.canHold = false;
	const before = player.toData();

	// Action
	const res = player.holdPiece();

	// Vérification — refus, rien n'a bougé
	expect(res).toBe(MethodResult.FAIL);
	expect(player.toData()).toEqual(before);
}

function firstHold() {
	// Préparation — heldShape vide
	const player = makePlayer();
	const activeShape = player.activePiece!.shape;
	const nextShape = player.nextShapes[0];

	// Action
	const res = player.holdPiece();

	// Vérification — la shape est mise de côté et la pièce suivante arrive
	expect(res).toBe(MethodResult.SUCCESS);
	expect(player.heldShape).toBe(activeShape);
	expect(player.activePiece!.shape).toBe(nextShape);
	expect(player.indexPiece).toBe(2);
	expect(player.canHold).toBe(false);
}

function swapWithHeld() {
	// Préparation — une shape déjà gardée, pièce active tournée et déplacée
	const player = makePlayer();
	player.heldShape = 'Z';
	const activeShape = player.activePiece!.shape;
	player.activePiece!.rotate();
	player.activePiece!.position = { row: 10, col: 3 };
	const nextShapes = [...player.nextShapes];

	// Action
	const res = player.holdPiece();

	// Vérification — échange, la pièce repart au spawn en orientation 0, la suite ne bouge pas
	const piece = player.activePiece!;
	expect(res).toBe(MethodResult.SUCCESS);
	expect(piece.shape).toBe('Z');
	expect(piece.orientation).toBe(0);
	expect(piece.position).toEqual(player.board.getSpawnPosition(piece));
	expect(player.heldShape).toBe(activeShape);
	expect(player.nextShapes).toEqual(nextShapes);
	expect(player.indexPiece).toBe(1);
	expect(player.canHold).toBe(false);
}

function holdTwice() {
	// Préparation
	const player = makePlayer();
	player.holdPiece();
	const before = player.toData();

	// Action — 2ᵉ hold sur la même pièce
	const res = player.holdPiece();

	// Vérification — refusé
	expect(res).toBe(MethodResult.FAIL);
	expect(player.toData()).toEqual(before);
}

function spawnBlocked() {
	// Préparation — une shape gardée et les deux premières lignes jouables pleines
	const player = makePlayer();
	player.heldShape = 'O';
	for (const row of [1, 2]) {
		for (let col = 1; col < player.board.realWidth - 1; col++) player.board.grid[row]![col] = 1;
	}

	// Action
	const res = player.holdPiece();

	// Vérification
	expect(res).toBe(MethodResult.FAIL);
	expect(player.isAlive).toBe(false);
}

function noSpawnPosition() {
	// Préparation — une shape gardée, et le board ne trouve pas de position de spawn (forcé)
	const player = makePlayer();
	player.heldShape = 'O';
	vi.spyOn(player.board, 'getSpawnPosition').mockReturnValue(null);

	// Action
	const res = player.holdPiece();

	// Vérification
	expect(res).toBe(MethodResult.ERROR);
	expect(player.isAlive).toBe(true);
}

export function testHoldPiece(): void {
	it('Pas de pièce active : FAIL', noActivePiece);
	it('canHold à false : FAIL', cannotHold);
	it('1ᵉʳ hold : la shape est gardée et la pièce suivante arrive', firstHold);
	it('Hold avec une shape gardée : échange et retour au spawn', swapWithHeld);
	it('Deux holds sur la même pièce : le 2ᵉ est refusé', holdTwice);
	it('Spawn bloqué : FAIL et isAlive à false', spawnBlocked);
	it('Pas de position de spawn : ERROR', noSpawnPosition);
}
