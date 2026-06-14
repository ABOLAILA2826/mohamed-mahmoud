/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SUPPORTED_CURRENCIES } from "../types";

const ones = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
const teens = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
const tens = ["", "عشرة", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const hundreds = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];

/**
 * Helper to convert 3-digit numbers into Arabic words
 */
function convertThreeDigits(num: number, isSubsequent: boolean = false): string {
  if (num === 0) return "";

  let words = "";

  const h = Math.floor(num / 100);
  const remainder = num % 100;
  const t = Math.floor(remainder / 10);
  const o = remainder % 10;

  // Hundreds
  if (h > 0) {
    words += hundreds[h];
  }

  // Tens and Ones
  if (remainder > 0) {
    if (words !== "") {
      words += " و";
    }

    if (remainder < 10) {
      words += ones[remainder];
    } else if (remainder < 20) {
      words += teens[remainder - 10];
    } else {
      if (o > 0) {
        words += ones[o] + " و" + tens[t];
      } else {
        words += tens[t];
      }
    }
  }

  return words;
}

/**
 * Convert any integer into Arabic words with scale
 */
export function integerToArabicWords(num: number): string {
  if (num === 0) return "صفر";

  let words = "";
  let temp = num;

  const scales = [
    { value: 1000000000, singular: "مليار", dual: "ملياران", plural: "مليارات", suffix: "ملياراً" },
    { value: 1000000, singular: "مليون", dual: "مليونان", plural: "ملايين", suffix: "مليوناً" },
    { value: 1000, singular: "ألف", dual: "ألفان", plural: "آلاف", suffix: "ألفاً" },
  ];

  for (const scale of scales) {
    const scaleCount = Math.floor(temp / scale.value);
    if (scaleCount > 0) {
      if (words !== "") words += " و";

      if (scaleCount === 1) {
        words += scale.singular;
      } else if (scaleCount === 2) {
        words += scale.dual;
      } else if (scaleCount >= 3 && scaleCount <= 10) {
        words += convertThreeDigits(scaleCount) + " " + scale.plural;
      } else {
        words += convertThreeDigits(scaleCount) + " " + scale.suffix;
      }

      temp %= scale.value;
    }
  }

  if (temp > 0) {
    if (words !== "") words += " و";
    words += convertThreeDigits(temp);
  }

  return words;
}

/**
 * Formats the Arabic Tafqit of an amount based on currency
 */
export function tafqit(amount: number | "", currencyCode: string = "EGP"): string {
  if (amount === "" || isNaN(amount) || amount <= 0) {
    return "";
  }

  // Rounded to 2 decimals
  const roundedAmount = Math.round(amount * 100) / 100;
  const integerPart = Math.floor(roundedAmount);
  const fractionalPart = Math.round((roundedAmount - integerPart) * 100);

  const currency = SUPPORTED_CURRENCIES.find((c) => c.code === currencyCode) || {
    code: "EGP",
    name: "جنيه مصري",
    fractionName: "قرش",
  };

  let result = "فقط ";

  // Main currency writing
  if (integerPart > 0) {
    result += integerToArabicWords(integerPart);

    // Apply currency grammar naming depending on number
    if (integerPart === 1) {
      // Just naming is fine
      if (currency.code === "EGP") result = "فقط جنيه مصري واحد";
      else if (currency.code === "SAR") result = "فقط ريال سعودي واحد";
      else if (currency.code === "USD") result = "فقط دولار أمريكي واحد";
      else result += ` ${currency.name}`;
    } else if (integerPart === 2) {
      if (currency.code === "EGP") result = "فقط جنيهان مصريان";
      else if (currency.code === "SAR") result = "فقط ريالان سعوديان";
      else if (currency.code === "USD") result = "فقط دولاران أمريكيان";
      else result += ` ${currency.name}`;
    } else if (integerPart >= 3 && integerPart <= 10) {
      // Plural currency
      let plCurrency = currency.name;
      if (currency.code === "EGP") plCurrency = "جنيهات مصرية";
      else if (currency.code === "SAR") plCurrency = "ريالات سعودية";
      else if (currency.code === "USD") plCurrency = "دولارات أمريكية";
      result += " " + plCurrency;
    } else {
      // Singular or accusative currency
      let sgCurrency = currency.name;
      if (currency.code === "EGP") sgCurrency = "جنيهًا مصريًا";
      else if (currency.code === "SAR") sgCurrency = "ريالاً سعودياً";
      else if (currency.code === "USD") sgCurrency = "دولاراً أمريكياً";
      result += " " + sgCurrency;
    }
  }

  // Frax / Cents
  if (fractionalPart > 0) {
    if (integerPart > 0) {
      result += " و";
    }

    result += integerToArabicWords(fractionalPart);

    if (fractionalPart === 1) {
      result += ` ${currency.fractionName} واحد`;
    } else if (fractionalPart === 2) {
      result += ` ${currency.fractionName === "قرش" ? "قرشان" : currency.fractionName === "هللة" ? "هللتان" : currency.fractionName + "ان"}`;
    } else if (fractionalPart >= 3 && fractionalPart <= 10) {
      result += ` ${currency.fractionName === "قرش" ? "قروش" : currency.fractionName === "هللة" ? "هللات" : currency.fractionName + "ات"}`;
    } else {
      result += ` ${currency.fractionName === "قرش" ? "قرشاً" : currency.fractionName === "هللة" ? "هللةً" : currency.fractionName}`;
    }
  }

  result += " لا غير";
  return result;
}
