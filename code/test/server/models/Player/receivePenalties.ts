import { expect, it } from 'vitest';
import { Player } from '../../../../src/server/models/Player.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { MethodResult } from '../../../../src/server/constants/board.js';
import { fillColumn } from '../../helpers/game.js';
import { showPiece } from '../../helpers/showPiece.js';

const SHOW_LOGS = false;

function pieceInTheAir(nPenalties: number) {
	// Préparation : la pièce est loin du sol
	const player = Player.create(1, 42);
	player.activePiece = new Piece('T', { row: 2, col: 4 });

	// Action
	const res = player.receivePenalties(nPenalties);

	// Vérification : le terrain monte, la pièce ne bouge pas
	expect(res).toBe(MethodResult.SUCCESS);
	expect(player.board.getSpectrum()).toEqual(Array(10).fill(nPenalties));
	expect(player.activePiece.position).toEqual({ row: 2, col: 4 });
}

function pieceOnTheGround() {
	// Préparation : la pièce est posée au sol, pas encore verrouillée
	const player = Player.create(1, 42);
	const ground = player.board.realHeight - 1;
	player.activePiece = new Piece('O', { row: ground - 2, col: 4 });
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, 'avant');

	// Action
	const res = player.receivePenalties(3);
	if (SHOW_LOGS) showPiece(player.board, player.activePiece, 'après 3 pénalités');

	// Vérification : elle est remontée de trois lignes, posée sur les pénalités
	expect(res).toBe(MethodResult.SUCCESS);
	expect(player.isAlive).toBe(true);
	expect(player.activePiece.position).toEqual({ row: ground - 5, col: 4 });
}

function withoutPiece() {
	// Préparation
	const player = Player.create(1, 42);

	// Action / Vérification
	expect(player.receivePenalties(2)).toBe(MethodResult.SUCCESS);
	expect(player.board.getSpectrum()).toEqual(Array(10).fill(2));
}

function boardIsFull() {
	// Préparation : une colonne touche déjà le haut
	const player = Player.create(1, 42);
	fillColumn(player, 1, player.board.realHeight - 2);

	// Action / Vérification
	expect(player.receivePenalties(1)).toBe(MethodResult.FAIL);
	expect(player.isAlive).toBe(false);
}

function pieceIsStuck() {
	// Préparation : le terrain peut monter d'une ligne, mais pas la pièce, déjà tout en haut
	const player = Player.create(1, 42);
	fillColumn(player, 5, player.board.realHeight - 3);
	player.activePiece = new Piece('.', { row: 1, col: 5 });

	// Action / Vérification
	expect(player.receivePenalties(1)).toBe(MethodResult.FAIL);
	expect(player.isAlive).toBe(false);
}

export function testReceivePenalties(): void {
	it.each([0, 1, 4])('receivePenalties : %i pénalité(s), la pièce en l’air ne bouge pas', pieceInTheAir);
	it('receivePenalties : la pièce posée remonte avec le terrain', pieceOnTheGround);
	it('receivePenalties : fonctionne sans pièce active', withoutPiece);
	it('receivePenalties : terrain plein, le joueur meurt', boardIsFull);
	it('receivePenalties : pièce coincée en haut, le joueur meurt', pieceIsStuck);
}
