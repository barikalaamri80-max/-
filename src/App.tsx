/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  ShieldCheck,
  X,
  KeyRound,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Lang, translations } from './data/feedCatalogData';
import {
  AEGIS_STAGING_20_CSV_ITEMS,
  AEGIS_APPROVED_SUPPLIERS,
  AEGIS_DEFAULT_GLASS_VISUAL_CONFIG,
  AegisStagingProduct,
  AegisSupplierItem,
  AegisRfqSubmissionRecord,
  AegisGlassVisualConfig,
} from './data/aegisErpData';
import {
  AegisThreePrototypesStorefront,
  StorefrontPrototypeOption,
} from './components/AegisThreePrototypesStorefront';
import { AegisPhotorealisticMobileApp } from './components/AegisPhotorealisticMobileApp';
import {
  AegisOwnerErpConsole,
  AegisRbacRole,
} from './components/AegisOwnerErpConsole';
import { SmartFeedAssistant } from './components/SmartFeedAssistant';
import { Smartphone } from 'lucide-react';

interface ServerAuthSession {
  sessionId: string;
  username: string;
  role: AegisRbacRole;
  expiresAt: string;
}

export default function App() {
  const [lang, setLang] = useState<Lang>('ar');
  const [storefrontViewMode, setStorefrontViewMode] = useState<
    'PHOTOREALISTIC_MOBILE_UI' | 'DESKTOP_3D_CATALOG'
  >('PHOTOREALISTIC_MOBILE_UI');
  const [activePrototype, setActivePrototype] =
    useState<StorefrontPrototypeOption>('PROTOTYPE_1_DARK_EMERALD_GLASS');

  // Public Customer Assistant state (strictly isolated to general catalog questions)
  const [isCustomerAssistantOpen, setIsCustomerAssistantOpen] = useState(false);
  const [externalAiPrompt, setExternalAiPrompt] = useState<string | null>(null);

  // Server-authenticated Owner Control Panel session (zero hardcoded secrets in frontend or localStorage)
  const [serverSession, setServerSession] = useState<ServerAuthSession | null>(null);
  const [activeRole, setActiveRole] = useState<AegisRbacRole>('OWNER_SUPER_ADMIN');
  const [isOwnerAuthModalOpen, setIsOwnerAuthModalOpen] = useState(false);
  const [isOwnerConsoleOpen, setIsOwnerConsoleOpen] = useState(false);

  // Owner Auth Modal Form State
  const [authUsername, setAuthUsername] = useState('owner.barik@binkalilah');
  const [authCredential, setAuthCredential] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authRole, setAuthRole] = useState<AegisRbacRole>('OWNER_SUPER_ADMIN');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const passcodeInputRef = useRef<HTMLInputElement | null>(null);

  const normalizeArabicDigits = (value: string): string =>
    value
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

  useEffect(() => {
    if (!isOwnerAuthModalOpen) return;
    const timer = window.setTimeout(() => {
      passcodeInputRef.current?.focus();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [isOwnerAuthModalOpen]);

  // Unified ERP & Storefront State
  const [stagingProducts, setStagingProducts] = useState<AegisStagingProduct[]>(
    () => AEGIS_STAGING_20_CSV_ITEMS
  );
  const [suppliers, setSuppliers] = useState<AegisSupplierItem[]>(
    () => AEGIS_APPROVED_SUPPLIERS
  );
  const [visualConfig, setVisualConfig] = useState<AegisGlassVisualConfig>(
    () => AEGIS_DEFAULT_GLASS_VISUAL_CONFIG
  );
  const [savedRfqs, setSavedRfqs] = useState<AegisRfqSubmissionRecord[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync HTML lang and dir attributes
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Fetch server-persisted RFQ orders on mount
  useEffect(() => {
    let mounted = true;
    fetch('/api/aegis/rfq')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data && Array.isArray(data.orders) && data.orders.length > 0) {
          setSavedRfqs((prev) => {
            const existingIds = new Set(prev.map((o) => o.referenceNumber));
            const merged = [...prev];
            for (const srvOrder of data.orders as AegisRfqSubmissionRecord[]) {
              if (srvOrder.referenceNumber && !existingIds.has(srvOrder.referenceNumber)) {
                merged.unshift(srvOrder);
              }
            }
            return merged;
          });
        }
      })
      .catch(() => {
        // ignore offline network warning
      });
    return () => {
      mounted = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleToggleLang = () => {
    setLang((prev) => {
      const next = prev === 'ar' ? 'en' : 'ar';
      showToast(
        next === 'ar'
          ? 'تم تحويل الكتالوج إلى اللغة العربية (RTL)'
          : 'Catalog switched to English (LTR)'
      );
      return next;
    });
  };

  const handleRfqSavedToServer = (savedOrder: AegisRfqSubmissionRecord) => {
    setSavedRfqs((prev) => [savedOrder, ...prev]);
    showToast(
      lang === 'ar'
        ? `تم حفظ طلب التوريد في قاعدة البيانات بنجاح (رقم مرجعي: ${savedOrder.referenceNumber})`
        : `Supply inquiry saved to server database (Reference: ${savedOrder.referenceNumber})`
    );
  };

  const handleTriggerOwnerEntry = () => {
    if (serverSession) {
      setIsOwnerConsoleOpen(true);
    } else {
      setAuthError(null);
      setIsOwnerAuthModalOpen(true);
    }
  };

  const handleVerifyOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedSecret = normalizeArabicDigits(authCredential).trim();
    if (!authUsername.trim() || !normalizedSecret || authLoading) return;
    setAuthLoading(true);
    setAuthError(null);

    try {
      const { computeSha256Hex } = await import('./data/aegisEngineeringSpecification');
      const sha256Hash = await computeSha256Hex(normalizedSecret);
      const res = await fetch('/api/aegis/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: authUsername.trim(),
          credential: normalizedSecret,
          sha256Hash,
          role: authRole,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.authenticated) {
        setAuthError(
          lang === 'ar'
            ? 'فشلت المصادقة الأمنية (SHA-256): يرجى التحقق من الرقم السري الخاص بالمالك.'
            : 'SHA-256 authentication failed: Please verify your owner passcode.'
        );
        return;
      }

      const resolvedRole = ((data.role as AegisRbacRole) || authRole);
      const session: ServerAuthSession = {
        sessionId: data.sessionId || `sess-${Date.now()}`,
        username: data.username || authUsername.trim(),
        role: resolvedRole,
        expiresAt: data.expiresAt || new Date(Date.now() + 3600000).toISOString(),
      };
      setServerSession(session);
      setActiveRole(resolvedRole);
      setAuthCredential('');
      setIsOwnerAuthModalOpen(false);
      setIsOwnerConsoleOpen(true);
    } catch {
      setAuthError(
        lang === 'ar'
          ? 'تعذر الاتصال بخادم المصادقة. يرجى المحاولة مرة أخرى.'
          : 'Could not reach authentication server. Please try again.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const t = translations[lang];

  return (
    <div className="min-h-screen relative bg-[#071C15] font-['Cairo','Plus_Jakarta_Sans',sans-serif] text-white">
      {/* ====================================================================
       * 1. PUBLIC STOREFRONT: PHOTOREALISTIC MOBILE UI OR 3D DESKTOP CATALOG
       * ==================================================================== */}
      {storefrontViewMode === 'PHOTOREALISTIC_MOBILE_UI' ? (
        <AegisPhotorealisticMobileApp
          approvedProducts={stagingProducts}
          suppliers={suppliers}
          visualConfig={visualConfig}
          onRfqSavedToServer={handleRfqSavedToServer}
          onOpenSmartAssistant={() => setIsCustomerAssistantOpen(true)}
          onSwitchToDesktop3D={() => setStorefrontViewMode('DESKTOP_3D_CATALOG')}
        />
      ) : (
        <>
          <div className="fixed top-20 left-4 z-[95] no-print">
            <button
              type="button"
              onClick={() => setStorefrontViewMode('PHOTOREALISTIC_MOBILE_UI')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-800/90 hover:bg-emerald-700 border border-[#D4AF37] text-white text-xs font-extrabold shadow-xl backdrop-blur-md cursor-pointer transition"
            >
              <Smartphone className="w-4 h-4 text-[#F3E1A0]" />
              <span>
                {lang === 'ar'
                  ? 'واجهة الجوال الزجاجية (صلالة ⇄ سويحان)'
                  : 'Photorealistic Mobile UI'}
              </span>
            </button>
          </div>
          <AegisThreePrototypesStorefront
            lang={lang}
            onToggleLang={handleToggleLang}
            approvedProducts={stagingProducts}
            suppliers={suppliers}
            onRfqSavedToServer={handleRfqSavedToServer}
            activePrototype={activePrototype}
            onSelectPrototype={setActivePrototype}
            visualConfig={visualConfig}
          />
        </>
      )}

      {/* ====================================================================
       * 2. ISOLATED PUBLIC CUSTOMER ASSISTANT (Bottom-Right Corner)
       *    Hidden whenever Owner Auth Modal or Owner Console is active so
       *    nothing overlaps admin inputs or captures taps.
       * ==================================================================== */}
      {!isOwnerConsoleOpen && !isOwnerAuthModalOpen && (
        <SmartFeedAssistant
          lang={lang}
          t={t}
          isModalOpen={isCustomerAssistantOpen}
          onOpenModal={() => setIsCustomerAssistantOpen(true)}
          onCloseModal={() => setIsCustomerAssistantOpen(false)}
          externalPrompt={externalAiPrompt}
          onConsumeExternalPrompt={() => setExternalAiPrompt(null)}
        />
      )}

      {/* ====================================================================
       * 3. SUBTLE SEMI-TRANSPARENT OWNER CONTROL PANEL ICON (Bottom-Left Corner)
       *    Completely separated from the public Customer Assistant.
       *    Opens server-authenticated Login Modal or 14-Tab Owner ERP Console.
       * ==================================================================== */}
      {!isOwnerConsoleOpen && !isOwnerAuthModalOpen && (
        <button
          type="button"
          onClick={handleTriggerOwnerEntry}
          className="fixed bottom-4 left-5 z-[95] flex flex-col items-center gap-1 opacity-85 hover:opacity-100 transition-all cursor-pointer no-print group"
          title={
            lang === 'ar'
              ? 'لوحة تحكم المالك (Aegis Command — التبويبات الـ 14 — مصادقة خادمية)'
              : 'Owner Control Panel (Aegis Command — 14 Unified Tabs — Server Auth)'
          }
          aria-label="Owner Control Panel Trigger"
        >
          <div className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 border-[1.5px] border-[#D4AF37]/85 flex items-center justify-center text-[#F3E1A0] backdrop-blur-md shadow-[0_6px_18px_rgba(0,0,0,0.45)] group-hover:scale-105 transition-transform">
            <UserCheck className="w-4 h-4 text-[#F3E1A0]" />
          </div>
          <span className="text-[11px] font-bold text-white/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] tracking-wide">
            {serverSession ? 'Owner Portal •' : 'Owner Portal'}
          </span>
        </button>
      )}

      {/* ====================================================================
       * 4. SERVER-SIDE OWNER AUTHENTICATION MODAL (Royal Plum & Ivory Cream Palette)
       *    Mobile-keyboard safe: scrollable viewport, zero backdrop-filter over inputs,
       *    16px font size, pointer-events-none icons, and show/hide passcode toggle.
       * ==================================================================== */}
      {isOwnerAuthModalOpen && (
        <div
          className="bka-owner-auth-modal fixed inset-0 z-[260] overflow-y-auto bg-[#1E0A2E]/92 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="min-h-full flex items-start sm:items-center justify-center p-4 pt-6 pb-48 sm:py-6">
            <div
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-[#FAF8F3] border-2 border-[#A88E56] text-[#2E1144] shadow-2xl overflow-hidden"
            >
              <div className="p-5 bg-gradient-to-r from-[#240B36] to-[#3B1854] border-b-2 border-[#A88E56] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/15 border border-[#C5AE7C] flex items-center justify-center text-[#E6D5B8]">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-white">
                      {lang === 'ar'
                        ? 'مصادقة لوحة المالك — شركة بن كليلة العامري'
                        : 'Owner Control Panel Auth — Bin Kalilah Al-Amri'}
                    </h3>
                    <p className="text-[11px] font-bold text-[#E6D5B8]">
                      {lang === 'ar'
                        ? 'جلسة خادمية مشفرة (SHA-256) • صلاحيات (RBAC)'
                        : 'Server-Side Session (SHA-256) • RBAC Governance'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOwnerAuthModalOpen(false)}
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleVerifyOwnerLogin} className="p-5 space-y-4">
                <div>
                  <label
                    htmlFor="owner-auth-username"
                    className="block text-xs font-black text-[#2E1144] mb-1.5"
                  >
                    {lang === 'ar' ? 'اسم المستخدم الإداري' : 'Administrative Username'}
                  </label>
                  <div className="relative">
                    <UserCheck className="w-4 h-4 text-[#3B1854] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                    <input
                      id="owner-auth-username"
                      type="text"
                      dir="ltr"
                      required
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      value={authUsername}
                      onChange={(e) => setAuthUsername(e.target.value)}
                      className="w-full ps-10 pe-3.5 py-3 rounded-xl bg-white border border-[#D6C7AA] text-base font-bold text-[#2E1144] caret-[#2E1144] focus:border-[#3B1854] focus:ring-2 focus:ring-[#3B1854]/25 outline-none shadow-sm select-text"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="owner-auth-role"
                    className="block text-xs font-black text-[#2E1144] mb-1.5"
                  >
                    {lang === 'ar'
                      ? 'الدور الوظيفي وصلاحيات الوصول (RBAC)'
                      : 'RBAC Operational Role'}
                  </label>
                  <select
                    id="owner-auth-role"
                    value={authRole}
                    onChange={(e) => setAuthRole(e.target.value as AegisRbacRole)}
                    className="w-full px-3.5 py-3 rounded-xl bg-white border border-[#D6C7AA] text-sm font-bold text-[#2E1144] focus:border-[#3B1854] outline-none shadow-sm"
                  >
                    <option value="OWNER_SUPER_ADMIN">
                      {lang === 'ar'
                        ? 'المالك والمدير العام (OWNER_SUPER_ADMIN — صلاحية كاملة)'
                        : 'Owner Super Admin (OWNER_SUPER_ADMIN — Full Access)'}
                    </option>
                    <option value="FINANCE_AUDITOR">
                      {lang === 'ar'
                        ? 'مراجع الحسابات والمالية (FINANCE_AUDITOR)'
                        : 'Finance Auditor (FINANCE_AUDITOR)'}
                    </option>
                    <option value="LOGISTICS_COORDINATOR">
                      {lang === 'ar'
                        ? 'مختص اللوجستيات والشحن البري (LOGISTICS_COORDINATOR)'
                        : 'Logistics Coordinator (LOGISTICS_COORDINATOR)'}
                    </option>
                    <option value="INVENTORY_CONTROLLER">
                      {lang === 'ar'
                        ? 'مراقب المخزون (INVENTORY_CONTROLLER)'
                        : 'Inventory Controller (INVENTORY_CONTROLLER)'}
                    </option>
                    <option value="READ_ONLY_VIEWER">
                      {lang === 'ar'
                        ? 'مستعرض بدون صلاحية تعديل (READ_ONLY_VIEWER — لاختبار رفض التعديل)'
                        : 'Read-Only Viewer (READ_ONLY_VIEWER — For RBAC Denial Testing)'}
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="owner-auth-passcode"
                    className="block text-xs font-black text-[#2E1144] mb-1.5"
                  >
                    {lang === 'ar'
                      ? 'الرقم السري الخاص بالمالك'
                      : 'Owner Administrative Passcode'}
                  </label>
                  <div
                    className="relative"
                    onClick={() => passcodeInputRef.current?.focus()}
                  >
                    <KeyRound className="w-4 h-4 text-[#3B1854] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                    <input
                      ref={passcodeInputRef}
                      id="owner-auth-passcode"
                      name="owner_passcode"
                      type={showPasscode ? 'text' : 'password'}
                      dir="ltr"
                      inputMode="text"
                      enterKeyHint="go"
                      required
                      autoComplete="off"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      value={authCredential}
                      onChange={(e) => setAuthCredential(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'أدخل الرقم السري الخاص بالمالك...'
                          : 'Enter private owner passcode...'
                      }
                      className="w-full ps-10 pe-11 py-3 rounded-xl bg-white border-2 border-[#C9B794] text-base font-bold text-[#2E1144] caret-[#2E1144] focus:border-[#3B1854] focus:ring-2 focus:ring-[#3B1854]/25 outline-none shadow-sm select-text"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowPasscode((prev) => !prev);
                        passcodeInputRef.current?.focus();
                      }}
                      aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                      className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1.5 rounded-lg text-[#3B1854] hover:bg-[#EFE7DA] cursor-pointer"
                    >
                      {showPasscode ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] font-bold text-[#5A3278] mt-1.5">
                    {lang === 'ar'
                      ? 'الدخول مخصص حصرياً لمالك المنصة (الحفظ التلقائي الفوري مفعل لجميع التعديلات).'
                      : 'Access restricted exclusively to the platform owner (instant auto-save enabled for all actions).'}
                  </p>
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-400 text-red-900 text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsOwnerAuthModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-[#EAE2D3] hover:bg-[#DFD4BF] text-[#2E1144] text-xs font-black cursor-pointer"
                  >
                    {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="px-5 py-2.5 rounded-xl bg-[#3B1854] hover:bg-[#2E1144] text-white border border-[#A88E56] text-xs font-black cursor-pointer disabled:opacity-50 shadow-md"
                  >
                    {authLoading
                      ? lang === 'ar'
                        ? 'جاري التحقق الخادمي...'
                        : 'Verifying Server Session...'
                      : lang === 'ar'
                      ? 'مصادقة وفتح لوحة تحكم المالك'
                      : 'Authenticate & Open Owner Console'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
       * 5. UNIFIED 14-TAB OWNER ERP CONSOLE (Distinct Dark Analytical Workspace)
       * ==================================================================== */}
      <AegisOwnerErpConsole
        isOpen={isOwnerConsoleOpen && Boolean(serverSession)}
        onClose={() => setIsOwnerConsoleOpen(false)}
        sessionToken={serverSession?.sessionId || ''}
        activeRole={activeRole}
        onChangeRole={setActiveRole}
        stagingProducts={stagingProducts}
        onUpdateStagingProducts={setStagingProducts}
        suppliers={suppliers}
        onUpdateSuppliers={setSuppliers}
        savedRfqs={savedRfqs}
        activePrototype={activePrototype}
        onSelectPrototype={setActivePrototype}
        visualConfig={visualConfig}
        onUpdateVisualConfig={setVisualConfig}
      />

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[250] px-5 py-3 rounded-2xl bg-[#0B3D2E] text-white border-2 border-[#C5A059] shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm font-black no-print">
          <CheckCircle2 className="w-4 h-4 text-[#C5A059] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
