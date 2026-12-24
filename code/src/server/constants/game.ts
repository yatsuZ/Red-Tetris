// Étapes de la vie d'une partie : WAITING → PLAYING → FINISHED, puis PLAYING à nouveau si l'host relance
export enum GameStatus {
	WAITING = 'WAITING', // les joueurs peuvent rejoindre, l'host peut démarrer
	PLAYING = 'PLAYING', // manche en cours, plus personne ne peut rejoindre
	FINISHED = 'FINISHED', // manche terminée, les joueurs peuvent rejoindre, l'host peut relancer
}

export enum GameMode {
	SOLO = 'SOLO', // un seul joueur : la manche finit quand il meurt, pas de gagnant
	MULTIPLAYER = 'MULTIPLAYER', // la manche finit quand il ne reste qu'un joueur vivant, il gagne
}

export enum GameInitError {
	DEFAULT = 'Invalid input for Game.create. ',
	ROOM_NAME_EMPTY = 'Cause: room name is empty.',
}

// État incohérent pendant une manche : c'est un bug du serveur, pas une action refusée
export enum GameStateError {
	DEFAULT = 'Inconsistent game state. ',
	MOVE_DOWN = 'Cause: active piece is out of the board.',
	LOCK = 'Cause: active piece cannot be locked.',
}
