import type { CellType, MethodResult, LineState, CollisionState } from '../constants/board.js';
import type { Piece } from '../models/Piece.js';
import type { IPiece, Matrix, PieceShape, Position } from './IPiece.js';

export type CellMatrix = Matrix<CellType>;

// =====================================================
// Attributs
// =====================================================

export type BoardData = {
	readonly realHeight: number;
	readonly realWidth: number;
	readonly height: number;
	readonly width: number;
	highestPoint: number;
	grid: CellMatrix;
};

export interface IBoard extends BoardData {
	// =====================================================
	// Création / accès
	// =====================================================

	initGrid(): CellMatrix;
	clone(): IBoard;
	// Retourne une copie indépendante de la grille (pour modifier le board, passer par `grid`)
	getMatrix(): CellMatrix;
	// Retourne les données du board (height, width, highestPoint)
	toData(): BoardData;

	// =====================================================
	// Pièces
	// =====================================================

	// Retourne la position d'apparition d'une pièce (centrée, première ligne jouable). null si la largeur est invalide
	getSpawnPosition(piece: IPiece): Position | null;
	// Vérifie si une pièce peut apparaître. Retourne le résultat
	canSpawnPiece(piece: IPiece): MethodResult;
	// Vérifie si une pièce peut être placée. Retourne une matrice d'états (CollisionState) et le résultat global
	canAddPiece(piece: IPiece, pos: Position): { matrix: Matrix<CollisionState>; result: MethodResult };
	// Ajoute une pièce dans la grille. Retourne SUCCESS, lève une erreur si hors de la grille
	addPiece(piece: IPiece, pos: Position): MethodResult;
	// Renvoie la position où la pièce atterrit si on la lâche depuis pos (sans l'ajouter à la grille).
	// Si pos est invalide : pos = null et result = celui de canAddPiece (FAIL collision, ERROR hors tableau)
	positionHardDrop(piece: IPiece, pos: Position): { pos: Position | null; result: MethodResult };
	// Renvoie la position où la pièce peut tenir avec la nouvelle orientation (sans modifier la pièce).
	// Essaie d'abord sans décalage, puis décale à gauche / vers le haut (wall kick) d'autant que la pièce grandit.
	// Aucune position : pos = null et result = FAIL (ERROR si la position de départ est hors du tableau)
	positionRotate(piece: IPiece, newOrientation: IPiece['orientation']): { pos: Position | null; result: MethodResult };

	// =====================================================
	// Lignes
	// =====================================================

	// Vide la ligne à l'index donné. Retourne SUCCESS ou ERROR
	clearLine(indexLine: number, checkBounds?: boolean): MethodResult;
	// Vide plusieurs lignes. Retourne le résultat pour chaque index
	clearLines(indexLines: number[]): { indexLine: number; result: MethodResult }[];
	// Retourne l'état d'une ligne : EMPTY, PARTIAL ou FULL
	stateLine(indexLine: number): LineState;
	// Idem pour plusieurs lignes
	stateLines(indexLines: number[]): { indexLine: number; state: LineState }[];
	// Crée une ligne avec une cellule vide
	createPartialLine(indexLine: number, indexEmptyColumn?: number): MethodResult;
	// Remplit entièrement une ligne vide avec des cellules PENALTY. FAIL si la ligne n'est pas vide, ERROR si hors du tableau
	createPenaltyLine(indexLine: number): MethodResult;
	// Fait monter une nouvelle ligne avec une colonne vide aléatoire, juste au-dessus des lignes de pénalité (qui restent au fond)
	lineCellRise(): MethodResult;
	// Fait monter une ligne de pénalité indestructible depuis le bas. FAIL si le board déborde (game over)
	addPenalty(): MethodResult;
	// Fait descendre toutes les lignes non vides s'il y a des lignes vides en dessous
	lineCellFall(): MethodResult;
	// Indique si la ligne fait partie de la zone cachée : jouable, mais au-dessus du terrain visible (là où les pièces apparaissent)
	isHiddenLine(indexLine: number): boolean;
	// Donne l'index d'une ligne aléatoire
	getRandomLine(piece?: IPiece): number;

	// =====================================================
	// Colonnes
	// =====================================================

	// Retourne l'indice de la cellule la plus haute dans une colonne
	highestPointColumn(indexColumn: number): number;
	// Retourne l'indice de la cellule la plus haute pour plusieurs colonne
	highestPointsColumns(indexColumns: number[]): { indexColumn: number; highestPoint: number }[];
	// Donne l'index d'une colonne aléatoire
	getRandomColumn(piece?: IPiece): number;
	// Donne le spectre du terrain : la hauteur de chaque colonne jouable depuis le sol (0 = colonne vide, trous ignorés).
	// Une valeur à -1 signale une erreur (grille incomplète)
	getSpectrum(): number[];
}
