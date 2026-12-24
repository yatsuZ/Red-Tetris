import { MethodResult } from '../constants/board.js';
import { GameInitError, GameMode, GameStateError, GameStatus } from '../constants/game.js';
import { PieceMove } from '../constants/player.js';
import type { DirectionOfRotation } from '../constants/player.js';
import type { GameData, IGame, OpponentView } from '../types/IGame.js';
import type { IPlayer } from '../types/IPlayer.js';
import { generateSeed } from '../utils/rng.js';
import { Player } from './Player.js';

export class Game implements IGame {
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

	tick(): void {
		if (this.status !== GameStatus.PLAYING) return;

		for (const player of this.players) {
			// Vérifié à chaque tour : les pénalités d'un joueur précédent ont pu tuer celui-ci
			if (!player.isAlive) continue;

			const result = player.movePiece(PieceMove.DOWN);
			if (result === MethodResult.ERROR) throw new Error(GameStateError.DEFAULT + GameStateError.MOVE_DOWN);
			if (result === MethodResult.FAIL) this.lockPlayerPiece(player);
		}
		// Seulement après tous les joueurs : si les derniers meurent au même tick, personne ne gagne
		this.finishIfOver();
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

	// Verrouille la pièce du joueur, puis envoie (lignes supprimées - 1) pénalités à chaque adversaire vivant
	private lockPlayerPiece(player: IPlayer): void {
		const { res, nDelLine } = player.lockPiece();
		// Un échec est normal si le joueur vient de mourir (spawn bouché). Sinon la pièce resterait bloquée pour toujours
		if (res !== MethodResult.SUCCESS && player.isAlive)
			throw new Error(GameStateError.DEFAULT + GameStateError.LOCK);

		const nPenalties = nDelLine - 1;
		if (nPenalties <= 0) return;

		for (const opponent of this.players) {
			if (opponent !== player && opponent.isAlive) opponent.receivePenalties(nPenalties);
		}
	}

	// =====================================================
	// Actions d'un joueur
	// =====================================================

	movePiece(playerId: number, action: PieceMove): MethodResult {
		const player = this.findActivePlayer(playerId);
		if (player === null) return MethodResult.FAIL;

		const result = player.movePiece(action);
		if (action === PieceMove.HARD_DROP && result === MethodResult.SUCCESS) {
			this.lockPlayerPiece(player);
			this.finishIfOver();
		}
		return result;
	}

	rotatePiece(playerId: number, direction: DirectionOfRotation): MethodResult {
		return this.findActivePlayer(playerId)?.rotatePiece(direction) ?? MethodResult.FAIL;
	}

	holdPiece(playerId: number): MethodResult {
		const player = this.findActivePlayer(playerId);
		if (player === null) return MethodResult.FAIL;

		const result = player.holdPiece();
		// Hold refusé : rien n'a changé. Hold accepté : la nouvelle pièce peut ne pas avoir la place d'apparaître (mort)
		if (!player.isAlive) this.finishIfOver();
		return result;
	}

	// Donne le joueur s'il peut agir : manche en cours, présent dans la room et vivant. Sinon null
	private findActivePlayer(playerId: number): IPlayer | null {
		if (this.status !== GameStatus.PLAYING) return null;
		return this.players.find((player) => player.id === playerId && player.isAlive) ?? null;
	}
}
