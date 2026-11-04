import { z } from 'zod';

const required = (max: number) =>
  z.string().trim().min(1, 'This field is required.').max(max);
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || undefined);
export const blockSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('TEXT'),
    data: z.object({
      text: required(600),
      variant: z.enum(['BODY', 'HEADING']),
    }),
  }),
  z.object({
    type: z.literal('BUTTON'),
    data: z
      .object({
        buttonType: z.enum(['URL', 'EMAIL', 'PHONE']),
        title: required(80),
        subtitle: optional(250),
        value: required(1000),
        message: optional(1000),
        icon: z.enum(['PHONE', 'EMAIL', 'LINK', 'TELEGRAM']).optional(),
      })
      .superRefine((data, ctx) => {
        let valid = false;
        if (data.buttonType === 'EMAIL')
          valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.value);
        if (data.buttonType === 'PHONE')
          valid = /^\+?[0-9()\-\s]{7,20}$/.test(data.value);
        if (data.buttonType === 'URL') {
          try {
            valid = ['http:', 'https:'].includes(new URL(data.value).protocol);
          } catch {}
        }
        if (!valid)
          ctx.addIssue({
            code: 'custom',
            path: ['value'],
            message: `Enter a valid ${data.buttonType.toLowerCase()} value.`,
          });
      })
      .transform(({ message, ...data }) =>
        data.buttonType === 'EMAIL' && message ? { ...data, message } : data,
      ),
  }),
  z.object({
    type: z.literal('DIVIDER'),
    data: z
      .object({
        variant: z.enum(['SPACER', 'LINE', 'LINE_WITH_TEXT']),
        text: optional(80),
      })
      .superRefine((data, ctx) => {
        if (data.variant === 'LINE_WITH_TEXT' && !data.text)
          ctx.addIssue({
            code: 'custom',
            path: ['text'],
            message: 'This field is required.',
          });
      })
      .transform(({ text, ...data }) =>
        data.variant === 'LINE_WITH_TEXT' ? { ...data, text } : data,
      ),
  }),
]);

export function parseBlockForm(type: string, form: FormData) {
  const data = Object.fromEntries(form.entries());
  if (data.icon === '') delete data.icon;
  if (type === 'BUTTON' && data.buttonType !== 'EMAIL') delete data.message;
  if (type === 'DIVIDER' && data.variant !== 'LINE_WITH_TEXT') delete data.text;
  return blockSchema.safeParse({ type, data });
}
