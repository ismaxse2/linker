import type { CardBlock } from './types';

export function removeBlock(blocks: CardBlock[], id: string) {
  const index = blocks.findIndex((block) => block.id === id);
  return {
    focusId:
      index < 0 ? undefined : (blocks[index + 1]?.id ?? blocks[index - 1]?.id),
    blocks: blocks
      .filter((block) => block.id !== id)
      .map((block, position) => ({ ...block, position })),
  };
}
