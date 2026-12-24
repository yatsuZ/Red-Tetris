import { describe } from 'vitest';
import { testConstructor } from './Game/constructor.js';
import { testClone } from './Game/clone.js';

describe('Game', () => {
	describe('constructor', testConstructor);
	describe('clone', testClone);
});
