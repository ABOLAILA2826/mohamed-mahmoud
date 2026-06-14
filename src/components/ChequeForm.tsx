/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { CurrentChequeValues, ChequeTemplate, SUPPORTED_CURRENCIES } from "../types";
import { Calendar, User, DollarSign, Type, Settings, ShieldAlert, Award } from "lucide-react";

interface ChequeFormProps {
  template: ChequeTemplate;
  values: CurrentChequeValues;
  setValues: React.Dispatch<React.SetStateAction<CurrentChequeValues>>;
  amountWords: string;
  selectedField: string | null;
  updateFieldLayout: (field: string, updates: Partial<any>) => void;
  onPrint: () => void;
  onSaveRecord: () => void;
}

export default function ChequeForm({
  template,
  values,
  setValues,
  amountWords,
  selectedField,
  updateFieldLayout,
  onPrint,
  onSaveRecord,
}: ChequeFormProps) {
  // Input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({
      ...prev,
      [name]: name === "amountNumber" ? (value === "" ? "" : Number(value)) : value,
    }));
  };

  // Helper to sets today's date formatted perfectly as DD / MM / YYYY
  const handleSetTodayDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = today.getFullYear();
    setValues((prev) => ({
      ...prev,
      date: `${day} / ${month} / ${year}`,
    }));
  };

  // Get selected field settings
  const currentSelectedFieldConfig = selectedField
    ? template.layout[selectedField as keyof ChequeTemplate["layout"]]
    : null;

  return (
    <div className="flex flex-col gap-4 w-full bg-charcoal-900 border border-charcoal-800 rounded-xl shadow-md p-3 md:p-4" style={{ direction: "rtl" }}>
      <div className="flex items-center gap-2 border-b border-charcoal-805 pb-3">
        <div className="p-1.5 bg-burgundy-950/40 text-gold-400 border border-gold-500/20 rounded-lg">
          <Settings size={15} />
        </div>
        <div>
          <h3 className="font-extrabold text-white text-xs md:text-sm">تحرير بيانات الشيك والطباعة</h3>
          <p className="text-[10px] text-charcoal-350">أدخل البيانات وسيتم تفقيط وتسوية المواضع تلقائياً</p>
        </div>
      </div>

      {/* Inputs Form */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Date Field with Interactive Layout Selector */}
        <div className="flex flex-col gap-1.5 p-2.5 rounded-lg bg-charcoal-950/20 border border-charcoal-800/20">
          <label className="text-[11px] font-bold text-gold-400 flex items-center justify-between gap-1">
            <span className="flex items-center gap-1">
              <Calendar size={12} className="text-gold-500/80" />
              <span>تاريخ الشيك</span>
              <button
                type="button"
                onClick={handleSetTodayDate}
                className="text-[9px] text-gold-400 hover:text-white bg-burgundy-950/50 border border-gold-500/20 hover:border-gold-500/50 px-1.5 py-0.2 rounded cursor-pointer mr-1.5 transition-all active:scale-95 text-center font-bold"
                title="ملء حقل التاريخ بتاريخ اليوم تلقائياً"
              >
                تعبئة اليوم 📅
              </button>
            </span>
            <span className="text-[9px] text-charcoal-350 bg-gold-400/5 px-1 py-0.5 rounded font-medium">مربعات متقدمة ⚡</span>
          </label>
          <input
            type="text"
            name="date"
            placeholder="مثال: 11 / 06 / 2026"
            value={values.date}
            onChange={handleInputChange}
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-right font-mono font-bold"
          />

          {/* Date Style Selection */}
          <div className="flex flex-col gap-1.5 mt-1 border-t border-charcoal-805 pt-2">
            <span className="text-[9px] font-bold text-charcoal-350">طريقة طباعة أرقام التاريخ:</span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => updateFieldLayout("date", { dateFormat: "boxes" })}
                className={`flex flex-col items-center justify-center p-1 rounded-lg border cursor-pointer transition-all ${
                  template.layout.date?.dateFormat === "boxes"
                    ? "bg-burgundy-950/40 border-gold-500/40 text-gold-400 font-extrabold"
                    : "bg-charcoal-950 border-charcoal-800 text-charcoal-400 hover:bg-charcoal-750"
                }`}
                title="توزيع الأرقام في مربعات مستقلة مثل الشيكات الحديثة"
              >
                <span className="font-mono text-[9px] mb-0.5">[11][06]</span>
                <span className="text-[9px]">مربعات مقسمة</span>
              </button>

              <button
                type="button"
                onClick={() => updateFieldLayout("date", { dateFormat: "slash" })}
                className={`flex flex-col items-center justify-center p-1 rounded-lg border cursor-pointer transition-all ${
                  template.layout.date?.dateFormat === "slash" || !template.layout.date?.dateFormat
                    ? "bg-burgundy-950/40 border-gold-500/40 text-gold-400 font-extrabold"
                    : "bg-charcoal-950 border-charcoal-800 text-charcoal-400 hover:bg-charcoal-750"
                }`}
                title="تاريخ عادي بفواصل مائلة اعتيادية"
              >
                <span className="font-mono text-[9px] mb-0.5">11 / 06</span>
                <span className="text-[9px]">فواصل مائلة</span>
              </button>

              <button
                type="button"
                onClick={() => updateFieldLayout("date", { dateFormat: "spaces" })}
                className={`flex flex-col items-center justify-center p-1 rounded-lg border cursor-pointer transition-all ${
                  template.layout.date?.dateFormat === "spaces"
                    ? "bg-burgundy-950/40 border-gold-500/40 text-gold-400 font-extrabold"
                    : "bg-charcoal-950 border-charcoal-800 text-charcoal-400 hover:bg-charcoal-750"
                }`}
                title="أرقام بمساحات فارغة بدون فواصل"
              >
                <span className="font-mono text-[9px] mb-0.5">11  06</span>
                <span className="text-[9px]">مسافات فارغة</span>
              </button>

              <button
                type="button"
                onClick={() => updateFieldLayout("date", { dateFormat: "none" })}
                className={`flex flex-col items-center justify-center p-1 rounded-lg border cursor-pointer transition-all ${
                  template.layout.date?.dateFormat === "none"
                    ? "bg-burgundy-950/40 border-gold-500/40 text-gold-400 font-extrabold"
                    : "bg-charcoal-950 border-charcoal-800 text-charcoal-400 hover:bg-charcoal-750"
                }`}
                title="أرقام متلاصقة متصلة"
              >
                <span className="font-mono text-[9px] mb-0.5">11062026</span>
                <span className="text-[9px]">أرقام متصلة</span>
              </button>
            </div>

            {/* Customizer Slider for spacing / borders */}
            {(template.layout.date?.dateFormat === "boxes" || template.layout.date?.dateFormat === "spaces") && (
              <div className="space-y-1.5 mt-1.5 bg-charcoal-950/40 p-2 rounded border border-charcoal-805">
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between items-center text-[9px]">
                    <span className="text-charcoal-350">المسافة الدقيقة بين المربعات والأرقام:</span>
                    <span className="font-mono text-gold-400 font-extrabold bg-burgundy-950/40 border border-gold-500/15 px-1 py-0.2 rounded">
                      {template.layout.date?.dateSpacing !== undefined ? template.layout.date.dateSpacing : 12}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    step="1"
                    value={template.layout.date?.dateSpacing !== undefined ? template.layout.date.dateSpacing : 12}
                    onChange={(e) => updateFieldLayout("date", { dateSpacing: parseInt(e.target.value) })}
                    className="w-full accent-gold-500 h-1 bg-charcoal-800 rounded appearance-none cursor-pointer"
                  />
                </div>

                {template.layout.date?.dateFormat === "boxes" && (
                  <label className="flex items-center gap-1.5 select-none cursor-pointer text-[9px] text-charcoal-300">
                    <input
                      type="checkbox"
                      checked={template.layout.date?.drawBoxBorders !== false}
                      onChange={(e) => updateFieldLayout("date", { drawBoxBorders: e.target.checked })}
                      className="rounded border-charcoal-700 text-gold-500 bg-charcoal-950 accent-gold-500 h-3 w-3 cursor-pointer"
                    />
                    <span>رسم خطوط حدود المربعات على الورق</span>
                  </label>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Amount Field and Currency */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-bold text-gold-400 flex items-center gap-1">
            <DollarSign size={12} className="text-gold-500/80" />
            <span>المبلغ بالأرقام والعملة</span>
          </label>
          <div className="flex gap-1.5">
            <input
              type="number"
              name="amountNumber"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={values.amountNumber}
              onChange={handleInputChange}
              className="w-2/3 px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-left font-mono"
            />
            <select
              name="currency"
              value={values.currency}
              onChange={handleInputChange}
              className="w-1/3 px-2 py-1.5 text-[11px] rounded-lg border border-charcoal-700 bg-charcoal-950 text-gold-300 outline-none focus:border-gold-500 transition-all text-right cursor-pointer"
            >
              {SUPPORTED_CURRENCIES.map((curr) => (
                <option key={curr.code} value={curr.code} className="bg-charcoal-900 text-white">
                  {curr.name} ({curr.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Beneficiary Name Check order Of */}
        <div className="flex flex-col gap-1 md:col-span-2">
          <label className="text-[11px] font-bold text-gold-400 flex items-center gap-1">
            <User size={12} className="text-gold-500/80" />
            <span>ادفعوا لأمر (اسم المستفيد الأول)</span>
          </label>
          <input
            type="text"
            name="beneficiary"
            placeholder="اكتب الاسم الكامل للمستلم هنا..."
            value={values.beneficiary}
            onChange={handleInputChange}
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-right"
          />
        </div>

        {/* Automatic Tafqit View Indicator */}
        <div className="md:col-span-2 bg-burgundy-950/20 border border-burgundy-900/30 rounded-lg p-2.5 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] text-gold-300 font-bold">
            <span className="flex items-center gap-1">
              <Type size={12} className="text-gold-500/80" />
              <span>فقط وقدره (التفقيط التلقائي للشيك)</span>
            </span>
            <span className="text-[9px] bg-gold-500/10 border border-gold-500/20 text-gold-400 px-1.5 py-0.5 rounded-full font-medium">ذكي بالكامل</span>
          </div>
          <p className="text-xs md:text-sm font-extrabold text-gold-200 leading-relaxed text-right min-h-[1.2rem]" dir="rtl">
            {amountWords || "يظهر التفقيط باللغة العربية هنا تلقائياً بمجرد إدخال المبلغ بالأرقام..."}
          </p>
        </div>

        {/* Owner's Name (Signee) */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-bold text-gold-400 flex items-center gap-1">
            <Award size={12} className="text-gold-500/80" />
            <span>صاحب الشيك / الساحب</span>
          </label>
          <input
            type="text"
            name="ownerName"
            placeholder="اسم المفوض بالتوقيع أو اسم شركتك"
            value={values.ownerName}
            onChange={handleInputChange}
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-right"
          />
        </div>

        {/* Crossing Check (يصرف للمستفيد الأول) */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-bold text-gold-400 flex items-center gap-1">
            <ShieldAlert size={12} className="text-gold-500/80 animate-pulse" />
            <span>التسطير المصرفي بحماية خطين متوازيين</span>
          </label>
          <div className="flex flex-col gap-1.5 p-2 bg-charcoal-950/50 border border-charcoal-800 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-charcoal-300">تفعيل خطي التسطير:</span>
              <button
                type="button"
                onClick={() => updateFieldLayout("crossLines", { isVisible: !template.layout.crossLines.isVisible })}
                className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition-all ${
                  template.layout.crossLines.isVisible
                    ? "bg-burgundy-800 hover:bg-burgundy-700 text-gold-200 border border-gold-500/30 shadow-sm"
                    : "bg-charcoal-800 text-charcoal-300 border border-charcoal-700 hover:bg-charcoal-750"
                }`}
              >
                {template.layout.crossLines.isVisible ? "مـفـعّـل ✓" : "تـفـعـيـل الـتـسطـيـر"}
              </button>
            </div>
            
            <div className="space-y-0.5">
              <span className="text-[9px] text-charcoal-400 font-medium block">النص الداخلي (مثال: حساب المستفيد الأول):</span>
              <input
                type="text"
                name="crossLinesText"
                placeholder="اكتب هنا (اختياري، أو اتركه فارغاً لخطين متوازيين فقط)"
                value={values.crossLinesText}
                disabled={!template.layout.crossLines.isVisible}
                onChange={handleInputChange}
                className={`w-full px-2.5 py-1 text-[11px] rounded border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-right ${
                  !template.layout.crossLines.isVisible ? "opacity-40 cursor-not-allowed" : ""
                }`}
              />
            </div>
          </div>
        </div>

        {/* Additional Custom Field */}
        <div className="flex flex-col gap-1 md:col-span-2">
          <label className="text-[11px] font-bold text-gold-400 flex items-center gap-1">
            <span>حقل مخصص إضافي (رقم الحساب أو غيره)</span>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              name="custom1Text"
              placeholder="اكتب أي بيانات ترغب بظهورها في نموذج الشيك..."
              value={values.custom1Text}
              disabled={!template.layout.custom1.isVisible}
              onChange={handleInputChange}
              className={`w-full px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-right ${
                !template.layout.custom1.isVisible ? "opacity-40 cursor-not-allowed" : ""
              }`}
            />
            <div className="flex items-center gap-1.5 px-1 shrink-0">
              <label className="text-[11px] text-charcoal-300 select-none flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={template.layout.custom1.isVisible}
                  onChange={(e) => updateFieldLayout("custom1", { isVisible: e.target.checked })}
                  className="rounded border-charcoal-700 text-gold-500 bg-charcoal-950 accent-gold-500 h-3.5 w-3.5 cursor-pointer"
                />
                <span>تفعيل</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Field Style Modifiers */}
      {selectedField && currentSelectedFieldConfig && (
        <div className="border-t border-charcoal-800 pt-3 mt-1 bg-charcoal-950/60 rounded-lg p-2.5 border border-dashed border-charcoal-800">
          <h4 className="font-bold text-[10px] text-white mb-2 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-gold-500"></span>
            <span>تخصيص تنسيق حقل [{
              selectedField === "date" ? "التاريخ" :
              selectedField === "beneficiary" ? "اسم المستفيد" :
              selectedField === "amountWords" ? "التفقيط" :
              selectedField === "amountNumber" ? "المبلغ بالأرقام" :
              selectedField === "ownerName" ? "الساحب" :
              selectedField === "crossLines" ? "التسطير" : "حقل مخصص"
            }]</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {/* Font Family Selection */}
            <div className="flex flex-col gap-0.5">
              <span className="text-charcoal-300 font-bold text-[10px]">نوع الخط البنكي</span>
              <select
                value={currentSelectedFieldConfig.fontFamily}
                onChange={(e) => updateFieldLayout(selectedField, { fontFamily: e.target.value })}
                className="p-1 px-1.5 rounded border border-charcoal-700 bg-charcoal-950 text-white text-xs cursor-pointer focus:border-gold-500 outline-none"
              >
                <option value="cairo" className="bg-charcoal-900">خط كشيدة عربي (Cairo)</option>
                <option value="amiri" className="bg-charcoal-900">خط نسخ كلاسيكي (Amiri)</option>
                <option value="mono" className="bg-charcoal-900">خط الآلة الكاتبة (Digital Mono)</option>
                <option value="sans" className="bg-charcoal-900">خط انسيابي عريض (Sans-serif)</option>
              </select>
            </div>

            {/* Font Size Adjuster */}
            <div className="flex flex-col gap-0.5">
              <span className="text-charcoal-300 font-bold text-[10px] flex items-center justify-between">
                <span>حجم خط الحقل:</span>
                <span className="font-mono text-gold-400 font-bold bg-burgundy-950/40 border border-gold-500/10 px-1 py-0.5 rounded text-[9px]">
                  {currentSelectedFieldConfig.fontSize}px
                </span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateFieldLayout(selectedField, { fontSize: Math.max(6, currentSelectedFieldConfig.fontSize - 1) })}
                  className="w-6 h-6 flex items-center justify-center bg-charcoal-800 border border-charcoal-700 hover:bg-charcoal-750 text-gold-400 rounded-md font-bold select-none text-[10px] shrink-0 cursor-pointer"
                >
                  A-
                </button>
                <input
                  type="range"
                  min="6"
                  max="60"
                  step="1"
                  value={currentSelectedFieldConfig.fontSize}
                  onChange={(e) => updateFieldLayout(selectedField, { fontSize: parseInt(e.target.value) })}
                  className="flex-1 accent-gold-500 h-1 bg-charcoal-805 rounded appearance-none cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => updateFieldLayout(selectedField, { fontSize: Math.min(80, currentSelectedFieldConfig.fontSize + 1) })}
                  className="w-6 h-6 flex items-center justify-center bg-charcoal-800 border border-charcoal-700 hover:bg-charcoal-750 text-gold-400 rounded-md font-bold select-none text-[10px] shrink-0 cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Font Weight and Align */}
            <div className="flex flex-col gap-0.5">
              <span className="text-charcoal-300 font-bold text-[10px]">تثخين ومحاذاة</span>
              <div className="flex gap-1.5 h-full items-center">
                <label className="flex items-center gap-1 cursor-pointer select-none grow text-charcoal-200">
                  <input
                    type="checkbox"
                    checked={currentSelectedFieldConfig.fontWeight === "bold"}
                    onChange={(e) => updateFieldLayout(selectedField, { fontWeight: e.target.checked ? "bold" : "normal" })}
                    className="rounded border-charcoal-700 text-gold-500 bg-charcoal-950 accent-gold-500 scale-[0.85] cursor-pointer"
                  />
                  <span className="text-[10px] whitespace-nowrap">عريض (B)</span>
                </label>
                <div className="h-3 w-px bg-charcoal-800" />
                <button
                  type="button"
                  onClick={() => updateFieldLayout(selectedField, { align: "right" })}
                  className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer shrink-0 transition-all ${currentSelectedFieldConfig.align === "right" ? "bg-burgundy-950/50 border border-gold-500/30 text-gold-400 font-bold" : "bg-charcoal-800 border-charcoal-700 text-charcoal-350 hover:bg-charcoal-750"}`}
                >
                  يمين
                </button>
                <button
                  type="button"
                  onClick={() => updateFieldLayout(selectedField, { align: "center" })}
                  className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer shrink-0 transition-all ${currentSelectedFieldConfig.align === "center" ? "bg-burgundy-950/50 border border-gold-500/30 text-gold-400 font-bold" : "bg-charcoal-800 border-charcoal-700 text-charcoal-350 hover:bg-charcoal-750"}`}
                >
                  وسط
                </button>
                <button
                  type="button"
                  onClick={() => updateFieldLayout(selectedField, { align: "left" })}
                  className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer shrink-0 transition-all ${currentSelectedFieldConfig.align === "left" ? "bg-burgundy-950/50 border border-gold-500/30 text-gold-400 font-bold" : "bg-charcoal-800 border-charcoal-700 text-charcoal-350 hover:bg-charcoal-750"}`}
                >
                  يسار
                </button>
              </div>
            </div>

            {/* Suffix and Prefix for check symbols */}
            {selectedField === "amountNumber" && (
              <div className="flex flex-col gap-1 md:col-span-3 border-t border-charcoal-800 pt-2">
                <span className="text-charcoal-300 font-bold text-[10px]">رموز أطراف المبلغ (الحماية من التزوير)</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="بادئة (مثل #)"
                    value={currentSelectedFieldConfig.prefix || ""}
                    onChange={(e) => updateFieldLayout(selectedField, { prefix: e.target.value })}
                    className="w-1/2 p-1 text-xs border border-charcoal-700 bg-charcoal-950 text-white rounded text-center font-mono"
                  />
                  <input
                    type="text"
                    placeholder="لاحقة (مثل #)"
                    value={currentSelectedFieldConfig.suffix || ""}
                    onChange={(e) => updateFieldLayout(selectedField, { suffix: e.target.value })}
                    className="w-1/2 p-1 text-xs border border-charcoal-700 bg-charcoal-950 text-white rounded text-center font-mono"
                  />
                </div>
              </div>
            )}

            {/* Date format and separate boxes controller */}
            {selectedField === "date" && (
              <div className="flex flex-col gap-2.5 md:col-span-3 border-t border-charcoal-800 pt-2 text-right">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Date Format Select */}
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-charcoal-300 text-[10px]">تنسيق ونمط عرض التاريخ:</span>
                    <select
                      value={currentSelectedFieldConfig.dateFormat || "slash"}
                      onChange={(e) => updateFieldLayout("date", { dateFormat: e.target.value })}
                      className="p-1 px-1.5 rounded border border-charcoal-700 bg-charcoal-950 text-white text-xs cursor-pointer focus:border-gold-500"
                    >
                      <option value="slash" className="bg-charcoal-900">تاريخ وطني اعتيادي بالسلاش (11 / 06 / 2026)</option>
                      <option value="spaces" className="bg-charcoal-900">تاريخ بمسافات فارغة (بدون رموز مائلة) (11  06  2026)</option>
                      <option value="boxes" className="bg-charcoal-900">أرقام متباعدة داخل مربعات مستقلة (D D M M Y Y Y Y)</option>
                      <option value="none" className="bg-charcoal-900">أرقام متصلة بدون مسافات أو رموز (11062026)</option>
                    </select>
                  </div>

                  {/* Range Slider for Spacing */}
                  <div className="flex flex-col gap-1">
                    {(currentSelectedFieldConfig.dateFormat === "boxes" || currentSelectedFieldConfig.dateFormat === "spaces") ? (
                      <div className="space-y-1">
                        <span className="font-bold text-charcoal-300 text-[10px] flex justify-between">
                          <span>التباعد بين الأرقام / المربعات:</span>
                          <span className="font-mono text-gold-400 font-extrabold bg-burgundy-950/40 border border-gold-500/10 px-1 py-0.5 rounded text-[9px]">
                            {currentSelectedFieldConfig.dateSpacing !== undefined ? currentSelectedFieldConfig.dateSpacing : 12}px
                          </span>
                        </span>
                        <input
                          type="range"
                          min="0"
                          max="40"
                          step="1"
                          value={currentSelectedFieldConfig.dateSpacing !== undefined ? currentSelectedFieldConfig.dateSpacing : 12}
                          onChange={(e) => updateFieldLayout("date", { dateSpacing: parseInt(e.target.value) })}
                          className="w-full accent-gold-500 h-1 bg-charcoal-805 rounded appearance-none cursor-pointer"
                        />
                      </div>
                    ) : (
                      <div className="h-full flex items-center">
                        <p className="text-[9px] text-charcoal-400">اختر نمط المربعات أو المسافات لتفعيل منزلق التباعد الدقيق بين الأرقام.</p>
                      </div>
                    )}
                  </div>
                </div>

                {currentSelectedFieldConfig.dateFormat === "boxes" && (
                  <div className="flex items-center gap-2 p-2 bg-burgundy-950/20 border border-burgundy-900/30 rounded-lg text-[10px] text-gold-200">
                    <label className="flex items-center gap-2 font-bold select-none cursor-pointer text-charcoal-100">
                      <input
                        type="checkbox"
                        checked={currentSelectedFieldConfig.drawBoxBorders !== false}
                        onChange={(e) => updateFieldLayout("date", { drawBoxBorders: e.target.checked })}
                        className="rounded border-charcoal-700 text-gold-500 bg-charcoal-950 accent-gold-500 h-3.5 w-3.5 cursor-pointer"
                      />
                      <span>رسم حدود المربعات (أزل التحديد إذا كان الشيك الأصلي يحتوي على مربعات مطبوعة وتود طباعة الأرقام بداخلها مباشرة)</span>
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Core Action Printing Buttons */}
      <div className="flex gap-2.5 border-t border-charcoal-805 pt-3">
        <button
          onClick={onPrint}
          className="flex-1 bg-gradient-to-r from-burgundy-800 to-burgundy-700 hover:from-burgundy-700 hover:to-burgundy-600 border border-gold-500/30 text-gold-200 font-extrabold py-2 px-4 rounded-lg shadow-sm hover:shadow-md active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          <span>طباعة الشيك</span>
        </button>

        <button
          onClick={onSaveRecord}
          className="bg-charcoal-800 hover:bg-charcoal-700 text-charcoal-250 border border-charcoal-700 font-bold py-2 px-4 rounded-lg active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs"
        >
          <span>حفظ الشيك بالسجل</span>
        </button>
      </div>
    </div>
  );
}
