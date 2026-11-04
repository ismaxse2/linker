import { expect, it } from 'vitest';

import { removeBlock } from './remove-block';
import type { CardBlock } from './types';

const blocks: CardBlock[] = ['a', 'b', 'c'].map((id, position) => ({
  id,
  position,
  cardId: 'card',
  type: 'TEXT',
  data: { text: id, variant: 'BODY' },
}));
it.each([
  ['a', ['b', 'c'], 'b'],
  ['b', ['a', 'c'], 'c'],
  ['c', ['a', 'b'], 'b'],
] as const)('removes %s and chooses a focus target', (id, ids, focusId) => {
  const result = removeBlock(blocks, id);
  expect(result.blocks.map((block) => block.id)).toEqual(ids);
  expect(result.blocks.map((block) => block.position)).toEqual([0, 1]);
  expect(result.focusId).toBe(focusId);
  expect(blocks).toHaveLength(3);
});
it('returns no block focus target when deleting the last remaining block', () => {
  expect(removeBlock(blocks.slice(0, 1), 'a')).toEqual({
    blocks: [],
    focusId: undefined,
  });
});
