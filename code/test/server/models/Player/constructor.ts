import { expect, it } from 'vitest';
import { Player } from '../../../../src/server/models/Player.js';
import { Board } from '../../../../src/server/models/Board.js';
import { Piece } from '../../../../src/server/models/Piece.js';
import { MAX_NAME_LENGTH, PlayerInitError } from '../../../../src/server/constants/player.js';
import type { PlayerData } from '../../../../src/server/types/IPlayer.js';

// Données d'un joueur en cours de partie (avec des pièces non nulles)
function makeData(): PlayerData {
	return {
		id: 7,
		name: 'Bob',
		isAlive: true,
		board: Board.create().toData(),
		seedPiece: 1234,
		currentPiece: { shape: 'T', orientation: 1, position: { row: 2, col: 4 } },
		heldPiece: { shape: 'I', orientation: 0, position: { row: 1, col: 1 } },
		indexPiece: 5,
	};
}

function createDefault() {
	// Action
	const player = Player.create(1, 42, 'Alice');
	// Vérification
	expect(player.id).toBe(1);
	expect(player.name).toBe('Alice');
	expect(player.seedPiece).toBe(42);
	expect(player.isAlive).toBe(true);
	expect(player.indexPiece).toBe(0);
	expect(player.currentPiece).toBeNull();
	expect(player.heldPiece).toBeNull();
	expect(player.board).toBeInstanceOf(Board);
	expect(player.board.toData()).toEqual(Board.create().toData());
}

function createDefaultName() {
	// Action — pas de nom fourni
	const player = Player.create(3, 42);
	// Vérification
	expect(player.name).toBe('Guest_3');
}

function createDefaultNameBigId() {
	// Vérification — le nom par défaut doit être valide quel que soit l'id
	expect(() => Player.create(1234567890, 42)).not.toThrow();
}

function createNameMaxLength() {
	// Vérification — exactement MAX_NAME_LENGTH caractères : accepté
	expect(() => Player.create(1, 0, 'a'.repeat(MAX_NAME_LENGTH))).not.toThrow();
}

function createNameEmpty() {
	expect(() => Player.create(1, 0, '')).toThrow(PlayerInitError.DEFAULT + PlayerInitError.NAME_SHORT);
}

function createNameTooLong() {
	expect(() => Player.create(1, 0, 'a'.repeat(MAX_NAME_LENGTH + 1))).toThrow(
		PlayerInitError.DEFAULT + PlayerInitError.NAME_LONG,
	);
}

function fromDataWithPieces() {
	// Préparation
	const data = makeData();
	// Action
	const player = Player.fromData(data);
	// Vérification — les données plates sont devenues de vrais objets
	expect(player.board).toBeInstanceOf(Board);
	expect(player.currentPiece).toBeInstanceOf(Piece);
	expect(player.heldPiece).toBeInstanceOf(Piece);
	expect(player.toData()).toEqual(data);
}

function fromDataWithoutPieces() {
	// Préparation
	const data: PlayerData = { ...makeData(), currentPiece: null, heldPiece: null };
	// Action
	const player = Player.fromData(data);
	// Vérification
	expect(player.currentPiece).toBeNull();
	expect(player.heldPiece).toBeNull();
	expect(player.toData()).toEqual(data);
}

function fromDataIsolation() {
	// Préparation
	const data = makeData();
	const player = Player.fromData(data);
	// Action — modifier la data après la création
	data.board.grid[1]![1] = 1;
	data.currentPiece!.position.row = 99;
	// Vérification — le player ne doit pas être affecté
	expect(player.board.grid[1]![1]).toBe(0);
	expect(player.currentPiece!.position.row).toBe(2);
}

export function testConstructor(): void {
	it('create initialise un joueur avec les valeurs par défaut', createDefault);
	it('create sans nom donne "Guest_" + id', createDefaultName);
	it('create sans nom reste valide avec un grand id', createDefaultNameBigId);
	it(`create accepte un nom de ${MAX_NAME_LENGTH} caractères`, createNameMaxLength);
	it('create refuse un nom vide', createNameEmpty);
	it(`create refuse un nom de plus de ${MAX_NAME_LENGTH} caractères`, createNameTooLong);
	it('fromData reconstruit Board et Piece (pièces non nulles)', fromDataWithPieces);
	it('fromData garde les pièces à null', fromDataWithoutPieces);
	it('Modifier la data après fromData ne touche pas le player', fromDataIsolation);
}
