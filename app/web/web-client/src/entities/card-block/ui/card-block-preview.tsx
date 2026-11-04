import { Link, Mail, Phone, Send } from 'lucide-react';

import { buttonHref } from '../lib/button-href';
import type { CreateCardBlockRequest } from '../model/types';

const icons = { PHONE: Phone, EMAIL: Mail, LINK: Link, TELEGRAM: Send };
export function CardBlockPreview({
  block,
  interactive = false,
}: {
  block: CreateCardBlockRequest;
  interactive?: boolean;
}) {
  if (block.type === 'TEXT') {
    return block.data.variant === 'HEADING' ? (
      <h4 className="text-xl font-semibold break-words whitespace-pre-wrap">
        {block.data.text}
      </h4>
    ) : (
      <p className="break-words whitespace-pre-wrap text-[var(--text-secondary)]">
        {block.data.text}
      </p>
    );
  }
  if (block.type === 'DIVIDER') {
    if (block.data.variant === 'SPACER')
      return <div className="h-6" aria-hidden="true" />;
    return (
      <div className="flex items-center gap-3">
        <hr className="flex-1 border-zinc-200" />
        {block.data.variant === 'LINE_WITH_TEXT' ? (
          <>
            <span className="min-w-0 text-sm break-words text-[var(--text-muted)]">
              {block.data.text}
            </span>
            <hr className="flex-1 border-zinc-200" />
          </>
        ) : null}
      </div>
    );
  }
  const Icon = block.data.icon ? icons[block.data.icon] : undefined;
  const content = (
    <>
      {Icon ? <Icon className="size-5 shrink-0" aria-hidden="true" /> : null}
      <div className="min-w-0">
        <p className="font-medium break-words">{block.data.title}</p>
        {block.data.subtitle ? (
          <p className="mt-1 text-sm break-words text-[var(--text-secondary)]">
            {block.data.subtitle}
          </p>
        ) : null}
      </div>
    </>
  );
  const className =
    'flex items-center justify-start gap-3 rounded-xl border border-[var(--input-border)] p-4 text-left';
  const href = interactive ? buttonHref(block.data) : undefined;
  return href ? (
    <a
      className={className}
      href={href}
      target={block.data.buttonType === 'URL' ? '_blank' : undefined}
      rel={block.data.buttonType === 'URL' ? 'noopener noreferrer' : undefined}
    >
      {content}
    </a>
  ) : (
    <div className={className}>{content}</div>
  );
}
