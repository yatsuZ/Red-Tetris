import { describe } from 'vitest';
import { testConstructor } from './Player/constructor.js';
import { testClone } from './Player/clone.js';
import { testNextPiece } from './Player/nextPiece.js';
import { testHoldPiece } from './Player/holdPiece.js';
import { testMovePiece } from './Player/movePiece.js';
import { testRotatePiece } from './Player/rotatePiece.js';
import { testLockPiece } from './Player/lockPiece.js';

describe('Player', () => {
	describe('constructor', testConstructor);
	describe('clone', testClone);
	describe('nextPiece', testNextPiece);
	describe('holdPiece', testHoldPiece);
	describe('movePiece', testMovePiece);
	describe('rotatePiece', testRotatePiece);
	describe('lockPiece', testLockPiece);
});
