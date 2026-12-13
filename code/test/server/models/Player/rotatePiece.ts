import { expect, it } from 'vitest';
import { Player } from '../../../../src/server/models/Player.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import type { IPiece, Position } from '../../../../src/server/types/IPiece.js';
import { CellType, MethodResult } from '../../../../src/server/constants/board.js';
import { DirectionOfRotation } from '../../../../src/server/constants/player.js';
import { PLAYABLE_SHAPES } from '../../../../src/server/constants/shapes.js';
import { showPiece } from '../../helpers/showPiece.js';

const SHOW_LOGS = false;

// Joueur avec une pièce en jeu placée à la main
function makePlayer(
	shape: IPiece['shape'] = 'T',
	position: Position = { row: 8, col: 4 },
	orientation: IPiece['orientation'] = 0,
): Player {
	const player = Player.create(1, 42);
	player.activePiece = new Piece(shape, position, orientation);
	return player;
}

// Lance rotatePiece, affiche avant/après, et renvoie le résultat
function rotate(player: Player, direction: DirectionOfRotation): MethodResult {
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, `avant ${DirectionOfRotation[direction]}`);
	const res = player.rotatePiece(direction);
	if (SHOW_LOGS)
		showPiece(player.board, player.activePiece, `après ${DirectionOfRotation[direction]} (result ${res})`);
	return res;
}

function noActivePiece() {
	// Préparation
	const player = Player.create(1, 42);
	const before = player.toData();

	// Action
	const res = player.rotatePiece(DirectionOfRotation.RIGHT);

	// Vérification — refus, rien n'a bougé
	expect(res).toBe(MethodResult.FAIL);
	expect(player.toData()).toEqual(before);
}

function oneRotation({
	direction,
	orientation,
}: {
	direction: DirectionOfRotation;
	orientation: IPiece['orientation'];
}) {
	// Préparation — T orientation 0
	const player = makePlayer();

	// Action
	const res = rotate(player, direction);

	// Vérification — RIGHT : 0 → 1, LEFT : 0 → 3 (pas de modulo négatif)
	expect(res).toBe(MethodResult.SUCCESS);
	expect(player.activePiece!.orientation).toBe(orientation);
}

function fullTurn(shape: IPiece['shape'], direction: DirectionOfRotation) {
	// Préparation
	const player = makePlayer(shape);
	const before = player.activePiece!.toData();

	// Action — 4 rotations dans le même sens
	for (let i = 0; i < 4; i++) expect(rotate(player, direction)).toBe(MethodResult.SUCCESS);

	// Vérification — retour pile au départ (orientation et position)
	expect(player.activePiece!.toData()).toEqual(before);
}

function wallKick() {
	// Préparation — I debout collé au mur droit
	const player = makePlayer('I', { row: 8, col: 10 }, 1);

	// Action
	const res = rotate(player, DirectionOfRotation.RIGHT);

	// Vérification — couché, décalé à gauche contre le mur (cols 7 à 10)
	expect(res).toBe(MethodResult.SUCCESS);
	expect(player.activePiece!.orientation).toBe(2);
	expect(player.activePiece!.position.col).toBe(7);
}

function blocked() {
	// Préparation — I debout dans un puits d'1 case de large
	const player = makePlayer('I', { row: 10, col: 4 }, 1);
	for (let row = 1; row < player.board.realHeight - 1; row++) {
		for (let col = 1; col < player.board.realWidth - 1; col++)
			if (col !== 4) player.board.grid[row]![col] = CellType.PIECE;
	}
	const before = player.activePiece!.toData();

	// Action
	const res = rotate(player, DirectionOfRotation.RIGHT);

	// Vérification — refus, la pièce n'a pas bougé
	expect(res).toBe(MethodResult.FAIL);
	expect(player.activePiece!.toData()).toEqual(before);
}

export function testRotatePiece(): void {
	it('Pas de pièce active : FAIL', noActivePiece);
	it.each([
		{ name: 'RIGHT', direction: DirectionOfRotation.RIGHT, orientation: 1 as const },
		{ name: 'LEFT', direction: DirectionOfRotation.LEFT, orientation: 3 as const },
	])('Une rotation $name', oneRotation);
	it.each(PLAYABLE_SHAPES)('Tour complet RIGHT, retour au départ : %s', (shape) =>
		fullTurn(shape, DirectionOfRotation.RIGHT),
	);
	it.each(PLAYABLE_SHAPES)('Tour complet LEFT, retour au départ : %s', (shape) =>
		fullTurn(shape, DirectionOfRotation.LEFT),
	);
	it('Wall kick contre le mur droit', wallKick);
	it('Rotation impossible : FAIL, pièce inchangée', blocked);
}
