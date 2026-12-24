import { MethodResult } from '../constants/board.js';
import { GameInitError, GameMode, GameStatus } from '../constants/game.js';
import type { GameData, OpponentView } from '../types/IGame.js';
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

	// =====================================================
	// Joueurs
	// =====================================================

	addPlayer(playerId: number, name?: string): MethodResult {
		if (this.status === GameStatus.PLAYING) return MethodResult.FAIL;
		if (this.players.some((player) => player.id === playerId)) return MethodResult.FAIL;

		const player = Player.create(playerId, this.seedPiece, name);
		// Arrivé après la fin d'une manche : il n'y a pas joué, il ne doit pas passer pour le gagnant
		if (this.status === GameStatus.FINISHED) player.isAlive = false;

		this.players.push(player);
		if (this.hostId === null) this.hostId = playerId;
		return MethodResult.SUCCESS;
	}

	removePlayer(playerId: number): MethodResult {
		const index = this.players.findIndex((player) => player.id === playerId);
		if (index === -1) return MethodResult.FAIL;

		this.players.splice(index, 1);
		// players est dans l'ordre d'arrivée : le premier est le plus ancien
		if (this.hostId === playerId) this.hostId = this.players[0]?.id ?? null;

		this.finishIfOver();
		return MethodResult.SUCCESS;
	}

	transferHost(playerId: number, newHostId: number): MethodResult {
		if (playerId !== this.hostId) return MethodResult.FAIL;
		if (!this.players.some((player) => player.id === newHostId)) return MethodResult.FAIL;

		this.hostId = newHostId;
		return MethodResult.SUCCESS;
	}

	getOpponents(playerId: number): OpponentView[] {
		return this.players
			.filter((player) => player.id !== playerId)
			.map((player) => ({
				id: player.id,
				name: player.name,
				isAlive: player.isAlive,
				spectrum: player.board.getSpectrum(),
			}));
	}

	// =====================================================
	// Partie
	// =====================================================

	start(playerId: number): MethodResult {
		if (this.status === GameStatus.PLAYING) return MethodResult.FAIL;
		if (playerId !== this.hostId) return MethodResult.FAIL;

		this.seedPiece = generateSeed();
		this.mode = this.selectGameMode();
		// Des joueurs tout neufs plutôt qu'une remise à zéro : aucun reste de la manche précédente
		this.players = this.players.map(({ id, name }) => {
			const player = Player.create(id, this.seedPiece, name);
			player.nextPiece(); // fait apparaître la première pièce
			return player;
		});
		this.status = GameStatus.PLAYING;
		return MethodResult.SUCCESS;
	}

	getWinner(): IPlayer | null {
		if (this.status !== GameStatus.FINISHED || this.mode !== GameMode.MULTIPLAYER) return null;
		return this.players.find((player) => player.isAlive) ?? null;
	}

	private selectGameMode(): GameMode {
		return this.players.length === 1 ? GameMode.SOLO : GameMode.MULTIPLAYER;
	}

	// Termine la manche en cours s'il ne reste plus assez de joueurs vivants : 0 en solo, 1 ou 0 en multi
	private finishIfOver(): void {
		if (this.status !== GameStatus.PLAYING) return;

		const nAlive = this.players.filter((player) => player.isAlive).length;
		const nAliveAtEnd = this.mode === GameMode.SOLO ? 0 : 1;
		if (nAlive <= nAliveAtEnd) this.status = GameStatus.FINISHED;
	}
}
