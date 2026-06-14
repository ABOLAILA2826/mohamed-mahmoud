/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ChequePosition {
  x: number; // Percentage from left (0 - 100)
  y: number; // Percentage from top (0 - 100)
  fontSize: number; // Font size in px
  fontWeight: "normal" | "bold";
  fontFamily: "sans" | "serif" | "mono" | "amiri" | "cairo";
  isVisible: boolean;
  prefix?: string;
  suffix?: string;
  align: "right" | "left" | "center";
  dateFormat?: "slash" | "spaces" | "boxes" | "none";
  dateSpacing?: number; // spacing between letters/boxes
  drawBoxBorders?: boolean; // toggle border lines for box digits
}

export interface ChequeFieldsLayout {
  date: ChequePosition;
  beneficiary: ChequePosition;
  amountNumber: ChequePosition;
  amountWords: ChequePosition;
  ownerName: ChequePosition;
  crossLines: ChequePosition; // "صرف للمستفيد الأول" / "عبارة الحساب للمستفيد الأول"
  custom1: ChequePosition; // Additional optional text
}

export interface ChequeTemplate {
  id: string;
  name: string;
  bankName: string;
  country: string;
  backgroundImage: string | null; // DataURL of scanned cheque
  widthMm: number; // Physical width in Millimeters (default e.g. 180)
  heightMm: number; // Physical height in Millimeters (default e.g. 80)
  isDefault?: boolean;
  userId?: string; // Associated Firebase UserUID for custom scanned templates
  layout: ChequeFieldsLayout;
}

export interface CurrentChequeValues {
  date: string;
  beneficiary: string;
  amountNumber: number | "";
  currency: string;
  ownerName: string;
  crossLinesText: string;
  custom1Text: string;
}

export interface PrintedChequeRecord {
  id: string;
  templateId: string;
  templateName: string;
  date: string;
  beneficiary: string;
  amountNumber: number;
  amountWords: string;
  currency: string;
  ownerName: string;
  crossLinesText?: string;
  custom1Text?: string;
  printedAt: string;
  userId?: string; // Associated Firebase UserUID for owner tracking
}

export interface CurrencyConfig {
  code: string;
  name: string;
  fractionName: string;
}

export interface SystemUser {
  id: string;
  username: string;
  passwordHash: string; // Stored securely
  createdAt: string;
}

export const SUPPORTED_CURRENCIES: CurrencyConfig[] = [
  { code: "EGP", name: "جنيه مصري", fractionName: "قرش" },
  { code: "SAR", name: "ريال سعودي", fractionName: "هللة" },
  { code: "AED", name: "درهم إماراتي", fractionName: "فلس" },
  { code: "KWD", name: "دينار كويتي", fractionName: "فلس" },
  { code: "USD", name: "دولار أمريكي", fractionName: "سنت" },
  { code: "EUR", name: "يورو", fractionName: "سنت" },
  { code: "QAR", name: "ريال قطري", fractionName: "درهم" },
  { code: "JOD", name: "دينار أردني", fractionName: "فلس" },
];
