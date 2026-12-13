import { expect, it } from 'vitest';
import { Board } from '../../../../src/server/models/Board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import type { IPiece, Position } from '../../../../src/server/types/IPiece.js';
import { CellType, MethodResult } from '../../../../src/server/constants/board.js';
import { PLAYABLE_SHAPES } from '../../../../src/server/constants/shapes.js';
import { allPiecesRotations } from '../../helpers/pieces.js';
import { showPiece } from '../../helpers/showPiece.js';

const SHOW_LOGS = false;

// Board par défaut : 20×10 → realHeight = 24 (plafond ligne 0, sol ligne 23), realWidth = 12 (murs col 0 et 11).
// Lignes jouables : 1 à 22, colonnes jouables : 1 à 10.

// Orientation suivante (sens horaire) ou précédente
function next(o: IPiece['orientation'], step: 1 | -1 = 1): IPiece['orientation'] {
	return ((o + 4 + step) % 4) as IPiece['orientation'];
}

// Lance positionRotate, affiche avant/après, et renvoie le résultat
function rotate(board: Board, piece: IPiece, newOrientation: IPiece['orientation']) {
	if (SHOW_LOGS) showPiece(board, piece, 'avant');
	const res = board.positionRotate(piece, newOrientation);
	if (SHOW_LOGS) {
		if (res.pos) showPiece(board, new Piece(piece.shape, res.pos, newOrientation), 'après');
		else console.log(`=== après : refusé (result ${res.result}) ===\n`);
	}
	return res;
}

// Tourne la pièce (en appliquant le résultat) et renvoie la nouvelle position
function applyRotation(board: Board, piece: IPiece, newOrientation: IPiece['orientation']): Position {
	const res = rotate(board, piece, newOrientation);
	expect(res.result).toBe(MethodResult.SUCCESS);
	piece.orientation = newOrientation;
	piece.position = res.pos as Position;
	return piece.position;
}

function freeSpace({ piece }: { piece: IPiece }) {
	// Préparation — pièce au milieu d'un terrain vide
	const board = Board.create();
	piece.position = { row: 8, col: 4 };

	// Action
	const res = rotate(board, piece, next(piece.orientation));

	// Vérification — la rotation passe et la pièce tournée tient à la position renvoyée
	expect(res.result).toBe(MethodResult.SUCCESS);
	expect(res.pos).not.toBeNull();
	const rotated = new Piece(piece.shape, res.pos as Position, next(piece.orientation));
	expect(board.canAddPiece(rotated, rotated.position).result).toBe(MethodResult.SUCCESS);
}

function noDrift(shape: IPiece['shape'], step: 1 | -1) {
	// Préparation
	const board = Board.create();
	const piece = new Piece(shape, { row: 8, col: 4 }, 0);
	const start = { ...piece.position };

	// Action — un tour complet
	for (let i = 0; i < 4; i++) applyRotation(board, piece, next(piece.orientation, step));

	// Vérification — retour pile au point de départ
	expect(piece.orientation).toBe(0);
	expect(piece.position).toEqual(start);
}

function doesNotModify() {
	// Préparation
	const board = Board.create();
	const piece = new Piece('I', { row: 8, col: 10 }, 1);
	const pieceBefore = piece.toData();
	const boardBefore = board.toData();

	// Action — avec un wall kick
	rotate(board, piece, 2);

	// Vérification — ni la pièce ni le terrain n'ont bougé
	expect(piece.toData()).toEqual(pieceBefore);
	expect(board.toData()).toEqual(boardBefore);
}

function kickRightWall() {
	// Préparation — I debout collé au mur droit
	const board = Board.create();
	const piece = new Piece('I', { row: 8, col: 10 }, 1);

	// Action — il se couche (4 de large)
	const res = rotate(board, piece, 2);

	// Vérification — décalé à gauche, collé au mur (cols 7 à 10)
	expect(res.result).toBe(MethodResult.SUCCESS);
	expect(res.pos?.col).toBe(7);
}

function kickLeftWall() {
	// Préparation — I debout collé au mur gauche
	const board = Board.create();
	const piece = new Piece('I', { row: 8, col: 1 }, 1);

	// Action
	const res = rotate(board, piece, 2);

	// Vérification — décalé à droite, collé au mur (cols 1 à 4)
	expect(res.result).toBe(MethodResult.SUCCESS);
	expect(res.pos?.col).toBe(1);
}

function kickFloor() {
	// Préparation — I couché sur le sol (ligne 22)
	const board = Board.create();
	const piece = new Piece('I', { row: 22, col: 4 }, 0);

	// Action — il se redresse (4 de haut)
	const res = rotate(board, piece, 1);

	// Vérification — remonté, posé sur le sol (lignes 19 à 22)
	expect(res.result).toBe(MethodResult.SUCCESS);
	expect(res.pos?.row).toBe(19);
}

function kickCeiling() {
	// Préparation — I couché sur la 1ʳᵉ ligne jouable (au spawn)
	const board = Board.create();
	const piece = new Piece('I', { row: 1, col: 4 }, 0);

	// Action — centré, il toucherait le plafond (ligne 0)
	const res = rotate(board, piece, 1);

	// Vérification — redescendu sous le plafond
	expect(res.result).toBe(MethodResult.SUCCESS);
	expect(res.pos?.row).toBe(1);
}

function kickPiece() {
	// Préparation — J (orientation 3) ; un bloc posé là où la rotation veut aller
	const board = Board.create();
	const piece = new Piece('J', { row: 8, col: 4 }, 3);
	board.grid[8]![4] = CellType.PIECE;

	// Action
	const res = rotate(board, piece, 0);

	// Vérification — décalé ailleurs, et la pièce ne chevauche pas le bloc
	expect(res.result).toBe(MethodResult.SUCCESS);
	expect(res.pos).not.toEqual({ row: 8, col: 4 });
	expect(board.canAddPiece(new Piece('J', res.pos as Position, 0), res.pos as Position).result).toBe(
		MethodResult.SUCCESS,
	);
}

function blocked() {
	// Préparation — I debout dans un puits d'1 case de large : impossible de le coucher
	const board = Board.create();
	for (let row = 1; row < board.realHeight - 1; row++) {
		for (let col = 1; col < board.realWidth - 1; col++) if (col !== 4) board.grid[row]![col] = CellType.PIECE;
	}
	const piece = new Piece('I', { row: 10, col: 4 }, 1);

	// Action
	const res = rotate(board, piece, 2);

	// Vérification
	expect(res.result).toBe(MethodResult.FAIL);
	expect(res.pos).toBeNull();
}

function outOfBoard() {
	// Préparation — pièce en dehors du tableau (données invalides)
	const board = Board.create();
	const piece = new Piece('T', { row: 5, col: 50 }, 0);

	// Action
	const res = board.positionRotate(piece, 1);

	// Vérification
	expect(res.result).toBe(MethodResult.ERROR);
	expect(res.pos).toBeNull();
}

export function testPositionRotate(): void {
	it.each(allPiecesRotations())('Terrain vide : forme "$shape" direction $arrow', freeSpace);
	it.each(PLAYABLE_SHAPES)('Pas de dérive après un tour complet (horaire) : %s', (shape) => noDrift(shape, 1));
	it.each(PLAYABLE_SHAPES)('Pas de dérive après un tour complet (anti-horaire) : %s', (shape) => noDrift(shape, -1));
	it('Ne modifie ni la pièce ni le terrain', doesNotModify);
	it('Wall kick : mur droit', kickRightWall);
	it('Wall kick : mur gauche', kickLeftWall);
	it('Wall kick : sol', kickFloor);
	it('Wall kick : plafond', kickCeiling);
	it('Wall kick : pièce posée', kickPiece);
	it('Aucune position possible : FAIL', blocked);
	it('Pièce hors du tableau : ERROR', outOfBoard);
}
