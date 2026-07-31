import { describe, expect, it } from 'vitest';
import { validateLevels } from '../game/levels/validateLevels';

describe('Level validation', () => {
  it('accepts the generated progression', () => {
    expect(() => validateLevels()).not.toThrow();
  });
});
