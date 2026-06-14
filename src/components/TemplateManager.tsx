/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { ChequeTemplate, ChequeFieldsLayout } from "../types";
import { Upload, Plus, FileText, Trash2, Globe, Ruler, Check } from "lucide-react";

interface TemplateManagerProps {
  templates: ChequeTemplate[];
  activeTemplateId: string;
  onSelectTemplate: (id: string) => void;
  onAddNewTemplate: (newTemplate: ChequeTemplate) => void;
  onDeleteTemplate: (id: string) => void;
}

export default function TemplateManager({
  templates,
  activeTemplateId,
  onSelectTemplate,
  onAddNewTemplate,
  onDeleteTemplate,
}: TemplateManagerProps) {
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadedImageSrc, setUploadedImageSrc] = useState<string | null>(null);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newBankName, setNewBankName] = useState("");
  const [newCountry, setNewCountry] = useState("مصر");
  const [widthMm, setWidthMm] = useState(180);
  const [heightMm, setHeightMm] = useState(80);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Default layout coordinates initialization for new templates
  const initialDefaultLayout: ChequeFieldsLayout = {
    date: { x: 75, y: 10, fontSize: 15, fontWeight: "bold", fontFamily: "mono", isVisible: true, align: "left" },
    beneficiary: { x: 18, y: 28, fontSize: 14, fontWeight: "bold", fontFamily: "cairo", isVisible: true, align: "right" },
    amountWords: { x: 18, y: 44, fontSize: 13, fontWeight: "bold", fontFamily: "cairo", isVisible: true, align: "right" },
    amountNumber: { x: 75, y: 42, fontSize: 17, fontWeight: "bold", fontFamily: "mono", isVisible: true, align: "center", prefix: "# ", suffix: " #" },
    ownerName: { x: 70, y: 74, fontSize: 12, fontWeight: "bold", fontFamily: "cairo", isVisible: true, align: "center" },
    crossLines: { x: 5, y: 10, fontSize: 11, fontWeight: "bold", fontFamily: "cairo", isVisible: false, align: "left" },
    custom1: { x: 18, y: 62, fontSize: 12, fontWeight: "normal", fontFamily: "cairo", isVisible: false, align: "right" },
  };

  // Convert uploaded image file to DataURL Base64
  const processImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("الرجاء تحميل ملف صورة صالح فقط (PNG, JPG, JPEG).");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setUploadedImageSrc(e.target.result as string);
        // Autofill name from file name
        const cleanName = file.name.substring(0, file.name.lastIndexOf(".")) || file.name;
        setNewTemplateName(cleanName);
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = () => {
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processImageFile(e.target.files[0]);
    }
  };

  const resetForm = () => {
    setUploadedImageSrc(null);
    setNewTemplateName("");
    setNewBankName("");
    setNewCountry("مصر");
    setWidthMm(180);
    setHeightMm(80);
    setShowUploadModal(false);
  };

  // Save new custom scanned template
  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedImageSrc) return;

    const newTemplate: ChequeTemplate = {
      id: "custom-" + Date.now(),
      name: newTemplateName || "شيك مخصص ممسوح ضوئياً",
      bankName: newBankName || "بنك مخصص",
      country: newCountry,
      backgroundImage: uploadedImageSrc,
      widthMm: widthMm || 180,
      heightMm: heightMm || 80,
      layout: { ...initialDefaultLayout },
    };

    onAddNewTemplate(newTemplate);
    resetForm();
  };

  // Find current active template
  const activeTemplate = templates.find((t) => t.id === activeTemplateId) || templates[0] || {
    id: "fallback",
    name: "قالب افتراضي",
    bankName: "شيك افتراضي",
    country: "مصر",
    backgroundImage: null,
    widthMm: 180,
    heightMm: 80,
  };

  // Unique bank names
  const uniqueBanks = Array.from(new Set(templates.map((t) => t.bankName)));

  // Current selected bank defaults to the active template's bank name
  const currentBank = activeTemplate ? activeTemplate.bankName : (uniqueBanks[0] || "");

  // Templates matching the current bank
  const matchingTemplates = templates.filter((t) => t.bankName === currentBank);

  const handleBankChange = (bankName: string) => {
    const firstTmpl = templates.find((t) => t.bankName === bankName);
    if (firstTmpl) {
      onSelectTemplate(firstTmpl.id);
    }
  };

  return (
    <div className="flex flex-col gap-3 w-full bg-charcoal-900 rounded-xl border border-charcoal-800 shadow-md p-3 md:p-4" style={{ direction: "rtl" }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-charcoal-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-burgundy-950/40 text-gold-400 border border-gold-500/20 rounded-lg">
            <FileText size={16} />
          </div>
          <div>
            <h3 className="font-extrabold text-white text-xs md:text-sm">تحديد نموذج الشيك وورقة العمل</h3>
            <p className="text-[10px] text-charcoal-350">اختر البنك المصدر ونموذجه المعتمد لتعديل الأبعاد ومواضع طباعة النصوص بدقة</p>
          </div>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          className="bg-gradient-to-r from-burgundy-800 to-burgundy-700 hover:from-burgundy-700 hover:to-burgundy-600 border border-gold-600/30 text-gold-200 text-xs font-bold py-1.5 px-3 rounded-lg transition-all flex items-center gap-1 cursor-pointer active:scale-95"
        >
          <Plus size={14} className="text-gold-400" />
          <span>إضافة شيك ممسوح ضوئياً</span>
        </button>
      </div>

      {/* Modern Grouped Dropdowns & Quick Info Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center bg-charcoal-950 p-2.5 rounded-xl border border-charcoal-800">
        
        {/* dropdown 1: select Bank */}
        <div className="md:col-span-4 flex flex-col gap-1 w-full">
          <label className="text-[10px] font-bold text-gold-500">🏛️ اختر البنك المصرفي:</label>
          <select
            value={currentBank}
            onChange={(e) => handleBankChange(e.target.value)}
            className="w-full p-2 text-xs font-bold rounded-lg border border-charcoal-700 bg-charcoal-900 text-white outline-none focus:border-gold-500 transition-all text-right cursor-pointer shadow-sm"
          >
            {uniqueBanks.map((bank) => (
              <option key={bank} value={bank} className="bg-charcoal-900 text-white">
                {bank}
              </option>
            ))}
          </select>
        </div>

        {/* dropdown 2: select Cheque Template */}
        <div className="md:col-span-4 flex flex-col gap-1 w-full">
          <label className="text-[10px] font-bold text-gold-500">📄 إصدار قالب / نموذج الشيك:</label>
          <select
            value={activeTemplateId}
            onChange={(e) => onSelectTemplate(e.target.value)}
            className="w-full p-2 text-xs font-bold rounded-lg border border-charcoal-700 bg-charcoal-900 text-white outline-none focus:border-gold-500 transition-all text-right cursor-pointer shadow-sm"
          >
            {matchingTemplates.map((tmpl) => (
              <option key={tmpl.id} value={tmpl.id} className="bg-charcoal-900 text-white">
                {tmpl.name}
              </option>
            ))}
          </select>
        </div>

        {/* Column 3: Stats Details Badge */}
        <div className="md:col-span-4 flex items-center justify-between gap-3 bg-charcoal-900 border border-charcoal-800 p-2 rounded-lg shadow-xs h-full w-full">
          <div className="flex flex-col gap-0.5 text-[10px] text-charcoal-350">
            <span className="flex items-center gap-1">
              <Globe size={11} className="text-gold-500" />
              <span>البلد: <b className="text-white">{activeTemplate.country}</b></span>
            </span>
            <span className="flex items-center gap-1">
              <Ruler size={11} className="text-gold-500" />
              <span>الأبعاد: <b className="text-white">{activeTemplate.widthMm} × {activeTemplate.heightMm} ملم</b></span>
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {activeTemplate.id.startsWith("custom-") ? (
              <div className="flex items-center gap-1">
                <span className="text-[9px] font-bold bg-burgundy-950/40 text-gold-400 border border-gold-500/20 px-1.5 py-0.5 rounded">
                  مخصص
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteTemplate(activeTemplate.id)}
                  title="حذف هذا القالب المبتكر"
                  className="p-1 text-rose-400 hover:bg-rose-950/35 rounded border border-rose-950/30 hover:border-rose-800 transition-all cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ) : (
              <span className="text-[9px] font-bold bg-charcoal-950 text-gold-400/80 px-2 py-1 rounded border border-gold-500/10 shadow-xs">
                قالب نظام معتمد ✓
              </span>
            )}
          </div>
        </div>

      </div>

      {/* Upload Scanned Cheque Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-[#000000]/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-charcoal-900 rounded-xl border border-charcoal-800 shadow-2xl max-w-lg w-full flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            {/* Modal Header */}
            <div className="p-3 md:p-4 border-b border-charcoal-800 flex items-center justify-between bg-charcoal-950">
              <h3 className="font-extrabold text-gold-400 text-xs md:text-sm">إضافة قالب شيك جديد ممسوح ضوئياً</h3>
              <button
                onClick={resetForm}
                className="text-charcoal-400 hover:text-white text-base font-bold p-1 rounded-lg hover:bg-charcoal-800"
              >
                ✕
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSaveCustom} className="p-3 md:p-4 space-y-4">
              {/* Drag n Drop Upload zone */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold text-gold-500">شكل الشيك الأساسي (سكان / صورة)</span>
                
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5 ${
                    isDraggingOver
                      ? "border-gold-500 bg-burgundy-950/20"
                      : uploadedImageSrc
                      ? "border-gold-500 bg-burgundy-950/10"
                      : "border-charcoal-700 hover:border-gold-500/50 hover:bg-charcoal-950"
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />

                  {uploadedImageSrc ? (
                    <div className="space-y-2 w-full">
                      <div className="relative mx-auto max-h-28 max-w-xs overflow-hidden rounded border border-charcoal-800">
                        <img
                          src={uploadedImageSrc}
                          alt="Scanned Preview"
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="text-gold-400 text-[10px] font-bold flex items-center justify-center gap-1">
                        <span>✓ تم تحميل الصورة بنجاح</span>
                        <span className="text-charcoal-400 text-[9px] font-normal">(انقر لتغيير الصورة)</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="p-2 bg-burgundy-950/40 text-gold-400 border border-gold-500/20 rounded-full">
                        <Upload size={16} />
                      </div>
                      <span className="text-[11px] font-bold text-charcoal-200">اسحب صورة الشيك الممسوح هنا أو تصفح جهازك</span>
                      <span className="text-[9px] text-charcoal-400">ندعم ملفات صور عادية مثل PNG أو JPG</span>
                    </>
                  )}
                </div>
              </div>

              {/* Template Parameters fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-[10px] font-bold text-gold-500">عنوان النموذج</span>
                  <input
                    type="text"
                    required
                    placeholder="مثل: شيك بنك الإسكندرية - شخصي"
                    value={newTemplateName}
                    onChange={(e) => setNewTemplateName(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-right"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-gold-500">اسم البنك</span>
                  <input
                    type="text"
                    required
                    placeholder="مثال: بنك الإسكندرية"
                    value={newBankName}
                    onChange={(e) => setNewBankName(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-right"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-gold-500">البلد</span>
                  <input
                    type="text"
                    required
                    value={newCountry}
                    onChange={(e) => setNewCountry(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-right"
                  />
                </div>

                {/* Dimensions in milimeters */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-gold-500">العرض الحقيقي (ملم)</span>
                  <input
                    type="number"
                    required
                    min="50"
                    max="400"
                    value={widthMm}
                    onChange={(e) => setWidthMm(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-left font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-gold-500">الارتفاع الحقيقي (ملم)</span>
                  <input
                    type="number"
                    required
                    min="30"
                    max="200"
                    value={heightMm}
                    onChange={(e) => setHeightMm(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-gold-500 transition-all text-left font-mono"
                  />
                </div>
              </div>

              {/* Notice text */}
              <div className="p-2.5 bg-burgundy-950/30 rounded-lg border border-burgundy-900/40 text-[10px] text-gold-200/90 leading-relaxed text-right">
                ⚖️ سنقوم بتوليد حقول افتراضية قابلة للتعديل والتحريك بالمقاسات المحددة. يمكنك سحبها ووضعها في الأماكن الدقيقة التي تود ظهور المطبوعات بها تماماً على صورة مسحوبك السكاني.
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-charcoal-800">
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-charcoal-800 hover:bg-charcoal-700 border border-charcoal-700 text-charcoal-250 font-bold py-1.5 px-3 rounded-lg text-xs cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={!uploadedImageSrc}
                  className={`font-bold py-1.5 px-4 rounded-lg text-xs cursor-pointer flex items-center gap-1 ${
                    uploadedImageSrc
                      ? "bg-gradient-to-r from-burgundy-800 to-burgundy-700 hover:from-burgundy-700 hover:to-burgundy-600 border border-gold-500/30 text-gold-200 shadow-sm"
                      : "bg-charcoal-800 border border-charcoal-700 text-charcoal-500 cursor-not-allowed"
                  }`}
                >
                  <Plus size={13} />
                  <span>توليد وحفظ الشيك</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
