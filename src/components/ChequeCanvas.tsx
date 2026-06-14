/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from "react";
import { ChequeTemplate, CurrentChequeValues } from "../types";
import { Move, Layers, Grid3X3, Eye, EyeOff, CheckCircle } from "lucide-react";

interface ChequeCanvasProps {
  template: ChequeTemplate;
  values: CurrentChequeValues;
  amountWords: string;
  selectedField: string | null;
  setSelectedField: (field: string | null) => void;
  updateFieldLayout: (field: string, updates: Partial<any>) => void;
  showBackground: boolean;
  setShowBackground: (show: boolean) => void;
  gridEnabled: boolean;
  setGridEnabled: (enabled: boolean) => void;
}

export default function ChequeCanvas({
  template,
  values,
  amountWords,
  selectedField,
  setSelectedField,
  updateFieldLayout,
  showBackground,
  setShowBackground,
  gridEnabled,
  setGridEnabled,
}: ChequeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedField, setDraggedField] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // List of fields to render on the cheque
  const fieldKeys: Array<{ key: keyof ChequeTemplate["layout"]; label: string; placeholder: string }> = [
    { key: "date", label: "التاريخ", placeholder: "11/06/2026" },
    { key: "beneficiary", label: "اسم المستفيد", placeholder: "اسم المستفيد الأول" },
    { key: "amountWords", label: "المبلغ كتابةً (التفقيط)", placeholder: "فقط وقدره..." },
    { key: "amountNumber", label: "المبلغ بالأرقام", placeholder: "0.00 #" },
    { key: "ownerName", label: "صاحب الشيك / الساحب", placeholder: "اسم صاحب الحساب أو الشركة" },
    { key: "crossLines", label: "التسطير عبارة خاصة", placeholder: "/ يصرف للمستفيد الأول /" },
    { key: "custom1", label: "حقل إضافي مخصص", placeholder: "حقل اختياري" },
  ];

  // Drag start handler (mouse)
  const handleMouseDown = (fieldKey: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setSelectedField(fieldKey);
    setDraggedField(fieldKey);
    setIsDragging(true);

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  // Drag start handler (touch for tablets)
  const handleTouchStart = (fieldKey: string, e: React.TouchEvent) => {
    e.stopPropagation();
    setSelectedField(fieldKey);
    setDraggedField(fieldKey);
    setIsDragging(true);

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const touch = e.touches[0];
    setDragOffset({
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
    });
  };

  // Global mouse/touch move listener during drag
  useEffect(() => {
    const handleMove = (clientX: number, clientY: number) => {
      if (!isDragging || !draggedField || !containerRef.current) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      
      // Calculate coordinates as percentage of container
      let rawX = ((clientX - containerRect.left - dragOffset.x) / containerRect.width) * 100;
      let rawY = ((clientY - containerRect.top - dragOffset.y) / containerRect.height) * 100;

      // Restrict within boundary (0 - 95%)
      const x = Math.max(0, Math.min(95, rawX));
      const y = Math.max(0, Math.min(95, rawY));

      updateFieldLayout(draggedField, { x, y });
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        handleMove(e.clientX, e.clientY);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isDragging) {
        if (e.touches.length > 0) {
          handleMove(e.touches[0].clientX, e.touches[0].clientY);
        }
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setDraggedField(null);
    };

    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      window.addEventListener("touchmove", handleTouchMove, { passive: false });
      window.addEventListener("touchend", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleMouseUp);
    };
  }, [isDragging, draggedField, dragOffset, updateFieldLayout]);

  // Global window keydown listener for micro-nudge adjustments using Keyboard arrow keys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedField) return;

      // Skip keyboard adjustments if the user is typing/editing form inputs or selects
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.tagName === "SELECT" ||
          activeEl.getAttribute("contenteditable") === "true")
      ) {
        return;
      }

      // Read current layout coords for selected field
      const currentConfig = template.layout[selectedField as keyof typeof template.layout];
      if (!currentConfig) return;

      // Nudge scale: smaller when tapping, larger (2x) when holding shift
      const scale = e.shiftKey ? 1.5 : 0.2;

      let hasChanged = false;
      let newX = currentConfig.x;
      let newY = currentConfig.y;
      let newFontSize = currentConfig.fontSize;

      if (e.key === "ArrowUp") {
        e.preventDefault();
        newY = Math.max(0, currentConfig.y - scale);
        hasChanged = true;
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        newY = Math.min(100, currentConfig.y + scale);
        hasChanged = true;
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        newX = Math.max(0, currentConfig.x - scale);
        hasChanged = true;
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        newX = Math.min(100, currentConfig.x + scale);
        hasChanged = true;
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        newFontSize = Math.min(80, currentConfig.fontSize + 1);
        hasChanged = true;
      } else if (e.key === "-") {
        e.preventDefault();
        newFontSize = Math.max(6, currentConfig.fontSize - 1);
        hasChanged = true;
      }

      if (hasChanged) {
        updateFieldLayout(selectedField, { x: newX, y: newY, fontSize: newFontSize });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedField, template, updateFieldLayout]);

  const getDisplayedText = (key: string) => {
    switch (key) {
      case "date":
        const format = template.layout.date?.dateFormat || "slash";
        if (format === "spaces") {
          return (values.date || "11 / 06 / 2026").replace(/\//g, "  ").replace(/-/g, "  ");
        } else if (format === "none") {
          return (values.date || "11/06/2026").replace(/\D/g, "");
        }
        return values.date || "11 / 06 / 2026";
      case "beneficiary":
        return values.beneficiary || "ادفعوا لأمر السيد / السيدة الفاضلة";
      case "amountWords":
        return amountWords || "فقط مائة وخمسون جنيهاً مصرياً لا غير";
      case "amountNumber":
        const num = values.amountNumber === "" ? "0.00" : Number(values.amountNumber).toLocaleString("en-US", { minimumFractionDigits: 2 });
        const prefix = template.layout.amountNumber.prefix || "";
        const suffix = template.layout.amountNumber.suffix || "";
        return `${prefix}${num}${suffix}`;
      case "ownerName":
        return values.ownerName || "اسم صاحب الحساب الفردي أو المفوض بالتوقيع";
      case "crossLines":
        return values.crossLinesText || "// حساب المستفيد الأول فقط //";
      case "custom1":
        return values.custom1Text || "سطر إضافي اختياري";
      default:
        return "";
    }
  };

  // Predefined vector backdrops mimicking premium security themes
  const renderSimulatedBackground = () => {
    switch (template.backgroundImage) {
      case "nbe-simulated":
        return (
          <div className="absolute inset-0 bg-emerald-50/75 border-2 border-emerald-800/20 rounded-md overflow-hidden select-none" style={{ direction: "rtl" }}>
            {/* Security Guilloche simulation lines */}
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-20 bg-repeating-linear bg-[linear-gradient(45deg,rgba(16,185,129,0.03)_0px,rgba(16,185,129,0.03)_2px,transparent_2px,transparent_10px)]" />
            
            {/* Header branding */}
            <div className="p-4 flex justify-between items-start">
              <div>
                <h3 className="font-bold text-emerald-900 text-sm">البنك الأهلي المصري</h3>
                <p className="font-mono text-[9px] text-emerald-800/60">NATIONAL BANK OF EGYPT</p>
              </div>
              <div className="text-left font-mono text-[9px] text-emerald-800/50">
                <span className="block">NBE-EGYPT · فرع القاهرة</span>
                <span className="block">حساب جاري رقم: *******981</span>
              </div>
            </div>

            {/* Standard static bank text guides */}
            <div className="absolute top-[32%] right-[6%] text-[10px] text-emerald-800/40">ادفعوا لأمر:</div>
            <div className="absolute top-[46%] right-[6%] text-[10px] text-emerald-800/40">فقط وقدره:</div>
            
            {/* Amount box placeholder */}
            <div className="absolute right-[73%] top-[39%] w-[22%] h-[12%] border border-dashed border-emerald-800/40 bg-emerald-50/50 flex items-center justify-start px-2 text-[9px] text-emerald-800/40">
              جنيه مصري EGP
            </div>

            {/* Bottom code line */}
            <div className="absolute bottom-[8%] left-[10%] right-[10%] flex justify-center font-mono text-emerald-800/30 text-[10px] tracking-[6px]">
              ⑉001254⑉  024000325⑉  45601281591⑈  71
            </div>

            {/* Decorative stamp watermark */}
            <div className="absolute left-[8%] top-[25%] opacity-[0.03] border-4 border-emerald-800 rounded-full p-6 rotate-12">
              <div className="font-bold text-lg">البنك الأهلي المصري</div>
            </div>
          </div>
        );

      case "misr-simulated":
        return (
          <div className="absolute inset-0 bg-amber-50/75 border-2 border-amber-800/20 rounded-md overflow-hidden select-none" style={{ direction: "rtl" }}>
            <div className="absolute inset-x-0 top-1/3 h-28 bg-[radial-gradient(ellipse_at_center,rgba(217,119,6,0.04)_0%,transparent_70%)]" />
            
            {/* Header branding */}
            <div className="p-4 flex justify-between items-start">
              <div>
                <h3 className="font-bold text-amber-950 text-sm">بنك مصر</h3>
                <p className="font-mono text-[9px] text-amber-900/60">BANQUE MISR</p>
              </div>
              <div className="text-left font-mono text-[9px] text-amber-900/50">
                <span className="block">BANQUE MISR · فرع الجيزة</span>
                <span className="block">رقم الحساب: 01103289***</span>
              </div>
            </div>

            <div className="absolute top-[32%] right-[6%] text-[10px] text-amber-900/40">ادفعوا لأمر:</div>
            <div className="absolute top-[46%] right-[6%] text-[10px] text-amber-900/40">فقط مبلـغ:</div>

            {/* Amount box */}
            <div className="absolute right-[75%] top-[41%] w-[20%] h-[12%] border border-amber-900/30 bg-amber-50/50 rounded flex items-center justify-start px-2 text-[9px] text-amber-900/40">
              بـالـرقـم EGP
            </div>

            <div className="absolute bottom-[8%] left-[10%] right-[10%] flex justify-center font-mono text-amber-900/30 text-[10px] tracking-[6px]">
              ⑉400263⑉  011012356⑉  00045618290⑈  42
            </div>
          </div>
        );

      case "cib-simulated":
        return (
          <div className="absolute inset-0 bg-blue-50/75 border-2 border-blue-900/10 rounded-md overflow-hidden select-none" style={{ direction: "rtl" }}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.03),transparent)]" />
            
            {/* Header branding */}
            <div className="p-4 flex justify-between items-start">
              <div>
                <span className="font-sans font-black text-blue-900 text-sm tracking-widest">CIB</span>
                <h3 className="font-semibold text-blue-950 text-xs">البنك التجاري الدولي</h3>
              </div>
              <div className="text-left font-mono text-[9px] text-blue-900/50">
                <span className="block">Commercial International Bank</span>
                <span className="block">حساب جاري رقم: 1000234****</span>
              </div>
            </div>

            <div className="absolute top-[32%] right-[6%] text-[10px] text-blue-950/40">ادفعوا بموجب هذا الشيك لأمر:</div>
            <div className="absolute top-[48%] right-[6%] text-[10px] text-blue-950/40">مبلغ وقدره:</div>

            <div className="absolute right-[73%] top-[43%] w-[22%] h-[12%] border border-blue-900/20 bg-blue-50/50 rounded flex items-center justify-center text-[9px] text-blue-950/40 font-mono">
              EGP #####
            </div>

            <div className="absolute bottom-[8%] left-[10%] right-[10%] flex justify-center font-mono text-blue-900/20 text-[10px] tracking-[6px]">
              ⑉002241⑉  010045629⑉  10002134591⑈  89
            </div>
          </div>
        );

      default:
        // Generic Empty Cheque design
        return (
          <div className="absolute inset-0 bg-slate-50/90 border-2 border-slate-300 rounded-md overflow-hidden select-none">
            {/* Simple grids simulating safety bg */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:16px_16px]" />
            <div className="p-4 flex justify-between items-start text-slate-400 font-sans">
              <div>
                <p className="font-semibold text-xs tracking-wider">BANK NAME HERE</p>
                <p className="text-[9px]">اسم البنك هنا</p>
              </div>
              <div className="text-right text-[9px]">
                <p>CHEQUE TEMPLATE</p>
                <p>نموذج شيك عام</p>
              </div>
            </div>
            
            <div className="absolute top-[32%] right-[6%] text-[9px] text-slate-400">ادفعوا لأمر / Pay to the order of:</div>
            <div className="absolute top-[46%] right-[6%] text-[9px] text-slate-400">مبلـغ / The sum of:</div>

            <div className="absolute right-[75%] top-[41%] w-[20%] h-[12%] border border-slate-300 bg-slate-100/50 flex items-center justify-center text-[9px] text-slate-400 font-mono">
              AMOUNT
            </div>
            
            <div className="absolute bottom-[8%] left-[10%] right-[10%] flex justify-center text-slate-300 font-mono text-[10px] tracking-[4px]">
              ⑉000000⑉  000000000⑉  0000000000⑈  00
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col gap-3 w-full bg-charcoal-900 border border-charcoal-800 rounded-xl shadow-md p-3 md:p-4 select-none" style={{ direction: "rtl" }}>
      {/* Top Banner Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-burgundy-950/40 text-gold-400 border border-gold-500/20 rounded-lg">
            <Move size={16} />
          </div>
          <div>
            <h3 className="font-extrabold text-white text-xs md:text-sm">لوحة المعاينة التفاعلية</h3>
            <p className="text-[10px] text-charcoal-350">اسحب الكلمات لوضعها بدقة مليمترية لتطابق سطور شيكك</p>
          </div>
        </div>

        {/* Action Toggles */}
        <div className="flex gap-2 text-[11px]">
          <button
            onClick={() => setGridEnabled(!gridEnabled)}
            className={`flex items-center gap-1 cursor-pointer px-2.5 py-1 rounded-md border text-xs transition-all ${
              gridEnabled
                ? "bg-burgundy-950/40 border-gold-500/20 text-gold-400 font-bold"
                : "bg-charcoal-800 border-charcoal-700 text-charcoal-300 hover:bg-charcoal-750"
            }`}
          >
            <Grid3X3 size={13} />
            <span>{gridEnabled ? "إخفاء الشبكة" : "شبكة المحاذاة"}</span>
          </button>

          <button
            onClick={() => setShowBackground(!showBackground)}
            className={`flex items-center gap-1 cursor-pointer px-2.5 py-1 rounded-md border text-xs transition-all ${
              showBackground
                ? "bg-charcoal-800 border-charcoal-700 text-charcoal-300 hover:bg-charcoal-750"
                : "bg-burgundy-950/40 border-gold-500/20 text-gold-400 font-bold"
            }`}
          >
            {showBackground ? <EyeOff size={13} /> : <Eye size={13} />}
            <span>{showBackground ? "نمط الطباعة (إخفاء الشيك)" : "نمط المعاينة (إظهار الشيك)"}</span>
          </button>
        </div>
      </div>

      {/* Main Interactive Canvas Container */}
      <div 
        className="w-full overflow-auto py-4 px-1 flex justify-center bg-charcoal-950 rounded-lg border border-dashed border-charcoal-800/80"
        id="cheque-viewport"
      >
        <div
          ref={containerRef}
          className="relative shadow-lg ring-1 ring-black/5 bg-white transition-shadow duration-200"
          style={{
            // Maintain exact aspect ratio matching millimeter physical check (compact scaling factor 3.5)
            width: `${template.widthMm * 3.5}px`,
            height: `${template.heightMm * 3.5}px`,
            maxWidth: "100%",
            aspectRatio: `${template.widthMm} / ${template.heightMm}`,
          }}
        >
          {/* Background image / vector template */}
          {showBackground && (
            template.backgroundImage && !template.backgroundImage.endsWith("-simulated") ? (
              <img
                src={template.backgroundImage}
                className="absolute inset-0 w-full h-full object-fill opacity-90 rounded-md pointer-events-none"
                alt="Scanned Cheque Layout"
                referrerPolicy="no-referrer"
              />
            ) : (
              renderSimulatedBackground()
            )
          )}

          {/* Grid Overlay */}
          {gridEnabled && (
            <div className="absolute inset-0 bg-[linear-gradient(rgba(212,175,55,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.05)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none rounded-md z-10" />
          )}

          {/* Draggable Fields */}
          {fieldKeys.map(({ key, label, placeholder }) => {
            const field = template.layout[key];
            if (!field.isVisible) return null;

            const isSelected = selectedField === key;
            const displayedText = getDisplayedText(key);

            // Font-family mapping
            const fontFamilyValue = 
              field.fontFamily === "mono" ? "monospace" : 
              field.fontFamily === "cairo" ? "Cairo, sans-serif" : 
              field.fontFamily === "amiri" ? "Amiri, serif" : "sans-serif";

            return (
              <div
                key={key}
                id={`field-preview-${key}`}
                className={`absolute cursor-grab active:cursor-grabbing p-1 px-2 select-none select-text rounded border transition-shadow ${
                  isSelected
                    ? "border-gold-500 bg-burgundy-950/90 text-gold-200 ring-2 ring-gold-500/20 z-30 font-bold"
                    : "border-transparent text-slate-950 hover:bg-slate-100/70 hover:border-slate-300 hover:z-20"
                }`}
                style={{
                  left: `${field.x}%`,
                  top: `${field.y}%`,
                  fontSize: `${field.fontSize}px`,
                  fontWeight: field.fontWeight,
                  fontFamily: fontFamilyValue,
                  textAlign: field.align,
                  transform: key === "crossLines" ? "rotate(-18deg)" : "none", // standard parallel lines are rotated diagonally
                  transformOrigin: "center",
                  whiteSpace: "nowrap",
                }}
                onMouseDown={(e) => handleMouseDown(key, e)}
                onTouchStart={(e) => handleTouchStart(key, e)}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedField(key);
                }}
              >
                {/* Visual drag handle dot */}
                {isSelected && (
                  <span className="absolute -top-1.5 -right-1.5 bg-gold-500 text-charcoal-950 rounded-full p-0.5 shadow-sm">
                    <Move size={8} />
                  </span>
                )}
                
                {key === "crossLines" ? (
                  <div className="flex flex-col items-center justify-center relative select-none" style={{ width: '130px' }}>
                    {/* Visual parallel double stripe crossing */}
                    <div className="w-full h-[1.5px] bg-slate-900" />
                    {values.crossLinesText ? (
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-900 my-0.5 font-[Cairo] leading-normal">
                        {values.crossLinesText}
                      </span>
                    ) : (
                      <div className="h-2" />
                    )}
                    <div className="w-full h-[1.5px] bg-slate-900" />
                  </div>
                ) : (key === "date" && field.dateFormat === "boxes") ? (
                  <div className="flex items-center">
                    {(() => {
                      const cleaned = (values.date || "11/06/2026").replace(/\D/g, "");
                      const digits = cleaned.padEnd(8, " ").substring(0, 8).split("");
                      const spacing = field.dateSpacing !== undefined ? field.dateSpacing : 12;
                      const drawBorder = field.drawBoxBorders !== false;
                      return digits.map((digit, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-center font-bold font-mono"
                          style={{
                            width: `${field.fontSize * 1.0}px`,
                            height: `${field.fontSize * 1.3}px`,
                            fontSize: `${field.fontSize}px`,
                            border: drawBorder ? "1px solid #1e293b" : "none",
                            marginRight: idx < 7 ? `${spacing}px` : "0px",
                            lineHeight: 1,
                            background: drawBorder ? "rgba(255,255,255,0.8)" : "transparent",
                          }}
                        >
                          {digit}
                        </div>
                      ));
                    })()}
                  </div>
                ) : (
                  displayedText || <span className="text-slate-400/80 italic">{placeholder}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Screen Helper Details & Nudges */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 bg-charcoal-950/80 border border-charcoal-800 rounded-lg p-3 text-xs text-charcoal-200">
        <div className="flex items-start gap-2.5">
          <CheckCircle size={15} className="text-gold-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold block text-gold-400 text-[11px]">💡 تلميح الطباعة بدقة مليمترية:</span>
            <p className="text-charcoal-400 text-[10px] leading-relaxed">
              للطباعة على الورقة الحاضنة، مكن خيار <b>"إخفاء صورة الشيك"</b> لتختفي الصورة المعاينة ويبقى المطبوع فقط.
            </p>
          </div>
        </div>

        {selectedField && (
          <div className="flex flex-wrap items-center gap-2 bg-charcoal-900 border border-charcoal-800 rounded-lg p-1.5 shadow-sm">
            <span className="font-bold text-gold-400 text-[11px]">ضبط مليمتر ({fieldKeys.find(f => f.key === selectedField)?.label}):</span>
            <div className="flex items-center gap-1">
              <button
                title="أعلى"
                onClick={() => {
                  const currentY = template.layout[selectedField as keyof ChequeTemplate["layout"]].y;
                  updateFieldLayout(selectedField, { y: Math.max(0, currentY - 0.5) });
                }}
                className="p-1 bg-charcoal-800 hover:bg-charcoal-700 rounded border border-charcoal-700 text-gold-500 font-bold cursor-pointer text-[10px]"
              >
                ▲
              </button>
              <button
                title="أسفل"
                onClick={() => {
                  const currentY = template.layout[selectedField as keyof ChequeTemplate["layout"]].y;
                  updateFieldLayout(selectedField, { y: Math.min(100, currentY + 0.5) });
                }}
                className="p-1 bg-charcoal-800 hover:bg-charcoal-700 rounded border border-charcoal-700 text-gold-500 font-bold cursor-pointer text-[10px]"
              >
                ▼
              </button>
              <button
                title="يسار"
                onClick={() => {
                  const currentX = template.layout[selectedField as keyof ChequeTemplate["layout"]].x;
                  updateFieldLayout(selectedField, { x: Math.max(0, currentX - 0.5) });
                }}
                className="p-1 bg-charcoal-800 hover:bg-charcoal-700 rounded border border-charcoal-700 text-gold-500 font-bold cursor-pointer text-[10px]"
              >
                ◀
              </button>
              <button
                title="يمين"
                onClick={() => {
                  const currentX = template.layout[selectedField as keyof ChequeTemplate["layout"]].x;
                  updateFieldLayout(selectedField, { x: Math.min(100, currentX + 0.5) });
                }}
                className="p-1 bg-charcoal-800 hover:bg-charcoal-700 rounded border border-charcoal-700 text-gold-500 font-bold cursor-pointer text-[10px]"
              >
                ▶
              </button>
            </div>
            
            <div className="h-4 w-px bg-charcoal-800 mx-1" />

            <div className="flex items-center gap-1">
              <button
                title="تكبير الخط"
                onClick={() => {
                  const currentSize = template.layout[selectedField as keyof ChequeTemplate["layout"]].fontSize;
                  updateFieldLayout(selectedField, { fontSize: Math.min(32, currentSize + 1) });
                }}
                className="px-2 py-0.5 text-[9px] bg-charcoal-800 hover:bg-charcoal-700 text-gold-400 font-bold rounded cursor-pointer"
              >
                A+
              </button>
              <button
                title="تصغير الخط"
                onClick={() => {
                  const currentSize = template.layout[selectedField as keyof ChequeTemplate["layout"]].fontSize;
                  updateFieldLayout(selectedField, { fontSize: Math.max(8, currentSize - 1) });
                }}
                className="px-2 py-0.5 text-[9px] bg-charcoal-800 hover:bg-charcoal-700 text-gold-400 font-bold rounded cursor-pointer"
              >
                A-
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
