import { GameInitError, GameStatus } from '../constants/game.js';
import type { GameMode } from '../constants/game.js';
import type { GameData } from '../types/IGame.js';
import type { IPlayer } from '../types/IPlayer.js';
import { generateSeed } from '../utils/rng.js';
import { Player } from './Player.js';

// TODO : ajouter « implements IGame » quand toutes les méthodes seront écrites
export class Game {
	// =====================================================
	// Attributs
	// =====================================================

	readonly roomName: string;
	players: IPlayer[];
	hostId: number | null;
	status: GameStatus;
	mode: GameMode | null;
	seedPiece: number;

	// =====================================================
	// Création / accès
	// =====================================================

	private constructor(data: GameData) {
		this.roomName = data.roomName;
		this.players = data.players.map((player) => Player.fromData(player));
		this.hostId = data.hostId;
		this.status = data.status;
		this.mode = data.mode;
		this.seedPiece = data.seedPiece;
	}

	static create(roomName: string): Game {
		if (roomName.length <= 0) throw new Error(GameInitError.DEFAULT + GameInitError.ROOM_NAME_EMPTY);

		return new Game({
			roomName,
			players: [],
			hostId: null,
			status: GameStatus.WAITING,
			mode: null,
			seedPiece: generateSeed(),
		});
	}

	static fromData(data: GameData): Game {
		return new Game(data);
	}

	toData(): GameData {
		return {
			roomName: this.roomName,
			players: this.players.map((player) => player.toData()),
			hostId: this.hostId,
			status: this.status,
			mode: this.mode,
			seedPiece: this.seedPiece,
		};
	}

	clone(): Game {
		return Game.fromData(this.toData());
	}
}
