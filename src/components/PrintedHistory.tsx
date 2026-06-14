/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { PrintedChequeRecord } from "../types";
import { History, Search, ArrowLeftRight, Trash2, Calendar, FileCheck, RefreshCw } from "lucide-react";

interface PrintedHistoryProps {
  records: PrintedChequeRecord[];
  onLoadRecord: (record: PrintedChequeRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
}

export default function PrintedHistory({
  records,
  onLoadRecord,
  onDeleteRecord,
  onClearAll,
}: PrintedHistoryProps) {
  const [searchQuery, setSearchQuery] = useState("");

  // Filters records by search query (Beneficiary, Bank/template name, etc.)
  const filteredRecords = records.filter((rec) => {
    const term = searchQuery.toLowerCase();
    return (
      rec.beneficiary.toLowerCase().includes(term) ||
      rec.templateName.toLowerCase().includes(term) ||
      rec.amountNumber.toString().includes(term) ||
      rec.date.includes(term)
    );
  });

  return (
    <div className="flex flex-col gap-3.5 w-full bg-charcoal-900 border border-charcoal-800 rounded-xl shadow-md p-3 md:p-4" style={{ direction: "rtl" }}>
      {/* Header and Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-charcoal-805 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-burgundy-950/40 text-gold-400 border border-gold-500/20 rounded-lg">
            <History size={15} />
          </div>
          <div>
            <h3 className="font-extrabold text-white text-xs md:text-sm">سجل الشيكات المطبوعة والمدفوعات</h3>
            <p className="text-[10px] text-charcoal-350 font-medium">حفظ تلقائي وأرشيف كامل لعمليات الطباعة للرجوع إليها وتعديلها وإعادة طباعتها</p>
          </div>
        </div>

        {records.length > 0 && (
          <button
            onClick={() => {
              if (confirm("هل أنت متأكد من مسح جميع سجلات العمليات السابقة؟")) {
                onClearAll();
              }
            }}
            className="text-rose-400 hover:text-rose-300 bg-charcoal-800 hover:bg-charcoal-750 text-[10px] font-bold py-1 px-2.5 rounded-lg border border-charcoal-700 transition-colors cursor-pointer"
          >
            مسح كامل السجل
          </button>
        )}
      </div>

      {records.length === 0 ? (
        <div className="text-center py-6 flex flex-col items-center justify-center gap-2 border border-dashed border-charcoal-800 bg-charcoal-950/20 rounded-xl">
          <div className="p-2.5 bg-charcoal-850 text-gold-500 rounded-full">
            <FileCheck size={18} />
          </div>
          <span className="text-xs font-bold text-white">لا توجد شيكات مطبوعة مسجلة بعد</span>
          <p className="text-[10px] text-charcoal-405 max-w-xs leading-normal">
            بمجرد طباعة أحد الشيكات البنكية أو حفظه من استمارة البيانات الفورية، سيظهر الأرشيف هنا تلقائياً لسهولة تتبعه وإعادة استخدامه.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Search Box Input */}
          <div className="relative w-full max-w-sm flex items-center">
            <input
              type="text"
              placeholder="ابحث باسم المستفيد، المبلغ أو قالب البنك..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-right"
            />
            <Search size={12} className="absolute right-2.5 text-charcoal-450" />
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto border border-charcoal-800 rounded-lg shadow-sm">
            <table className="w-full text-right text-xs">
              <thead className="bg-charcoal-950 text-gold-400 font-bold border-b border-charcoal-800">
                <tr>
                  <th className="p-2.5">تاريخ الشيك</th>
                  <th className="p-2.5">القالب / البنك</th>
                  <th className="p-2.5">المدفوع لأمر (المستفيد)</th>
                  <th className="p-2.5">المبلغ</th>
                  <th className="p-2.5 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-805 text-charcoal-200 bg-charcoal-950/30">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-charcoal-450">
                      لم يتم العثور على أي نتائج تطابق البحث الحالي.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-charcoal-850/40 transition-colors">
                      <td className="p-2.5 whitespace-nowrap">
                        <span className="flex items-center gap-1 font-mono text-charcoal-300">
                          <Calendar size={11} className="text-gold-505/50" />
                          <span>{rec.date}</span>
                        </span>
                      </td>
                      <td className="p-2.5 font-bold text-white text-[11px]">{rec.templateName}</td>
                      <td className="p-2.5 font-extrabold text-gold-200">{rec.beneficiary}</td>
                      <td className="p-2.5 whitespace-nowrap">
                        <span className="font-extrabold text-gold-400 font-mono">
                          {rec.amountNumber.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </span>{" "}
                        <span className="text-[9px] text-charcoal-400 font-bold">{rec.currency}</span>
                      </td>
                      <td className="p-2.5 flex items-center justify-center gap-1.5">
                        {/* Reprint action to populate inputs */}
                        <button
                          onClick={() => onLoadRecord(rec)}
                          className="flex items-center gap-1 bg-burgundy-950/40 border border-gold-500/20 hover:bg-burgundy-900/50 text-gold-400 py-1 px-2.5 rounded text-[10px] cursor-pointer transition-all font-bold"
                          title="إعادة تعبئة البيانات لتعديلها أو طباعتها من جديد"
                        >
                          <RefreshCw size={10} />
                          <span>تعديل وإعادة طباعة</span>
                        </button>

                        <button
                          onClick={() => {
                            if (confirm("هل أنت متأكد من حذف هذا السجل بشكل نهائي؟")) {
                              onDeleteRecord(rec.id);
                            }
                          }}
                          className="p-1 rounded text-rose-400 hover:bg-rose-950/20 transition-colors cursor-pointer border border-transparent hover:border-rose-900/30"
                          title="حذف من الأرشيف"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
