import { describe, expect, it } from 'vitest';

import type { CardBlock } from '@/entities/card-block';

import { reorderBlocks } from './reorder-blocks';
const blocks: CardBlock[] = ['a', 'b', 'c'].map((id, position) => ({
  id,
  cardId: 'card',
  position,
  type: 'TEXT',
  data: { text: id, variant: 'BODY' },
}));
describe('reorderBlocks', () => {
  it('moves down and normalizes all positions without mutating original', () => {
    const next = reorderBlocks(blocks, 'a', 2);
    expect(next.map((b) => b.id)).toEqual(['b', 'c', 'a']);
    expect(next.map((b) => b.position)).toEqual([0, 1, 2]);
    expect(blocks.map((b) => b.id)).toEqual(['a', 'b', 'c']);
  });
  it('moves up', () =>
    expect(reorderBlocks(blocks, 'c', 0).map((b) => b.id)).toEqual([
      'c',
      'a',
      'b',
    ]));
  it('ignores unchanged, missing or invalid targets', () => {
    expect(reorderBlocks(blocks, 'b', 1)).toBe(blocks);
    expect(reorderBlocks(blocks, 'missing', 0)).toBe(blocks);
    expect(reorderBlocks(blocks, 'a', 3)).toBe(blocks);
    expect(reorderBlocks([], 'a', 0)).toEqual([]);
  });
});
