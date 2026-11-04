'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';

import { useAuth } from '@/features/auth/session';
import {
  BlockTypePicker,
  CardBlockDialog,
} from '@/features/cards/add-card-block';
import { CardAvatarPicker } from '@/features/cards/change-card-avatar';
import { EditCardProfileDialog } from '@/features/cards/edit-card-profile';
import { CardActions } from '@/features/cards/manage-card';
import {
  reorderBlocks,
  SortableCardBlocks,
} from '@/features/cards/reorder-card-blocks';
import { CardSwitcher } from '@/features/cards/switch-card';
import {
  type Card,
  deleteCardAvatar,
  getCard,
  updateCardAvatar,
} from '@/entities/card';
import {
  type CardBlock,
  type CardBlockType,
  createCardBlock,
  deleteCardBlock,
  getCardBlocks,
  removeBlock,
  updateCardBlock,
  updateCardBlockPosition,
} from '@/entities/card-block';
import { ApiError } from '@/shared/api';
import { Button, Modal } from '@/shared/ui';

export default function CardPage() {
  const params = useParams<{ cardId: string }>();
  return <CardEditor key={params.cardId} cardId={params.cardId} />;
}

function CardEditor({ cardId }: { cardId: string }) {
  const router = useRouter();
  const params = { cardId };
  const { user } = useAuth();

  const [card, setCard] = useState<Card>();
  const [profileOpen, setProfileOpen] = useState(false);
  const [cardActionsOpen, setCardActionsOpen] = useState(false);
  const [profileVersion, setProfileVersion] = useState(0);
  const [profileFocus, setProfileFocus] = useState<'title' | 'subtitle'>(
    'title',
  );
  const [error, setError] = useState<string>();
  const [avatarError, setAvatarError] = useState<string>();
  const [isAvatarSaving, setIsAvatarSaving] = useState(false);
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [selectedBlockType, setSelectedBlockType] = useState<CardBlockType>();
  const [isBlockFormOpen, setIsBlockFormOpen] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [editingBlock, setEditingBlock] = useState<CardBlock>();
  const [blocks, setBlocks] = useState<CardBlock[]>([]);
  const [blocksError, setBlocksError] = useState<string>();
  const [blocksLoading, setBlocksLoading] = useState(true);
  const [blocksReload, setBlocksReload] = useState(0);
  const [reorderSaving, setReorderSaving] = useState(false);
  const [reorderError, setReorderError] = useState<string>();
  const reorderBusy = useRef(false);
  const deletedFocus = useRef<{ id?: string } | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setBlocksLoading(true);
        setBlocksError(undefined);
      }
    });
    getCardBlocks(params.cardId)
      .then((loaded) => {
        if (!cancelled)
          setBlocks(loaded.sort((a, b) => a.position - b.position));
      })
      .catch((error: unknown) => {
        if (!cancelled)
          setBlocksError(
            error instanceof ApiError
              ? error.message
              : 'Failed to load blocks.',
          );
      })
      .finally(() => {
        if (!cancelled) setBlocksLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.cardId, user, blocksReload]);

  useEffect(() => {
    if (!user || !params.cardId) {
      return;
    }

    let isCancelled = false;

    async function loadCard() {
      try {
        const loadedCard = await getCard(params.cardId);

        if (!isCancelled) {
          setCard(loadedCard);
          rememberCard(user!.id, loadedCard.id);
        }
      } catch (requestError: unknown) {
        if (isCancelled) {
          return;
        }

        if (
          requestError instanceof ApiError &&
          (requestError.status === 403 || requestError.status === 404)
        ) {
          setError('This card does not exist or is not available to you.');
          return;
        }

        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'Failed to load the card.',
        );
      }
    }

    void loadCard();

    return () => {
      isCancelled = true;
    };
  }, [params.cardId, user]);

  async function handleAvatarChange(file?: File): Promise<void> {
    if (!card || isAvatarSaving) {
      return;
    }

    setAvatarError(undefined);
    setIsAvatarSaving(true);

    try {
      const updatedCard = file
        ? await updateCardAvatar(card.id, file)
        : await deleteCardAvatar(card.id);

      setCard(updatedCard);
    } catch (requestError: unknown) {
      setAvatarError(
        requestError instanceof ApiError
          ? requestError.message
          : 'Failed to save the card avatar.',
      );
    } finally {
      setIsAvatarSaving(false);
    }
  }

  if (error) {
    return (
      <main className="flex min-h-full items-center justify-center px-6">
        <section className="text-center">
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">
            Card not found
          </h1>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">{error}</p>

          <button
            type="button"
            className="mt-6 rounded-lg bg-[var(--button-primary-background)] px-4 py-2 text-sm font-medium text-[var(--button-primary-text)] transition hover:bg-[var(--button-primary-background-hover)]"
            onClick={() => {
              router.replace('/cards');
            }}
          >
            Open my cards
          </button>
        </section>
      </main>
    );
  }

  if (!card) {
    return (
      <main className="flex min-h-full items-center justify-center">
        <p className="text-sm text-[var(--text-muted)]">Loading card…</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
      <h1 className="sr-only">{card.name}</h1>
      <section className="flex min-h-0 flex-1 flex-col gap-6 bg-[var(--background-secondary)] p-6">
        <div className="mx-auto flex w-full max-w-[400px] shrink-0 items-center justify-between gap-3">
          <div className="min-w-0">
            <CardSwitcher
              card={card}
              disabled={
                isAvatarSaving ||
                reorderSaving ||
                isBlockFormOpen ||
                profileOpen ||
                cardActionsOpen
              }
            />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <CardActions
              card={card}
              disabled={
                isAvatarSaving ||
                reorderSaving ||
                isBlockFormOpen ||
                profileOpen
              }
              onRenamed={setCard}
              onOpenChange={setCardActionsOpen}
            />
            <Button asChild className="px-3 py-2 text-sm">
              <Link href={`/cards/${card.id}/qr`}>Get link</Link>
            </Button>
          </div>
        </div>
        <div
          ref={editorRef}
          className="relative mx-auto flex min-h-0 w-full max-w-[400px] flex-1 flex-col sm:max-w-[496px]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl bg-white shadow-sm sm:inset-x-12"
          />
          <div className="relative min-h-0 flex-1 overflow-y-auto rounded-t-xl sm:px-12">
            <div className="flex min-h-full flex-col items-center p-6 text-center">
              <CardAvatarPicker
                avatarUrl={card.avatarUrl}
                disabled={isAvatarSaving}
                onChange={(file) => void handleAvatarChange(file)}
                onError={setAvatarError}
              />

              {avatarError ? (
                <p
                  role="alert"
                  className="mt-3 text-sm text-[var(--field-error-text)]"
                >
                  {avatarError}
                </p>
              ) : null}

              <h3 className="mt-4 w-full text-xl font-semibold break-words text-[var(--text-primary)]">
                <button
                  type="button"
                  aria-label="Edit card title"
                  className={`w-full cursor-pointer rounded-sm text-center focus-visible:outline-2 focus-visible:outline-offset-2 ${card.title ? '' : 'text-[var(--text-muted)]'}`}
                  onClick={() => {
                    setProfileFocus('title');
                    setProfileVersion((value) => value + 1);
                    setProfileOpen(true);
                  }}
                >
                  {card.title || 'Add title'}
                </button>
              </h3>
              <p className="mt-2 w-full text-sm break-words text-[var(--text-secondary)]">
                <button
                  type="button"
                  aria-label="Edit card subtitle"
                  className={`w-full cursor-pointer rounded-sm text-center whitespace-pre-wrap focus-visible:outline-2 focus-visible:outline-offset-2 ${card.subtitle ? '' : 'text-[var(--text-muted)]'}`}
                  onClick={() => {
                    setProfileFocus('subtitle');
                    setProfileVersion((value) => value + 1);
                    setProfileOpen(true);
                  }}
                >
                  {card.subtitle || 'Add subtitle'}
                </button>
              </p>
              <div className="mt-6 w-full shrink-0 space-y-4 text-left">
                {blocksLoading ? (
                  <p role="status" className="text-sm text-[var(--text-muted)]">
                    Loading blocks…
                  </p>
                ) : null}
                {blocksError ? (
                  <div>
                    <p
                      role="alert"
                      className="text-sm text-[var(--field-error-text)]"
                    >
                      {blocksError}
                    </p>
                    <Button
                      variant="secondary"
                      onClick={() => setBlocksReload((value) => value + 1)}
                    >
                      Retry
                    </Button>
                  </div>
                ) : null}
                {reorderSaving ? (
                  <p role="status" className="text-sm text-[var(--text-muted)]">
                    Saving order�
                  </p>
                ) : null}
                {reorderError ? (
                  <p
                    role="alert"
                    className="text-sm text-[var(--field-error-text)]"
                  >
                    {reorderError}
                  </p>
                ) : null}
                <SortableCardBlocks
                  blocks={blocks}
                  disabled={
                    reorderSaving || blocksLoading || Boolean(blocksError)
                  }
                  onEdit={(block) => {
                    if (reorderBusy.current) return;
                    setEditingBlock(block);
                    setSelectedBlockType(block.type);
                    setFormVersion((value) => value + 1);
                    setIsBlockFormOpen(true);
                  }}
                  onMove={async (blockId, position) => {
                    if (reorderBusy.current) return;
                    const previous = blocks;
                    const next = reorderBlocks(previous, blockId, position);
                    if (next === previous) return;
                    reorderBusy.current = true;
                    setReorderSaving(true);
                    setReorderError(undefined);
                    setBlocks(next);
                    try {
                      await updateCardBlockPosition(card.id, blockId, position);
                    } catch (error) {
                      setBlocks(previous);
                      setReorderError(
                        error instanceof ApiError
                          ? error.message
                          : 'Failed to save order. Drag the block to try again.',
                      );
                      reorderBusy.current = false;
                      setReorderSaving(false);
                      return;
                    }
                    try {
                      const loaded = await getCardBlocks(card.id);
                      setBlocks(loaded.sort((a, b) => a.position - b.position));
                    } catch {
                      setBlocksError(
                        'Order saved, but blocks could not be refreshed. Retry loading.',
                      );
                    } finally {
                      reorderBusy.current = false;
                      setReorderSaving(false);
                    }
                  }}
                />
              </div>
            </div>
          </div>
          <footer className="relative shrink-0 rounded-b-xl border-t border-zinc-200 bg-white p-6 sm:mx-12">
            <Button
              data-add-card-block="true"
              className="w-full"
              disabled={reorderSaving || blocksLoading || Boolean(blocksError)}
              onClick={() => {
                setSelectedBlockType(undefined);
                setEditingBlock(undefined);
                setIsBlockModalOpen(true);
              }}
            >
              <span className="flex items-center justify-center gap-2">
                <Plus className="size-4" aria-hidden="true" />
                Add block
              </span>
            </Button>
          </footer>
        </div>
      </section>
      <EditCardProfileDialog
        key={profileVersion}
        open={profileOpen}
        card={card}
        initialFocus={profileFocus}
        onClose={() => setProfileOpen(false)}
        onSaved={setCard}
      />
      <Modal
        open={isBlockModalOpen}
        onClose={() => setIsBlockModalOpen(false)}
        onAfterClose={() => {
          if (selectedBlockType) {
            setFormVersion((value) => value + 1);
            setIsBlockFormOpen(true);
          }
        }}
        title="Add block"
        description="Choose a block type."
      >
        <BlockTypePicker
          value={selectedBlockType}
          onChange={(type) => {
            setSelectedBlockType(type);
            setIsBlockModalOpen(false);
          }}
        />
      </Modal>
      {selectedBlockType ? (
        <CardBlockDialog
          key={formVersion}
          open={isBlockFormOpen}
          type={selectedBlockType}
          block={editingBlock}
          onClose={() => setIsBlockFormOpen(false)}
          onAfterClose={() => {
            if (deletedFocus.current) {
              const target = Array.from(
                editorRef.current?.querySelectorAll<HTMLElement>(
                  '[data-card-block-id]',
                ) ?? [],
              ).find(
                (element) =>
                  element.dataset.cardBlockId === deletedFocus.current?.id,
              );
              (
                target ??
                editorRef.current?.querySelector<HTMLElement>(
                  '[data-add-card-block]',
                )
              )?.focus();
              deletedFocus.current = null;
            }
            setSelectedBlockType(undefined);
            setEditingBlock(undefined);
          }}
          onDelete={
            editingBlock
              ? async () => {
                  await deleteCardBlock(card.id, editingBlock.id);
                  const result = removeBlock(blocks, editingBlock.id);
                  deletedFocus.current = { id: result.focusId };
                  setBlocks(result.blocks);
                }
              : undefined
          }
          onSave={async (data) => {
            const saved = editingBlock
              ? await updateCardBlock(card.id, editingBlock.id, data)
              : await createCardBlock(card.id, data);
            setBlocks((previous) =>
              (editingBlock
                ? previous.map((block) =>
                    block.id === saved.id ? saved : block,
                  )
                : [...previous, saved]
              ).sort((a, b) => a.position - b.position),
            );
          }}
        />
      ) : null}
    </main>
  );
}
import { rememberCard } from '@/entities/card/lib/last-opened-card';
