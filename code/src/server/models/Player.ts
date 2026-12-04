import type { MethodResult } from "../constants/board.js";
import { MAX_NAME_LENGTH, PlayerInitError, type PieceMove } from "../constants/player.js";
import type { IBoard } from "../types/IBoard.js";
import type { IPiece } from "../types/IPiece.js";
import type { IPlayer, PlayerData } from "../types/IPlayer.js";
import { Board } from "./Board.js";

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
        this.board = data.board;
        this.seedPiece = data.seedPiece;
        this.currentPiece = data.currentPiece;
        this.heldPiece = data.heldPiece;
        this.indexPiece = data.indexPiece;
    }

    static create(id: number, name: string, seedPiece: number): Player {
        if (name.length <= 0)
            throw new Error(PlayerInitError.DEFAULT + PlayerInitError.NAME_SHORT);
        else if (name.length > MAX_NAME_LENGTH)
            throw new Error(PlayerInitError.DEFAULT + PlayerInitError.NAME_LONG);
        
        const board =  Board.create();

        const player = new Player({
        id : id , 
        name : name, 
        isAlive : true, 
        board : board, 
        seedPiece : seedPiece, 
        currentPiece : null, 
        heldPiece :  null, 
        indexPiece : 0});
		return player;
    }

    toData(): PlayerData {
        throw new Error("Method not implemented.");
    }

    clone(): IPlayer {
        throw new Error("Method not implemented.");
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