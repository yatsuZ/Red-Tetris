import { describe } from 'vitest';
import { testConstructor } from './Player/constructor.js';
import { testClone } from './Player/clone.js';

describe('Player', () => {
	describe('constructor', testConstructor);
	describe('clone', testClone);
});
