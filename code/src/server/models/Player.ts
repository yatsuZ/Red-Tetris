import type { MethodResult } from "../constants/board.js";
import { MAX_NAME_LENGTH, PlayerInitError, type PieceMove } from "../constants/player.js";
import type { IBoard } from "../types/IBoard.js";
import type { IPiece } from "../types/IPiece.js";
import type { IPlayer, PlayerData } from "../types/IPlayer.js";
import { Board } from "./Board.js";
import { Piece } from "./Piece.js";

export class Player implements IPlayer {
    // =====================================================
    // Attributs
    // =====================================================

    readonly id: number;
    name: string; // maximum 10 char
    isAlive: boolean;

    board: IBoard;

    readonly seedPiece: number;
    currentPiece: IPiece | null;
    heldPiece: IPiece | null;
    indexPiece: number;

	// =====================================================
	// Création / accès
	// =====================================================

    private constructor(data: PlayerData) {
        this.id = data.id;
        this.name = data.name;
        this.isAlive = data.isAlive;
        this.seedPiece = data.seedPiece;
        this.indexPiece = data.indexPiece;

        this.board = Board.fromData(data.board);
        this.currentPiece = data.currentPiece ? Piece.fromData(data.currentPiece) : null;
        this.heldPiece = data.heldPiece ? Piece.fromData(data.heldPiece) : null;
    }

    static create(id: number, seedPiece: number, name: string = "Guest_"+id): Player {
        if (name.length <= 0)
            throw new Error(PlayerInitError.DEFAULT + PlayerInitError.NAME_SHORT);
        else if (name.length > MAX_NAME_LENGTH)
            throw new Error(PlayerInitError.DEFAULT + PlayerInitError.NAME_LONG);
        const player = new Player({
        id : id , 
        name : name, 
        isAlive : true, 
        board : Board.create().toData(), 
        seedPiece : seedPiece, 
        currentPiece : null, 
        heldPiece :  null, 
        indexPiece : 0});
		return player;
    }

    static fromData(data: PlayerData): Player {
            return new Player(data);
    }

    toData(): PlayerData {
            return {
                    id: this.id,
                    name: this.name,
                    isAlive: this.isAlive,
                    board: this.board.toData(),
                    seedPiece: this.seedPiece,
                    currentPiece: this.currentPiece ? this.currentPiece.toData() : null,
                    heldPiece: this.heldPiece ? this.heldPiece.toData() : null,
                    indexPiece: this.indexPiece,
            };
    }

    clone(): Player {
            return Player.fromData(this.toData());
    }
	// =====================================================
	// Action jeux
	// =====================================================

    nextPiece(): MethodResult {
        throw new Error("Method not implemented.");
    }
    holdPiece(): MethodResult {
        throw new Error("Method not implemented.");
    }
    movePiece(action: PieceMove): MethodResult {
        throw new Error("Method not implemented.");
    }
    rotatePiece(): MethodResult {
        throw new Error("Method not implemented.");
    }
}