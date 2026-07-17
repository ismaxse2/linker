export enum TextBlockVariant {
  BODY = 'BODY',
  HEADING = 'HEADING',
}

export interface TextBlockData {
  text: string;
  variant: TextBlockVariant;
}

export enum ButtonType {
  PHONE = 'PHONE',
  EMAIL = 'EMAIL',
  URL = 'URL',
}

export enum ButtonIcon {
  PHONE = 'PHONE',
  EMAIL = 'EMAIL',
  LINK = 'LINK',
  TELEGRAM = 'TELEGRAM',
}

export interface ButtonBlockData {
  buttonType: ButtonType;
  title: string;
  subtitle?: string;
  value: string;
  message?: string;
  icon?: ButtonIcon;
}

export enum DividerBlockVariant {
  SPACER = 'SPACER',
  LINE = 'LINE',
  LINE_WITH_TEXT = 'LINE_WITH_TEXT',
}

export interface DividerBlockData {
  variant: DividerBlockVariant;
  text?: string;
}

export type CardBlockData = TextBlockData | ButtonBlockData | DividerBlockData;
