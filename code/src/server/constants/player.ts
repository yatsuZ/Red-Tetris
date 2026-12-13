export enum PieceMove {
	LEFT = 0,
	RIGHT = 1,
	DOWN = 2,
	HARD_DROP = 3,
}

export const MAX_NAME_LENGTH = 16;

// Nombre de pièces suivantes affichées à l'avance
export const NEXT_SHAPES_COUNT = 5;

export enum PlayerInitError {
	DEFAULT = 'Invalid input for Player.create. ',
	NAME_SHORT = 'Cause: name too short.',
	NAME_LONG = 'Cause: name too long.',
}
