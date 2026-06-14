/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ChequeTemplate, CurrentChequeValues, PrintedChequeRecord } from "./types";
import { DEFAULT_TEMPLATES } from "./data/defaultTemplates";
import { tafqit } from "./utils/tafqit";
import ChequeCanvas from "./components/ChequeCanvas";
import ChequeForm from "./components/ChequeForm";
import TemplateManager from "./components/TemplateManager";
import PrintedHistory from "./components/PrintedHistory";
import LoginScreen from "./components/LoginScreen";
import SystemUsersManager from "./components/SystemUsersManager";
import { Printer, ShieldCheck, CreditCard, RotateCcw, AlertCircle, Sparkles, HelpCircle, Cloud, CloudOff, LogOut, Users, Settings } from "lucide-react";
import { collection, doc, setDoc, deleteDoc, query, where, getDocs } from "firebase/firestore";
import { db, auth, ensureUserSignedIn, testConnection, handleFirestoreError, OperationType } from "./utils/firebase";

export default function App() {
  // State 1: Active and custom templates list merged
  const [templates, setTemplates] = useState<ChequeTemplate[]>(DEFAULT_TEMPLATES);
  const [activeTemplateId, setActiveTemplateId] = useState<string>("nbe-egypt");

  // State 2: Dynamic input values
  const [values, setValues] = useState<CurrentChequeValues>({
    date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }).replace(/\//g, " / "),
    beneficiary: "",
    amountNumber: "",
    currency: "EGP",
    ownerName: "",
    crossLinesText: "",
    custom1Text: "رقم الحساب: 100254249110",
  });

  // State 3: Interactive controls
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [showBackground, setShowBackground] = useState<boolean>(true);
  const [gridEnabled, setGridEnabled] = useState<boolean>(false);
  const [printOnlyData, setPrintOnlyData] = useState<boolean>(true); // TRUE prints only text, FALSE prints background for preview sheets
  
  // Printer physical alignment calibration metrics
  const [printMarginLeft, setPrintMarginLeft] = useState<number>(() => {
    const saved = localStorage.getItem("cheque_print_margin_left");
    return saved ? Number(saved) : 10;
  });
  const [printMarginTop, setPrintMarginTop] = useState<number>(() => {
    const saved = localStorage.getItem("cheque_print_margin_top");
    return saved ? Number(saved) : 15;
  });

  // State 4: Receipt History of printed cheques
  const [historyRecords, setHistoryRecords] = useState<PrintedChequeRecord[]>([]);

  // State 5: Show simple user helper guide
  const [showGuide, setShowGuide] = useState<boolean>(false);

  // State 6: Auth and connection indicators
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [dbSyncing, setDbSyncing] = useState<boolean>(false);
  const [isDbConnected, setIsDbConnected] = useState<boolean>(false);

  // Custom User System Protection
  const [loggedInUser, setLoggedInUser] = useState<string | null>(() => {
    return sessionStorage.getItem("app_logged_in_user");
  });
  const [showUsersManager, setShowUsersManager] = useState<boolean>(false);

  // Initialize templates and archives, syncing live with Firestore
  useEffect(() => {
    const handleFallbackOffline = () => {
      setIsDbConnected(false);
      const savedTemplates = localStorage.getItem("cheque_print_templates");
      if (savedTemplates) {
        try {
          const parsed = JSON.parse(savedTemplates);
          const customOnes = parsed.filter((t: any) => !t.isDefault);
          setTemplates([...DEFAULT_TEMPLATES, ...customOnes]);
        } catch (e) {
          setTemplates(DEFAULT_TEMPLATES);
        }
      }
      const savedRecords = localStorage.getItem("cheque_print_history");
      if (savedRecords) {
        try {
          setHistoryRecords(JSON.parse(savedRecords));
        } catch (e) {}
      }
    };

    // Test base network connection first
    testConnection().then(() => setIsDbConnected(true)).catch(() => setIsDbConnected(false));

    // Listen to Firebase Authentication and load data
    const unsubscribe = ensureUserSignedIn(async (user) => {
      setCurrentUser(user);
      setDbSyncing(true);
      if (!user) {
        handleFallbackOffline();
        setDbSyncing(false);
        return;
      }

      try {
        setIsDbConnected(true);
        // Query user's custom templates
        const templatesQuery = query(collection(db, "templates"), where("userId", "==", user.uid));
        const templatesSnapshot = await getDocs(templatesQuery);
        const customTemplates: ChequeTemplate[] = [];
        templatesSnapshot.forEach((docSnap) => {
          customTemplates.push(docSnap.data() as ChequeTemplate);
        });

        // Query user's printed logs
        const recordsQuery = query(collection(db, "printed_records"), where("userId", "==", user.uid));
        const recordsSnapshot = await getDocs(recordsQuery);
        const fetchedRecords: PrintedChequeRecord[] = [];
        recordsSnapshot.forEach((docSnap) => {
          fetchedRecords.push(docSnap.data() as PrintedChequeRecord);
        });

        // Client side sort records descending by creation/id
        fetchedRecords.sort((a, b) => b.id.localeCompare(a.id));

        // Sync local React states
        setTemplates([...DEFAULT_TEMPLATES, ...customTemplates]);
        setHistoryRecords(fetchedRecords);

        // Also save to localStorage for seamless offline capabilities
        localStorage.setItem("cheque_print_templates", JSON.stringify([...DEFAULT_TEMPLATES, ...customTemplates]));
        localStorage.setItem("cheque_print_history", JSON.stringify(fetchedRecords));
      } catch (err) {
        console.error("Failed to query records from Firestore database:", err);
        handleFallbackOffline();
      } finally {
        setDbSyncing(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Save templates locally when changes happen
  const saveTemplatesState = (updatedList: ChequeTemplate[]) => {
    localStorage.setItem("cheque_print_templates", JSON.stringify(updatedList));
  };

  // Get active selected template
  const activeTemplate = templates.find((t) => t.id === activeTemplateId) || templates[0] || DEFAULT_TEMPLATES[0];

  // Live Auto-Tafqit calculation in Arabic
  const amountWords = values.amountNumber !== "" ? tafqit(Number(values.amountNumber), values.currency) : "";

  // Update layout coordinates of dry fields
  const updateFieldLayout = async (fieldKey: string, updates: Partial<any>) => {
    if (!activeTemplate) return;

    const updatedTemplates = templates.map((tmpl) => {
      if (tmpl.id === activeTemplate.id) {
        return {
          ...tmpl,
          layout: {
            ...tmpl.layout,
            [fieldKey]: {
              ...(tmpl.layout[fieldKey as keyof typeof tmpl.layout] || {}),
              ...updates,
            },
          },
        };
      }
      return tmpl;
    });

    setTemplates(updatedTemplates);
    saveTemplatesState(updatedTemplates);

    // Save to Firestore if it is a custom template
    if (auth.currentUser && activeTemplate.id.startsWith("custom-")) {
      const updatedTmpl = updatedTemplates.find((t) => t.id === activeTemplate.id);
      if (updatedTmpl) {
        try {
          await setDoc(doc(db, "templates", activeTemplate.id), updatedTmpl);
        } catch (e) {
          handleFirestoreError(e, OperationType.UPDATE, `templates/${activeTemplate.id}`);
        }
      }
    }
  };

  // Add new scanned template callback
  const handleAddNewTemplate = async (newTemplate: ChequeTemplate) => {
    if (auth.currentUser) {
      newTemplate.userId = auth.currentUser.uid;
      try {
        await setDoc(doc(db, "templates", newTemplate.id), newTemplate);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `templates/${newTemplate.id}`);
      }
    }

    const newList = [...templates, newTemplate];
    setTemplates(newList);
    saveTemplatesState(newList);
    setActiveTemplateId(newTemplate.id);
  };

  // Delete custom template
  const handleDeleteTemplate = async (id: string) => {
    if (id === activeTemplateId) {
      setActiveTemplateId("nbe-egypt");
    }

    if (auth.currentUser && id.startsWith("custom-")) {
      try {
        await deleteDoc(doc(db, "templates", id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `templates/${id}`);
      }
    }

    const newList = templates.filter((t) => t.id !== id);
    setTemplates(newList);
    saveTemplatesState(newList);
  };

  // Add printed record to archive
  const handleSaveRecord = async () => {
    if (values.beneficiary.trim() === "" || values.amountNumber === "") {
      alert("الرجاء تعبئة اسم المستفيد وقيمة المبلغ بالأرقام أولاً لتسجيل المعاملة.");
      return;
    }

    const newRecord: PrintedChequeRecord = {
      id: "rec-" + Date.now(),
      templateId: activeTemplate.id,
      templateName: activeTemplate.name,
      date: values.date,
      beneficiary: values.beneficiary,
      amountNumber: Number(values.amountNumber),
      amountWords: amountWords,
      currency: values.currency,
      ownerName: values.ownerName,
      printedAt: new Date().toLocaleString("ar-EG"),
    };

    if (auth.currentUser) {
      newRecord.userId = auth.currentUser.uid;
      try {
        await setDoc(doc(db, "printed_records", newRecord.id), newRecord);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `printed_records/${newRecord.id}`);
      }
    }

    const updatedRecords = [newRecord, ...historyRecords];
    setHistoryRecords(updatedRecords);
    localStorage.setItem("cheque_print_history", JSON.stringify(updatedRecords));
  };

  // Delete historical record
  const handleDeleteRecord = async (id: string) => {
    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, "printed_records", id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `printed_records/${id}`);
      }
    }

    const updated = historyRecords.filter((r) => r.id !== id);
    setHistoryRecords(updated);
    localStorage.setItem("cheque_print_history", JSON.stringify(updated));
  };

  // Delete all history
  const handleClearHistory = async () => {
    if (auth.currentUser) {
      for (const record of historyRecords) {
        try {
          await deleteDoc(doc(db, "printed_records", record.id));
        } catch (e) {}
      }
    }
    setHistoryRecords([]);
    localStorage.removeItem("cheque_print_history");
  };

  // Populate form with archived historic cheque info
  const handleLoadRecord = (record: PrintedChequeRecord) => {
    // Attempt to set active template if it exists
    if (templates.some((t) => t.id === record.templateId)) {
      setActiveTemplateId(record.templateId);
    }
    setValues({
      date: record.date,
      beneficiary: record.beneficiary,
      amountNumber: record.amountNumber,
      currency: record.currency,
      ownerName: record.ownerName,
      crossLinesText: record.crossLinesText || "",
      custom1Text: record.custom1Text || "رقم الحساب: 100254249110",
    });
    setSelectedField(null);
    window.scrollTo({ top: 380, behavior: "smooth" });
  };

  // Trigger print engine
  const handlePrint = () => {
    // Save to history automatically on actual print
    handleSaveRecord();

    // Trigger standard browser printing dialog
    window.print();
  };

  // Reset draggable coordinates to initial bank default values
  const handleResetCoordinates = () => {
    if (confirm("هل تريد إعادة تعيين مواضع الكلمات لشكل التوزيع القياسي لهذا البنك؟")) {
      const originalDefault = DEFAULT_TEMPLATES.find((t) => t.id === activeTemplate.id);
      if (originalDefault) {
        updateFieldLayout("date", originalDefault.layout.date);
        updateFieldLayout("beneficiary", originalDefault.layout.beneficiary);
        updateFieldLayout("amountWords", originalDefault.layout.amountWords);
        updateFieldLayout("amountNumber", originalDefault.layout.amountNumber);
        updateFieldLayout("ownerName", originalDefault.layout.ownerName);
        updateFieldLayout("crossLines", originalDefault.layout.crossLines);
        updateFieldLayout("custom1", originalDefault.layout.custom1);
      } else {
        // If it's custom, reset to generic standard
        const generic = DEFAULT_TEMPLATES.find((t) => t.id === "generic-cheque");
        if (generic) {
          updateFieldLayout("date", generic.layout.date);
          updateFieldLayout("beneficiary", generic.layout.beneficiary);
          updateFieldLayout("amountWords", generic.layout.amountWords);
          updateFieldLayout("amountNumber", generic.layout.amountNumber);
          updateFieldLayout("ownerName", generic.layout.ownerName);
          updateFieldLayout("crossLines", generic.layout.crossLines);
          updateFieldLayout("custom1", generic.layout.custom1);
        }
      }
    }
  };

  if (!loggedInUser) {
    return <LoginScreen onLoginSuccess={(username) => setLoggedInUser(username)} isDbConnected={isDbConnected} />;
  }

  return (
    <div className="min-h-screen bg-charcoal-950 p-4 md:p-6 font-sans antialiased text-charcoal-50 pb-20">
      
      {/* Dynamic Printing-Only Section (hidden on screen, perfectly positioned on paper in MM) */}
      <div
        id="print-cheque-area"
        className={`hidden print:block relative overflow-hidden bg-white text-black`}
        style={{
          width: `${activeTemplate.widthMm}mm`,
          height: `${activeTemplate.heightMm}mm`,
          position: "relative",
          boxSizing: "border-box",
          "--print-offset-x": `${printMarginLeft}mm`,
          "--print-offset-y": `${printMarginTop}mm`,
        } as React.CSSProperties}
      >
        {/* Scanned Background image (Optional - printed only if user disables "printOnlyData" checkbox) */}
        {!printOnlyData && activeTemplate.backgroundImage && (
          activeTemplate.backgroundImage.endsWith("-simulated") ? (
            // Simulate SVG layout for printing
            <div className="absolute inset-0 bg-slate-100/50 flex items-center justify-center opacity-30">
              <span className="text-xl font-bold tracking-widest">{activeTemplate.bankName}</span>
            </div>
          ) : (
            <img
              src={activeTemplate.backgroundImage}
              className="absolute inset-0 w-full h-full object-fill opacity-40"
              alt="Scan Background"
              referrerPolicy="no-referrer"
            />
          )
        )}

        {/* Scaled absolute positioned words on actual check paper */}
        {Object.keys(activeTemplate.layout).map((key) => {
          const field = activeTemplate.layout[key as keyof typeof activeTemplate.layout];
          if (!field.isVisible) return null;

          let textToShow = "";
          let isDateBoxes = false;
          let dateDigits: string[] = [];

          if (key === "date") {
            const format = field.dateFormat || "slash";
            if (format === "boxes") {
              isDateBoxes = true;
              const cleaned = values.date.replace(/\D/g, "");
              dateDigits = cleaned.padEnd(8, " ").substring(0, 8).split("");
            } else if (format === "spaces") {
              textToShow = values.date.replace(/\//g, "  ").replace(/-/g, "  ");
            } else if (format === "none") {
              textToShow = values.date.replace(/\D/g, "");
            } else {
              textToShow = values.date;
            }
          } else if (key === "beneficiary") textToShow = values.beneficiary;
          else if (key === "amountWords") textToShow = amountWords;
          else if (key === "amountNumber") {
            const displayNum = values.amountNumber === "" ? "0.00" : Number(values.amountNumber).toLocaleString("en-US", { minimumFractionDigits: 2 });
            textToShow = `${field.prefix || ""}${displayNum}${field.suffix || ""}`;
          } else if (key === "ownerName") textToShow = values.ownerName;
          else if (key === "crossLines") textToShow = values.crossLinesText;
          else if (key === "custom1") textToShow = values.custom1Text;

          if (key !== "crossLines" && !isDateBoxes && !textToShow) return null;

          // Align settings translated to CSS placement
          let alignStyle: React.CSSProperties = {
            textAlign: field.align,
          };

          const fontFamilyValue = 
            field.fontFamily === "mono" ? "monospace" : 
            field.fontFamily === "cairo" ? "Cairo, sans-serif" : 
            field.fontFamily === "amiri" ? "Amiri, serif" : "sans-serif";

          return (
            <div
              key={key}
              className="absolute overflow-visible leading-none font-bold"
              style={{
                left: `${field.x}%`,
                top: `${field.y}%`,
                width: "auto",
                fontSize: `${field.fontSize}px`,
                fontWeight: field.fontWeight,
                fontFamily: fontFamilyValue,
                transform: key === "crossLines" ? "rotate(-18deg)" : "none",
                transformOrigin: "center",
                whiteSpace: "nowrap",
                ...alignStyle,
              }}
            >
              {key === "crossLines" ? (
                <div className="flex flex-col items-center justify-center relative select-none" style={{ width: '130px' }}>
                  {/* Two bold black printed crossing lines */}
                  <div className="w-full h-[1.5px] bg-black" />
                  {values.crossLinesText ? (
                    <span className="text-[10px] font-black uppercase tracking-wider text-black my-0.5 font-[Cairo] leading-normal">
                      {values.crossLinesText}
                    </span>
                  ) : (
                    <div className="h-2" />
                  )}
                  <div className="w-full h-[1.5px] bg-black" />
                </div>
              ) : isDateBoxes ? (
                <div className="flex items-center">
                  {dateDigits.map((digit, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-center font-bold font-mono"
                      style={{
                        width: `${field.fontSize * 1.0}px`,
                        height: `${field.fontSize * 1.3}px`,
                        fontSize: `${field.fontSize}px`,
                        border: field.drawBoxBorders !== false ? "1px solid black" : "none",
                        marginRight: idx < 7 ? `${field.dateSpacing !== undefined ? field.dateSpacing : 12}px` : "0px",
                        lineHeight: 1,
                      }}
                    >
                      {digit}
                    </div>
                  ))}
                </div>
              ) : (
                textToShow
              )}
            </div>
          );
        })}
      </div>

      {/* Screen Interface - Wrapped in non-printable classes */}
      <div className="max-w-7xl mx-auto space-y-5 print:hidden" style={{ direction: "rtl" }}>
        
        {/* Top Executive Header Branding */}
        <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-charcoal-800 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-burgundy-700 to-burgundy-900 border border-gold-400/30 text-gold-400 p-2 rounded-xl shadow-md rotate-2 shrink-0">
                <Printer size={22} />
              </div>
              <div>
                <h1 className="text-lg md:text-xl font-black text-white tracking-tight flex items-center gap-2">
                  <span>برنامج بيرلا لطباعة الشيكات</span>
                  <span className="text-[10px] bg-gold-500 text-charcoal-950 px-1.5 py-0.5 rounded-sm font-black tracking-wide">النسخة الاحترافية PRO</span>
                </h1>
                <p className="font-mono text-[10px] text-gold-500 font-bold tracking-widest uppercase mb-1">Print Cheque Premium Workspace</p>
                <div className="text-[10px] font-bold text-charcoal-350 flex items-center gap-1.5 bg-[#0F0A0B] border border-charcoal-800 rounded px-2 py-0.5 w-fit">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span>المشغل النشط:</span>
                  <span className="text-gold-400 font-extrabold">{loggedInUser}</span>
                </div>
              </div>
            </div>
            <p className="text-[11px] text-charcoal-350 max-w-2xl leading-relaxed">
              منصة سحابية متكاملة لرقمنة وطباعة الشيكات المصرفية. لتنظيم المدفوعات بدقة مليمترية بالسحب والإفلات.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowUsersManager(true)}
              className="px-3 py-1.5 border border-[#5C0617]/55 hover:border-[#800020] hover:bg-[#5C0617]/20 text-slate-100 hover:text-white text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 bg-[#5C0617]/10"
              title="إدارة وإنشاء حسابات الدخول للسيستم"
            >
              <Users size={14} className="text-slate-300" />
              <span>إدارة الحسابات 🛡️</span>
            </button>

            <button
              onClick={() => {
                if (confirm("هل تريد تسجيل الخروج بأمان؟")) {
                  sessionStorage.removeItem("app_logged_in_user");
                  setLoggedInUser(null);
                }
              }}
              className="px-3 py-1.5 border border-red-950/40 hover:border-red-600 hover:bg-red-950/20 text-red-400 hover:text-red-350 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 bg-red-950/5"
              title="تسجيل الخروج من البرنامج"
            >
              <LogOut size={14} />
              <span>تسجيل خروج</span>
            </button>

            <button
              onClick={() => setShowGuide(!showGuide)}
              className="px-3 py-1.5 border border-charcoal-700 hover:border-gold-500/50 hover:bg-charcoal-900 text-charcoal-205 hover:text-gold-400 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 bg-charcoal-900/60"
            >
              <HelpCircle size={14} className="text-gold-500" />
              <span>دليل الموازنة والحلول السريعة</span>
            </button>
            <div className={`rounded-lg px-3 py-1.5 flex items-center gap-1.5 shadow-sm shrink-0 text-xs border ${
              isDbConnected 
                ? "bg-burgundy-950/40 text-gold-400 border-gold-500/20" 
                : "bg-charcoal-900 text-charcoal-400 border-charcoal-800"
            }`}>
              {isDbConnected ? (
                <Cloud size={14} className="text-gold-400 animate-pulse" />
              ) : (
                <CloudOff size={14} className="text-charcoal-500" />
              )}
              <div className="flex flex-col leading-tight">
                <span className="font-bold text-[11px]">
                  {isDbConnected ? "المزامنة السحابية نشطة ⚡" : "مظهر التشغيل المحلي"}
                </span>
                <span className={`${isDbConnected ? "text-gold-500/60" : "text-charcoal-500"} text-[9px]`}>
                  {dbSyncing ? "جاري الحفظ سحابياً..." : "جميع البيانات مؤمنة ومحفوظة"}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* User Interactive Guide Panel */}
        {showGuide && (
          <div className="bg-charcoal-900 border border-gold-500/20 rounded-xl p-4 md:p-5 space-y-3 animate-in slide-in-from-top duration-200">
            <h3 className="font-black text-xs text-gold-400 flex items-center gap-1.5">
              <Sparkles size={14} className="text-gold-500" />
              <span>دليل موازنة الطابعات والطباعة على الشيكات المصرفية الورقية</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-charcoal-200 leading-relaxed">
              <div className="bg-charcoal-950 p-3 rounded-lg border border-charcoal-800 space-y-1">
                <span className="font-bold block text-gold-300">1. ضبط موازنة الطباعة:</span>
                <p className="text-[11px] text-charcoal-350">اطبع كمسودة أولى على <b>ورقة بيضاء عادية</b> بمنتصف مقاس شيكك، وتأكد من مطابقة الكلمات للسطور عبر اتجاه الضوء.</p>
              </div>
              <div className="bg-charcoal-950 p-3 rounded-lg border border-charcoal-800 space-y-1">
                <span className="font-bold block text-gold-300">2. إظهار/إخفاء خلفية الشيك:</span>
                <p className="text-[11px] text-charcoal-350">قبل النقر على طباعة، مكن خيار <b>"طباعة البيانات فقط"</b> لتختفي الصورة المعاينة وتترك الورق الحقيقي يملأ حبر النصوص فقط.</p>
              </div>
              <div className="bg-charcoal-950 p-3 rounded-lg border border-charcoal-800 space-y-1">
                <span className="font-bold block text-gold-300">3. إعدادات متصفح الطباعة:</span>
                <p className="text-[11px] text-charcoal-350">اختر <b>"إزالة الهوامش (Margins: None)"</b> بمقاس ورقة مطابق لقالب الشيك لتجنب أي إزاحة مليمترية غير مضبوطة.</p>
              </div>
            </div>
          </div>
        )}

        {/* Custom Scanned Template Manager Module */}
        <section id="template-manager-section">
          <TemplateManager
            templates={templates}
            activeTemplateId={activeTemplateId}
            onSelectTemplate={setActiveTemplateId}
            onAddNewTemplate={handleAddNewTemplate}
            onDeleteTemplate={handleDeleteTemplate}
          />
        </section>

        {/* Current Active Bank Badge Info */}
        <div className="bg-charcoal-900 border border-charcoal-800 rounded-xl p-3 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-charcoal-800 border border-charcoal-700 rounded-lg text-gold-400">
              <CreditCard size={18} />
            </div>
            <div>
              <span className="text-[9px] text-charcoal-400 font-bold block uppercase tracking-wider">نموذج الشيك النشط</span>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xs md:text-sm text-white">{activeTemplate.name}</span>
                <span className="text-[10px] bg-burgundy-950/40 text-gold-400 border border-gold-500/20 px-2 py-0.5 rounded-full font-bold">{activeTemplate.bankName}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 justify-end w-full md:w-auto text-xs">
            <div className="text-left font-mono text-[11px] text-charcoal-400 hidden sm:block">
              <span>الأبعاد الحقيقية: {activeTemplate.widthMm} ملم × {activeTemplate.heightMm} ملم</span>
            </div>
            <button
              onClick={handleResetCoordinates}
              className="px-3 py-1 bg-charcoal-800 hover:bg-charcoal-700 rounded-lg border border-charcoal-700 text-[11px] font-bold text-charcoal-200 transition-colors cursor-pointer flex items-center gap-1"
            >
              <RotateCcw size={12} className="text-gold-500" />
              <span>إعادة الوضع القياسي</span>
            </button>
          </div>
        </div>

        {/* Workspace Dual Bento Grid Sections */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          
          {/* Interactive Visual Canvas Area */}
          <section className="lg:col-span-8 flex flex-col gap-4">
            <ChequeCanvas
              template={activeTemplate}
              values={values}
              amountWords={amountWords}
              selectedField={selectedField}
              setSelectedField={setSelectedField}
              updateFieldLayout={updateFieldLayout}
              showBackground={showBackground}
              setShowBackground={setShowBackground}
              gridEnabled={gridEnabled}
              setGridEnabled={setGridEnabled}
            />

            {/* Print Simulation Options Tool Area */}
            <div className="bg-charcoal-900 border border-charcoal-800 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-0.5 text-right w-full sm:w-auto">
                <h4 className="font-bold text-white text-xs md:text-sm">كيف تود تخريج الشيك عند النقر على طباعة؟</h4>
                <p className="text-charcoal-400 text-[10px]">تحكم بمدى ظهور الخلفية المعاينة على الأوراق عند إصدار مستند الطباعة</p>
              </div>
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 text-xs w-full sm:w-auto">
                <label className="flex items-center gap-2 cursor-pointer select-none font-semibold text-charcoal-200">
                  <input
                    type="radio"
                    name="printMode"
                    checked={printOnlyData}
                    onChange={() => setPrintOnlyData(true)}
                    className="accent-burgundy-600 focus:ring-burgundy-500 w-4 h-4 cursor-pointer"
                  />
                  <span>طباعة البيانات فقط (على الشيك المصرفي الحقيقي)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none font-semibold text-charcoal-200">
                  <input
                    type="radio"
                    name="printMode"
                    checked={!printOnlyData}
                    onChange={() => setPrintOnlyData(false)}
                    className="accent-burgundy-600 focus:ring-burgundy-500 w-4 h-4 cursor-pointer"
                  />
                  <span>طباعة الشيك مع الخلفية (للتجربة على ورقة بيضاء)</span>
                </label>
              </div>
            </div>

            {/* Printer Fine Margin Calibration Console */}
            <div className="bg-charcoal-900 border border-charcoal-800 rounded-xl p-4 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-charcoal-805 pb-3">
                <div className="space-y-0.5 text-right">
                  <h4 className="font-bold text-white text-xs md:text-sm flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-gold-400 animate-pulse shrink-0"></span>
                    <span>معايرة هوامش الطابعة المادية (مليمترية)</span>
                  </h4>
                  <p className="text-charcoal-350 text-[10px]">اضبط هذه القيم إذا كان طابعك المادي يقوم بتغذية الشيك بإزاحة أو انحراف طفيف</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPrintMarginLeft(10);
                    setPrintMarginTop(15);
                    localStorage.setItem("cheque_print_margin_left", "10");
                    localStorage.setItem("cheque_print_margin_top", "15");
                  }}
                  className="px-2.5 py-1 text-[10px] bg-charcoal-800 hover:bg-charcoal-750 text-charcoal-250 border border-charcoal-700 hover:border-charcoal-600 transition-colors font-bold rounded-md cursor-pointer"
                >
                  إعادة المعايرة الافتراضية (10 × 15 ملم)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {/* Horizontal Margin left */}
                <div className="space-y-1.5 p-2.5 rounded-lg bg-charcoal-950/20 border border-charcoal-800/10">
                  <div className="flex justify-between items-center text-[11px] font-bold">
                    <span className="text-charcoal-200">الإزاحة الأفقية للهامش الأيسر (Margin Left):</span>
                    <span className="font-mono text-gold-400 font-extrabold bg-burgundy-950/40 border border-gold-500/15 px-1.5 py-0.5 rounded">
                      {printMarginLeft} ملم
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-charcoal-400">0 ملم</span>
                    <input
                      type="range"
                      min="0"
                      max="60"
                      step="1"
                      value={printMarginLeft}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        setPrintMarginLeft(val);
                        localStorage.setItem("cheque_print_margin_left", val.toString());
                      }}
                      className="flex-1 accent-gold-500 h-1 bg-charcoal-800 rounded appearance-none cursor-pointer"
                    />
                    <span className="text-[10px] text-charcoal-400">60 ملم</span>
                  </div>
                </div>

                {/* Vertical Margin top */}
                <div className="space-y-1.5 p-2.5 rounded-lg bg-charcoal-950/20 border border-charcoal-800/10">
                  <div className="flex justify-between items-center text-[11px] font-bold">
                    <span className="text-charcoal-200">الإزاحة الرأسية للهامش العلوي (Margin Top):</span>
                    <span className="font-mono text-gold-400 font-extrabold bg-burgundy-950/40 border border-gold-500/15 px-1.5 py-0.5 rounded">
                      {printMarginTop} ملم
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-charcoal-400">0 ملم</span>
                    <input
                      type="range"
                      min="0"
                      max="60"
                      step="1"
                      value={printMarginTop}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        setPrintMarginTop(val);
                        localStorage.setItem("cheque_print_margin_top", val.toString());
                      }}
                      className="flex-1 accent-gold-500 h-1 bg-charcoal-800 rounded appearance-none cursor-pointer"
                    />
                    <span className="text-[10px] text-charcoal-400">60 ملم</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Form Actions Editor Sidebar */}
          <section className="lg:col-span-4 w-full">
            <ChequeForm
              template={activeTemplate}
              values={values}
              setValues={setValues}
              amountWords={amountWords}
              selectedField={selectedField}
              updateFieldLayout={updateFieldLayout}
              onPrint={handlePrint}
              onSaveRecord={handleSaveRecord}
            />
          </section>
        </main>

        {/* Payments Printed History Logs */}
        <section id="printed-history-section">
          <PrintedHistory
            records={historyRecords}
            onLoadRecord={handleLoadRecord}
            onDeleteRecord={handleDeleteRecord}
            onClearAll={handleClearHistory}
          />
        </section>

        {/* System Users Manager Modal */}
        {showUsersManager && loggedInUser && (
          <SystemUsersManager
            currentUser={loggedInUser}
            isDbConnected={isDbConnected}
            onClose={() => setShowUsersManager(false)}
          />
        )}

      </div>
    </div>
  );
}
