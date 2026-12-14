import React, { useState, useRef } from 'react';
import {
  Save,
  Download,
  Upload,
  RotateCcw,
  Building2,
  Sparkles,
  DollarSign,
  FileText,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Eye,
  ChevronDown,
  ChevronUp,
  Globe,
  Code2,
} from 'lucide-react';
import {
  useAppState,
  DEFAULT_APP_STATE,
  AppStateSchema,
  APP_STATE_STORAGE_KEY,
} from '../store/useAppState';
import { Lang } from '../data/feedCatalogData';

interface AdminAppStatePanelProps {
  lang: Lang;
  onToggleLang: () => void;
}

type TabIndex = 0 | 1 | 2 | 3;

export const ORDER_STATUS_OPTIONS = [
  {
    value: 1,
    ar: 'تم الاستلام',
    en: 'Received',
    badgeClass: 'bg-slate-200 text-slate-800 border-slate-400',
    barColor: 'bg-slate-600',
  },
  {
    value: 2,
    ar: 'قيد المراجعة',
    en: 'Under Review',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-400',
    barColor: 'bg-amber-500',
  },
  {
    value: 3,
    ar: 'تمت الموافقة',
    en: 'Approved',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-400',
    barColor: 'bg-emerald-600',
  },
  {
    value: 4,
    ar: 'قيد التجهيز',
    en: 'Processing',
    badgeClass: 'bg-blue-100 text-blue-900 border-blue-400',
    barColor: 'bg-blue-600',
  },
  {
    value: 5,
    ar: 'تم الشحن',
    en: 'Shipped',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-400',
    barColor: 'bg-purple-600',
  },
] as const;

export const AdminAppStatePanel: React.FC<AdminAppStatePanelProps> = ({
  lang,
  onToggleLang,
}) => {
  const { appState, isSaving, updateField, resetAll, importState } = useAppState();
  const [activeTab, setActiveTab] = useState<TabIndex>(0);
  const [fieldFlash, setFieldFlash] = useState<
    Record<string, 'success' | 'error' | undefined>
  >({});
  const [panelToast, setPanelToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Double confirmation modal state for Reset All (must type "RESET")
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetConfirmInput, setResetConfirmInput] = useState('');

  // Mobile Live Preview Accordion
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const flashTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerToast = (type: 'success' | 'error', message: string) => {
    setPanelToast({ type, message });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setPanelToast(null);
    }, 2600);
  };

  const triggerFieldFlash = (key: keyof AppStateSchema, status: 'success' | 'error') => {
    setFieldFlash((prev) => ({ ...prev, [key]: status }));
    if (flashTimersRef.current[key]) {
      clearTimeout(flashTimersRef.current[key]);
    }
    flashTimersRef.current[key] = setTimeout(() => {
      setFieldFlash((prev) => ({ ...prev, [key]: undefined }));
    }, 400);
  };

  const handleFieldChange = <K extends keyof AppStateSchema>(
    key: K,
    rawValue: unknown,
    fieldLabel: string
  ) => {
    const res = updateField(key, rawValue);
    if (res.ok) {
      triggerFieldFlash(key, 'success');
      triggerToast(
        'success',
        lang === 'ar' ? `تم حفظ ${fieldLabel}` : `Saved ${fieldLabel}`
      );
    } else {
      triggerFieldFlash(key, 'error');
      triggerToast(
        'error',
        lang === 'ar'
          ? `قيمة غير صحيحة لـ ${fieldLabel}`
          : `Invalid value for ${fieldLabel}`
      );
    }
  };

  const handleResetSingleField = <K extends keyof AppStateSchema>(
    key: K,
    fieldLabel: string
  ) => {
    const defaultVal = DEFAULT_APP_STATE[key];
    const res = updateField(key, defaultVal);
    if (res.ok) {
      triggerFieldFlash(key, 'success');
      triggerToast(
        'success',
        lang === 'ar'
          ? `تمت إعادة تعيين ${fieldLabel} للقيمة الافتراضية`
          : `Reset ${fieldLabel} to default`
      );
    }
  };

  const handleExportJson = () => {
    const jsonString = JSON.stringify(appState, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bin-kalilah-app-state.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerToast(
      'success',
      lang === 'ar'
        ? 'تم تصدير ملف bin-kalilah-app-state.json بنجاح'
        : 'Exported bin-kalilah-app-state.json successfully'
    );
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = String(event.target?.result || '');
        const parsed = JSON.parse(text);
        const result = importState(parsed);
        if (result.ok) {
          triggerToast(
            'success',
            lang === 'ar'
              ? 'تم استيراد مخطط appState وتحديث جميع الحقول بنجاح'
              : 'Imported appState JSON and updated all fields'
          );
        } else {
          triggerToast(
            'error',
            lang === 'ar'
              ? result.errorAr || 'ملف JSON لا يطابق مخطط appState'
              : result.errorEn || 'JSON file does not match appState schema'
          );
        }
      } catch {
        triggerToast(
          'error',
          lang === 'ar'
            ? 'خطأ في قراءة الملف: صيغة JSON غير صالحة'
            : 'File read error: Invalid JSON syntax'
        );
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmResetAll = () => {
    if (resetConfirmInput.trim() !== 'RESET') {
      triggerToast(
        'error',
        lang === 'ar'
          ? 'يرجى كتابة كلمة RESET بالأحرف الكبيرة للتأكيد'
          : 'Please type RESET in capital letters to confirm'
      );
      return;
    }
    resetAll();
    setIsResetModalOpen(false);
    setResetConfirmInput('');
    triggerToast(
      'success',
      lang === 'ar'
        ? 'تمت إعادة جميع الحقول إلى القيم الافتراضية'
        : 'All fields reset to default values'
    );
  };

  const countWords = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  };

  const getBorderFlashClass = (key: keyof AppStateSchema) => {
    const status = fieldFlash[key];
    if (status === 'success') {
      return 'border-emerald-500 ring-4 ring-emerald-500/25 bg-emerald-50/40';
    }
    if (status === 'error') {
      return 'border-red-600 ring-4 ring-red-600/25 bg-red-50/40';
    }
    return 'border-[#1E3A8A]/25 focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/20 bg-white/90';
  };

  const tabs = [
    {
      index: 0 as TabIndex,
      titleAr: '1. هوية الشركة',
      titleEn: '1. Company Identity',
      icon: Building2,
    },
    {
      index: 1 as TabIndex,
      titleAr: '2. عنوان الكتالوج',
      titleEn: '2. Hero Section',
      icon: Sparkles,
    },
    {
      index: 2 as TabIndex,
      titleAr: '3. الأسعار وحالة الطلب',
      titleEn: '3. Pricing & Status',
      icon: DollarSign,
    },
    {
      index: 3 as TabIndex,
      titleAr: '4. نبذة عنا',
      titleEn: '4. About Us',
      icon: FileText,
    },
  ];

  const currentStatusMeta =
    ORDER_STATUS_OPTIONS.find((o) => o.value === appState.orderStatus) ||
    ORDER_STATUS_OPTIONS[0];

  return (
    <section
      id="admin-app-state"
      className="scroll-mt-24 py-14 px-4 md:px-10 max-w-7xl mx-auto no-print"
    >
      {/* Outer 3D Glassmorphism Shell */}
      <div className="rounded-[20px] bg-[#F8FAFC]/85 backdrop-blur-xl border-2 border-[#1E3A8A]/20 shadow-2xl overflow-hidden text-[#0F172A]">
        {/* 4. Top Bar — Fixed Above Tabs */}
        <div className="bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0F172A] text-white px-5 py-4 border-b border-[#D4AF37]/40 flex flex-wrap items-center justify-between gap-4">
          {/* 1. Company Emblem & Name (Reads directly from appState.companyNameAr) */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37] text-[#0F172A] font-black text-sm flex items-center justify-center shadow-md shrink-0">
              BK
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-widest px-2 py-0.5 rounded bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40">
                  Single Source of Truth • appState
                </span>
                <span className="text-[11px] font-mono text-white/70 hidden sm:inline">
                  ({APP_STATE_STORAGE_KEY})
                </span>
              </div>
              <h2 className="text-base md:text-lg font-black tracking-tight text-white mt-0.5 line-clamp-1">
                {appState.companyNameAr || appState.companyName}
              </h2>
            </div>
          </div>

          {/* Controls: Save Status + Export JSON + Import JSON + Reset All + AR/EN Toggle */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* 2. Save Indicator (💾 تم الحفظ / جاري الحفظ... for 300ms) */}
            <div
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black border transition-all ${
                isSaving
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
              }`}
            >
              <Save className={`w-4 h-4 ${isSaving ? 'animate-spin' : ''}`} />
              <span>
                {isSaving
                  ? lang === 'ar'
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : lang === 'ar'
                  ? '💾 تم الحفظ'
                  : '💾 Saved'}
              </span>
            </div>

            {/* 3. Export JSON Button */}
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0F172A] hover:bg-[#D4AF37] font-black text-xs transition-all cursor-pointer shadow-[0_4px_0_rgba(0,0,0,0.25)] active:translate-y-[2px]"
            >
              <Download className="w-3.5 h-3.5 text-[#1E3A8A]" />
              <span>Export JSON</span>
            </button>

            {/* 4. Import JSON Button */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportJsonFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E3A8A] border border-white/25 text-white hover:bg-[#1E3A8A]/80 font-black text-xs transition-all cursor-pointer shadow-[0_4px_0_rgba(0,0,0,0.25)] active:translate-y-[2px]"
            >
              <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Import JSON</span>
            </button>

            {/* 5. Reset All Button (Red + Double Confirmation) */}
            <button
              type="button"
              onClick={() => {
                setResetConfirmInput('');
                setIsResetModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs transition-all cursor-pointer shadow-[0_4px_0_rgba(0,0,0,0.3)] active:translate-y-[2px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>

            {/* AR/EN Direction Switcher */}
            <button
              type="button"
              onClick={onToggleLang}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#D4AF37] text-[#0F172A] font-black text-xs transition-all cursor-pointer shadow-[0_4px_0_rgba(0,0,0,0.25)] active:translate-y-[2px]"
              title={lang === 'ar' ? 'Switch to English (LTR)' : 'التبديل إلى العربية (RTL)'}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'AR ⇄ EN' : 'EN ⇄ AR'}</span>
            </button>
          </div>
        </div>

        {/* 3. Horizontal 4-Tab Bar (Desktop) & <select> (Mobile) */}
        <div className="bg-[#0F172A]/5 px-5 py-3 border-b border-[#1E3A8A]/15">
          {/* Mobile <select> for Tabs */}
          <div className="md:hidden">
            <label className="block text-xs font-black text-[#1E3A8A] mb-1">
              {lang === 'ar' ? 'اختر تبويب لوحة التحكم (4 تبويبات):' : 'Select Control Tab (4 Tabs):'}
            </label>
            <select
              value={activeTab}
              onChange={(e) => setActiveTab(Number(e.target.value) as TabIndex)}
              className="w-full px-4 py-2.5 rounded-xl bg-white border-2 border-[#1E3A8A]/30 font-black text-sm text-[#0F172A]"
            >
              {tabs.map((tab) => (
                <option key={tab.index} value={tab.index}>
                  {lang === 'ar' ? tab.titleAr : tab.titleEn}
                </option>
              ))}
            </select>
          </div>

          {/* Desktop 4 Horizontal Tabs */}
          <div className="hidden md:grid grid-cols-4 gap-3">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.index;
              return (
                <button
                  key={tab.index}
                  type="button"
                  onClick={() => setActiveTab(tab.index)}
                  className={`flex items-center justify-center gap-2.5 px-4 py-3 rounded-2xl font-black text-xs lg:text-sm transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#D4AF37]/30 text-[#0F172A] border-2 border-[#D4AF37] shadow-inner'
                      : 'bg-white/80 text-[#0F172A]/70 border border-[#1E3A8A]/15 hover:bg-white hover:text-[#1E3A8A] shadow-[0_3px_0_rgba(0,0,0,0.08)]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#1E3A8A]' : 'text-[#D4AF37]'
                    }`}
                  />
                  <span className="truncate">
                    {lang === 'ar' ? tab.titleAr : tab.titleEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Body: Left Form Area + Right Live Preview Sidebar (on >= 1024px) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 md:p-8 items-start">
          {/* Active Tab Form Column (7 cols on lg) */}
          <div className="lg:col-span-7 space-y-6">
            {/* TAB 1: Company Identity (هوية الشركة) */}
            {activeTab === 0 && (
              <div className="bg-white/80 backdrop-blur-md rounded-2xl p-6 border border-[#1E3A8A]/15 shadow-sm space-y-6">
                <div className="border-b border-[#1E3A8A]/10 pb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-black text-[#1E3A8A]">
                      {lang === 'ar'
                        ? 'التبويب 1 — هوية الشركة (Company Identity)'
                        : 'Tab 1 — Company Identity'}
                    </h3>
                    <p className="text-xs font-bold text-[#0F172A]/65">
                      {lang === 'ar'
                        ? 'يقرأ ويكتب مباشرة في الحقلين companyName و companyNameAr'
                        : 'Reads and writes directly to companyName and companyNameAr'}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#1E3A8A] bg-[#1E3A8A]/10 px-2.5 py-1 rounded-lg">
                    2 Fields
                  </span>
                </div>

                {/* Row 1: companyName (EN - LTR) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs md:text-sm font-black text-[#0F172A]">
                      Company Display Name (EN){' '}
                      <span className="font-mono text-xs text-[#1E3A8A]">
                        [companyName]
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        handleResetSingleField('companyName', 'companyName')
                      }
                      className="text-xs font-black px-3 py-1 rounded-lg bg-slate-100 hover:bg-[#D4AF37]/25 text-[#0F172A] border border-slate-300 transition-all cursor-pointer shadow-[0_2px_0_rgba(0,0,0,0.12)] active:translate-y-[1px]"
                    >
                      {lang === 'ar' ? 'إعادة تعيين هذا الحقل' : 'Reset this field'}
                    </button>
                  </div>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={120}
                    value={appState.companyName}
                    onChange={(e) =>
                      handleFieldChange('companyName', e.target.value, 'companyName')
                    }
                    className={`w-full px-4 py-3 rounded-xl border-2 font-bold text-sm text-[#0F172A] outline-none transition-all ${getBorderFlashClass(
                      'companyName'
                    )}`}
                  />
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#0F172A]/60">
                    <span>Direction: LTR (string)</span>
                    <span className="font-mono">
                      {appState.companyName.length} / 120
                    </span>
                  </div>
                </div>

                {/* Row 2: companyNameAr (AR - RTL) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs md:text-sm font-black text-[#0F172A]">
                      اسم الشركة الرسمي (عربي){' '}
                      <span className="font-mono text-xs text-[#1E3A8A]">
                        [companyNameAr]
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        handleResetSingleField('companyNameAr', 'companyNameAr')
                      }
                      className="text-xs font-black px-3 py-1 rounded-lg bg-slate-100 hover:bg-[#D4AF37]/25 text-[#0F172A] border border-slate-300 transition-all cursor-pointer shadow-[0_2px_0_rgba(0,0,0,0.12)] active:translate-y-[1px]"
                    >
                      {lang === 'ar' ? 'إعادة تعيين هذا الحقل' : 'Reset this field'}
                    </button>
                  </div>
                  <input
                    type="text"
                    dir="rtl"
                    maxLength={120}
                    value={appState.companyNameAr}
                    onChange={(e) =>
                      handleFieldChange(
                        'companyNameAr',
                        e.target.value,
                        'companyNameAr'
                      )
                    }
                    className={`w-full px-4 py-3 rounded-xl border-2 font-bold text-sm text-[#0F172A] outline-none transition-all ${getBorderFlashClass(
                      'companyNameAr'
                    )}`}
                  />
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#0F172A]/60">
                    <span>اتجاه النص: RTL (string)</span>
                    <span className="font-mono">
                      {appState.companyNameAr.length} / 120
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Hero Section (عنوان الكتالوج) */}
            {activeTab === 1 && (
              <div className="bg-white/80 backdrop-blur-md rounded-2xl p-6 border border-[#1E3A8A]/15 shadow-sm space-y-6">
                <div className="border-b border-[#1E3A8A]/10 pb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-black text-[#1E3A8A]">
                      {lang === 'ar'
                        ? 'التبويب 2 — عنوان الكتالوج (Hero Section)'
                        : 'Tab 2 — Hero Section'}
                    </h3>
                    <p className="text-xs font-bold text-[#0F172A]/65">
                      {lang === 'ar'
                        ? 'يقرأ ويكتب مباشرة في الحقلين heroTitle و heroTitleAr مع معاينة حية فورية'
                        : 'Reads and writes directly to heroTitle and heroTitleAr with instant live preview'}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#1E3A8A] bg-[#1E3A8A]/10 px-2.5 py-1 rounded-lg">
                    2 Fields
                  </span>
                </div>

                {/* Row 1: heroTitle (EN - LTR) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs md:text-sm font-black text-[#0F172A]">
                      Catalog Hero Headline (EN){' '}
                      <span className="font-mono text-xs text-[#1E3A8A]">
                        [heroTitle]
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleResetSingleField('heroTitle', 'heroTitle')}
                      className="text-xs font-black px-3 py-1 rounded-lg bg-slate-100 hover:bg-[#D4AF37]/25 text-[#0F172A] border border-slate-300 transition-all cursor-pointer shadow-[0_2px_0_rgba(0,0,0,0.12)] active:translate-y-[1px]"
                    >
                      {lang === 'ar' ? 'إعادة تعيين هذا الحقل' : 'Reset this field'}
                    </button>
                  </div>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={160}
                    value={appState.heroTitle}
                    onChange={(e) =>
                      handleFieldChange('heroTitle', e.target.value, 'heroTitle')
                    }
                    className={`w-full px-4 py-3 rounded-xl border-2 font-bold text-sm text-[#0F172A] outline-none transition-all ${getBorderFlashClass(
                      'heroTitle'
                    )}`}
                  />
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#0F172A]/60">
                    <span>Direction: LTR (string)</span>
                    <span className="font-mono">{appState.heroTitle.length} / 160</span>
                  </div>
                </div>

                {/* Row 2: heroTitleAr (AR - RTL) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs md:text-sm font-black text-[#0F172A]">
                      عنوان الكتالوج الرئيسي (عربي){' '}
                      <span className="font-mono text-xs text-[#1E3A8A]">
                        [heroTitleAr]
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        handleResetSingleField('heroTitleAr', 'heroTitleAr')
                      }
                      className="text-xs font-black px-3 py-1 rounded-lg bg-slate-100 hover:bg-[#D4AF37]/25 text-[#0F172A] border border-slate-300 transition-all cursor-pointer shadow-[0_2px_0_rgba(0,0,0,0.12)] active:translate-y-[1px]"
                    >
                      {lang === 'ar' ? 'إعادة تعيين هذا الحقل' : 'Reset this field'}
                    </button>
                  </div>
                  <input
                    type="text"
                    dir="rtl"
                    maxLength={160}
                    value={appState.heroTitleAr}
                    onChange={(e) =>
                      handleFieldChange('heroTitleAr', e.target.value, 'heroTitleAr')
                    }
                    className={`w-full px-4 py-3 rounded-xl border-2 font-bold text-sm text-[#0F172A] outline-none transition-all ${getBorderFlashClass(
                      'heroTitleAr'
                    )}`}
                  />
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#0F172A]/60">
                    <span>اتجاه النص: RTL (string)</span>
                    <span className="font-mono">
                      {appState.heroTitleAr.length} / 160
                    </span>
                  </div>
                </div>

                {/* Inline Live Preview Box inside Tab 2 as required */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0F172A] to-[#1E3A8A] text-white border-2 border-[#D4AF37]/50 shadow-lg space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-[#D4AF37]">
                    <span>
                      {lang === 'ar'
                        ? 'معاينة حية لعنوان الكتالوج (Live Hero Preview)'
                        : 'Live Hero Headline Preview'}
                    </span>
                    <span>Instant Sync</span>
                  </div>
                  <p
                    dir="rtl"
                    className="text-base md:text-xl font-black text-white leading-snug"
                  >
                    {appState.heroTitleAr}
                  </p>
                  <p
                    dir="ltr"
                    className="text-xs md:text-sm font-bold text-white/85 leading-snug border-t border-white/15 pt-2"
                  >
                    {appState.heroTitle}
                  </p>
                </div>
              </div>
            )}

            {/* TAB 3: Pricing & Status (الأسعار وحالة الطلب) */}
            {activeTab === 2 && (
              <div className="bg-white/80 backdrop-blur-md rounded-2xl p-6 border border-[#1E3A8A]/15 shadow-sm space-y-6">
                <div className="border-b border-[#1E3A8A]/10 pb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-black text-[#1E3A8A]">
                      {lang === 'ar'
                        ? 'التبويب 3 — الأسعار وحالة الطلب (Pricing & Status)'
                        : 'Tab 3 — Pricing & Order Status'}
                    </h3>
                    <p className="text-xs font-bold text-[#0F172A]/65">
                      {lang === 'ar'
                        ? 'يقرأ ويكتب في flourPrice و sugarPrice (يمنع السالب) و orderStatus (1..5)'
                        : 'Controls flourPrice, sugarPrice (non-negative decimals), and orderStatus (1..5)'}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#1E3A8A] bg-[#1E3A8A]/10 px-2.5 py-1 rounded-lg">
                    3 Fields
                  </span>
                </div>

                {/* Row 1: flourPrice (Oman Flour Mills Poultry Feed Base Price) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs md:text-sm font-black text-[#0F172A]">
                      {lang === 'ar'
                        ? 'سعر أساس علف الدواجن — المطاحن العمانية (ر.ع / 50 كجم)'
                        : 'Base Poultry Feed Price — Oman Flour Mills (OMR / 50kg)'}
                    </label>
                    <button
                      type="button"
                      onClick={() => handleFieldChange('flourPrice', 0, 'flourPrice')}
                      className="text-xs font-black px-3 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 text-amber-900 border border-amber-500/40 transition-all cursor-pointer shadow-[0_2px_0_rgba(0,0,0,0.1)] active:translate-y-[1px]"
                    >
                      {lang === 'ar' ? 'تصفير (0)' : 'Zero (0)'}
                    </button>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    dir="ltr"
                    value={appState.flourPrice}
                    onChange={(e) =>
                      handleFieldChange('flourPrice', e.target.value, 'flourPrice')
                    }
                    className={`w-full px-4 py-3 rounded-xl border-2 font-mono font-black text-base text-[#0F172A] outline-none transition-all ${getBorderFlashClass(
                      'flourPrice'
                    )}`}
                  />
                </div>

                {/* Row 2: sugarPrice (Oman Flour Mills Livestock Feed Base Price) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs md:text-sm font-black text-[#0F172A]">
                      {lang === 'ar'
                        ? 'سعر أساس علف المواشي والإبل — المطاحن العمانية (ر.ع / 50 كجم)'
                        : 'Base Livestock & Camel Feed Price — Oman Flour Mills (OMR / 50kg)'}
                    </label>
                    <button
                      type="button"
                      onClick={() => handleFieldChange('sugarPrice', 0, 'sugarPrice')}
                      className="text-xs font-black px-3 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 text-amber-900 border border-amber-500/40 transition-all cursor-pointer shadow-[0_2px_0_rgba(0,0,0,0.1)] active:translate-y-[1px]"
                    >
                      {lang === 'ar' ? 'تصفير (0)' : 'Zero (0)'}
                    </button>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    dir="ltr"
                    value={appState.sugarPrice}
                    onChange={(e) =>
                      handleFieldChange('sugarPrice', e.target.value, 'sugarPrice')
                    }
                    className={`w-full px-4 py-3 rounded-xl border-2 font-mono font-black text-base text-[#0F172A] outline-none transition-all ${getBorderFlashClass(
                      'sugarPrice'
                    )}`}
                  />
                </div>

                {/* Row 3: orderStatus (<select> 1..5 + Horizontal Progress Bar) */}
                <div className="space-y-3 pt-2 border-t border-[#1E3A8A]/10">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs md:text-sm font-black text-[#0F172A]">
                      {lang === 'ar'
                        ? 'مرحلة حالة الطلب الحالية'
                        : 'Current Order Status Stage'}{' '}
                      <span className="font-mono text-xs text-[#1E3A8A]">
                        [orderStatus]
                      </span>
                    </label>
                    <span className="text-xs font-black text-[#1E3A8A]">
                      {lang === 'ar'
                        ? `المرحلة ${appState.orderStatus} من 5`
                        : `Stage ${appState.orderStatus} of 5`}
                    </span>
                  </div>

                  <select
                    value={appState.orderStatus}
                    onChange={(e) =>
                      handleFieldChange(
                        'orderStatus',
                        Number(e.target.value),
                        'orderStatus'
                      )
                    }
                    className={`w-full px-4 py-3 rounded-xl border-2 font-black text-sm text-[#0F172A] outline-none transition-all cursor-pointer ${getBorderFlashClass(
                      'orderStatus'
                    )}`}
                  >
                    {ORDER_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.value} — {opt.ar} ({opt.en})
                      </option>
                    ))}
                  </select>

                  {/* Horizontal Progress Bar reflecting stage 1..5 */}
                  <div className="space-y-2 pt-1">
                    <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${currentStatusMeta.barColor}`}
                        style={{ width: `${(appState.orderStatus / 5) * 100}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-5 gap-1 text-center">
                      {ORDER_STATUS_OPTIONS.map((step) => {
                        const active = appState.orderStatus >= step.value;
                        return (
                          <button
                            key={step.value}
                            type="button"
                            onClick={() =>
                              handleFieldChange(
                                'orderStatus',
                                step.value,
                                'orderStatus'
                              )
                            }
                            className={`py-1.5 px-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                              active
                                ? 'bg-[#1E3A8A] text-white shadow-xs'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            {step.value}. {lang === 'ar' ? step.ar : step.en}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: About Us (نبذة عنا) */}
            {activeTab === 3 && (
              <div className="bg-white/80 backdrop-blur-md rounded-2xl p-6 border border-[#1E3A8A]/15 shadow-sm space-y-6">
                <div className="border-b border-[#1E3A8A]/10 pb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-black text-[#1E3A8A]">
                      {lang === 'ar'
                        ? 'التبويب 4 — نبذة عنا (About Us)'
                        : 'Tab 4 — About Us'}
                    </h3>
                    <p className="text-xs font-bold text-[#0F172A]/65">
                      {lang === 'ar'
                        ? 'يقرأ ويكتب في aboutEn و aboutAr مع عداد كلمات وأحرف ونسخ متبادل'
                        : 'Reads and writes to aboutEn and aboutAr with word/character counters'}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#1E3A8A] bg-[#1E3A8A]/10 px-2.5 py-1 rounded-lg">
                    2 Fields
                  </span>
                </div>

                {/* Row 1: aboutEn (LTR) */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs md:text-sm font-black text-[#0F172A]">
                      About Us Text (English){' '}
                      <span className="font-mono text-xs text-[#1E3A8A]">
                        [aboutEn]
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleFieldChange('aboutEn', appState.aboutAr, 'aboutEn')
                        }
                        className="flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-lg bg-[#1E3A8A]/10 hover:bg-[#1E3A8A]/20 text-[#1E3A8A] transition-all cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>
                          {lang === 'ar' ? 'نسخ من العربي' : 'Copy from Arabic'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetSingleField('aboutEn', 'aboutEn')}
                        className="text-xs font-black px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#D4AF37]/25 text-[#0F172A] border border-slate-300 transition-all cursor-pointer"
                      >
                        {lang === 'ar' ? 'إعادة تعيين' : 'Reset'}
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={8}
                    dir="ltr"
                    value={appState.aboutEn}
                    onChange={(e) =>
                      handleFieldChange('aboutEn', e.target.value, 'aboutEn')
                    }
                    className={`w-full p-4 rounded-xl border-2 font-semibold text-xs md:text-sm text-[#0F172A] outline-none transition-all leading-relaxed ${getBorderFlashClass(
                      'aboutEn'
                    )}`}
                  />
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#0F172A]/65 font-mono">
                    <span>Words: {countWords(appState.aboutEn)}</span>
                    <span>Characters: {appState.aboutEn.length}</span>
                  </div>
                </div>

                {/* Row 2: aboutAr (RTL) */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs md:text-sm font-black text-[#0F172A]">
                      نص من نحن (عربي){' '}
                      <span className="font-mono text-xs text-[#1E3A8A]">
                        [aboutAr]
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleFieldChange('aboutAr', appState.aboutEn, 'aboutAr')
                        }
                        className="flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-lg bg-[#1E3A8A]/10 hover:bg-[#1E3A8A]/20 text-[#1E3A8A] transition-all cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>
                          {lang === 'ar' ? 'نسخ من الإنجليزي' : 'Copy from English'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetSingleField('aboutAr', 'aboutAr')}
                        className="text-xs font-black px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#D4AF37]/25 text-[#0F172A] border border-slate-300 transition-all cursor-pointer"
                      >
                        {lang === 'ar' ? 'إعادة تعيين' : 'Reset'}
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={8}
                    dir="rtl"
                    value={appState.aboutAr}
                    onChange={(e) =>
                      handleFieldChange('aboutAr', e.target.value, 'aboutAr')
                    }
                    className={`w-full p-4 rounded-xl border-2 font-semibold text-xs md:text-sm text-[#0F172A] outline-none transition-all leading-relaxed ${getBorderFlashClass(
                      'aboutAr'
                    )}`}
                  />
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#0F172A]/65 font-mono">
                    <span>عدد الكلمات: {countWords(appState.aboutAr)}</span>
                    <span>عدد الأحرف: {appState.aboutAr.length}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 6. Side Live Preview Panel (Desktop >= 1024px + Mobile Accordion) */}
          <div className="lg:col-span-5">
            {/* Mobile Accordion Toggle */}
            <button
              type="button"
              onClick={() => setIsMobilePreviewOpen((prev) => !prev)}
              className="lg:hidden w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#1E3A8A] text-white font-black text-xs mb-3 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#D4AF37]" />
                <span>
                  {lang === 'ar'
                    ? 'معاينة حية لكائن الحالة (Live Preview)'
                    : 'Live State Preview'}
                </span>
              </span>
              {isMobilePreviewOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            <div
              className={`${
                isMobilePreviewOpen ? 'block' : 'hidden'
              } lg:block bg-white/90 backdrop-blur-md rounded-2xl p-6 border-2 border-[#D4AF37]/40 shadow-lg space-y-5`}
            >
              <div className="flex items-center justify-between border-b border-[#1E3A8A]/15 pb-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-5 h-5 text-[#1E3A8A]" />
                  <h3 className="text-base font-black text-[#0F172A]">
                    {lang === 'ar' ? 'معاينة حية (Live Preview)' : 'Live Preview'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRawJson((prev) => !prev)}
                  className="flex items-center gap-1 text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-[#0F172A] text-[#D4AF37] cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>{showRawJson ? 'UI View' : 'JSON View'}</span>
                </button>
              </div>

              {showRawJson ? (
                <pre
                  dir="ltr"
                  className="p-4 rounded-xl bg-[#0F172A] text-emerald-300 font-mono text-xs overflow-x-auto leading-relaxed"
                >
                  {JSON.stringify(appState, null, 2)}
                </pre>
              ) : (
                <div className="space-y-4">
                  {/* 1. companyName + companyNameAr Header */}
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#1E3A8A]/15 space-y-1">
                    <span className="text-[10px] font-mono uppercase font-black text-[#1E3A8A]">
                      Company Header
                    </span>
                    <p dir="rtl" className="text-sm font-black text-[#0F172A]">
                      {appState.companyNameAr}
                    </p>
                    <p dir="ltr" className="text-xs font-bold text-[#0F172A]/70">
                      {appState.companyName}
                    </p>
                  </div>

                  {/* 2. heroTitle + heroTitleAr Main Headline */}
                  <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#1E3A8A]/10 to-[#D4AF37]/15 border border-[#D4AF37]/40 space-y-1.5">
                    <span className="text-[10px] font-mono uppercase font-black text-[#1E3A8A]">
                      Hero Headline
                    </span>
                    <h4 dir="rtl" className="text-sm font-black text-[#0F172A]">
                      {appState.heroTitleAr}
                    </h4>
                    <p dir="ltr" className="text-xs font-bold text-[#1E3A8A]">
                      {appState.heroTitle}
                    </p>
                  </div>

                  {/* 3. Feed Base Prices in two cards */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#1E3A8A]/15 text-center">
                      <span className="text-[11px] font-bold text-[#0F172A]/65 block">
                        {lang === 'ar' ? 'سعر علف الدواجن (المطاحن العمانية)' : 'Poultry Feed Price'}
                      </span>
                      <span className="text-lg font-mono font-black text-[#1E3A8A]">
                        {Number(appState.flourPrice).toFixed(2)}
                      </span>
                      <span className="text-[10px] font-bold text-[#0F172A]/50 block">
                        ر.ع / 50 كجم
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#1E3A8A]/15 text-center">
                      <span className="text-[11px] font-bold text-[#0F172A]/65 block">
                        {lang === 'ar' ? 'سعر علف المواشي (المطاحن العمانية)' : 'Livestock Feed Price'}
                      </span>
                      <span className="text-lg font-mono font-black text-[#1E3A8A]">
                        {Number(appState.sugarPrice).toFixed(2)}
                      </span>
                      <span className="text-[10px] font-bold text-[#0F172A]/50 block">
                        ر.ع / 50 كجم
                      </span>
                    </div>
                  </div>

                  {/* 4. orderStatus Badge with color changing by value (1=gray, 2=yellow, 3=green, 4=blue, 5=purple) */}
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#1E3A8A]/15 flex items-center justify-between">
                    <span className="text-xs font-black text-[#0F172A]">
                      {lang === 'ar' ? 'حالة الطلب (orderStatus):' : 'Order Status:'}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-black border ${currentStatusMeta.badgeClass}`}
                    >
                      #{currentStatusMeta.value} • {currentStatusMeta.ar} /{' '}
                      {currentStatusMeta.en}
                    </span>
                  </div>

                  {/* 5. First 80 characters snippet of aboutAr & aboutEn */}
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#1E3A8A]/15 space-y-2">
                    <span className="text-[10px] font-mono uppercase font-black text-[#1E3A8A] block">
                      About Snippets (First 80 chars)
                    </span>
                    <p
                      dir="rtl"
                      className="text-xs font-bold text-[#0F172A]/85 bg-white p-2 rounded-lg border border-slate-200"
                    >
                      {appState.aboutAr.slice(0, 80)}
                      {appState.aboutAr.length > 80 ? '...' : ''}
                    </p>
                    <p
                      dir="ltr"
                      className="text-xs font-bold text-[#0F172A]/85 bg-white p-2 rounded-lg border border-slate-200"
                    >
                      {appState.aboutEn.slice(0, 80)}
                      {appState.aboutEn.length > 80 ? '...' : ''}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Double Confirmation Modal for Reset All (Type "RESET") */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border-2 border-red-600 shadow-2xl space-y-4 text-[#0F172A]">
            <div className="flex items-center gap-3 text-red-600">
              <AlertTriangle className="w-7 h-7 shrink-0" />
              <h3 className="text-lg font-black">
                {lang === 'ar'
                  ? 'تأكيد مزدوج لإعادة ضبط المصنع (Reset All)'
                  : 'Double Confirmation — Reset All State'}
              </h3>
            </div>
            <p className="text-xs md:text-sm font-bold text-[#0F172A]/80 leading-relaxed">
              {lang === 'ar'
                ? 'سيؤدي هذا الإجراء إلى استعادة جميع حقول appState التسعة إلى القيم الافتراضية الأساسية. للتأكيد، اكتب كلمة RESET بالأحرف الكبيرة في الحقل أدناه:'
                : 'This will restore all 9 appState fields to their initial default schema values. Type RESET in capital letters below to confirm:'}
            </p>
            <input
              type="text"
              dir="ltr"
              placeholder="Type RESET here..."
              value={resetConfirmInput}
              onChange={(e) => setResetConfirmInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border-2 border-red-400 font-mono font-black text-sm text-center uppercase tracking-widest outline-none focus:border-red-600"
            />
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F172A] font-black text-xs cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmResetAll}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs cursor-pointer shadow-[0_3px_0_rgba(0,0,0,0.25)]"
              >
                {lang === 'ar' ? 'تأكيد الإعادة الآن' : 'Confirm Reset All'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Toast for Field Save / Validation Errors */}
      {panelToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[130] no-print">
          <div
            className={`flex items-center gap-2.5 px-5 py-3 rounded-2xl font-black text-xs md:text-sm shadow-2xl border-2 transition-all ${
              panelToast.type === 'success'
                ? 'bg-[#0F172A] text-white border-emerald-400'
                : 'bg-red-700 text-white border-white'
            }`}
          >
            {panelToast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <span>{panelToast.message}</span>
          </div>
        </div>
      )}
    </section>
  );
};
