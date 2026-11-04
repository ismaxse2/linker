'use client';

import { useEffect, useState } from 'react';
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { createPortal } from 'react-dom';

import { type CardBlock, CardBlockPreview } from '@/entities/card-block';

export type SortableCardBlocksProps = {
  blocks: CardBlock[];
  disabled?: boolean;
  onEdit: (block: CardBlock) => void;
  onMove: (blockId: string, position: number) => void;
};

function SortableBlock({
  block,
  disabled,
  dragDisabled,
  reducedMotion,
  onEdit,
}: {
  block: CardBlock;
  disabled: boolean;
  dragDisabled: boolean;
  reducedMotion: boolean;
  onEdit: (block: CardBlock) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: block.id,
    disabled: dragDisabled,
    transition: reducedMotion ? null : undefined,
  });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: reducedMotion ? undefined : transition,
      }}
      className={`relative flex items-center gap-1 rounded-xl sm:gap-0 ${isDragging ? 'opacity-30' : ''}`}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        disabled={dragDisabled}
        aria-label={`Move ${block.type.toLowerCase()} block`}
        className="shrink-0 cursor-grab touch-none rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--background-secondary)] focus-visible:outline-2 focus-visible:outline-offset-2 active:cursor-grabbing disabled:cursor-default disabled:opacity-40 sm:absolute sm:top-1/2 sm:-left-16 sm:-translate-y-1/2"
      >
        <GripVertical className="size-4" aria-hidden="true" />
      </button>
      <div
        role="button"
        data-card-block-id={block.id}
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-label={`Edit ${block.type.toLowerCase()} block`}
        className="flex min-h-6 min-w-0 flex-1 cursor-pointer flex-col justify-center rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--input-border-focus)] aria-disabled:cursor-default"
        onClick={() => {
          if (!disabled) onEdit(block);
        }}
        onKeyDown={(event) => {
          if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            event.currentTarget.click();
          }
        }}
      >
        <CardBlockPreview block={block} />
      </div>
    </div>
  );
}

export function SortableCardBlocks({
  blocks,
  disabled = false,
  onEdit,
  onMove,
}: SortableCardBlocksProps) {
  const [activeId, setActiveId] = useState<string>();
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const activeBlock = blocks.find((block) => block.id === activeId);
  if (!blocks.length) return null;
  const positionOf = (id: string | number) =>
    blocks.findIndex((block) => block.id === id) + 1;
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      autoScroll
      accessibility={{
        screenReaderInstructions: {
          draggable:
            'Press Space to pick up a block. Use arrow keys to move it. Press Space to drop or Escape to cancel.',
        },
        announcements: {
          onDragStart: ({ active }) =>
            `Picked up block at position ${positionOf(active.id)} of ${blocks.length}.`,
          onDragOver: ({ over }) =>
            over
              ? `Moving to position ${positionOf(over.id)} of ${blocks.length}.`
              : 'Outside the list.',
          onDragEnd: ({ over }) =>
            over
              ? `Dropped at position ${positionOf(over.id)}.`
              : 'Move cancelled.',
          onDragCancel: () => 'Move cancelled.',
        },
      }}
      onDragStart={({ active }) => setActiveId(String(active.id))}
      onDragCancel={() => setActiveId(undefined)}
      onDragEnd={({ active, over }) => {
        setActiveId(undefined);
        if (disabled || !over || active.id === over.id) return;
        const position = blocks.findIndex((block) => block.id === over.id);
        if (position >= 0) onMove(String(active.id), position);
      }}
    >
      <SortableContext
        items={blocks.map((block) => block.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-3">
          {blocks.map((block) => (
            <SortableBlock
              key={block.id}
              block={block}
              disabled={disabled || Boolean(activeId)}
              dragDisabled={disabled || blocks.length < 2}
              reducedMotion={reducedMotion}
              onEdit={onEdit}
            />
          ))}
        </div>
      </SortableContext>
      {typeof document !== 'undefined'
        ? createPortal(
            <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
              {activeBlock ? (
                <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-xl">
                  <CardBlockPreview block={activeBlock} />
                </div>
              ) : null}
            </DragOverlay>,
            document.body,
          )
        : null}
    </DndContext>
  );
}
