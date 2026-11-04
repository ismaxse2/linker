export type ButtonType = 'URL' | 'EMAIL' | 'PHONE';
export type ButtonIcon = 'PHONE' | 'EMAIL' | 'LINK' | 'TELEGRAM';
export type CreateCardBlockRequest =
  | { type: 'TEXT'; data: { text: string; variant: 'BODY' | 'HEADING' } }
  | {
      type: 'BUTTON';
      data: {
        buttonType: ButtonType;
        title: string;
        subtitle?: string;
        value: string;
        message?: string;
        icon?: ButtonIcon;
      };
    }
  | {
      type: 'DIVIDER';
      data: { variant: 'SPACER' | 'LINE' | 'LINE_WITH_TEXT'; text?: string };
    };
export type CardBlockType = CreateCardBlockRequest['type'];
export type CardBlock = CreateCardBlockRequest & {
  id: string;
  cardId: string;
  position: number;
};
