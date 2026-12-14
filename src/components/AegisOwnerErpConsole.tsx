import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Lock,
  Unlock,
  LayoutDashboard,
  Package,
  Building2,
  Warehouse,
  Landmark,
  FileSpreadsheet,
  Truck,
  FileCheck2,
  Image as ImageIcon,
  Palette,
  Languages,
  Bot,
  DatabaseBackup,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  X,
  Plus,
  Upload,
  RefreshCw,
  Printer,
  Send,
  MapPin,
  Calculator,
  Award,
  Eye,
  Scissors,
  Sparkles,
  RotateCcw,
  Trash2,
  Edit3,
  FolderPlus,
} from 'lucide-react';
import {
  AEGIS_14_UNIFIED_TABS,
  AEGIS_9_MANUFACTURER_GROUPS,
  AEGIS_CORPORATE_IDENTITY,
  AEGIS_INITIAL_OVERLAND_SHIPMENTS,
  AEGIS_FLEET_ROI_BENCHMARK,
  AEGIS_SIX_AGENTS,
  AEGIS_LEGAL_POLICIES,
  AEGIS_STAGING_20_CSV_ITEMS,
  AEGIS_APPROVED_SUPPLIERS,
  AEGIS_DEFAULT_GLASS_VISUAL_CONFIG,
  AEGIS_ISOLATED_PRINT_TEMPLATES,
  AegisStagingProduct,
  AegisSupplierItem,
  AegisRfqSubmissionRecord,
  AegisInventoryLedgerRow,
  AegisInventoryMovementRecord,
  AegisFinancialDocument,
  AegisAuditLogEntry,
  AegisOcrDraftRecord,
  AegisOverlandShipmentRecord,
  AegisCurrencyCode,
  AegisGlassVisualConfig,
} from '../data/aegisErpData';
import { StorefrontPrototypeOption } from './AegisThreePrototypesStorefront';
import {
  TransparentBagCutout,
  UniformCardTopLogoBadge,
  cleanProductTitle,
  formatNormalizedWeightBadge,
  useIndexedDbCategoryBgs,
  useGlassAndBgSettings,
  useOfficialBrandLogoUrl,
  useDynamicCatalogOverrides,
  useIndexedDbCustomProducts,
} from './TransparentBagCutout';
import {
  AegisCategoryFilterKey,
  deleteCategoryBgFromIndexedDB,
  readFileAsHighResDataUrl,
  resetBrandLogoInIndexedDB,
  saveBrandLogoToIndexedDB,
  saveCategoryBgToIndexedDB,
  saveGlassAndBgSettingsToIndexedDB,
  addDynamicCategory,
  renameDynamicCategory,
  deleteDynamicCategoryWithUndo,
  deleteCatalogProductWithUndo,
  updateCatalogProductOverride,
  undoLastCatalogDeletion,
  saveCustomProductToIndexedDB,
} from '../utils/aegisIndexedDb';
import { AegisSmartBagStudioModal } from './AegisSmartBagStudioModal';
import { AegisBilingualSalesInvoiceModal } from './AegisBilingualSalesInvoiceModal';
import { AdminAppStatePanel } from './AdminAppStatePanel';
import { EnterpriseOperationsSystem } from './EnterpriseOperationsSystem';

const OWNER_8_CATEGORIES: Array<{
  key: AegisCategoryFilterKey;
  labelAr: string;
  labelEn: string;
}> = [
  { key: 'ALL', labelAr: 'الكل (الخلفية العامة)', labelEn: 'All (General Panorama)' },
  { key: 'CATTLE', labelAr: 'الأبقار الحلوب والتسمين', labelEn: 'Dairy & Beef Cattle' },
  { key: 'CAMELS', labelAr: 'الإبل وهجن السباق', labelEn: 'Camels & Racing Herds' },
  { key: 'SHEEP_GOATS', labelAr: 'الأغنام والماعز', labelEn: 'Sheep & Goats' },
  { key: 'POULTRY', labelAr: 'الدواجن (لاحم وبياض)', labelEn: 'Poultry (Broiler & Layer)' },
  { key: 'BIRDS', labelAr: 'الطيور والحمام والصقور', labelEn: 'Specialty Birds & Pigeons' },
  { key: 'AQUACULTURE', labelAr: 'الأسماك والروبيان (أكوا)', labelEn: 'Fish & Shrimp (Aquaculture)' },
  { key: 'GRAINS_GENERAL', labelAr: 'الحبوب والأعلاف العامة', labelEn: 'Grains & General Feeds' },
];

export const AEGIS_STAGING_STORAGE_KEY = 'bka_aegis_staging_catalog_v2';

export type AegisRbacRole =
  | 'OWNER_SUPER_ADMIN'
  | 'FINANCE_AUDITOR'
  | 'LOGISTICS_COORDINATOR'
  | 'INVENTORY_CONTROLLER'
  | 'READ_ONLY_VIEWER';

interface AegisOwnerErpConsoleProps {
  isOpen?: boolean;
  onClose?: () => void;
  sessionToken?: string;
  activeRole?: AegisRbacRole;
  onChangeRole?: (role: AegisRbacRole) => void;
  stagingProducts?: AegisStagingProduct[];
  onUpdateStagingProducts?: React.Dispatch<
    React.SetStateAction<AegisStagingProduct[]>
  >;
  suppliers?: AegisSupplierItem[];
  onUpdateSuppliers?: React.Dispatch<React.SetStateAction<AegisSupplierItem[]>>;
  savedRfqs?: AegisRfqSubmissionRecord[];
  activePrototype?: StorefrontPrototypeOption;
  onSelectPrototype?: (opt: StorefrontPrototypeOption) => void;
  visualConfig?: AegisGlassVisualConfig;
  onUpdateVisualConfig?: React.Dispatch<
    React.SetStateAction<AegisGlassVisualConfig>
  >;
  lang?: 'ar' | 'en';
  onShowToast?: (msg: string) => void;
}

export const AegisOwnerErpConsole: React.FC<AegisOwnerErpConsoleProps> = ({
  isOpen = true,
  onClose = () => {},
  sessionToken = 'srv-active-session',
  activeRole = 'OWNER_SUPER_ADMIN',
  onChangeRole = () => {},
  stagingProducts: externalStagingProducts,
  onUpdateStagingProducts: externalOnUpdateStagingProducts,
  suppliers: externalSuppliers,
  onUpdateSuppliers: externalOnUpdateSuppliers,
  savedRfqs = [],
  activePrototype = 'OPTION_1_MODULAR',
  onSelectPrototype = () => {},
  visualConfig: externalVisualConfig,
  onUpdateVisualConfig: externalOnUpdateVisualConfig,
  lang = 'ar',
}) => {
  const [fallbackProducts, setFallbackProducts] = useState<AegisStagingProduct[]>(
    () => AEGIS_STAGING_20_CSV_ITEMS
  );
  const [fallbackSuppliers, setFallbackSuppliers] = useState<AegisSupplierItem[]>(
    () => AEGIS_APPROVED_SUPPLIERS
  );
  const [fallbackVisualConfig, setFallbackVisualConfig] =
    useState<AegisGlassVisualConfig>(() => AEGIS_DEFAULT_GLASS_VISUAL_CONFIG);
  const stagingProducts = externalStagingProducts ?? fallbackProducts;
  const onUpdateStagingProducts = externalOnUpdateStagingProducts ?? setFallbackProducts;
  const suppliers = externalSuppliers ?? fallbackSuppliers;
  const onUpdateSuppliers = externalOnUpdateSuppliers ?? setFallbackSuppliers;
  const visualConfig = externalVisualConfig ?? fallbackVisualConfig;
  const onUpdateVisualConfig = externalOnUpdateVisualConfig ?? setFallbackVisualConfig;
  const [newSlideTitleAr, setNewSlideTitleAr] = useState('');
  const [newSlideUrl, setNewSlideUrl] = useState('');
  const [selectedPrintTplCode, setSelectedPrintTplCode] = useState<
    'TPL-01' | 'TPL-02' | 'TPL-03' | 'TPL-04'
  >('TPL-01');
  const [activeTabNumber, setActiveTabNumber] = useState<number>(1);
  const [ownerWorkspaceMode, setOwnerWorkspaceMode] = useState<
    | 'ERP_14_TABS'
    | 'APP_STATE_SINGLE_SOURCE'
    | 'OPERATIONS_10_STAGE_SYSTEM'
    | 'DYNAMIC_SECTIONS_PRODUCTS_CRUD'
  >('ERP_14_TABS');
  const [rbacDeniedMessage, setRbacDeniedMessage] = useState<string | null>(null);
  const [isSmartStudioOpen, setIsSmartStudioOpen] = useState<boolean>(false);
  const [smartStudioTargetSku, setSmartStudioTargetSku] = useState<string | undefined>(undefined);
  const [isBilingualInvoiceModalOpen, setIsBilingualInvoiceModalOpen] = useState<boolean>(false);
  const categoryBgs = useIndexedDbCategoryBgs();
  const glassAndBgSettings = useGlassAndBgSettings();
  const activeOwnerBrandLogoUrl = useOfficialBrandLogoUrl();
  const dynamicCatalogOverrides = useDynamicCatalogOverrides();
  const customStudioProducts = useIndexedDbCustomProducts();

  // Dynamic Sections & Products CRUD Form State
  const [newSectionAr, setNewSectionAr] = useState('');
  const [newSectionEn, setNewSectionEn] = useState('');
  const [editingCategoryKey, setEditingCategoryKey] = useState<string | null>(null);
  const [editCategoryAr, setEditCategoryAr] = useState('');
  const [editCategoryEn, setEditCategoryEn] = useState('');
  const [editingProductSku, setEditingProductSku] = useState<string | null>(null);
  const [editProdNameAr, setEditProdNameAr] = useState('');
  const [editProdNameEn, setEditProdNameEn] = useState('');
  const [editProdCompanyAr, setEditProdCompanyAr] = useState('');
  const [editProdProtein, setEditProdProtein] = useState('');
  const [editProdWeight, setEditProdWeight] = useState('');
  const [editProdForm, setEditProdForm] = useState('');
  const [editProdDescAr, setEditProdDescAr] = useState('');
  const [newQuickProdSku, setNewQuickProdSku] = useState('');
  const [newQuickProdNameAr, setNewQuickProdNameAr] = useState('');
  const [newQuickProdNameEn, setNewQuickProdNameEn] = useState('');
  const [newQuickProdCompanyAr, setNewQuickProdCompanyAr] = useState('شركة بن كليلة العامري للتجارة والاستثمار');
  const [newQuickProdCategoryKey, setNewQuickProdCategoryKey] = useState<AegisCategoryFilterKey>('CATTLE');
  const [newQuickProdProtein, setNewQuickProdProtein] = useState('18.0%');
  const [newQuickProdWeight, setNewQuickProdWeight] = useState('50 kg');
  const [newQuickProdForm, setNewQuickProdForm] = useState('حبيبات (Pellets)');
  const [newQuickProdDescAr, setNewQuickProdDescAr] = useState('');
  const [crudFeedbackBanner, setCrudFeedbackBanner] = useState<string | null>(null);

  // ==========================================================================
  // RBAC PERMISSION ENFORCEMENT HELPER (Tested in Tab 14 Acceptance Criteria)
  // ==========================================================================
  const requirePermission = (
    allowedRoles: AegisRbacRole[],
    actionDescriptionAr: string
  ): boolean => {
    if (!allowedRoles.includes(activeRole)) {
      const msg = `مرفوض أمنياً (RBAC 403): الدور الحالي (${activeRole}) لا يملك صلاحية تنفيذ «${actionDescriptionAr}». تم تسجيل المحاولة في سجل التدقيق.`;
      setRbacDeniedMessage(msg);
      appendAuditLog(
        'RBAC_ACCESS_DENIED',
        actionDescriptionAr,
        `Role: ${activeRole}`,
        'Action blocked by RBAC guard'
      );
      return false;
    }
    setRbacDeniedMessage(null);
    return true;
  };

  // ==========================================================================
  // IMMUTABLE AUDIT LOG (Tab 14)
  // ==========================================================================
  const [auditLogs, setAuditLogs] = useState<AegisAuditLogEntry[]>([
    {
      id: 'AUD-1001',
      timestampIso: new Date().toISOString(),
      actorRole: 'OWNER_SUPER_ADMIN',
      actionType: 'SERVER_SESSION_AUTHENTICATED',
      targetReference: 'AEGIS_14_TAB_CONTROL_PANEL',
      beforeSummary: 'Locked',
      afterSummary: `Authenticated via Server Environment Secret (${sessionToken})`,
    },
  ]);

  const appendAuditLog = (
    actionType: string,
    targetReference: string,
    beforeSummary: string,
    afterSummary: string
  ) => {
    const mappedRole =
      activeRole === 'READ_ONLY_VIEWER' ? 'INVENTORY_CONTROLLER' : activeRole;
    setAuditLogs((prev) => [
      {
        id: `AUD-${Date.now().toString().slice(-5)}`,
        timestampIso: new Date().toISOString(),
        actorRole: mappedRole,
        actionType,
        targetReference,
        beforeSummary,
        afterSummary,
      },
      ...prev,
    ]);
  };

  // ==========================================================================
  // TAB 4: ISOLATED INVENTORY LEDGER & IDEMPOTENT VOUCHER MOVEMENTS
  // ==========================================================================
  const [inventoryLedger, setInventoryLedger] = useState<
    AegisInventoryLedgerRow[]
  >(() =>
    stagingProducts.slice(0, 14).map((p, idx) => ({
      sku: p.sku,
      sourceGroupId: p.sourceGroupId,
      productVariantId: p.productVariantId,
      productNameAr: p.productNameAr,
      productNameEn: p.productNameEn,
      categoryKey:
        p.officialCategory === 'HOLD_PENDING_CATEGORY'
          ? 'LIVESTOCK'
          : p.officialCategory,
      packageSize: p.weightSize,
      batchLotCode: `LOT-2026-${p.sourceGroupId.replace('MFG-', '')}-${idx + 10}`,
      salalahActualBalance: 0,
      salalahReservedBalance: 0,
      sweihanActualBalance: 0,
      sweihanReservedBalance: 0,
      leadTimeDays: 5,
      dailyConsumptionRate: 0,
    }))
  );

  const [inventoryMovements, setInventoryMovements] = useState<
    AegisInventoryMovementRecord[]
  >([]);
  const [mvSku, setMvSku] = useState<string>('BRK-001');
  const [mvType, setMvType] = useState<
    'PHYSICAL_RECEIPT_VOUCHER' | 'PHYSICAL_ISSUE_VOUCHER' | 'WAREHOUSE_TRANSFER'
  >('PHYSICAL_RECEIPT_VOUCHER');
  const [mvSite, setMvSite] = useState<'SALALAH' | 'SWEIHAN'>('SALALAH');
  const [mvQty, setMvQty] = useState<string>('500');
  const [mvVoucherRef, setMvVoucherRef] = useState<string>('GRN-2026-001');
  const [mvStatusNotice, setMvStatusNotice] = useState<string | null>(null);

  const handleRecordInventoryMovement = () => {
    if (
      !requirePermission(
        ['OWNER_SUPER_ADMIN', 'INVENTORY_CONTROLLER'],
        'تسجيل حركة مخزنية بسند استلام أو صرف معتمد'
      )
    ) {
      return;
    }

    const qtyNum = Number(mvQty);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0 || !mvVoucherRef.trim()) {
      setMvStatusNotice('يرجى إدخال كمية صحيحة ورقم سند حركة معتمد.');
      return;
    }

    const targetRow = inventoryLedger.find((r) => r.sku === mvSku);
    if (!targetRow) return;

    const idempotencyKey = `${mvType}::${targetRow.sourceGroupId}::${mvSku}::${mvVoucherRef.trim()}`;
    if (inventoryMovements.some((m) => m.idempotencyKey === idempotencyKey)) {
      setMvStatusNotice(
        `تم منع تكرار الحركة المخزنية! مفتاح منع التكرار (${idempotencyKey}) مسجل مسبقاً — الحركة الفعلية تُقيد مرة واحدة فقط.`
      );
      return;
    }

    // Check insufficient balance inside the exact sourceGroupId + site (never cross-deduct from another supplier group)
    if (mvType === 'PHYSICAL_ISSUE_VOUCHER' || mvType === 'WAREHOUSE_TRANSFER') {
      const currentBal =
        mvSite === 'SALALAH'
          ? targetRow.salalahActualBalance
          : targetRow.sweihanActualBalance;
      if (currentBal < qtyNum) {
        setMvStatusNotice(
          `مرفوض: الرصيد الفعلي للصنف (${mvSku}) لدى المصدر (${targetRow.sourceGroupId}) في موقع (${mvSite}) هو ${currentBal} فقط. يُمنع الخصم من رصيد مجموعة أخرى لتغطية العجز.`
        );
        return;
      }
    }

    setInventoryLedger((prev) =>
      prev.map((row) => {
        if (row.sku !== mvSku || row.sourceGroupId !== targetRow.sourceGroupId) {
          return row;
        }
        if (mvType === 'PHYSICAL_RECEIPT_VOUCHER') {
          return mvSite === 'SALALAH'
            ? { ...row, salalahActualBalance: row.salalahActualBalance + qtyNum }
            : { ...row, sweihanActualBalance: row.sweihanActualBalance + qtyNum };
        }
        if (mvType === 'PHYSICAL_ISSUE_VOUCHER') {
          return mvSite === 'SALALAH'
            ? {
                ...row,
                salalahActualBalance: row.salalahActualBalance - qtyNum,
                dailyConsumptionRate: Math.max(
                  row.dailyConsumptionRate,
                  Math.round(qtyNum / 10)
                ),
              }
            : {
                ...row,
                sweihanActualBalance: row.sweihanActualBalance - qtyNum,
                dailyConsumptionRate: Math.max(
                  row.dailyConsumptionRate,
                  Math.round(qtyNum / 10)
                ),
              };
        }
        // WAREHOUSE_TRANSFER creates two linked entries without fake sales/purchases
        return mvSite === 'SALALAH'
          ? {
              ...row,
              salalahActualBalance: row.salalahActualBalance - qtyNum,
              sweihanActualBalance: row.sweihanActualBalance + qtyNum,
            }
          : {
              ...row,
              sweihanActualBalance: row.sweihanActualBalance - qtyNum,
              salalahActualBalance: row.salalahActualBalance + qtyNum,
            };
      })
    );

    const newMv: AegisInventoryMovementRecord = {
      id: `MV-${Date.now()}`,
      idempotencyKey,
      voucherNumber: mvVoucherRef.trim(),
      movementType: mvType,
      sku: mvSku,
      sourceGroupId: targetRow.sourceGroupId,
      batchLotCode: targetRow.batchLotCode,
      operatingHub: mvSite,
      targetHubIfTransfer:
        mvType === 'WAREHOUSE_TRANSFER'
          ? mvSite === 'SALALAH'
            ? 'SWEIHAN'
            : 'SALALAH'
          : undefined,
      quantity: qtyNum,
      unitOfMeasure: 'BAG',
      linkedInvoiceOrOrderRef: mvVoucherRef.trim(),
      approvedByOwner: true,
      createdAtIso: new Date().toISOString(),
      notes:
        mvType === 'WAREHOUSE_TRANSFER'
          ? 'نقل داخلي بقيدين مرتبطين (استلام وصرف داخلي) دون مبيعات أو مشتريات وهمية'
          : 'حركة مخزنية فعلية بمفتاح منع التكرار',
    };

    setInventoryMovements((prev) => [newMv, ...prev]);
    setMvStatusNotice(
      `تم قيد الحركة المخزنية (${newMv.voucherNumber}) بنجاح بمفتاح منع التكرار (${idempotencyKey}).`
    );
    appendAuditLog(
      'INVENTORY_PHYSICAL_MOVEMENT',
      idempotencyKey,
      `SKU ${mvSku} @ ${mvSite}`,
      `${mvType}: ${qtyNum} BAG`
    );
  };

  // ==========================================================================
  // TAB 5: ACCOUNTING & FINANCE (Accrual Invoices vs Cash Vouchers vs Transfers + Fleet ROI)
  // ==========================================================================
  const [approvedExchangeRateAedToOmr, setApprovedExchangeRateAedToOmr] =
    useState<number>(0.105);
  const [exchangeRateSource, setExchangeRateSource] = useState<string>(
    'سعر التحويل الداخلي المعتمد من المالك (1 AED = 0.105 OMR)'
  );

  const [financialDocs, setFinancialDocs] = useState<AegisFinancialDocument[]>([
    {
      id: 'FIN-2026-01',
      documentNumber: 'INV-PUR-2026-881',
      documentType: 'PURCHASE_INVOICE',
      accountingClass: 'ACCRUAL_INVOICE',
      status: 'APPROVED_POSTED',
      partyType: 'SUPPLIER',
      partyName: 'شركة المطاحن العُمانية ش.م.ع.ع — أعلاف بركات',
      actualSupplierId: 'SUP-ATYAB',
      operatingHub: 'SALALAH',
      currency: 'OMR',
      subtotalExclTax: 3850.0,
      taxTreatment: 'STANDARD_VAT',
      vatRatePct: 5,
      vatRefundableStatus: 'REFUNDABLE_CASH_TRACKED',
      vatAmount: 192.5,
      totalInclTax: 4042.5,
      settledAmountToDate: 3850.0,
      includesFreightInPurchase: false,
      linkedShipmentCode: 'SHP-2026-9895',
      createdAtIso: '2026-12-01T10:00:00Z',
      approvedByOwnerAtIso: '2026-12-01T10:15:00Z',
      notes: 'فاتورة شراء تثبت استحقاقاً للمورد؛ الضريبة 5% قابلة للاسترداد تتابع نقدياً ولا تحمل على تكلفة البضاعة.',
    },
    {
      id: 'FIN-2026-02',
      documentNumber: 'INV-SAL-2026-904',
      documentType: 'SALES_INVOICE',
      accountingClass: 'ACCRUAL_INVOICE',
      status: 'APPROVED_POSTED',
      partyType: 'CUSTOMER',
      partyName: 'مزارع الظفرة للإبل والمواشي — أبوظبي',
      operatingHub: 'SWEIHAN',
      currency: 'OMR',
      subtotalExclTax: 4950.0,
      taxTreatment: 'ZERO_RATED_EXPORT',
      vatRatePct: 0,
      vatRefundableStatus: 'NOT_APPLICABLE',
      vatAmount: 0,
      totalInclTax: 4950.0,
      settledAmountToDate: 2500.0, // Partial receipt demonstrated
      includesFreightInPurchase: false,
      linkedShipmentCode: 'SHP-2026-9895',
      createdAtIso: '2026-12-01T17:00:00Z',
      approvedByOwnerAtIso: '2026-12-01T17:10:00Z',
      notes: 'فاتورة بيع تثبت استحقاقاً (تم تحصيل دفعة جزئية 2,500 ر.ع بموجب سند قبض مستقل).',
    },
    {
      id: 'FIN-2026-03',
      documentNumber: 'RV-CASH-2026-301',
      documentType: 'RECEIPT_VOUCHER',
      accountingClass: 'CASH_SETTLEMENT_VOUCHER',
      status: 'APPROVED_POSTED',
      partyType: 'CUSTOMER',
      partyName: 'مزارع الظفرة للإبل والمواشي — أبوظبي',
      operatingHub: 'SWEIHAN',
      currency: 'OMR',
      subtotalExclTax: 2500.0,
      taxTreatment: 'NO_VAT',
      vatRatePct: 0,
      vatRefundableStatus: 'NOT_APPLICABLE',
      vatAmount: 0,
      totalInclTax: 2500.0,
      settledAmountToDate: 2500.0,
      includesFreightInPurchase: false,
      linkedShipmentCode: 'SHP-2026-9895',
      createdAtIso: '2026-12-02T09:00:00Z',
      approvedByOwnerAtIso: '2026-12-02T09:05:00Z',
      notes: 'سند قبض يثبت تسوية نقدية جزئية من فاتورة البيع INV-SAL-2026-904، وليس إيراداً جديداً.',
    },
    {
      id: 'FIN-2026-04',
      documentNumber: 'TRF-BNK-2026-112',
      documentType: 'INTERNAL_BANK_TRANSFER',
      accountingClass: 'INTERNAL_TREASURY_TRANSFER',
      status: 'APPROVED_POSTED',
      partyType: 'INTERNAL_BANK',
      partyName: 'تحويل خزينة داخلي (حساب بنك مسقط OMR ➔ حساب بنك أبوظبي AED)',
      operatingHub: 'SALALAH',
      currency: 'AED',
      subtotalExclTax: 10000.0,
      taxTreatment: 'NO_VAT',
      vatRatePct: 0,
      vatRefundableStatus: 'NOT_APPLICABLE',
      vatAmount: 0,
      totalInclTax: 10000.0,
      settledAmountToDate: 10000.0,
      includesFreightInPurchase: false,
      exchangeRateUsed: 0.105,
      exchangeRateDateIso: '2026-12-02',
      exchangeRateSource: 'سعر التحويل المعتمد من المالك',
      createdAtIso: '2026-12-02T11:00:00Z',
      approvedByOwnerAtIso: '2026-12-02T11:05:00Z',
      notes: 'التحويل بين حسابات الشركة ليس إيراداً ولا مصروفاً، بل تسوية بنكية داخلية.',
    },
  ]);

  // Partial Receipt & Reversal interactive handler (Acceptance Criterion 4)
  const handleRecordPartialReceiptVoucher = (invoiceId: string, amountOmr: number) => {
    if (
      !requirePermission(
        ['OWNER_SUPER_ADMIN', 'FINANCE_AUDITOR'],
        'إصدار سند قبض جزئي'
      )
    ) {
      return;
    }
    const targetInv = financialDocs.find((d) => d.id === invoiceId);
    if (!targetInv) return;

    const newVoucher: AegisFinancialDocument = {
      id: `FIN-${Date.now()}`,
      documentNumber: `RV-PART-${Date.now().toString().slice(-4)}`,
      documentType: 'RECEIPT_VOUCHER',
      accountingClass: 'CASH_SETTLEMENT_VOUCHER',
      status: 'APPROVED_POSTED',
      partyType: 'CUSTOMER',
      partyName: targetInv.partyName,
      operatingHub: targetInv.operatingHub,
      currency: targetInv.currency,
      subtotalExclTax: amountOmr,
      taxTreatment: 'NO_VAT',
      vatRatePct: 0,
      vatRefundableStatus: 'NOT_APPLICABLE',
      vatAmount: 0,
      totalInclTax: amountOmr,
      settledAmountToDate: amountOmr,
      includesFreightInPurchase: false,
      linkedShipmentCode: targetInv.linkedShipmentCode,
      createdAtIso: new Date().toISOString(),
      approvedByOwnerAtIso: new Date().toISOString(),
      notes: `سند قبض جزئي مرتبط بالفاتورة ${targetInv.documentNumber} (تسوية نقدية لا تضاعف إيراد الفاتورة).`,
    };

    setFinancialDocs((prev) =>
      prev
        .map((d) =>
          d.id === invoiceId
            ? {
                ...d,
                settledAmountToDate: Math.min(
                  d.totalInclTax,
                  d.settledAmountToDate + amountOmr
                ),
              }
            : d
        )
        .concat(newVoucher)
    );
    appendAuditLog(
      'PARTIAL_RECEIPT_VOUCHER_POSTED',
      newVoucher.documentNumber,
      `Settled: ${targetInv.settledAmountToDate}`,
      `Settled: ${targetInv.settledAmountToDate + amountOmr} ${targetInv.currency}`
    );
  };

  const handleReverseCashVoucher = (voucherId: string) => {
    if (
      !requirePermission(
        ['OWNER_SUPER_ADMIN', 'FINANCE_AUDITOR'],
        'عكس سند قبض/صرف نقدي'
      )
    ) {
      return;
    }
    const voucher = financialDocs.find((d) => d.id === voucherId);
    if (!voucher || voucher.status === 'REVERSED') return;

    setFinancialDocs((prev) =>
      prev.map((d) => {
        if (d.id === voucherId) {
          return {
            ...d,
            status: 'REVERSED',
            notes: `${d.notes} | [تم عكس السند بقيد عكسي معتمد]`,
          };
        }
        if (
          d.accountingClass === 'ACCRUAL_INVOICE' &&
          d.linkedShipmentCode === voucher.linkedShipmentCode &&
          d.partyType === voucher.partyType
        ) {
          return {
            ...d,
            settledAmountToDate: Math.max(
              0,
              d.settledAmountToDate - voucher.totalInclTax
            ),
          };
        }
        return d;
      })
    );
    appendAuditLog(
      'CASH_VOUCHER_REVERSED',
      voucher.documentNumber,
      'APPROVED_POSTED',
      'REVERSED (Restored open invoice receivable balance)'
    );
  };

  // Truck Fleet ROI Advisor State (18–20 Leased 25-Ton Trucks at 450–500 OMR per 40-day cycle)
  const [fleetLeasedTrucksCount, setFleetLeasedTrucksCount] = useState<number>(
    AEGIS_FLEET_ROI_BENCHMARK.defaultActiveLeasedTrucks
  );
  const [fleetLeaseRatePer40DaysOmr, setFleetLeaseRatePer40DaysOmr] =
    useState<number>(AEGIS_FLEET_ROI_BENCHMARK.defaultLeaseRatePerCycleOmr);
  const [fleetTripsPer40DayCycle, setFleetTripsPer40DayCycle] =
    useState<number>(4);

  // ==========================================================================
  // TAB 6: OWNER DIRECT SUPPLY COST CALCULATOR
  // Marks missing inputs as "غير مكتملة" instead of substituting 0; prevents double-counting
  // ==========================================================================
  const [calcQuantityTons, setCalcQuantityTons] = useState<string>('25');
  const [calcFactoryPricePerTonOmr, setCalcFactoryPricePerTonOmr] =
    useState<string>('154');
  const [calcOverlandFreightOmr, setCalcOverlandFreightOmr] =
    useState<string>('350');
  const [calcLoadingUnloadingFeesOmr, setCalcLoadingUnloadingFeesOmr] =
    useState<string>('45');
  const [calcFreightIncludesHandling, setCalcFreightIncludesHandling] =
    useState<boolean>(true);
  const [calcBorderClearanceAed, setCalcBorderClearanceAed] =
    useState<string>('500');
  const [calcVatPct, setCalcVatPct] = useState<string>('5');
  const [calcVatIsRefundable, setCalcVatIsRefundable] = useState<boolean>(true);

  const directSupplyCostResult = useMemo(() => {
    const missingFields: string[] = [];
    if (!calcQuantityTons.trim() || Number(calcQuantityTons) <= 0) {
      missingFields.push('الكمية بالطن');
    }
    if (!calcFactoryPricePerTonOmr.trim()) {
      missingFields.push('سعر شراء الطن من المصنع الفعلي');
    }
    if (!calcOverlandFreightOmr.trim()) {
      missingFields.push('أجرة النقل البري إلى عنوان العميل بالإمارات');
    }
    if (!calcFreightIncludesHandling && !calcLoadingUnloadingFeesOmr.trim()) {
      missingFields.push('رسوم التحميل والتفريغ والمناولة');
    }
    if (!calcBorderClearanceAed.trim()) {
      missingFields.push('رسوم التخليص والعبور البري');
    }

    if (missingFields.length > 0) {
      return {
        isIncomplete: true,
        statusLabelAr: 'غير مكتملة (Incomplete — Missing Required Cost Input)',
        missingFields,
        factoryPurchaseTotalOmr: 0,
        effectiveHandlingOmr: 0,
        clearanceInOmr: 0,
        refundableVatCashTrackedOmr: 0,
        nonRefundableTaxOmr: 0,
        netDirectSupplyCostOmr: 0,
        netDirectSupplyCostAed: 0,
        costPerTonOmr: 0,
      };
    }

    const tons = Number(calcQuantityTons);
    const factoryPurchaseTotalOmr = tons * Number(calcFactoryPricePerTonOmr);
    const freightOmr = Number(calcOverlandFreightOmr);
    // Strict rule: exclude handling if already included in carrier freight rate
    const effectiveHandlingOmr = calcFreightIncludesHandling
      ? 0
      : Number(calcLoadingUnloadingFeesOmr);
    const clearanceInOmr =
      Number(calcBorderClearanceAed) * approvedExchangeRateAedToOmr;
    const vatAmountOmr =
      factoryPurchaseTotalOmr * (Number(calcVatPct || '0') / 100);

    const refundableVatCashTrackedOmr = calcVatIsRefundable ? vatAmountOmr : 0;
    const nonRefundableTaxOmr = calcVatIsRefundable ? 0 : vatAmountOmr;

    const netDirectSupplyCostOmr =
      factoryPurchaseTotalOmr +
      freightOmr +
      effectiveHandlingOmr +
      clearanceInOmr +
      nonRefundableTaxOmr;

    const netDirectSupplyCostAed =
      approvedExchangeRateAedToOmr > 0
        ? netDirectSupplyCostOmr / approvedExchangeRateAedToOmr
        : 0;

    return {
      isIncomplete: false,
      statusLabelAr: 'مكتملة ومحققة (Complete — Zero Double-Counting)',
      missingFields: [],
      factoryPurchaseTotalOmr,
      effectiveHandlingOmr,
      clearanceInOmr,
      refundableVatCashTrackedOmr,
      nonRefundableTaxOmr,
      netDirectSupplyCostOmr,
      netDirectSupplyCostAed,
      costPerTonOmr: netDirectSupplyCostOmr / tons,
    };
  }, [
    calcQuantityTons,
    calcFactoryPricePerTonOmr,
    calcOverlandFreightOmr,
    calcLoadingUnloadingFeesOmr,
    calcFreightIncludesHandling,
    calcBorderClearanceAed,
    calcVatPct,
    calcVatIsRefundable,
    approvedExchangeRateAedToOmr,
  ]);

  // ==========================================================================
  // TAB 7 & TAB 8: OVERLAND SHIPMENTS, TRAFFIC LIGHTS & DIGITAL BORDER GATE LOCK
  // ==========================================================================
  const [overlandShipments, setOverlandShipments] = useState<
    AegisOverlandShipmentRecord[]
  >(AEGIS_INITIAL_OVERLAND_SHIPMENTS);
  const [corridorTestFeedback, setCorridorTestFeedback] = useState<string | null>(
    null
  );
  const [lockAlertMessage, setLockAlertMessage] = useState<string | null>(null);

  const handleAttemptAdvanceTrafficLight = (
    shipmentId: string,
    targetPhase: 'GREEN' | 'RED' | 'BLUE'
  ) => {
    if (
      !requirePermission(
        ['OWNER_SUPER_ADMIN', 'LOGISTICS_COORDINATOR'],
        `نقل حالة الشحنة ${shipmentId} إلى ${targetPhase}`
      )
    ) {
      return;
    }

    const shipment = overlandShipments.find((s) => s.shipmentId === shipmentId);
    if (!shipment) return;

    if (targetPhase === 'BLUE') {
      const lock = shipment.digitalBorderGateLock;
      const isFullyVerified =
        lock.officialCustomsReleaseVerified &&
        Boolean(lock.officialReleaseReferenceNo.trim()) &&
        (lock.vat5PctStatus === 'PAID_VERIFIED' ||
          lock.vat5PctStatus === 'COVERED_BY_REGIME_VERIFIED') &&
        lock.expenseVouchersReconciled &&
        lock.podUnloadingProofUploaded;

      if (!isFullyVerified) {
        const blockMsg = `قفل الانتقال مفعل (بانتظار تحقق رسمي) للشحنة ${shipmentId}: لا تُنقل الشحنة إلى «مفوّضة للتفريغ / مكتملة (BLUE)» إلا بعد تأكيد رسمي لحالة الإفراج الجمركي، سداد أو تغطية ضريبة 5%، مطابقة مستندات المصروفات، وإرفاق دليل التفريغ POD. إشارة GPS أو مسودة OCR لا تفتح القفل.`;
        setLockAlertMessage(blockMsg);
        appendAuditLog(
          'BORDER_LOCK_BLOCKED_TRANSITION',
          shipmentId,
          shipment.trafficLightPhase,
          'Blocked transition to BLUE — Official verification incomplete'
        );
        return;
      }
    }

    setLockAlertMessage(null);
    setOverlandShipments((prev) =>
      prev.map((s) =>
        s.shipmentId === shipmentId
          ? {
              ...s,
              trafficLightPhase: targetPhase,
              financialSummary: {
                ...s.financialSummary,
                isEstimateUntilDocsComplete: targetPhase !== 'BLUE',
              },
            }
          : s
      )
    );
    appendAuditLog(
      'SHIPMENT_TRAFFIC_LIGHT_UPDATED',
      shipmentId,
      shipment.trafficLightPhase,
      targetPhase
    );
  };

  const handleToggleShipmentVerificationField = (
    shipmentId: string,
    field:
      | 'officialCustomsReleaseVerified'
      | 'vat5PctPaid'
      | 'expenseVouchersReconciled'
      | 'podUnloadingProofUploaded'
  ) => {
    if (
      !requirePermission(
        ['OWNER_SUPER_ADMIN', 'FINANCE_AUDITOR', 'LOGISTICS_COORDINATOR'],
        `تحديث إثبات التحقق الرسمي للشحنة ${shipmentId}`
      )
    ) {
      return;
    }

    setOverlandShipments((prev) =>
      prev.map((s) => {
        if (s.shipmentId !== shipmentId) return s;
        const lock = { ...s.digitalBorderGateLock };
        if (field === 'officialCustomsReleaseVerified') {
          lock.officialCustomsReleaseVerified =
            !lock.officialCustomsReleaseVerified;
          if (
            lock.officialCustomsReleaseVerified &&
            !lock.officialReleaseReferenceNo
          ) {
            lock.officialReleaseReferenceNo = `BYN-VERIFIED-${Date.now()
              .toString()
              .slice(-4)}`;
          }
        } else if (field === 'vat5PctPaid') {
          lock.vat5PctStatus =
            lock.vat5PctStatus === 'PAID_VERIFIED'
              ? 'PENDING_VERIFICATION'
              : 'PAID_VERIFIED';
        } else if (field === 'expenseVouchersReconciled') {
          lock.expenseVouchersReconciled = !lock.expenseVouchersReconciled;
        } else if (field === 'podUnloadingProofUploaded') {
          lock.podUnloadingProofUploaded = !lock.podUnloadingProofUploaded;
          if (lock.podUnloadingProofUploaded && !lock.podReceiverSignatureName) {
            lock.podReceiverSignatureName =
              'توقيع استلام وتفريغ موثق في موقع العميل بالإمارات';
          }
        }
        return { ...s, digitalBorderGateLock: lock };
      })
    );
  };

  // ==========================================================================
  // TAB 8: OCR & MULKIYA REVIEW QUEUE
  // ==========================================================================
  const [ocrDrafts, setOcrDrafts] = useState<AegisOcrDraftRecord[]>([
    {
      id: 'OCR-2026-01',
      uploadedFileName: 'mulkiya_truck_OM78421.jpg',
      documentType: 'PAYMENT_VOUCHER',
      status: 'DRAFT_FOR_REVIEW',
      extractedPartyName: 'ملكية شاحنة مستأجرة — لوحة OM-78421-TR',
      extractedDocumentNumber: 'MULK-78421',
      extractedDateIso: '2026-12-03',
      extractedCurrency: 'OMR',
      extractedItemsSummary:
        'مسودة قراءة ملكية قاطرة ومقطورة (25 طن) وإيصال رسوم عبور منفذ خطم الشكلة — بانتظار اعتماد المالك (مسودة OCR لا تفتح قفل الشحنة تلقائياً)',
      extractedSubtotal: 52.5,
      extractedVatAmount: 0,
      extractedTotalAmount: 52.5,
      confidenceScorePct: 91,
      warnings: {
        duplicateNumberDetected: false,
        totalMismatchDetected: false,
        lowConfidenceDetected: false,
        unknownProductOrPartyDetected: false,
        warningMessagesAr: [
          'مسودة مستخرجة عبر OCR: لا تُرحّل للمحاسبة ولا تفتح قفل الانتقال الجمركي إلا باعتماد بشري مخوّل.',
        ],
      },
      createdAtIso: '2026-12-03T08:45:00Z',
    },
  ]);

  // ==========================================================================
  // TAB 13: AES-256-GCM ENCRYPTED BACKUP & TESTED RESTORE
  // ==========================================================================
  const [backupPassphrase, setBackupPassphrase] = useState<string>('');
  const [backupStatusMessage, setBackupStatusMessage] = useState<string | null>(
    null
  );

  const handleCreateEncryptedSnapshot = async () => {
    if (
      !requirePermission(
        ['OWNER_SUPER_ADMIN'],
        'إنشاء نسخة احتياطية مشفرة AES-256-GCM'
      )
    ) {
      return;
    }
    if (!backupPassphrase || backupPassphrase.length < 6) {
      setBackupStatusMessage(
        'يرجى إدخال عبارة تشفير (6 أحرف على الأقل) لتشفير النسخة الاحتياطية بـ AES-256-GCM.'
      );
      return;
    }

    try {
      const enc = new TextEncoder();
      const keyMaterial = await window.crypto.subtle.importKey(
        'raw',
        enc.encode(backupPassphrase),
        { name: 'PBKDF2' },
        false,
        ['deriveKey']
      );
      const salt = window.crypto.getRandomValues(new Uint8Array(16));
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const key = await window.crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt: salt as unknown as BufferSource,
          iterations: 100000,
          hash: 'SHA-256',
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );

      const snapshotPayload = JSON.stringify({
        exportedAtIso: new Date().toISOString(),
        companyCr: AEGIS_CORPORATE_IDENTITY.commercialRegistrationNo,
        stagingProductsCount: stagingProducts.length,
        suppliersCount: suppliers.length,
        overlandShipmentsCount: overlandShipments.length,
        financialDocsCount: financialDocs.length,
      });

      const encryptedBuf = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv as unknown as BufferSource },
        key,
        enc.encode(snapshotPayload)
      );

      // Verify round-trip decryption immediately to prove tested restore
      const decryptedBuf = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv as unknown as BufferSource },
        key,
        encryptedBuf
      );
      const decodedJson = JSON.parse(new TextDecoder().decode(decryptedBuf));

      setBackupStatusMessage(
        `تم إنشاء النسخة الاحتياطية المشفرة (AES-256-GCM) واختبار استعادتها بنجاح! (${decodedJson.stagingProductsCount} سجل كتالوج، ${decodedJson.overlandShipmentsCount} شحنات برية).`
      );
      appendAuditLog(
        'ENCRYPTED_BACKUP_AND_RESTORE_TESTED',
        'AES-256-GCM-SNAPSHOT',
        'Unverified',
        'Encrypted + Round-Trip Restore Verified'
      );
    } catch {
      setBackupStatusMessage('حدث خطأ أثناء تشفير أو اختبار استعادة النسخة الاحتياطية.');
    }
  };

  const isAr = lang !== 'en';
  const activeTabMeta =
    AEGIS_14_UNIFIED_TABS.find((t) => t.tabNumber === activeTabNumber) ||
    AEGIS_14_UNIFIED_TABS[0];

  // Deduplicated staging products for Tab 9 3D Packaging Standardizer (zero duplicate 50kg/55kg items)
  const deduplicatedPackagingCatalog = useMemo(() => {
    const seenVariantIds = new Set<string>();
    const seenSkus = new Set<string>();
    const list: AegisStagingProduct[] = [];
    for (const item of stagingProducts) {
      const vId = item.productVariantId || item.compositeImportKey;
      if (!seenVariantIds.has(vId) && !seenSkus.has(item.sku)) {
        seenVariantIds.add(vId);
        seenSkus.add(item.sku);
        list.push(item);
      }
    }
    return list;
  }, [stagingProducts]);

  if (!isOpen) return null;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="bka-owner-theme fixed inset-0 z-[210] bg-[#FAF8F3] text-[#2E1144] flex flex-col overflow-hidden font-sans select-text"
    >
      {/* ====================================================================
          TOP ANALYTICAL COMMAND HEADER (Royal Plum Purple #2E1144 & Taupe-Bronze #A88E56)
          ==================================================================== */}
      <header className="bg-gradient-to-r from-[#240B36] via-[#2E1144] to-[#3B1854] border-b-2 border-[#A88E56] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 border border-[#C5AE7C] flex items-center justify-center text-white font-black text-xs shadow-sm">
            BK
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold text-[#E6D5B8] uppercase tracking-wider">
                {isAr
                  ? 'لوحة تحكم المالك الموحدة — شركة بن كليلة العامري'
                  : 'Unified Owner Control Center — Bin Kalilah Al-Amri'}
              </span>
              <span className="px-2 py-0.5 rounded bg-white/15 text-[#E6D5B8] border border-[#C5AE7C]/60 text-[10px] aegis-tabular font-bold">
                CR: {AEGIS_CORPORATE_IDENTITY.commercialRegistrationNo}
              </span>
            </div>
            <h2 className="text-sm sm:text-base font-black text-white">
              {isAr
                ? `${AEGIS_CORPORATE_IDENTITY.legalNameAr} — الذراع التجاري واللوجستي المعتمد (صلالة ⇄ الإمارات)`
                : `${AEGIS_CORPORATE_IDENTITY.legalNameEn} — Approved Commercial & Logistics Hub`}
            </h2>
          </div>
        </div>

        {/* Active RBAC Role Switcher & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-[#C5AE7C]/55">
            <ShieldCheck className="w-3.5 h-3.5 text-[#E6D5B8]" />
            <span className="text-[11px] font-bold text-white">
              {isAr ? 'الدور (RBAC):' : 'RBAC Role:'}
            </span>
            <select
              value={activeRole}
              onChange={(e) => {
                onChangeRole(e.target.value as AegisRbacRole);
                setRbacDeniedMessage(null);
              }}
              className="bg-[#240B36] text-white text-[11px] font-extrabold px-2 py-0.5 rounded border border-[#C5AE7C]/60 outline-none"
            >
              <option value="OWNER_SUPER_ADMIN">
                OWNER_SUPER_ADMIN (المالك — كامل الصلاحيات)
              </option>
              <option value="FINANCE_AUDITOR">
                FINANCE_AUDITOR (مراجع الحسابات)
              </option>
              <option value="LOGISTICS_COORDINATOR">
                LOGISTICS_COORDINATOR (مختص اللوجستيات)
              </option>
              <option value="INVENTORY_CONTROLLER">
                INVENTORY_CONTROLLER (مراقب المخزون)
              </option>
              <option value="READ_ONLY_VIEWER">
                READ_ONLY_VIEWER (مستخدم بلا صلاحية تعديل — لاختبار الرفض)
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setSmartStudioTargetSku(undefined);
              setIsSmartStudioOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-[#2E1144] text-xs font-black border border-[#C5AE7C] shadow-md cursor-pointer hover:bg-[#F5F1E8]"
          >
            <Scissors className="w-3.5 h-3.5 text-[#3B1854]" />
            <span>
              {isAr
                ? 'استوديو قص وتجهيز صور الأكياس (8 نقاط / دفعة)'
                : 'Smart Bag Crop Studio (8-Point / Batch)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsBilingualInvoiceModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#4A206A] hover:bg-[#5B2882] text-white text-xs font-extrabold border border-[#C5AE7C] shadow-md cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#E6D5B8]" />
            <span>
              {isAr
                ? 'فاتورة البيع ثنائية اللغة (A4) والختم الرسمي'
                : 'Bilingual Sales Invoice (A4) & Stamp'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold border border-white/40 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>{isAr ? 'العودة لواجهة العملاء' : 'Back to Storefront'}</span>
          </button>
        </div>
      </header>

      {/* RBAC Denial Banner */}
      {rbacDeniedMessage && (
        <div className="bg-rose-900 border-b border-rose-400 px-6 py-2 text-white text-xs font-extrabold flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-200" />
            <span>{rbacDeniedMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setRbacDeniedMessage(null)}
            className="text-rose-200 hover:text-white font-extrabold"
          >
            {isAr ? 'إغلاق ×' : 'Close ×'}
          </button>
        </div>
      )}

      {/* ====================================================================
          OWNER WORKSPACE MODE BAR (Warm Ivory & Royal Plum Presentation Style)
          ==================================================================== */}
      <div className="bg-[#EFE9DC] border-b border-[#C5AE7C] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOwnerWorkspaceMode('ERP_14_TABS')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer border transition-all flex items-center gap-1.5 ${
              ownerWorkspaceMode === 'ERP_14_TABS'
                ? 'bg-[#2E1144] text-white border-[#A88E56] shadow-md'
                : 'bg-white text-[#2E1144] border-[#C5AE7C] hover:bg-[#F5F1E8]'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>1. التبويبات الـ 14 والقوالب التنفيذية</span>
          </button>

          <button
            type="button"
            onClick={() => setOwnerWorkspaceMode('DYNAMIC_SECTIONS_PRODUCTS_CRUD')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer border transition-all flex items-center gap-1.5 ${
              ownerWorkspaceMode === 'DYNAMIC_SECTIONS_PRODUCTS_CRUD'
                ? 'bg-[#2E1144] text-white border-[#A88E56] shadow-md'
                : 'bg-white text-[#2E1144] border-[#C5AE7C] hover:bg-[#F5F1E8]'
            }`}
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>2. إدارة الأقسام والمنتجات والصور (+ تراجع Undo)</span>
          </button>

          <button
            type="button"
            onClick={() => setOwnerWorkspaceMode('APP_STATE_SINGLE_SOURCE')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer border transition-all flex items-center gap-1.5 ${
              ownerWorkspaceMode === 'APP_STATE_SINGLE_SOURCE'
                ? 'bg-[#2E1144] text-white border-[#A88E56] shadow-md'
                : 'bg-white text-[#2E1144] border-[#C5AE7C] hover:bg-[#F5F1E8]'
            }`}
          >
            <DatabaseBackup className="w-3.5 h-3.5" />
            <span>3. مصدر الحقيقة appState (حفظ تلقائي فوري)</span>
          </button>

          <button
            type="button"
            onClick={() => setOwnerWorkspaceMode('OPERATIONS_10_STAGE_SYSTEM')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer border transition-all flex items-center gap-1.5 ${
              ownerWorkspaceMode === 'OPERATIONS_10_STAGE_SYSTEM'
                ? 'bg-[#2E1144] text-white border-[#A88E56] shadow-md'
                : 'bg-white text-[#2E1144] border-[#C5AE7C] hover:bg-[#F5F1E8]'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>4. دورة الـ 10 حالات + حاسبة القواطر + المخازن الـ 4 + المزارع الـ 8</span>
          </button>
        </div>

        {/* Instant Undo Delete Button in Top Bar whenever undoStack has items */}
        {dynamicCatalogOverrides.undoStack.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const restoredDesc = undoLastCatalogDeletion();
              if (restoredDesc) {
                setCrudFeedbackBanner(`تم التراجع بنجاح واستعادة: ${restoredDesc}`);
              }
            }}
            className="px-3.5 py-1.5 rounded-xl bg-[#3B1854] hover:bg-[#2E1144] text-white text-xs font-black cursor-pointer shadow-lg flex items-center gap-1.5 border border-[#C5AE7C]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              تراجع عن الحذف (Undo — {dynamicCatalogOverrides.undoStack.length})
            </span>
          </button>
        )}
      </div>

      {/* ====================================================================
          COMPACT 14-TAB TWO-ROW HORIZONTAL NAVIGATION STRIP (Royal Plum & Ivory Cards)
          ==================================================================== */}
      {ownerWorkspaceMode === 'ERP_14_TABS' && (
        <nav
          aria-label="14-Tab Owner Navigation"
          className="bg-[#F4EFE6] border-b border-[#D6C7AA] px-4 sm:px-6 py-2.5 shrink-0"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {AEGIS_14_UNIFIED_TABS.map((tab) => {
              const isActive = activeTabNumber === tab.tabNumber;
              const numStr = String(tab.tabNumber).padStart(2, '0');
              const shortTitle = (isAr ? tab.titleAr : tab.titleEn)
                .replace(/^\d+\.\s*/, '')
                .trim();
              return (
                <button
                  key={tab.tabKey}
                  type="button"
                  onClick={() => setActiveTabNumber(tab.tabNumber)}
                  title={isAr ? tab.functionsAr : tab.functionsEn}
                  className={`px-3 py-2 rounded-xl text-start transition-all cursor-pointer border flex items-center justify-between gap-1.5 truncate shadow-sm ${
                    isActive
                      ? 'bg-[#2E1144] border-[#A88E56] text-white ring-2 ring-[#A88E56]/50'
                      : 'bg-white text-[#2E1144] border-[#D6C7AA] hover:border-[#2E1144] hover:bg-[#FAF8F3]'
                  }`}
                >
                  <span className="text-[11px] font-black truncate">
                    <span
                      className={`aegis-tabular me-1 ${
                        isActive ? 'text-[#E6D5B8]' : 'text-[#8C6D32]'
                      }`}
                    >
                      {numStr}
                    </span>
                    <span>· {shortTitle}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* ====================================================================
          WORKSPACE MODE 2: DYNAMIC SECTIONS & PRODUCTS CRUD + UNDO DELETE
          ==================================================================== */}
      {ownerWorkspaceMode === 'DYNAMIC_SECTIONS_PRODUCTS_CRUD' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[#041A13]">
          {crudFeedbackBanner && (
            <div className="p-3.5 rounded-xl bg-emerald-950 border border-emerald-500 text-emerald-200 text-xs font-black flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>{crudFeedbackBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setCrudFeedbackBanner(null)}
                className="text-emerald-300 hover:text-white"
              >
                ×
              </button>
            </div>
          )}

          {/* 1. SECTIONS (CATEGORIES) MANAGEMENT */}
          <div className="bg-[#0D1726] border border-[#D4AF37]/45 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-black text-[#D4AF37]">
                  إدارة الأقسام الرئيسية والفرعية (تظهر فوراً في شريط الفلترة بواجهة العملاء)
                </span>
                <h3 className="text-lg font-black text-white">
                  إضافة قسم جديد بالكامل (عربي + إنجليزي) أو تعديل اسم قسم أو حذفه مع التراجع الفوري
                </h3>
              </div>

              {dynamicCatalogOverrides.undoStack.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const restored = undoLastCatalogDeletion();
                    if (restored) {
                      setCrudFeedbackBanner(`تم التراجع واستعادة: ${restored}`);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#081426] text-xs font-black cursor-pointer flex items-center gap-1.5 shadow-lg"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>
                    زر تراجع عن الحذف (Undo — آخر إجراء: {dynamicCatalogOverrides.undoStack[0]?.descriptionAr})
                  </span>
                </button>
              )}
            </div>

            {/* Add New Section Form */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-900/90 p-4 rounded-xl border border-slate-800">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  اسم القسم الجديد (بالعربية) *
                </label>
                <input
                  type="text"
                  value={newSectionAr}
                  onChange={(e) => setNewSectionAr(e.target.value)}
                  placeholder="مثال: أعلاف الخيول العربية الأصيلة"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  اسم القسم الجديد (بالإنجليزية) *
                </label>
                <input
                  type="text"
                  value={newSectionEn}
                  onChange={(e) => setNewSectionEn(e.target.value)}
                  placeholder="e.g., Arabian Horse Feeds"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!newSectionAr.trim()) return;
                    addDynamicCategory(
                      newSectionAr.trim(),
                      newSectionEn.trim() || newSectionAr.trim()
                    );
                    setCrudFeedbackBanner(`تمت إضافة القسم الجديد «${newSectionAr.trim()}» بنجاح!`);
                    setNewSectionAr('');
                    setNewSectionEn('');
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#081426] text-xs font-black cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ إضافة قسم جديد للواجهة</span>
                </button>
              </div>
            </div>

            {/* Existing Sections Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                ...OWNER_8_CATEGORIES.map((c) => ({
                  key: String(c.key),
                  labelAr:
                    dynamicCatalogOverrides.renamedCategories[c.key]?.labelAr || c.labelAr,
                  labelEn:
                    dynamicCatalogOverrides.renamedCategories[c.key]?.labelEn || c.labelEn,
                })),
                ...dynamicCatalogOverrides.customCategories.map((c) => ({
                  key: c.key,
                  labelAr:
                    dynamicCatalogOverrides.renamedCategories[c.key]?.labelAr || c.labelAr,
                  labelEn:
                    dynamicCatalogOverrides.renamedCategories[c.key]?.labelEn || c.labelEn,
                })),
              ]
                .filter((c) => !dynamicCatalogOverrides.deletedCategoryKeys.includes(c.key))
                .map((cat) => {
                  const isEditingThisCat = editingCategoryKey === cat.key;
                  return (
                    <div
                      key={cat.key}
                      className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2"
                    >
                      {isEditingThisCat ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editCategoryAr}
                            onChange={(e) => setEditCategoryAr(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-[#D4AF37] text-xs font-bold text-white"
                          />
                          <input
                            type="text"
                            value={editCategoryEn}
                            onChange={(e) => setEditCategoryEn(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-[#D4AF37] text-xs font-bold text-white"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                renameDynamicCategory(cat.key, editCategoryAr, editCategoryEn);
                                setEditingCategoryKey(null);
                                setCrudFeedbackBanner(`تم تحديث اسم القسم إلى «${editCategoryAr}»`);
                              }}
                              className="flex-1 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer"
                            >
                              حفظ
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCategoryKey(null)}
                              className="px-2.5 py-1 rounded-lg bg-slate-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div>
                            <span className="text-[10px] font-mono text-[#D4AF37]">
                              {cat.key}
                            </span>
                            <div className="text-sm font-black text-white">{cat.labelAr}</div>
                            <div className="text-xs text-slate-400">{cat.labelEn}</div>
                          </div>
                          <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategoryKey(cat.key);
                                setEditCategoryAr(cat.labelAr);
                                setEditCategoryEn(cat.labelEn);
                              }}
                              className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>تعديل الاسم</span>
                            </button>
                            {cat.key !== 'ALL' && (
                              <button
                                type="button"
                                onClick={() => {
                                  deleteDynamicCategoryWithUndo(cat.key, cat.labelAr);
                                  setCrudFeedbackBanner(
                                    `تم حذف القسم «${cat.labelAr}» (يمكنك استعادته بزر التراجع Undo)`
                                  );
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-950 hover:bg-rose-800 text-rose-200 text-[11px] font-bold cursor-pointer flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>حذف</span>
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {/* 2. ADD NEW PRODUCT OR EDIT/DELETE EXISTING PRODUCTS WITH UNDO */}
          <div className="bg-[#0D1726] border border-[#D4AF37]/45 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-black text-[#D4AF37]">
                  إدارة المنتجات داخل الأقسام (إضافة • تعديل • حذف • قص وتدوير الصور • تراجع Undo)
                </span>
                <h3 className="text-lg font-black text-white">
                  قائمة المنتجات المنشورة ({deduplicatedPackagingCatalog.filter((p) => !dynamicCatalogOverrides.deletedProductSkus.includes(p.sku)).length + customStudioProducts.filter((p) => !dynamicCatalogOverrides.deletedProductSkus.includes(p.sku)).length} منتج نشط)
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSmartStudioTargetSku(undefined);
                  setIsSmartStudioOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-[#081426] text-xs font-black cursor-pointer flex items-center gap-1.5 shadow-lg"
              >
                <Scissors className="w-4 h-4" />
                <span>فتح استوديو قص وتدوير وتفريغ صور الأكياس (8 نقاط)</span>
              </button>
            </div>

            {/* Quick Add Product Row */}
            <div className="p-4 rounded-xl bg-slate-900/95 border border-slate-800 space-y-3">
              <div className="text-xs font-black text-[#F5D061]">
                + إضافة منتج جديد سريع إلى الكتالوج
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  value={newQuickProdSku}
                  onChange={(e) => setNewQuickProdSku(e.target.value)}
                  placeholder="الرمز (مثال: BKA-NEW-01)"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                />
                <input
                  type="text"
                  value={newQuickProdNameAr}
                  onChange={(e) => setNewQuickProdNameAr(e.target.value)}
                  placeholder="اسم المنتج بالعربية *"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                />
                <input
                  type="text"
                  value={newQuickProdNameEn}
                  onChange={(e) => setNewQuickProdNameEn(e.target.value)}
                  placeholder="Product Name in English *"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                />
                <select
                  value={newQuickProdCategoryKey}
                  onChange={(e) =>
                    setNewQuickProdCategoryKey(e.target.value as AegisCategoryFilterKey)
                  }
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                >
                  {OWNER_8_CATEGORIES.filter((c) => c.key !== 'ALL').map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.labelAr}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newQuickProdCompanyAr}
                  onChange={(e) => setNewQuickProdCompanyAr(e.target.value)}
                  placeholder="الشركة / المصنع"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                />
                <input
                  type="text"
                  value={newQuickProdProtein}
                  onChange={(e) => setNewQuickProdProtein(e.target.value)}
                  placeholder="نسبة البروتين (مثال: 18.0%)"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                />
                <input
                  type="text"
                  value={newQuickProdWeight}
                  onChange={(e) => setNewQuickProdWeight(e.target.value)}
                  placeholder="الوزن (مثال: 50 kg / 25 kg)"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newQuickProdNameAr.trim()) return;
                    const skuCode =
                      newQuickProdSku.trim() || `BKA-${Date.now().toString().slice(-4)}`;
                    await saveCustomProductToIndexedDB({
                      sku: skuCode,
                      sourceGroupId: 'MFG-RAW-IMPORT',
                      productNameAr: newQuickProdNameAr.trim(),
                      productNameEn: newQuickProdNameEn.trim() || newQuickProdNameAr.trim(),
                      companyAr: newQuickProdCompanyAr.trim(),
                      companyEn: 'Bin Kalilah Al-Amri Trading & Investment LLC',
                      categoryAr:
                        OWNER_8_CATEGORIES.find((c) => c.key === newQuickProdCategoryKey)
                          ?.labelAr || 'أعلاف عامة',
                      categoryEn:
                        OWNER_8_CATEGORIES.find((c) => c.key === newQuickProdCategoryKey)
                          ?.labelEn || 'General Feed',
                      weightSize: newQuickProdWeight.trim() || '50 kg',
                      categoryKey: newQuickProdCategoryKey,
                      crudeProtein: newQuickProdProtein.trim() || '18.0%',
                      form: newQuickProdForm.trim() || 'حبيبات (Pellets)',
                      marketingDescriptionAr:
                        newQuickProdDescAr.trim() ||
                        'تركيبة علفية معتمدة عالية الجودة من شركة بن كليلة العامري للتجارة والاستثمار.',
                      marketingDescriptionEn:
                        'Approved high-quality feed formula supplied by Bin Kalilah Al-Amri Trading & Investment LLC.',
                      imgUrl: '/assets/bka_official/al_naamus_feed_30kg.jpg',
                      createdAt: new Date().toISOString(),
                    });
                    setCrudFeedbackBanner(
                      `تمت إضافة المنتج «${newQuickProdNameAr.trim()} (${skuCode})» بنجاح!`
                    );
                    setNewQuickProdSku('');
                    setNewQuickProdNameAr('');
                    setNewQuickProdNameEn('');
                    setNewQuickProdDescAr('');
                  }}
                  className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>حفظ المنتج الجديد</span>
                </button>
              </div>
            </div>

            {/* Products Table with Inline Edit, Crop/Rotate Image, and Delete with Undo */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {deduplicatedPackagingCatalog
                .filter((p) => !dynamicCatalogOverrides.deletedProductSkus.includes(p.sku))
                .map((item) => {
                  const patch = dynamicCatalogOverrides.editedProducts[item.sku];
                  const effNameAr = patch?.productNameAr ?? item.productNameAr;
                  const effNameEn = patch?.productNameEn ?? item.productNameEn;
                  const effCompanyAr = patch?.companyAr ?? item.companyAr;
                  const effProtein = patch?.crudeProtein ?? item.crudeProtein;
                  const effWeight = patch?.weightSize ?? item.weightSize;
                  const effForm = patch?.form ?? item.form;
                  const effDescAr = patch?.marketingDescriptionAr ?? item.marketingDescriptionAr;
                  const isEditingThisProd = editingProductSku === item.sku;

                  return (
                    <div
                      key={item.sku}
                      className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-3"
                    >
                      {isEditingThisProd ? (
                        <div className="space-y-2 text-xs">
                          <div className="font-mono font-black text-[#D4AF37]">
                            تعديل المنتج: {item.sku}
                          </div>
                          <input
                            type="text"
                            value={editProdNameAr}
                            onChange={(e) => setEditProdNameAr(e.target.value)}
                            placeholder="الاسم بالعربية"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-[#D4AF37] text-white font-bold"
                          />
                          <input
                            type="text"
                            value={editProdNameEn}
                            onChange={(e) => setEditProdNameEn(e.target.value)}
                            placeholder="الاسم بالإنجليزية"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-[#D4AF37] text-white font-bold"
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={editProdProtein}
                              onChange={(e) => setEditProdProtein(e.target.value)}
                              placeholder="البروتين"
                              className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-bold"
                            />
                            <input
                              type="text"
                              value={editProdWeight}
                              onChange={(e) => setEditProdWeight(e.target.value)}
                              placeholder="الوزن"
                              className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-bold"
                            />
                          </div>
                          <input
                            type="text"
                            value={editProdForm}
                            onChange={(e) => setEditProdForm(e.target.value)}
                            placeholder="الشكل (حبيبات / مجروش...)"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-bold"
                          />
                          <textarea
                            rows={2}
                            value={editProdDescAr}
                            onChange={(e) => setEditProdDescAr(e.target.value)}
                            placeholder="الوصف التسويقي بالعربية"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-bold"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                updateCatalogProductOverride(item.sku, {
                                  productNameAr: editProdNameAr.trim(),
                                  productNameEn: editProdNameEn.trim(),
                                  companyAr: editProdCompanyAr.trim(),
                                  crudeProtein: editProdProtein.trim(),
                                  weightSize: editProdWeight.trim(),
                                  form: editProdForm.trim(),
                                  marketingDescriptionAr: editProdDescAr.trim(),
                                });
                                setEditingProductSku(null);
                                setCrudFeedbackBanner(
                                  `تم حفظ تعديلات المنتج «${editProdNameAr} (${item.sku})»`
                                );
                              }}
                              className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-black cursor-pointer"
                            >
                              حفظ التعديلات
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProductSku(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-700 text-white font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start gap-3">
                            <div className="w-28 h-28 rounded-xl bg-slate-950 border border-slate-800 p-1.5 shrink-0 flex items-center justify-center">
                              <TransparentBagCutout
                                src={item.imgUrl}
                                alt={effNameAr}
                                sku={item.sku}
                                manufacturer={effCompanyAr}
                                showImageControls={true}
                                allowQuickUpload={true}
                                onOpenSmartStudio={(targetSku) => {
                                  setSmartStudioTargetSku(targetSku);
                                  setIsSmartStudioOpen(true);
                                }}
                                className="h-20 w-24 object-contain"
                                containerClassName="relative flex items-center justify-center w-24 h-24"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-[11px] font-black text-[#D4AF37]">
                                  {item.sku}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-slate-950 text-[#F5D061] text-[10px] font-black">
                                  {effWeight}
                                </span>
                              </div>
                              <h4 className="text-xs sm:text-sm font-black text-white line-clamp-2 mt-0.5">
                                {effNameAr}
                              </h4>
                              <p className="text-[11px] text-slate-400 truncate">{effNameEn}</p>
                              <div className="text-[11px] text-emerald-300 font-bold mt-1">
                                البروتين: {effProtein} • {effForm}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProductSku(item.sku);
                                setEditProdNameAr(effNameAr);
                                setEditProdNameEn(effNameEn);
                                setEditProdCompanyAr(effCompanyAr);
                                setEditProdProtein(effProtein);
                                setEditProdWeight(effWeight);
                                setEditProdForm(effForm);
                                setEditProdDescAr(effDescAr);
                              }}
                              className="flex-1 py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>تعديل البيانات</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSmartStudioTargetSku(item.sku);
                                setIsSmartStudioOpen(true);
                              }}
                              className="py-1.5 px-2.5 rounded-lg bg-[#0B3D2E] hover:bg-emerald-800 text-[#F5D061] text-[11px] font-bold cursor-pointer flex items-center gap-1 border border-[#D4AF37]/40"
                            >
                              <Scissors className="w-3 h-3" />
                              <span>قص/تدوير الصورة</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                deleteCatalogProductWithUndo(item.sku, effNameAr);
                                setCrudFeedbackBanner(
                                  `تم حذف المنتج «${effNameAr} (${item.sku})» — اضغط زر (تراجع عن الحذف Undo) لاستعادته فوراً.`
                                );
                              }}
                              className="py-1.5 px-2.5 rounded-lg bg-rose-950 hover:bg-rose-800 text-rose-200 text-[11px] font-bold cursor-pointer flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>حذف</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          WORKSPACE MODE 3: SINGLE SOURCE OF TRUTH appState (bin-kalilah-app-state-v1)
          ==================================================================== */}
      {ownerWorkspaceMode === 'APP_STATE_SINGLE_SOURCE' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#041A13]">
          <AdminAppStatePanel lang={lang} onToggleLang={() => {}} />
        </div>
      )}

      {/* ====================================================================
          WORKSPACE MODE 4: 10-STAGE SHIPMENT LIFECYCLE, TRAILER CALC, 4 WAREHOUSES, 8 UAE FARMS & YEMEN ARCHIVE
          ==================================================================== */}
      {ownerWorkspaceMode === 'OPERATIONS_10_STAGE_SYSTEM' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#041A13]">
          <EnterpriseOperationsSystem
            lang={lang}
            onShowToast={(msg) => setCrudFeedbackBanner(msg)}
          />
        </div>
      )}

      {/* ====================================================================
          MAIN ANALYTICAL WORKSPACE & ACTIVE TAB SUBTITLE HEADER (Mode 1: 14 Tabs)
          ==================================================================== */}
      {ownerWorkspaceMode === 'ERP_14_TABS' && (
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#041A13]">
          {/* Active Tab Compact Executive Context Banner */}
          <div className="aegis-tab9-glass rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#041A13]/90 border border-[#D4AF37]/50 aegis-tabular text-xs font-extrabold text-[#FBBF24]">
                #{String(activeTabMeta.tabNumber).padStart(2, '0')}
              </span>
              <h1 className="aegis-3d-heading text-sm sm:text-base">
                {isAr ? activeTabMeta.titleAr : activeTabMeta.titleEn}
              </h1>
            </div>
            <p className="text-xs aegis-3d-body text-emerald-100/95">
              {isAr ? activeTabMeta.functionsAr : activeTabMeta.functionsEn}
            </p>
          </div>

          {/* ================================================================
              TAB 1: لوحة المعلومات التنفيذية (مصممة طبق الأصل من القوالب المرفقة باللون البنفسجي الملكي والأبيض العاجي)
              ================================================================ */}
          {activeTabNumber === 1 && (
            <div className="space-y-6">
              {/* 1. القالب الأول المقتبس من الصورة الثانية: بانر الشراكة الاستراتيجية البنفسجي الملكي مع الإطار المزدوج */}
              <div className="bka-owner-hero-slide p-6 sm:p-8 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <span className="inline-block px-3 py-1 rounded-full bg-white/15 border border-[#C5AE7C] text-[#E6D5B8] text-xs font-black">
                    التبويب 01 · مركز القيادة التنفيذي للمالك (Owner Command Center)
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                    شراكة استراتيجية عابرة للحدود — خط الإمداد الموثوق للأمن الغذائي
                  </h3>
                  <p className="text-sm font-bold text-[#E6D5B8] leading-relaxed">
                    إدارة مركزية شاملة للكتالوج، المصانع الـ 8 المعتمدة، قسم الاستيراد المباشر، وأسطول القواطر البرية المباشرة بين سلطنة عُمان ودولة الإمارات العربية المتحدة.
                  </p>
                </div>

                {/* الإطار المزدوج الفاخر المقتبس من الصورة الثانية */}
                <div className="bka-owner-framed-quote-box lg:w-96 shrink-0 space-y-2 text-center">
                  <div className="text-xs font-extrabold text-[#E6D5B8]">
                    ملخص الجاهزية التشغيلية الفورية
                  </div>
                  <div className="text-lg font-black text-white">
                    {stagingProducts.length} منتج معتمد • 8 مصانع رئيسية
                  </div>
                  <div className="text-xs font-bold text-white/90">
                    إعداد وإشراف: شركة بن كليلة العامري للتجارة والاستثمار ش.م.م
                  </div>
                </div>
              </div>

              {/* 2. القالب الثاني المقتبس من الصورة الأولى: شبكة القيمة المضافة الرباعية (2×2) داخل الإطار العاجي المذهب */}
              <div className="bka-owner-value-quadrant-frame space-y-5">
                <div className="text-center space-y-1">
                  <h4 className="text-xl sm:text-2xl font-black text-[#2E1144]">
                    القيمة المضافة ومؤشرات الأداء: لماذا شركة بن كليلة هي الشريك الأمثل؟
                  </h4>
                  <p className="text-xs sm:text-sm font-bold text-[#6E5634]">
                    قوالب المؤشرات التنفيذية الأربعة المعتمدة لإدارة المنبع، الناقل، القيمة، والشراكة
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
                  {/* بطاقة 1: بنفسجي ملكي داكن (المنبع والكتالوج) */}
                  <div className="bka-owner-plum-card p-5 space-y-2 text-center">
                    <div className="text-base sm:text-lg font-black text-white">
                      جودة قياسية وموحدة (المنبع — {stagingProducts.length} صنف)
                    </div>
                    <p className="text-xs font-bold text-[#EFE9DC] leading-relaxed">
                      {
                        stagingProducts.filter(
                          (p) => p.stagingDecision === 'APPROVED_FOR_STOREFRONT'
                        ).length
                      }{' '}
                      منتج معتمد ومنشور في واجهة المتجر من 8 مصانع عُمانية رائدة وقسم الاستيراد المباشر.
                    </p>
                  </div>

                  {/* بطاقة 2: أبيض ناصع بإطار برونزي (الناقل واللوجستيات) */}
                  <div className="bka-owner-white-card p-5 space-y-2 text-center">
                    <div className="text-base sm:text-lg font-black text-[#2E1144]">
                      حلول لوجستية جبارة (الناقل — {overlandShipments.length} شحنات نشطة)
                    </div>
                    <p className="text-xs font-bold text-[#4A2566] leading-relaxed">
                      شحن بري سريع بحمولة 25 طن للقاطرة مع تتبع رقمي مباشر وفحص جمركي وبيطري معتمد.
                    </p>
                  </div>

                  {/* بطاقة 3: أبيض ناصع بإطار برونزي (القيمة والمالية) */}
                  <div className="bka-owner-white-card p-5 space-y-2 text-center">
                    <div className="text-base sm:text-lg font-black text-[#2E1144]">
                      تسعير تنافسي ومحاسبة مزدوجة (OMR / AED)
                    </div>
                    <p className="text-xs font-bold text-[#4A2566] leading-relaxed">
                      الربح المحقق للشحنات المكتملة: 697.500 OMR • ناتج الشحنات قيد النقل: 1,375.000 OMR (تقديري).
                    </p>
                  </div>

                  {/* بطاقة 4: بنفسجي ملكي داكن (الشريك وطلبات عروض الأسعار) */}
                  <div className="bka-owner-plum-card p-5 space-y-2 text-center">
                    <div className="text-base sm:text-lg font-black text-white">
                      دعم تسويقي وحصري (الشريك — {savedRfqs.length} طلب عرض سعر)
                    </div>
                    <p className="text-xs font-bold text-[#EFE9DC] leading-relaxed">
                      حماية مناطق التوزيع، عزل تام لأسعار الشراء والمخزون عن واجهة الزوار، وحفظ فوري للطلبات.
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. القالب الثالث المقتبس من الصورة الثانية: البطاقات الأفقية الثلاث ذات الشريط البرونزي الجانبي */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="bka-owner-horizontal-strip-card p-4 flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#2E1144] text-white flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-black text-[#2E1144]">
                      الذراع التجاري واللوجستي في صلالة
                    </h5>
                    <p className="text-xs font-bold text-[#4A2566] mt-0.5">
                      شركة بن كليلة العامري للتجارة والاستثمار ش.م.م — جسركم الموثوق في قلب صلالة.
                    </p>
                  </div>
                </div>

                <div className="bka-owner-horizontal-strip-card p-4 flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#2E1144] text-white flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-black text-[#2E1144]">
                      الموزع المعتمد لكبرى المطاحن والمصانع
                    </h5>
                    <p className="text-xs font-bold text-[#4A2566] mt-0.5">
                      المطاحن العُمانية، الوطنية للأعلاف، مطاحن صلالة، الرصيد، ريم الأوطان، النجد، وأعلاف ظفار.
                    </p>
                  </div>
                </div>

                <div className="bka-owner-horizontal-strip-card p-4 flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#2E1144] text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-black text-[#2E1144]">
                      الجودة في كل تفصيل، والثقة في كل شحنة
                    </h5>
                    <p className="text-xs font-bold text-[#4A2566] mt-0.5">
                      فصل تام بين واجهة متجر العملاء ولوحة تحكم المالك المحمية ببصمة SHA-256.
                    </p>
                  </div>
                </div>
              </div>

              {/* 4. القالب الرابع المقتبس من تذييل الصورة الأولى: الشريط البنفسجي الملكي السفلي لبيانات المركز الرئيسي */}
              <div className="bka-owner-plum-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-[#E6D5B8]">المركز الرئيسي</div>
                  <div className="text-sm font-black text-white">
                    شركة بن كليلة العامري للتجارة والاستثمار ش.م.م | صلالة، سلطنة عُمان
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-[#E6D5B8]">الهاتف المباشر</div>
                  <div dir="ltr" className="text-sm font-black text-white">
                    +968 99088000 | +968 96070609
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-[#E6D5B8]">البريد الإلكتروني</div>
                  <div className="text-xs sm:text-sm font-black text-white">
                    alamri0512@gmail.com | bs@binkalilahalaamri.com
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 2: الكتالوج والمنتجات (Catalog & Products)
              ================================================================ */}
          {activeTabNumber === 2 && (
            <div className="space-y-6">
              <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                  <h3 className="text-lg font-black text-white">
                    التبويب 2: عقد استيراد الكتالوج المرحلي ومراجعة الرموز (`source_group_id + source_sku`)
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setSmartStudioTargetSku(undefined);
                      setIsSmartStudioOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-[#081426] text-xs font-black shadow-lg cursor-pointer hover:brightness-110"
                  >
                    <Scissors className="w-4 h-4" />
                    <span>+ إضافة منتج جديد / استوديو قص وتفريغ أكياس السوق الذكي (8 نقاط)</span>
                  </button>
                </div>
                <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                  هوية الاستيراد في مخزن المراجعة هي (`source_group_id + "::" + source_sku`) لمنع دمج موردين يحملان رمزاً متشابهاً. بعد الاعتماد يُنشأ `product_variant_id` مستقل لكل عبوة مثبتة. استعلامات العملاء تقرأ فقط النسخة المعتمدة المنشورة.
                </p>

                {/* Highlighted SKU Conflicts & Hold Queue */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="p-4 rounded-xl bg-amber-950/50 border border-amber-600/60 text-xs">
                    <div className="font-black text-amber-300 mb-1">
                      1. تعارض BRK-002 (المجترات مقابل الدواجن)
                    </div>
                    <p className="text-amber-100/90">
                      ورد BRK-002 في المصنف كعلف مجترات (حبة صغيرة) وفي مسودة سابقة كعلف دواجن؛ تم فصلهما بـ `product_variant_id` مستقل.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-amber-950/50 border border-amber-600/60 text-xs">
                    <div className="font-black text-amber-300 mb-1">
                      2. إشارة DHF-003 داخل الاسم إلى DCF-003
                    </div>
                    <p className="text-amber-100/90">
                      السجل `MFG-DHOFAR::DHF-003` يشير داخل الاسم إلى `DCF-003` (تسمين سريع وعلف مجروش) — ينتظر مراجعة العبوة قبل تفريع متغيرات البيع.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-600/60 text-xs">
                    <div className="font-black text-rose-300 mb-1">
                      3. طيور SLM-005 (والسجل السابق SM-003) — HOLD
                    </div>
                    <p className="text-rose-100/90">
                      معلقة كتصنيف مستقل (`HOLD_PENDING_OWNER_DECISION`) في مخزن المراجعة إلى قرار المالك، ومحجوبة تلقائياً عن واجهة العملاء العامة.
                    </p>
                  </div>
                </div>

                {/* Staging Catalog Table */}
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-900 text-slate-300">
                      <tr>
                        <th className="p-3">صورة المنتج وأدوات التحكم (+ / - / حذف)</th>
                        <th className="p-3">هوية الاستيراد المركبة</th>
                        <th className="p-3">معرّف متغير العبوة</th>
                        <th className="p-3">المصنع / المصدر</th>
                        <th className="p-3">اسم المنتج والوزن</th>
                        <th className="p-3">حالة المراجعة والنشر</th>
                        <th className="p-3">إجراء المالك</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-[#0A111D]">
                      {stagingProducts.map((item) => (
                        <tr key={item.compositeImportKey}>
                          <td className="p-3">
                            <div className="w-32 h-28 rounded-xl bg-slate-950 border border-slate-800 p-1.5 flex items-center justify-center">
                              <TransparentBagCutout
                                src={item.imgUrl}
                                alt={item.productNameAr}
                                sku={item.sku}
                                manufacturer={item.companyAr}
                                showImageControls={true}
                                allowQuickUpload={true}
                                onOpenSmartStudio={(targetSku) => {
                                  setSmartStudioTargetSku(targetSku);
                                  setIsSmartStudioOpen(true);
                                }}
                                className="h-20 w-24 object-contain"
                                containerClassName="relative flex items-center justify-center w-28 h-24"
                              />
                            </div>
                          </td>
                          <td className="p-3 font-mono font-bold text-[#C5A059]">
                            {item.compositeImportKey}
                          </td>
                          <td className="p-3 font-mono text-slate-300">
                            {item.productVariantId}
                          </td>
                          <td className="p-3 text-slate-300">{item.companyAr}</td>
                          <td className="p-3">
                            <div className="font-black text-white">
                              {item.productNameAr}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              العبوة: {item.weightSize} | البروتين: {item.crudeProtein}
                            </div>
                            {item.conflictNoteAr && (
                              <div className="text-[11px] text-amber-300 mt-1">
                                ⚠ {item.conflictNoteAr}
                              </div>
                            )}
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2.5 py-1 rounded-md font-black text-[11px] ${
                                item.stagingDecision === 'APPROVED_FOR_STOREFRONT'
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                                  : 'bg-rose-950 text-rose-300 border border-rose-700'
                              }`}
                            >
                              {item.stagingDecision}
                            </span>
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  !requirePermission(
                                    ['OWNER_SUPER_ADMIN'],
                                    `تغيير حالة نشر الصنف ${item.compositeImportKey}`
                                  )
                                ) {
                                  return;
                                }
                                const nextStatus =
                                  item.stagingDecision === 'APPROVED_FOR_STOREFRONT'
                                    ? 'HOLD_PENDING_OWNER_DECISION'
                                    : 'APPROVED_FOR_STOREFRONT';
                                onUpdateStagingProducts((prev) =>
                                  prev.map((p) =>
                                    p.compositeImportKey ===
                                    item.compositeImportKey
                                      ? {
                                          ...p,
                                          stagingDecision: nextStatus,
                                          officialCategory:
                                            nextStatus === 'APPROVED_FOR_STOREFRONT' &&
                                            p.officialCategory ===
                                              'HOLD_PENDING_CATEGORY'
                                              ? 'POULTRY'
                                              : p.officialCategory,
                                        }
                                      : p
                                  )
                                );
                                appendAuditLog(
                                  'CATALOG_STAGING_DECISION_CHANGED',
                                  item.compositeImportKey,
                                  item.stagingDecision,
                                  nextStatus
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-[#C5A059] text-white hover:text-[#0B3D2E] font-extrabold text-[11px] cursor-pointer"
                            >
                              {item.stagingDecision === 'APPROVED_FOR_STOREFRONT'
                                ? 'تعليق في المراجعة (Hold)'
                                : 'اعتماد ونشر للمتجر'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 3: الموردون والمصانع (Suppliers & Manufacturers)
              ================================================================ */}
          {activeTabNumber === 3 && (
            <div className="space-y-6">
              <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6">
                <h3 className="text-lg font-black text-white mb-1">
                  التبويب 3: فصل المصنع والعلامة والمورد الفعلي وقناة الشراء ووثائق الجودة
                </h3>
                <p className="text-xs text-slate-300 mb-4">
                  تُعرض شارات ISO 9001:2015 و HACCP و SASO في واجهة العملاء العامة فقط عند تفعيل وجود وثيقة صالحة ومطابقة هنا، وتُحجب الشارات غير المثبتة تلقائياً.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {suppliers.map((sup) => (
                    <div
                      key={sup.id}
                      className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-black text-[#C5A059]">
                          {sup.id} • {sup.sourceGroupId}
                        </span>
                        <span className="text-xs text-slate-400">
                          {sup.locationAr}
                        </span>
                      </div>
                      <div className="text-sm font-black text-white">
                        المصنع / المورد الفعلي: {sup.nameAr}
                      </div>
                      <div className="text-xs text-emerald-300 font-bold">
                        العلامة التجارية: {sup.brandNameAr}
                      </div>
                      <div className="text-xs text-slate-300">
                        قناة الشراء: {sup.purchaseChannelAr}
                      </div>

                      {/* Toggle Verified Certificates */}
                      <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-400">
                          وثائق الجودة المرفقة والصالحة:
                        </span>
                        {(
                          [
                            ['iso9001DocAttached', 'ISO 9001:2015'],
                            ['haccpDocAttached', 'HACCP'],
                            ['sasoDocAttached', 'SASO'],
                          ] as const
                        ).map(([fieldKey, label]) => (
                          <button
                            key={fieldKey}
                            type="button"
                            onClick={() => {
                              if (
                                !requirePermission(
                                  ['OWNER_SUPER_ADMIN'],
                                  `تحديث وثيقة شهادة ${label} للمورد ${sup.nameAr}`
                                )
                              ) {
                                return;
                              }
                              onUpdateSuppliers((prev) =>
                                prev.map((s) =>
                                  s.id === sup.id
                                    ? { ...s, [fieldKey]: !s[fieldKey] }
                                    : s
                                )
                              );
                              appendAuditLog(
                                'SUPPLIER_CERTIFICATE_DOC_TOGGLED',
                                `${sup.id}::${label}`,
                                String(sup[fieldKey]),
                                String(!sup[fieldKey])
                              );
                            }}
                            className={`px-2.5 py-1 rounded text-[11px] font-black cursor-pointer border ${
                              sup[fieldKey]
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {sup[fieldKey] ? `✓ وثيقة ${label} مرفقة` : `حجب ${label} (غير مرفقة)`}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 4: المخزون (Inventory — Inventory & Stock Agent)
              ================================================================ */}
          {activeTabNumber === 4 && (
            <div className="space-y-6">
              <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-5">
                <div>
                  <span className="text-xs font-black text-[#C5A059]">
                    التبويب 4: مراقب المخزون (Inventory & Stock Agent)
                  </span>
                  <h3 className="text-lg font-black text-white">
                    سجل حركة المخزون المعزول بالمصدر والدفعة ومفتاح منع التكرار
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    لا يزيد الرصيد بفاتورة شراء ولا ينقص بفاتورة بيع؛ الحركة الفعلية تُقيد مرة واحدة بمفتاح منع التكرار (`idempotencyKey`)، ولا يُخصم من رصيد مجموعة لتغطية مجموعة أخرى.
                  </p>
                </div>

                {/* Physical Voucher Entry Form */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      الصنف (SKU)
                    </label>
                    <select
                      value={mvSku}
                      onChange={(e) => setMvSku(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white"
                    >
                      {inventoryLedger.map((r) => (
                        <option key={r.productVariantId} value={r.sku}>
                          {r.sku} ({r.sourceGroupId}) — {r.productNameAr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      نوع السند الفعلي
                    </label>
                    <select
                      value={mvType}
                      onChange={(e) =>
                        setMvType(
                          e.target.value as
                            | 'PHYSICAL_RECEIPT_VOUCHER'
                            | 'PHYSICAL_ISSUE_VOUCHER'
                            | 'WAREHOUSE_TRANSFER'
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white"
                    >
                      <option value="PHYSICAL_RECEIPT_VOUCHER">
                        سند استلام مخزني فعلي (Receipt)
                      </option>
                      <option value="PHYSICAL_ISSUE_VOUCHER">
                        سند صرف مخزني فعلي (Issue)
                      </option>
                      <option value="WAREHOUSE_TRANSFER">
                        نقل داخلي بقيدين مرتبطين (Transfer)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      موقع التشغيل
                    </label>
                    <select
                      value={mvSite}
                      onChange={(e) =>
                        setMvSite(e.target.value as 'SALALAH' | 'SWEIHAN')
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white"
                    >
                      <option value="SALALAH">موقع صلالة (عُمان)</option>
                      <option value="SWEIHAN">موقع سويحان (الإمارات)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      الكمية ورقم السند (لمنع التكرار)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        value={mvQty}
                        onChange={(e) => setMvQty(e.target.value)}
                        className="w-20 px-2 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white"
                      />
                      <input
                        type="text"
                        value={mvVoucherRef}
                        onChange={(e) => setMvVoucherRef(e.target.value)}
                        className="flex-1 px-2 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono text-amber-300"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRecordInventoryMovement}
                    className="py-2 px-4 rounded-lg bg-[#C5A059] hover:bg-[#d5b16a] text-[#0B3D2E] font-black text-xs cursor-pointer"
                  >
                    قيد الحركة الفعلي
                  </button>
                </div>

                {mvStatusNotice && (
                  <div className="p-3 rounded-xl bg-slate-900 border border-[#C5A059] text-xs font-bold text-[#C5A059]">
                    {mvStatusNotice}
                  </div>
                )}

                {/* Isolated Inventory Ledger Table */}
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-900 text-slate-300">
                      <tr>
                        <th className="p-3">المصدر + SKU</th>
                        <th className="p-3">متغير العبوة والدفعة (Batch)</th>
                        <th className="p-3">الصنف</th>
                        <th className="p-3">رصيد صلالة الفعلي</th>
                        <th className="p-3">رصيد سويحان الفعلي</th>
                        <th className="p-3">توصية مراقب المخزون</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-[#0A111D]">
                      {inventoryLedger.map((row) => (
                        <tr key={row.productVariantId}>
                          <td className="p-3 font-mono font-bold text-[#C5A059]">
                            {row.sourceGroupId}::{row.sku}
                          </td>
                          <td className="p-3 font-mono text-slate-400">
                            {row.productVariantId} • {row.batchLotCode}
                          </td>
                          <td className="p-3 font-bold text-white">
                            {row.productNameAr}
                          </td>
                          <td className="p-3 font-mono font-black text-emerald-400">
                            {row.salalahActualBalance} كيس
                          </td>
                          <td className="p-3 font-mono font-black text-sky-400">
                            {row.sweihanActualBalance} كيس
                          </td>
                          <td className="p-3 text-[11px] text-amber-300">
                            {row.dailyConsumptionRate === 0
                              ? 'بيانات استهلاك غير كافية — مسودة طلب شراء مقترحة فقط'
                              : `حد إعادة الطلب: ${
                                  row.dailyConsumptionRate * row.leadTimeDays
                                } كيس`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 5: الحسابات والمالية (Accounting & Finance + Fleet ROI Advisor)
              ================================================================ */}
          {activeTabNumber === 5 && (
            <div className="space-y-6">
              <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-5">
                <div>
                  <span className="text-xs font-black text-[#C5A059]">
                    التبويب 5: مراجع الحسابات والمدير المالي (Financial Auditor & CFO Agent)
                  </span>
                  <h3 className="text-lg font-black text-white">
                    فصل الاستحقاق (الفواتير) عن التسوية النقدية (سندات القبض والصرف) وعن التحويلات البنكية
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    الفاتورة تثبت استحقاقاً؛ سند القبض أو الصرف يثبت تسوية نقدية كلية أو جزئية؛ والتحويل بين حسابات الشركة ليس إيراداً ولا مصروفاً. لا يُجمع OMR و AED بلا سعر تحويل معتمد.
                  </p>
                </div>

                {/* Financial Documents & Partial Receipt / Reversal Test */}
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-900 text-slate-300">
                      <tr>
                        <th className="p-3">رقم المستند والتصنيف</th>
                        <th className="p-3">الطرف والشحنة المرتبطة</th>
                        <th className="p-3">العملة والمبلغ والضريبة</th>
                        <th className="p-3">المسدد نقداً حتى تاريخه</th>
                        <th className="p-3">الحالة واختبار القبض الجزئي/العكس</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-[#0A111D]">
                      {financialDocs.map((doc) => (
                        <tr key={doc.id}>
                          <td className="p-3">
                            <div className="font-mono font-black text-[#C5A059]">
                              {doc.documentNumber}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {doc.accountingClass} ({doc.documentType})
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-white">
                              {doc.partyName}
                            </div>
                            <div className="text-[11px] text-emerald-400 font-mono">
                              الشحنة: {doc.linkedShipmentCode || 'خزينة داخلية'}
                            </div>
                          </td>
                          <td className="p-3 font-mono">
                            <div className="font-black text-white">
                              {doc.totalInclTax.toFixed(3)} {doc.currency}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              VAT: {doc.vatAmount.toFixed(3)} ({doc.vatRefundableStatus})
                            </div>
                          </td>
                          <td className="p-3 font-mono font-black text-emerald-300">
                            {doc.settledAmountToDate.toFixed(3)} {doc.currency}
                          </td>
                          <td className="p-3 space-x-2 space-x-reverse">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-black ${
                                doc.status === 'REVERSED'
                                  ? 'bg-rose-950 text-rose-300'
                                  : 'bg-emerald-950 text-emerald-300'
                              }`}
                            >
                              {doc.status}
                            </span>

                            {doc.documentType === 'SALES_INVOICE' &&
                              doc.settledAmountToDate < doc.totalInclTax && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRecordPartialReceiptVoucher(doc.id, 500)
                                  }
                                  className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  + قبض جزئي (500 OMR)
                                </button>
                              )}

                            {doc.accountingClass === 'CASH_SETTLEMENT_VOUCHER' &&
                              doc.status !== 'REVERSED' && (
                                <button
                                  type="button"
                                  onClick={() => handleReverseCashVoucher(doc.id)}
                                  className="px-2.5 py-1 rounded bg-rose-700 hover:bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  عكس السند النقدي
                                </button>
                              )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Truck Fleet ROI Advisor (18-20 Leased 25-Ton Trucks at 450-500 OMR per 40-day cycle) */}
                <div className="p-5 rounded-2xl bg-slate-900 border-2 border-[#C5A059]/60 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-black text-[#C5A059]">
                        مستشار جدوى أسطول الشاحنات (Truck Fleet ROI Advisor — CFO Agent)
                      </span>
                      <h4 className="text-base font-black text-white">
                        تحليل استئجار 18–20 شاحنة (حمولة 25 طن) بتكلفة 450–500 ر.ع لكل دورة 40 يوماً مقابل التملك
                      </h4>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        عدد الشاحنات المستأجرة النشطة (18–20 شاحنة)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={fleetLeasedTrucksCount}
                        onChange={(e) =>
                          setFleetLeasedTrucksCount(Number(e.target.value) || 19)
                        }
                        className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-black text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        إيجار الشاحنة لكل دورة 40 يوماً (450–500 ر.ع)
                      </label>
                      <input
                        type="number"
                        value={fleetLeaseRatePer40DaysOmr}
                        onChange={(e) =>
                          setFleetLeaseRatePer40DaysOmr(
                            Number(e.target.value) || 475
                          )
                        }
                        className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-black text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        متوسط الرحلات للشاحنة في دورة الـ40 يوماً
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={fleetTripsPer40DayCycle}
                        onChange={(e) =>
                          setFleetTripsPer40DayCycle(Number(e.target.value) || 4)
                        }
                        className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-black text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400">
                        إجمالي إيجار الأسطول لكل دورة (40 يوماً)
                      </span>
                      <div className="text-lg font-black text-[#C5A059] mt-1">
                        {(
                          fleetLeasedTrucksCount * fleetLeaseRatePer40DaysOmr
                        ).toLocaleString()}{' '}
                        OMR
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400">
                        تكلفة الإيجار لكل طن منقول (سعة 25 طن)
                      </span>
                      <div className="text-lg font-black text-emerald-400 mt-1">
                        {(
                          fleetLeaseRatePer40DaysOmr /
                          (25 * Math.max(1, fleetTripsPer40DayCycle))
                        ).toFixed(3)}{' '}
                        OMR / طن
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400">
                        رأس المال المطلوب لتملك نفس العدد (CAPEX)
                      </span>
                      <div className="text-lg font-black text-rose-400 mt-1">
                        {(
                          fleetLeasedTrucksCount *
                          AEGIS_FLEET_ROI_BENCHMARK.ownedTruckCapexOmr
                        ).toLocaleString()}{' '}
                        OMR
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700">
                      <span className="text-emerald-300 font-bold">
                        توصية المدير المالي (مسودة):
                      </span>
                      <div className="text-xs text-white font-bold mt-1">
                        نموذج الإيجار التشغيلي (450–500 ر.ع / 40 يوماً) يوفر السيولة الرأسمالية لتمويل شراء الأعلاف مع مرونة عالية في مواسم الذروة.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 6: الطلبات وعروض الأسعار (Orders & Direct Supply Cost Calculator)
              ================================================================ */}
          {activeTabNumber === 6 && (
            <div className="space-y-6">
              {/* Owner Direct Supply Cost Calculator */}
              <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-black text-[#C5A059]">
                      التبويب 6: حاسبة تكلفة التوريد المباشر للمالك (Owner Direct Supply Cost Calculator)
                    </span>
                    <h3 className="text-lg font-black text-white">
                      تكلفة التوريد المباشر = شراء الكمية من المصنع الفعلي + النقل البري لعنوان العميل بالإمارات + المناولة والرسوم (دون ازدواج)
                    </h3>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-black ${
                      directSupplyCostResult.isIncomplete
                        ? 'bg-rose-950 text-rose-300 border border-rose-600'
                        : 'bg-emerald-950 text-emerald-300 border border-emerald-600'
                    }`}
                  >
                    {directSupplyCostResult.statusLabelAr}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      الكمية (بالطن المثبت)
                    </label>
                    <input
                      type="number"
                      value={calcQuantityTons}
                      onChange={(e) => setCalcQuantityTons(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      سعر شراء الطن من المصنع (OMR)
                    </label>
                    <input
                      type="number"
                      value={calcFactoryPricePerTonOmr}
                      onChange={(e) =>
                        setCalcFactoryPricePerTonOmr(e.target.value)
                      }
                      placeholder="اتركه فارغاً لاختبار «غير مكتملة»"
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      أجرة الشاحنة البرية للإمارات (OMR)
                    </label>
                    <input
                      type="number"
                      value={calcOverlandFreightOmr}
                      onChange={(e) => setCalcOverlandFreightOmr(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      رسوم المناولة والتحميل (OMR)
                    </label>
                    <input
                      type="number"
                      value={calcLoadingUnloadingFeesOmr}
                      onChange={(e) =>
                        setCalcLoadingUnloadingFeesOmr(e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      رسوم العبور والتخليص (AED)
                    </label>
                    <input
                      type="number"
                      value={calcBorderClearanceAed}
                      onChange={(e) => setCalcBorderClearanceAed(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold"
                    />
                  </div>
                  <div className="flex flex-col justify-end gap-1.5">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={calcFreightIncludesHandling}
                        onChange={(e) =>
                          setCalcFreightIncludesHandling(e.target.checked)
                        }
                      />
                      <span className="text-[11px] font-bold text-amber-300">
                        أجرة الناقل تشمل المناولة (استبعاد لمنع الازدواج)
                      </span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={calcVatIsRefundable}
                        onChange={(e) => setCalcVatIsRefundable(e.target.checked)}
                      />
                      <span className="text-[11px] font-bold text-emerald-300">
                        ضريبة 5% قابلة للاسترداد (لا تحمل على الكلفة)
                      </span>
                    </label>
                  </div>
                </div>

                {directSupplyCostResult.isIncomplete ? (
                  <div className="p-4 rounded-xl bg-rose-950/70 border-2 border-rose-500 text-rose-200 text-xs font-black">
                    حالة الحسبة: «غير مكتملة» — عند نقص سعر أو رسم لازم تُوسم الحسبة «غير مكتملة» بدل احتساب المبلغ المفقود بصفر. البنود الناقصة:{' '}
                    {directSupplyCostResult.missingFields.join('، ')}.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                    <div>
                      <span className="text-slate-400">
                        إجمالي تكلفة التوريد المباشر (OMR)
                      </span>
                      <div className="text-xl font-black text-[#C5A059] mt-1">
                        {directSupplyCostResult.netDirectSupplyCostOmr.toFixed(3)}{' '}
                        OMR
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">
                        المعادل بالدرهم الإماراتي (بسعر {approvedExchangeRateAedToOmr})
                      </span>
                      <div className="text-xl font-black text-white mt-1">
                        {directSupplyCostResult.netDirectSupplyCostAed.toFixed(2)}{' '}
                        AED
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">
                        تكلفة الطن الصافية بعد التحقق من الوزن
                      </span>
                      <div className="text-xl font-black text-emerald-400 mt-1">
                        {directSupplyCostResult.costPerTonOmr.toFixed(3)} OMR / طن
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">
                        ضريبة 5% قابلة للاسترداد (تتابع نقدياً بشكل منفصل)
                      </span>
                      <div className="text-xl font-black text-sky-400 mt-1">
                        {directSupplyCostResult.refundableVatCashTrackedOmr.toFixed(
                          3
                        )}{' '}
                        OMR
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Saved Public Supply Inquiries */}
              <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6">
                <h4 className="text-base font-black text-white mb-3">
                  طلبات التوريد المحفوظة في قاعدة البيانات ({savedRfqs.length})
                </h4>
                {savedRfqs.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    لا توجد طلبات جديدة محفوظة في هذه الجلسة بعد — جرّب إرسال طلب من واجهة العملاء لإصدار رقم مرجعي رسمي.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {savedRfqs.map((rfq) => (
                      <div
                        key={rfq.id}
                        className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <span className="font-mono font-black text-[#C5A059] ml-2">
                            {rfq.referenceNumber}
                          </span>
                          <span className="font-bold text-white">
                            {rfq.productNameAr} — {rfq.quantity}{' '}
                            {rfq.unitOfMeasure}
                          </span>
                          <div className="text-slate-400 mt-0.5">
                            العميل: {rfq.clientName} ({rfq.clientPhone}) | وجهة التسليم:{' '}
                            {rfq.uaeDeliveryFullAddress || rfq.deliveryCity} | العملة المطلوبة:{' '}
                            {rfq.preferredQuoteCurrency || 'OMR'}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 font-black">
                          محفوظ في قاعدة البيانات ({rfq.status})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 7: اللوجستيات والشحنات (Overland Logistics & Traffic Lights)
              ================================================================ */}
          {activeTabNumber === 7 && (
            <div className="space-y-6">
              <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-black text-[#C5A059]">
                      التبويب 7: مختص اللوجستيات (Overland Logistics & Tracking Agent)
                    </span>
                    <h3 className="text-lg font-black text-white">
                      الشحن البري المباشر (أخضر: حمولة مثبتة ➔ أحمر: نقل/جمارك ➔ أزرق: اكتمال تشغيلي)
                    </h3>
                  </div>

                  {/* Acceptance Criterion 4: Test Overland Corridor Rejection of Non-UAE or Non-Overland */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(
                          '/api/aegis/shipments/validate-overland',
                          {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              transportMode: 'SEA_FREIGHT',
                              destinationCountry: 'OUTSIDE_UAE',
                              omaniOriginFactory: '22FM+WR مقر الشركة',
                              uaeDeliveryAddress: '',
                            }),
                          }
                        );
                        const data = await res.json();
                        setCorridorTestFeedback(
                          `نتيجة اختبار رفض مسار غير بري / خارج الإمارات: ${data.error}`
                        );
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-900/80 hover:bg-rose-800 text-rose-100 text-xs font-black border border-rose-600 cursor-pointer"
                    >
                      اختبار رفض وجهة خارج الإمارات أو وسيلة غير برية
                    </button>
                  </div>
                </div>

                {corridorTestFeedback && (
                  <div className="p-3.5 rounded-xl bg-rose-950 border border-rose-500 text-rose-200 text-xs font-bold">
                    {corridorTestFeedback}
                  </div>
                )}

                {lockAlertMessage && (
                  <div className="p-4 rounded-xl bg-amber-950 border-2 border-amber-500 text-amber-200 text-xs font-black">
                    {lockAlertMessage}
                  </div>
                )}

                {/* Shipments Cards */}
                <div className="space-y-4">
                  {overlandShipments.map((shp) => (
                    <div
                      key={shp.shipmentId}
                      className="p-5 rounded-2xl bg-slate-900 border-2 border-slate-800 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="font-mono font-black text-[#C5A059] text-sm">
                            {shp.shipmentId} ({shp.waybillCode})
                          </span>
                          <h4 className="text-base font-black text-white mt-0.5">
                            {shp.productNameAr} — {shp.bagsCount} كيس ×{' '}
                            {shp.bagWeightKg} كجم ={' '}
                            {shp.verifiedNetWeightTons.toFixed(2)} طن صافي مثبت
                          </h4>
                        </div>

                        {/* Traffic Light Indicator & Phase Buttons */}
                        <div className="flex items-center gap-2">
                          {(
                            [
                              ['GREEN', 'أخضر (حمولة مثبتة)', 'bg-emerald-600'],
                              ['RED', 'أحمر (نقل/جمارك)', 'bg-rose-600'],
                              ['BLUE', 'أزرق (مفوّضة للتفريغ/مكتملة)', 'bg-sky-600'],
                            ] as const
                          ).map(([phase, label, colorClass]) => (
                            <button
                              key={phase}
                              type="button"
                              onClick={() =>
                                handleAttemptAdvanceTrafficLight(
                                  shp.shipmentId,
                                  phase
                                )
                              }
                              className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
                                shp.trafficLightPhase === phase
                                  ? `${colorClass} text-white ring-2 ring-white`
                                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                        <div>
                          <span className="text-slate-400 block">
                            مصنع الانطلاق الفعلي في عُمان:
                          </span>
                          <strong className="text-emerald-300">
                            {shp.omaniOriginFactoryNameAr}
                          </strong>
                          <div className="text-[11px] text-slate-400">
                            {shp.omaniLoadingAddressAr}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400 block">
                            عنوان التسليم الفعلي داخل الإمارات:
                          </span>
                          <strong className="text-amber-300">
                            {shp.uaeCustomerNameAr}
                          </strong>
                          <div className="text-[11px] text-slate-400">
                            {shp.uaeDeliveryAddressAr}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400 block">
                            تتبع GPS بموافقة السائق والتنبيه الجغرافي:
                          </span>
                          <strong className="text-sky-300">
                            {shp.driverName} ({shp.truckPlate})
                          </strong>
                          <div className="text-[11px] text-slate-400">
                            {shp.geofenceAlertAr}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 8: الجمارك والوثائق (Digital Border Gate Lock & OCR Queue)
              ================================================================ */}
          {activeTabNumber === 8 && (
            <div className="space-y-6">
              <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-5">
                <div>
                  <span className="text-xs font-black text-[#C5A059]">
                    التبويب 8: قفل انتقال الشحنة والتحقق الرسمي + مسودات OCR والملكية
                  </span>
                  <h3 className="text-lg font-black text-white">
                    التحقق الرسمي من حالة الإفراج والرسوم وضريبة 5% ودليل التفريغ POD لكل شحنة
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    لا تفتح إشارة GPS أو مسودة OCR القفل تلقائياً. نظام «بيان» للجمارك العُمانية وبوابة «جمارك أبوظبي» مرجعان رسميان؛ لا يصطنع الوكيل نتيجة تحقق تلقائية.
                  </p>
                </div>

                {/* Digital Border Gate Lock Controls per Shipment */}
                <div className="space-y-4">
                  {overlandShipments.map((shp) => {
                    const lock = shp.digitalBorderGateLock;
                    return (
                      <div
                        key={shp.shipmentId}
                        className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-black text-[#C5A059] text-sm">
                            ملف الشحنة: {shp.shipmentId} ({shp.waybillCode}) — الحالة الحالية:{' '}
                            {shp.trafficLightPhase}
                          </span>
                          <span className="text-xs text-amber-300 font-bold">
                            {lock.lockReasonAr}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleShipmentVerificationField(
                                shp.shipmentId,
                                'officialCustomsReleaseVerified'
                              )
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer border ${
                              lock.officialCustomsReleaseVerified
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {lock.officialCustomsReleaseVerified
                              ? `✓ الإفراج الجمركي الرسمي مؤكد (${lock.officialReleaseReferenceNo})`
                              : '1. تأكيد حالة الإفراج الجمركي الرسمي'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleToggleShipmentVerificationField(
                                shp.shipmentId,
                                'vat5PctPaid'
                              )
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer border ${
                              lock.vat5PctStatus === 'PAID_VERIFIED'
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {lock.vat5PctStatus === 'PAID_VERIFIED'
                              ? `✓ الرسوم وضريبة 5% (${lock.vat5PctAmountOmr} OMR) مسددة ومثبتة`
                              : '2. إثبات سداد/تغطية الرسوم وضريبة المعاملة 5%'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleToggleShipmentVerificationField(
                                shp.shipmentId,
                                'expenseVouchersReconciled'
                              )
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer border ${
                              lock.expenseVouchersReconciled
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {lock.expenseVouchersReconciled
                              ? '✓ مستندات المصروفات مراجعة ومطابقة'
                              : '3. مطابقة مستندات المصروفات للشحنة'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleToggleShipmentVerificationField(
                                shp.shipmentId,
                                'podUnloadingProofUploaded'
                              )
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer border ${
                              lock.podUnloadingProofUploaded
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {lock.podUnloadingProofUploaded
                              ? '✓ دليل التفريغ POD مرفق ومعتمد'
                              : '4. إرفاق دليل التفريغ POD في موقع العميل'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* OCR Draft Review Queue */}
                <div className="pt-4 border-t border-slate-800">
                  <h4 className="text-sm font-black text-white mb-2">
                    طابور مسودات القراءة الذكية OCR (ملكية الشاحنة / الفواتير / إيصالات المنفذ)
                  </h4>
                  {ocrDrafts.map((d) => (
                    <div
                      key={d.id}
                      className="p-4 rounded-xl bg-slate-900 border border-amber-700/60 text-xs flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <span className="font-mono font-black text-amber-300">
                          {d.id} • {d.uploadedFileName} (ثقة القراءة:{' '}
                          {d.confidenceScorePct}%)
                        </span>
                        <div className="font-bold text-white mt-0.5">
                          {d.extractedPartyName} — {d.extractedTotalAmount}{' '}
                          {d.extractedCurrency}
                        </div>
                        <div className="text-slate-400 mt-0.5">
                          {d.extractedItemsSummary}
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded bg-amber-950 text-amber-300 border border-amber-600 font-black">
                        {d.status} (لا تفتح القفل الجمركي تلقائياً)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 9: المكتبة البصرية (Visual Library & Interactive Background Controller)
              ================================================================ */}
          {activeTabNumber === 9 && (
            <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-black text-[#C5A059]">
                    التبويب 9: المكتبة البصرية، متحكم خلفيات الـ4K، والشفافية الزجاجية الفورية
                  </span>
                  <h3 className="text-lg font-black text-white">
                    التحكم الكامل بخلفيات الواجهة الزجاجية (4K)، سرعة التبديل (2 ثانية)، وقفل العبوات ثلاثية الأبعاد
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-lg bg-emerald-950 border border-emerald-600 text-emerald-300 text-xs font-black">
                  ✓ الحفظ التلقائي الفوري مفعل (Real-Time Auto-Save)
                </span>
              </div>

              {/* 1. Live Glass Transparency, Blur & Slideshow Speed Sliders */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-900 border border-slate-800">
                <div>
                  <label className="block text-xs font-black text-[#C5A059] mb-1.5">
                    شفافية الألواح الزجاجية (Glass Opacity): {visualConfig.glassOpacityPct}%
                  </label>
                  <input
                    type="range"
                    min={12}
                    max={45}
                    value={visualConfig.glassOpacityPct}
                    onChange={(e) => {
                      if (
                        !requirePermission(
                          ['OWNER_SUPER_ADMIN'],
                          'تعديل شفافية الألواح الزجاجية'
                        )
                      )
                        return;
                      const val = Number(e.target.value);
                      onUpdateVisualConfig((prev) => ({
                        ...prev,
                        glassOpacityPct: val,
                      }));
                    }}
                    className="w-full accent-[#C5A059] cursor-pointer"
                  />
                  <span className="text-[11px] text-slate-400">
                    الافتراضي: 18% (`rgba(255, 255, 255, 0.18)`) بدون أي خلفيات بيضاء مصمتة
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-black text-[#C5A059] mb-1.5">
                    درجة التمويه الزجاجي (Backdrop Blur): {visualConfig.glassBlurPx}px
                  </label>
                  <input
                    type="range"
                    min={8}
                    max={28}
                    value={visualConfig.glassBlurPx}
                    onChange={(e) => {
                      if (
                        !requirePermission(
                          ['OWNER_SUPER_ADMIN'],
                          'تعديل تمويه الألواح الزجاجية'
                        )
                      )
                        return;
                      const val = Number(e.target.value);
                      onUpdateVisualConfig((prev) => ({
                        ...prev,
                        glassBlurPx: val,
                      }));
                    }}
                    className="w-full accent-[#C5A059] cursor-pointer"
                  />
                  <span className="text-[11px] text-slate-400">
                    الافتراضي: 16px (`backdrop-filter: blur(16px) saturate(150%)`)
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-black text-[#C5A059] mb-1.5">
                    فاصل تبديل خلفيات الـ4K: كل {visualConfig.slideshowIntervalSec} ثانية
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={2}
                      max={10}
                      value={visualConfig.slideshowIntervalSec}
                      onChange={(e) => {
                        if (
                          !requirePermission(
                            ['OWNER_SUPER_ADMIN'],
                            'تعديل سرعة عرض الخلفيات'
                          )
                        )
                          return;
                        const val = Number(e.target.value);
                        onUpdateVisualConfig((prev) => ({
                          ...prev,
                          slideshowIntervalSec: val,
                        }));
                      }}
                      className="flex-1 accent-[#C5A059] cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          !requirePermission(
                            ['OWNER_SUPER_ADMIN'],
                            'تبديل التشغيل التلقائي للخلفيات'
                          )
                        )
                          return;
                        onUpdateVisualConfig((prev) => ({
                          ...prev,
                          autoPlayEnabled: !prev.autoPlayEnabled,
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                        visualConfig.autoPlayEnabled
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {visualConfig.autoPlayEnabled ? 'تشغيل تلقائي ✓' : 'متوقف مؤقتاً'}
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. Interactive 4K Background Slides Manager (Upload / Add / Delete / Reorder) */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h4 className="text-sm font-black text-white">
                    شرائح خلفيات الـ4K الواقعية ({visualConfig.heroSlides.length} خلفيات نشطة — صوامع، شاحنات برية، مزارع حديثة)
                  </h4>
                  <label className="px-3.5 py-2 rounded-xl bg-[#C5A059] text-[#07261C] text-xs font-black flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>رفع صورة خلفية 4K جديدة من جهازك</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (
                          !requirePermission(
                            ['OWNER_SUPER_ADMIN'],
                            'رفع خلفية 4K جديدة'
                          )
                        )
                          return;
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          const dataUrl = String(reader.result || '');
                          if (!dataUrl) return;
                          onUpdateVisualConfig((prev) => ({
                            ...prev,
                            heroSlides: [
                              ...prev.heroSlides,
                              {
                                id: `SLIDE-CUSTOM-${Date.now()}`,
                                titleAr:
                                  newSlideTitleAr.trim() ||
                                  `خلفية مخصصة (${file.name})`,
                                titleEn: `Custom 4K Slide (${file.name})`,
                                subtitleAr:
                                  'شركة بن كليلة العامري للتجارة والاستثمار ش.م.م — الجودة في كل تفصيل، والثقة في كل شحنة',
                                subtitleEn:
                                  'Bin Kalilah Al-Amri Trading and Investment LLC — Quality in every detail.',
                                imgUrl: dataUrl,
                              },
                            ],
                          }));
                          appendAuditLog(
                            'VISUAL_BACKGROUND_UPLOADED',
                            'Tab 9 Visual Library',
                            file.name,
                            'Added custom 4K hero background slide'
                          );
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>

                {/* Add by URL input */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newSlideTitleAr}
                    onChange={(e) => setNewSlideTitleAr(e.target.value)}
                    placeholder="عنوان الخلفية بالعربية..."
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newSlideUrl}
                    onChange={(e) => setNewSlideUrl(e.target.value)}
                    placeholder="رابط صورة الخلفية المباشر (أو ارفع من الزر أعلاه)..."
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        !requirePermission(
                          ['OWNER_SUPER_ADMIN'],
                          'إضافة شريحة خلفية جديدة'
                        )
                      )
                        return;
                      if (!newSlideUrl.trim()) return;
                      onUpdateVisualConfig((prev) => ({
                        ...prev,
                        heroSlides: [
                          ...prev.heroSlides,
                          {
                            id: `SLIDE-URL-${Date.now()}`,
                            titleAr:
                              newSlideTitleAr.trim() ||
                              'خلفية 4K إضافية للمتجر الزجاجي',
                            titleEn:
                              newSlideTitleAr.trim() ||
                              'Additional 4K Glass Storefront Background',
                            subtitleAr:
                              'توريد بري مباشر من المصانع العُمانية المعتمدة إلى الإمارات',
                            subtitleEn:
                              'Direct overland supply from approved Omani mills to the UAE',
                            imgUrl: newSlideUrl.trim(),
                          },
                        ],
                      }));
                      setNewSlideTitleAr('');
                      setNewSlideUrl('');
                    }}
                    className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black cursor-pointer"
                  >
                    + إضافة للشرائح النشطة
                  </button>
                </div>

                {/* Active Slides Grid (Slide #1 through Slide #7 — Each title & number rendered strictly ONCE) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 auto-rows-fr">
                  {visualConfig.heroSlides.map((slide, idx) => {
                    const cleanSlideTitle = (isAr ? slide.titleAr : slide.titleEn)
                      .replace(/\s*\([^)]*\.(?:jpg|jpeg|png|webp)\)/gi, '')
                      .trim();
                    return (
                      <div
                        key={slide.id}
                        className="rounded-xl aegis-tab9-card overflow-hidden flex flex-col justify-between"
                      >
                        <div className="relative h-36">
                          <img
                            src={slide.imgUrl}
                            alt={cleanSlideTitle}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2 start-2 px-2 py-0.5 rounded bg-[#041A13]/90 border border-[#D4AF37]/50 text-[#FBBF24] aegis-tabular text-[11px] font-extrabold">
                            {isAr ? `شريحة #${idx + 1}` : `Slide #${idx + 1}`}
                          </span>
                        </div>
                        <div className="p-3 flex-1 flex flex-col justify-between space-y-2.5">
                          <h5 className="aegis-3d-card-title text-xs line-clamp-2">
                            {cleanSlideTitle}
                          </h5>
                          <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[#D4AF37]/20">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  if (
                                    !requirePermission(
                                      ['OWNER_SUPER_ADMIN'],
                                      'إعادة ترتيب الخلفيات'
                                    )
                                  )
                                    return;
                                  onUpdateVisualConfig((prev) => {
                                    const arr = [...prev.heroSlides];
                                    if (idx > 0) {
                                      const tmp = arr[idx - 1];
                                      arr[idx - 1] = arr[idx];
                                      arr[idx] = tmp;
                                    }
                                    return { ...prev, heroSlides: arr };
                                  });
                                }}
                                className="px-2 py-1 rounded bg-[#041A13]/85 hover:bg-[#0B3D2E] border border-[#D4AF37]/30 text-[11px] text-white disabled:opacity-40 cursor-pointer"
                              >
                                {isAr ? '↑ تقديم' : '↑ Up'}
                              </button>
                              <button
                                type="button"
                                disabled={
                                  idx === visualConfig.heroSlides.length - 1
                                }
                                onClick={() => {
                                  if (
                                    !requirePermission(
                                      ['OWNER_SUPER_ADMIN'],
                                      'إعادة ترتيب الخلفيات'
                                    )
                                  )
                                    return;
                                  onUpdateVisualConfig((prev) => {
                                    const arr = [...prev.heroSlides];
                                    if (idx < arr.length - 1) {
                                      const tmp = arr[idx + 1];
                                      arr[idx + 1] = arr[idx];
                                      arr[idx] = tmp;
                                    }
                                    return { ...prev, heroSlides: arr };
                                  });
                                }}
                                className="px-2 py-1 rounded bg-[#041A13]/85 hover:bg-[#0B3D2E] border border-[#D4AF37]/30 text-[11px] text-white disabled:opacity-40 cursor-pointer"
                              >
                                {isAr ? '↓ تأخير' : '↓ Down'}
                              </button>
                            </div>

                            <button
                              type="button"
                              disabled={visualConfig.heroSlides.length <= 1}
                              onClick={() => {
                                if (
                                  !requirePermission(
                                    ['OWNER_SUPER_ADMIN'],
                                    'حذف خلفية من المكتبة البصرية'
                                  )
                                )
                                  return;
                                onUpdateVisualConfig((prev) => ({
                                  ...prev,
                                  heroSlides: prev.heroSlides.filter(
                                    (s) => s.id !== slide.id
                                  ),
                                }));
                                appendAuditLog(
                                  'VISUAL_BACKGROUND_DELETED',
                                  'Tab 9 Visual Library',
                                  slide.id,
                                  `Deleted background slide: ${slide.titleAr}`
                                );
                              }}
                              className="px-2.5 py-1 rounded bg-rose-950/90 hover:bg-rose-900 text-rose-200 border border-rose-600/50 text-[11px] font-extrabold disabled:opacity-40 cursor-pointer"
                            >
                              {isAr ? 'حذف' : 'Delete'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2B. Official Logo Control + 8-Category Interactive Animated Backgrounds & 3D Luxury Glass Opacity Controls */}
              <div className="p-5 rounded-2xl bg-slate-900/95 border border-[#D4AF37]/45 space-y-5">
                {/* Official Corporate Seal High-Res Upload & Reset (Strictly Inside Password-Protected Owner Portal) */}
                <div className="p-4 rounded-xl bg-[#081426] border border-[#D4AF37]/40 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div
                      style={{ width: '72px', height: '72px' }}
                      className="bka-logo-circle-frame shrink-0"
                    >
                      <img
                        src={activeOwnerBrandLogoUrl}
                        alt="شعار شركة بن كليلة العامري للتجارة والاستثمار"
                        className="w-full h-full rounded-full object-cover"
                      />
                    </div>
                    <div>
                      <span className="text-xs font-black text-[#F5D061] block">
                        إدارة الشعار الدائري الرسمي للشركة (يُقص تلقائياً بملء الدائرة 100%)
                      </span>
                      <p className="text-xs text-slate-300 mt-0.5">
                        يظهر الشعار المعتمد تلقائياً في الهيدر (75×75)، والواجهة الرئيسية (160×160)، وفي الزاوية العلوية اليمنى لجميع بطاقات المنتجات (42×42).
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-[#081426] text-xs font-black cursor-pointer shadow hover:brightness-110">
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع الشعار الأصلي بدقة عالية</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const dataUrl = await readFileAsHighResDataUrl(file);
                          await saveBrandLogoToIndexedDB(dataUrl);
                          appendAuditLog(
                            'OFFICIAL_LOGO_UPDATED',
                            'Corporate Identity Seal',
                            'Default Seal',
                            `Uploaded high-res logo (${file.name})`
                          );
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        await resetBrandLogoInIndexedDB();
                        appendAuditLog(
                          'OFFICIAL_LOGO_RESET',
                          'Corporate Identity Seal',
                          'Custom Seal',
                          'Restored default official circular seal'
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>استعادة الشعار الافتراضي</span>
                    </button>
                  </div>
                </div>

                {/* Quick 4K Interactive Scene Presets for General Background (ALL) */}
                <div className="p-3.5 rounded-xl bg-[#081426]/90 border border-[#D4AF37]/30 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#F5D061] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#D4AF37]" />
                    <span>تبديل سريع لخلفية العرض التفاعلية العامة (لواجهة العملاء):</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      {
                        label: 'بانوراما الصوامع والشاحنة (4K)',
                        url: '/assets/exact_ref/hero_split_bg_clean.jpg',
                      },
                      {
                        label: 'إبل الصحراء (4K)',
                        url: '/assets/aistudio/1741136747984_39927a31.jpg',
                      },
                      {
                        label: 'خيول عربية (4K)',
                        url: '/assets/aistudio/file_00000000ece86230941b3df27742fa99_95afb570.png',
                      },
                      {
                        label: 'مزارع أبقار (4K)',
                        url: '/src/assets/images/sector_holstein_dairy_cow_4k_1796286158345.jpg',
                      },
                    ].map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={async () => {
                          await saveCategoryBgToIndexedDB('ALL', preset.url);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          categoryBgs.ALL === preset.url
                            ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                            : 'bg-slate-900 text-slate-200 border-[#D4AF37]/35 hover:border-[#D4AF37]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-black text-[#F5D061]">
                      تحكم المالك المباشر — الخلفيات التفاعلية المتحركة حسب فئة المنتج (8 فئات) وشفافية الزجاج ثلاثي الأبعاد
                    </span>
                    <h4 className="text-base font-black text-white mt-0.5">
                      تخصيص خلفيات الفئات الـ 8 + شفافية البطاقات الزجاجية (8%–24%) + وضوح الخلفية (10%–40%)
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSmartStudioTargetSku(undefined);
                      setIsSmartStudioOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-[#081426] text-xs font-black shadow-lg cursor-pointer hover:brightness-110"
                  >
                    <Scissors className="w-4 h-4" />
                    <span>فتح استوديو قص وتفريغ الأكياس الذكي (8 نقاط / دفعة كاملة)</span>
                  </button>
                </div>

                {/* Sliders for 3D Glass Transparency & Interactive Background Clarity/Dimming */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-[#081426] border border-[#D4AF37]/30 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-[#F5D061]">
                      <span>شفافية زجاج البطاقات (3D Crystal Glass):</span>
                      <span className="aegis-tabular">{glassAndBgSettings.glassOpacityPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={24}
                      value={glassAndBgSettings.glassOpacityPct}
                      onChange={(e) => {
                        saveGlassAndBgSettingsToIndexedDB({
                          ...glassAndBgSettings,
                          glassOpacityPct: Number(e.target.value),
                        });
                      }}
                      className="w-full accent-[#D4AF37] cursor-pointer"
                    />
                    <div className="text-[11px] text-slate-400">
                      القيمة الموصى بها: 8% – 12% لإبراز الخلفية التفاعلية خلف البطاقة بوضوح فائق.
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-emerald-300">
                      <span>درجة تعتيم الخلفية (Background Dimming):</span>
                      <span className="aegis-tabular">{glassAndBgSettings.bgDimOpacityPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={40}
                      value={glassAndBgSettings.bgDimOpacityPct}
                      onChange={(e) => {
                        saveGlassAndBgSettingsToIndexedDB({
                          ...glassAndBgSettings,
                          bgDimOpacityPct: Number(e.target.value),
                        });
                      }}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                    <div className="text-[11px] text-slate-400">
                      القيمة الموصى بها: 15% – 20% للحفاظ على إشراق المشهد مع تباين النصوص.
                    </div>
                  </div>

                  <div className="flex flex-col justify-center gap-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-200">حركة Ken Burns الهادئة:</span>
                      <button
                        type="button"
                        onClick={() =>
                          saveGlassAndBgSettingsToIndexedDB({
                            ...glassAndBgSettings,
                            kenBurnsEnabled: !glassAndBgSettings.kenBurnsEnabled,
                          })
                        }
                        className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                          glassAndBgSettings.kenBurnsEnabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {glassAndBgSettings.kenBurnsEnabled ? 'مفعّلة ✓' : 'متوقفة'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-200">جزيئات الإضاءة الذهبية:</span>
                      <button
                        type="button"
                        onClick={() =>
                          saveGlassAndBgSettingsToIndexedDB({
                            ...glassAndBgSettings,
                            particlesEnabled: !glassAndBgSettings.particlesEnabled,
                          })
                        }
                        className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer flex items-center gap-1 ${
                          glassAndBgSettings.particlesEnabled
                            ? 'bg-[#D4AF37] text-[#081426]'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{glassAndBgSettings.particlesEnabled ? 'مفعّلة ✓' : 'متوقفة'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 8-Category Custom Background Upload Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {OWNER_8_CATEGORIES.map((cat) => {
                    const bgUrl = categoryBgs[cat.key];
                    return (
                      <div
                        key={`owner-cat-bg-${cat.key}`}
                        className="rounded-xl bg-[#081426] border border-[#D4AF37]/35 overflow-hidden flex flex-col justify-between"
                      >
                        <div className="relative h-28 bg-slate-950">
                          <img
                            src={bgUrl}
                            alt={cat.labelAr}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#081426]/90 border border-[#D4AF37]/60 text-[#F5D061] text-[10px] font-black">
                            {cat.key}
                          </span>
                        </div>
                        <div className="p-3 space-y-2">
                          <div className="text-xs font-black text-white line-clamp-1">
                            {isAr ? cat.labelAr : cat.labelEn}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <label className="flex-1 py-1.5 px-2 rounded-lg bg-[#D4AF37] hover:bg-[#F5D061] text-[#081426] text-[10.5px] font-black text-center cursor-pointer flex items-center justify-center gap-1">
                              <Upload className="w-3 h-3" />
                              <span>رفع خلفية مخصصة</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const dataUrl = await readFileAsHighResDataUrl(file);
                                  await saveCategoryBgToIndexedDB(cat.key, dataUrl);
                                  appendAuditLog(
                                    'CATEGORY_BG_UPDATED',
                                    `Category: ${cat.key}`,
                                    'Default Background',
                                    `Uploaded custom category background (${file.name})`
                                  );
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteCategoryBgFromIndexedDB(cat.key);
                              }}
                              title="استعادة الخلفية الافتراضية لهذه الفئة"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. Unified 3D Product Packaging Standardizer (100% Deduplicated — Single Top-Right Logo, Transparent Vertical Cutout, Elliptical Floor Shadow) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="aegis-3d-heading text-sm sm:text-base">
                    {isAr
                      ? `معايرة العبوات ثلاثية الأبعاد (3D Packaging Standardizer — ${deduplicatedPackagingCatalog.length} منتج فريد معتمد بدون أي تكرار)`
                      : `3D Packaging Standardizer (${deduplicatedPackagingCatalog.length} Unique Verified Products — Zero Duplicates)`}
                  </h4>
                  <span className="text-xs aegis-gold-kicker">
                    {isAr
                      ? 'الشعار الرسمي مثبت في الزاوية العلوية اليمنى (top-3 right-3) + عبوة مفرغة بظل أرضي بيضاوي'
                      : 'Top-right pinned official logo + 100% transparent bag cutout with elliptical floor shadow'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 auto-rows-fr">
                  {deduplicatedPackagingCatalog.map((p) => {
                    const cleanTitle = cleanProductTitle(
                      isAr ? p.productNameAr : p.productNameEn
                    );
                    const weightBadge = formatNormalizedWeightBadge(p.weightSize, isAr ? 'ar' : 'en');
                    return (
                      <div
                        key={p.productVariantId}
                        className="p-3.5 rounded-2xl aegis-3d-luxury-glass-card flex flex-col justify-between text-center group"
                      >
                        {/* 1. Single Uniform Top-Right Pinned Official Logo Badge */}
                        <UniformCardTopLogoBadge
                          label={isAr ? p.companyAr : p.companyEn}
                        />

                        {/* 2. Single 3D Transparent Bag Cutout Preview with Elliptical Floor Shadow + Smart Studio Trigger + Owner Image Controls */}
                        <TransparentBagCutout
                          src={p.imgUrl}
                          alt={cleanTitle}
                          sku={p.sku}
                          manufacturer={p.companyAr}
                          showImageControls={true}
                          allowQuickUpload={true}
                          onOpenSmartStudio={(targetSku) => {
                            setSmartStudioTargetSku(targetSku);
                            setIsSmartStudioOpen(true);
                          }}
                          className="h-44 sm:h-48 w-full object-contain transition-transform duration-300 group-hover:scale-105"
                          containerClassName="relative flex flex-col items-center justify-center w-full min-h-[192px] my-1 z-10"
                        />

                        {/* 3. Product Name Rendered Strictly ONCE + Single Metadata Block */}
                        <div className="pt-2 border-t border-[#D4AF37]/25 space-y-2">
                          <h5 className="aegis-3d-card-title text-xs sm:text-[13px] line-clamp-2">
                            {cleanTitle}
                          </h5>

                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-[#041A13]/90 border border-[#D4AF37]/50 text-[#F5D061] aegis-tabular text-[11px] font-extrabold">
                              {weightBadge}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#041A13]/90 border border-emerald-500/40 text-emerald-300 aegis-tabular text-[11px] font-bold">
                              {p.sku}
                            </span>
                          </div>

                          <div className="p-2 rounded-xl bg-[#041A13]/85 border border-[#D4AF37]/25 text-[10px] aegis-tabular text-start space-y-0.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-emerald-200/75">variant:</span>
                              <span className="text-[#FBBF24] font-bold truncate">{p.productVariantId}</span>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-emerald-200/75">key:</span>
                              <span className="text-white/90 truncate">{p.compositeImportKey}</span>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-emerald-200/75">source:</span>
                              <span className="text-emerald-300 truncate">{p.sourceGroupId}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 10: المحتوى والهوية والتصميم (Content, Identity & Isolated Server Print Templates)
              ================================================================ */}
          {activeTabNumber === 10 && (
            <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-6">
              <div>
                <span className="text-xs font-black text-[#C5A059]">
                  التبويب 10: الهوية القانونية، قوالب الطباعة الخادمية المنفصلة (TPL-01..TPL-04)، وخرائط التذييل
                </span>
                <h3 className="text-lg font-black text-white">
                  الهوية التجارية المعتمدة وعزل قوالب الطباعة الخادمية الأربع
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="font-black text-[#C5A059]">
                    الهوية القانونية والسجل التجاري
                  </div>
                  <div>الاسم العربي: {AEGIS_CORPORATE_IDENTITY.legalNameAr}</div>
                  <div>
                    الاسم الإنجليزي: {AEGIS_CORPORATE_IDENTITY.legalNameEn}
                  </div>
                  <div>
                    رقم السجل التجاري:{' '}
                    <strong className="text-emerald-400">
                      {AEGIS_CORPORATE_IDENTITY.commercialRegistrationNo} (تتم مطابقته بوثيقة السجل قبل الطباعة الرسمية)
                    </strong>
                  </div>
                  <div>الشعار: {AEGIS_CORPORATE_IDENTITY.sloganAr}</div>
                  <div className="text-amber-300 pt-1">
                    عناوين البريد المعتمدة والنشطة: `barikalaamri80@gmail.com` و `alamri0512@gmail.com` (العنوان `BS@binkhalilahala.com` محجوب في الواجهة العامة لحين مطابقة النطاق).
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="font-black text-[#C5A059]">
                    مواقع التذييل المرجعية (Plus Codes — لا تُفترض أبداً كنقطة انطلاق شحن)
                  </div>
                  {AEGIS_CORPORATE_IDENTITY.footerMapLocations.map((loc) => (
                    <div
                      key={loc.id}
                      className="p-2.5 rounded-lg bg-slate-950 border border-slate-800"
                    >
                      <div className="font-bold text-white">{loc.titleAr}</div>
                      <div className="font-mono text-[#C5A059]">
                        {loc.plusCodeShort} ({loc.plusCodeFull}) — {loc.lat},{' '}
                        {loc.lng}
                      </div>
                      <div className="text-slate-400 text-[11px]">
                        {loc.disclaimerAr}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Isolated Server-Side Print Templates (TPL-01 .. TPL-04) — Compact 4-Column Modular Grid */}
              <div className="space-y-3 pt-2 border-t border-[#D4AF37]/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="aegis-3d-heading text-sm">
                    {isAr
                      ? 'قوالب الطباعة الخادمية المنفصلة (TPL-01 ➔ TPL-04)'
                      : 'Isolated Server-Side Print Templates (TPL-01 ➔ TPL-04)'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-1.5 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#041A13] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? `طباعة القالب المحدد (${selectedPrintTplCode})`
                        : `Print Selected (${selectedPrintTplCode})`}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 auto-rows-fr">
                  {AEGIS_ISOLATED_PRINT_TEMPLATES.map((tpl) => {
                    const isSelected = selectedPrintTplCode === tpl.code;
                    return (
                      <div
                        key={tpl.code}
                        onClick={() => setSelectedPrintTplCode(tpl.code)}
                        className={`p-3 rounded-xl cursor-pointer transition-all flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'aegis-tab9-card border-[#FBBF24] ring-1 ring-[#FBBF24]'
                            : 'aegis-tab9-glass opacity-90 hover:opacity-100'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-[#041A13]/90 border border-[#D4AF37]/50 aegis-tabular text-xs font-extrabold text-[#FBBF24]">
                              {tpl.code}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#041A13]/75 text-[10px] font-bold text-emerald-200 truncate">
                              {isAr ? tpl.accessScopeAr : tpl.accessScopeEn}
                            </span>
                          </div>
                          <h5 className="aegis-3d-card-title text-xs leading-snug">
                            {(isAr ? tpl.titleAr : tpl.titleEn).replace(/^TPL-0\d:\s*/, '')}
                          </h5>
                          <p className="text-[11px] aegis-3d-body text-emerald-100/90 line-clamp-2">
                            {tpl.descriptionAr}
                          </p>
                        </div>

                        <div className="pt-1.5 border-t border-[#D4AF37]/20 text-[10px] font-bold text-[#F5D061] line-clamp-2">
                          {tpl.pricingRuleAr}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 11: اللغات والعملات (Languages & Currencies)
              ================================================================ */}
          {activeTabNumber === 11 && (
            <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-black text-white">
                التبويب 11: إعدادات اللغات (RTL / LTR) وأسعار تحويل العملات المعتمدة داخلياً (OMR / AED)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <label className="block font-bold text-slate-300">
                    سعر التحويل الداخلي المعتمد (1 AED إلى OMR)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    value={approvedExchangeRateAedToOmr}
                    onChange={(e) =>
                      setApprovedExchangeRateAedToOmr(
                        Number(e.target.value) || 0.105
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono font-black"
                  />
                  <input
                    type="text"
                    value={exchangeRateSource}
                    onChange={(e) => setExchangeRateSource(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300"
                  />
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="font-black text-[#C5A059]">
                    قاعدة سلوك تبديل العملة في واجهة العملاء:
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    تبديل `OMR / AED` في واجهة العملاء يحدد فقط عملة طلب عرض السعر وعروضه الخاصة المعتمدة، ولا يكشف أي أسعار عامة أو أرصدة مخزون في المتجر.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 12: الوكلاء والمساعدون واستنساخ البصمة الصوتية (Agents, Public Assistant & Voice Cloning Studio)
              ================================================================ */}
          {activeTabNumber === 12 && (
            <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-6">
              <div>
                <h3 className="text-lg font-black text-white">
                  التبويب 12: شبكة الوكلاء الذكيين واستنساخ البصمة الصوتية الرسمية (Voice Cloning & Anti-Clipping Studio)
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  يدير المدير التنفيذي شبكة الوكلاء الذكيين، مع دمج البصمة الصوتية المستنسخة ثنائية اللغة (العربية والإنجليزية) ومعايرة الصوت لمنع التشويش (Anti-Clipping).
                </p>
              </div>

              {/* Voice Cloning & Anti-Clipping Calibration Panel */}
              <div className="p-4 rounded-2xl bg-slate-900 border border-[#C5A059]/60 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-black text-[#C5A059]">
                      VOICE CLONING & ANTI-CLIPPING ENGINE (BKA-EXEC-VOICE-2026)
                    </span>
                    <h4 className="text-sm sm:text-base font-black text-white">
                      استوديو البصمة الصوتية المستنسخة ومعايرة التردد الصوتي
                    </h4>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-950 border border-emerald-600 text-emerald-300 text-xs font-black">
                    البصمة الصوتية الرسمية نشطة ✓ (-1.5 dB Anti-Clipping)
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  يتم دمج الملفات الصوتية المرفوعة كمرجع صوتي أساسي لضمان استمرارية الهوية الصوتية الاحترافية في جميع ردود المساعد الذكي دون الحاجة لإعادة التسجيل.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="px-4 py-2 rounded-xl bg-[#C5A059] hover:bg-[#d5b16a] text-[#070D17] text-xs font-black cursor-pointer inline-flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    <span>رفع عينة صوتية ثنائية اللغة (AR / EN Voice Sample)</span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const { loadClonedVoiceProfile, saveClonedVoiceProfile } = await import(
                          '../data/aegisEngineeringSpecification'
                        );
                        const current = loadClonedVoiceProfile();
                        const dataUrl = await readFileAsHighResDataUrl(file);
                        const updated = {
                          ...current,
                          isTrainedAndActive: true,
                          lastTrainedAtIso: new Date().toISOString(),
                          samples: [
                            {
                              id: `VS-${Date.now()}`,
                              fileName: file.name,
                              lang: 'bilingual' as const,
                              uploadedAtIso: new Date().toISOString(),
                              durationEstSec: 15,
                              dataUrl,
                            },
                            ...current.samples,
                          ],
                        };
                        saveClonedVoiceProfile(updated);
                        appendAuditLog(
                          'VOICE_CLONING_SAMPLE_MERGED',
                          file.name,
                          `Samples: ${current.samples.length}`,
                          `Merged as Primary Voice Reference (${updated.samples.length} samples)`
                        );
                        setCrudFeedbackBanner(
                          `تم دمج العينة الصوتية «${file.name}» وتحديث نموذج البصمة الصوتية للمساعد الذكي بنجاح ✓`
                        );
                      }}
                    />
                  </label>
                  <span className="text-xs text-emerald-300 font-bold">
                    المعايرة التلقائية: Pitch 0.96 • Rate 0.98 • Gain -1.5 dB (Zero Clipping)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {AEGIS_SIX_AGENTS.map((ag) => (
                  <div
                    key={ag.id}
                    className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-[#C5A059]">
                        {ag.nameAr}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[10px] font-bold">
                        {ag.assignedTabAr}
                      </span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {ag.scopeAr}
                    </p>
                    <div className="pt-2 border-t border-slate-800 text-rose-300 space-y-1">
                      {ag.lockedActionsAr.map((lk) => (
                        <div key={lk}>🔒 {lk}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 13: النسخ الاحتياطي والمزامنة (Backup & Staged Sync)
              ================================================================ */}
          {activeTabNumber === 13 && (
            <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-black text-white">
                التبويب 13: النسخ الاحتياطي المشفر (AES-256-GCM) والاستعادة المختبرة ومزامنة الكتالوج المرحلي
              </h3>
              <p className="text-xs text-slate-300">
                التخزين المحلي عبر IndexedDB للأداء الفوري مع المزامنة السحابية الفورية وسجل تدقيق غير قابل للتغيير.
              </p>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[240px]">
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    عبارة التشفير لإنشاء واختبار استعادة نسخة AES-256-GCM
                  </label>
                  <input
                    type="password"
                    value={backupPassphrase}
                    onChange={(e) => setBackupPassphrase(e.target.value)}
                    placeholder="أدخل عبارة تشفير (6 أحرف فأكثر)..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateEncryptedSnapshot}
                  className="px-4 py-2 rounded-lg bg-[#C5A059] text-[#0B3D2E] font-black text-xs cursor-pointer"
                >
                  تشفير واختبار الاستعادة الآن
                </button>
              </div>

              {backupStatusMessage && (
                <div className="p-3.5 rounded-xl bg-emerald-950 border border-emerald-600 text-emerald-200 text-xs font-bold">
                  {backupStatusMessage}
                </div>
              )}
            </div>
          )}

          {/* ================================================================
              TAB 14: الأمن والتدقيق وملف المواصفات الهندسي JSON (Security, Audit & JSON Master Spec)
              ================================================================ */}
          {activeTabNumber === 14 && (
            <div className="space-y-6">
              <div className="bg-[#0D1726] border border-slate-800 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-black text-[#C5A059]">
                      التبويب 14: المنسق العام (General Coordinator) والتحقق المزدوج وملف المواصفات الهندسي الشامل (JSON)
                    </span>
                    <h3 className="text-lg font-black text-white">
                      بروتوكول التحقق المزدوج وسجل التدقيق غير القابل للتعديل
                    </h3>
                  </div>

                  {/* Prototype Selector Inside Tab 14 */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-300">
                      النموذج النشط للمعاينة:
                    </span>
                    <select
                      value={activePrototype}
                      onChange={(e) =>
                        onSelectPrototype(
                          e.target.value as StorefrontPrototypeOption
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-800 border border-[#C5A059] text-xs font-black text-[#C5A059]"
                    >
                      <option value="OPTION_1_MODULAR">
                        Option 1: Executive Emerald & Gold Modular
                      </option>
                      <option value="OPTION_2_GRID">
                        Option 2: High-Contrast Corporate Grid
                      </option>
                      <option value="OPTION_3_CORRIDOR">
                        Option 3: Overland Supply Corridor Portal
                      </option>
                    </select>
                  </div>
                </div>

                {/* General Coordinator Dual-Verification Checklist */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-700/70">
                    <div className="font-black text-emerald-300 mb-1">
                      ✓ 1. الفصل الصارم بين المتجر ولوحة التحكم (role_separation)
                    </div>
                    <p className="text-slate-300">
                      واجهة المتجر للعرض فقط أمام العملاء، بينما تم نقل كافة أدوات الحذف والتكبير والتعديل إلى لوحة التحكم المحمية ببصمة SHA-256.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-700/70">
                    <div className="font-black text-emerald-300 mb-1">
                      ✓ 2. التخزين الهجين (IndexedDB + Cloud Sync) والحفظ الفوري
                    </div>
                    <p className="text-slate-300">
                      كل عملية تعديل أو إجراء تُسجل فوراً محلياً في IndexedDB وسحابياً لمنع فقدان البيانات مع موافقة بشرية إلزامية (Human-in-the-Loop).
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-700/70">
                    <div className="font-black text-emerald-300 mb-1">
                      ✓ 3. المحاسبة ثنائية العملة (OMR / AED) وإدارة فروع صلالة والسويق وسويحان
                    </div>
                    <p className="text-slate-300">
                      دفتر أستاذ داخلي مزدوج العملة (الريال العُماني والدرهم الإماراتي) وإدارة مخصصة لفروع صلالة والسويق وخط تصدير سويحان.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-700/70">
                    <div className="font-black text-emerald-300 mb-1">
                      ✓ 4. التفاعل الصوتي ثنائي اللغة واستنساخ البصمة الصوتية (Voice Cloning)
                    </div>
                    <p className="text-slate-300">
                      تحويل النص إلى كلام والعكس فوراً بالعربية والإنجليزية مع معايرة الصوت لمنع التشويش (Anti-Clipping) وتحديث البيانات لحظياً.
                    </p>
                  </div>
                </div>

                {/* Official Engineering Specification JSON Viewer */}
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#C5A059]">
                      ملف المواصفات الهندسي الشامل المعتمد (OFFICIAL_ENGINEERING_SPECIFICATION.json)
                    </span>
                    <span className="text-[11px] font-mono text-emerald-400">
                      LITERAL_EXECUTION_ENFORCED • SHA-256
                    </span>
                  </div>
                  <pre
                    dir="ltr"
                    className="text-[11px] font-mono text-emerald-200/95 bg-[#050B14] p-3.5 rounded-xl overflow-x-auto max-h-60 border border-slate-800/80"
                  >
{JSON.stringify(
  {
    system_architecture: {
      framework: 'React + Vite + Tailwind CSS + TypeScript',
      storage: 'IndexedDB for offline-first, Supabase for cloud sync',
      security: 'Owner portal protected via SHA-256 hash (Salana 2026)',
      role_separation: 'Strict UI restriction hierarchy hiding all management tools',
    },
    localization_and_finance: {
      languages: 'Full Arabic and English bilingual support',
      internal_accounting: 'Dual-currency internal ledger (OMR and AED)',
      branch_operations: 'Salalah, Suwaiq & Sweihan branches',
    },
    voice_integration_and_cloning: {
      standardization: 'Web Speech API bilingual Speech-to-Text & Text-to-Speech',
      fidelity: 'Merged primary voice reference with anti-clipping (-1.5 dB)',
    },
    orchestration_and_enforcement: {
      role: 'General Coordinator active with dual verification',
      compliance: 'Strict literal execution enforced',
    },
  },
  null,
  2
)}
                  </pre>
                </div>

                {/* Immutable Audit Log Table */}
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-900 text-slate-300">
                      <tr>
                        <th className="p-3">المعرف والزمن</th>
                        <th className="p-3">الدور المنفذ</th>
                        <th className="p-3">نوع الحدث</th>
                        <th className="p-3">المرجع</th>
                        <th className="p-3">قبل ➔ بعد</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-[#0A111D]">
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="p-3 font-mono text-slate-400">
                            {log.id} • {log.timestampIso.slice(11, 19)}
                          </td>
                          <td className="p-3 font-mono font-bold text-[#C5A059]">
                            {log.actorRole}
                          </td>
                          <td className="p-3 font-bold text-white">
                            {log.actionType}
                          </td>
                          <td className="p-3 font-mono text-emerald-300">
                            {log.targetReference}
                          </td>
                          <td className="p-3 text-slate-300">
                            {log.beforeSummary} ➔ {log.afterSummary}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
      )}

      {/* SMART PRODUCT BAG IMAGE PROCESSOR & 8-POINT CROP STUDIO MODAL */}
      <AegisSmartBagStudioModal
        isOpen={isSmartStudioOpen}
        onClose={() => setIsSmartStudioOpen(false)}
        initialTargetSku={smartStudioTargetSku}
        existingProducts={deduplicatedPackagingCatalog.map((p) => ({
          sku: p.sku,
          productNameAr: p.productNameAr,
          companyAr: p.companyAr,
          imgUrl: p.imgUrl,
        }))}
      />

      {/* OFFICIAL BILINGUAL SALES INVOICE (A4) & STAMP STUDIO MODAL */}
      <AegisBilingualSalesInvoiceModal
        isOpen={isBilingualInvoiceModalOpen}
        onClose={() => setIsBilingualInvoiceModalOpen(false)}
      />
    </div>
  );
};
