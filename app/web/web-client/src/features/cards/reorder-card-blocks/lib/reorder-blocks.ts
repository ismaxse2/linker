import type { CardBlock } from '@/entities/card-block';

export function reorderBlocks(
  blocks: CardBlock[],
  blockId: string,
  position: number,
): CardBlock[] {
  const index = blocks.findIndex((block) => block.id === blockId);
  if (
    index < 0 ||
    position < 0 ||
    position >= blocks.length ||
    index === position
  )
    return blocks;
  const next = [...blocks];
  const [moved] = next.splice(index, 1);
  next.splice(position, 0, moved);
  return next.map((block, position) => ({ ...block, position }));
}
