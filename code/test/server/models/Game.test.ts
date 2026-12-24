import { describe } from 'vitest';
import { testConstructor } from './Game/constructor.js';
import { testClone } from './Game/clone.js';
import { testAddPlayer } from './Game/addPlayer.js';
import { testRemovePlayer } from './Game/removePlayer.js';
import { testTransferHost } from './Game/transferHost.js';
import { testGetOpponents } from './Game/getOpponents.js';
import { testStart } from './Game/start.js';
import { testTick } from './Game/tick.js';
import { testPenalties } from './Game/penalties.js';
import { testActions } from './Game/actions.js';
import { testGetWinner } from './Game/getWinner.js';

describe('Game', () => {
	describe('constructor', testConstructor);
	describe('clone', testClone);
	describe('addPlayer', testAddPlayer);
	describe('removePlayer', testRemovePlayer);
	describe('transferHost', testTransferHost);
	describe('getOpponents', testGetOpponents);
	describe('start', testStart);
	describe('getWinner', testGetWinner);
	describe('tick', testTick);
	describe('pénalités', testPenalties);
	describe('actions des joueurs', testActions);
});
