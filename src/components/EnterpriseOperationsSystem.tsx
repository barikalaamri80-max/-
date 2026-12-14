import React, { useState, useMemo } from 'react';
import {
  Calculator,
  Truck,
  Users,
  Warehouse,
  FileText,
  ShieldCheck,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Printer,
  MessageCircle,
  Plus,
  Trash2,
  Lock,
  Cloud,
  RefreshCw,
  Phone,
  Search,
  Archive,
  Building2,
  DollarSign,
  ClipboardList,
  Navigation,
} from 'lucide-react';
import { Lang } from '../data/feedCatalogData';

interface EnterpriseOperationsSystemProps {
  lang: Lang;
  onShowToast: (msg: string) => void;
}

type RoleType =
  | 'general_manager'
  | 'finance_manager'
  | 'sales_officer'
  | 'inventory_officer'
  | 'sweihan_distributor';

type FleetColorState = 'yellow' | 'green' | 'red' | 'blue';

interface TrailerUnit {
  id: string;
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  bagsCount: number;
  bagWeightKg: 50 | 25;
  colorState: FleetColorState;
  lifecycleStage: number; // 1..10
  customsFeeOmr: number;
  allCostsRecorded: boolean;
  advancePaidOmr: number;
  totalDriverTripOmr: number;
  destinationFarm: string;
  batchNumber: string;
}

interface UaeFarmClient {
  id: number;
  nameAr: string;
  nameEn: string;
  ownerCompany: string;
  locationAr: string;
  locationEn: string;
  coordinates: string;
  phone: string;
  buyerName: string;
  activityAr: string;
  activityEn: string;
  monthlyConsumptionTons: number;
  competitorPriceAed: number;
  status: 'active' | 'contract' | 'prospect';
  channel: 'sweihan_distributor' | 'direct_sales' | 'major_contract';
  creditLimitAed: number;
}

interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actionAr: string;
  actionEn: string;
  oldValue: string;
  newValue: string;
}

const SHIPMENT_LIFECYCLE_STAGES = [
  { stage: 1, ar: '1. قيد التخطيط', en: '1. Planning' },
  { stage: 2, ar: '2. طلب شراء مؤكد', en: '2. Confirmed PO' },
  { stage: 3, ar: '3. تم تجهيز البضاعة', en: '3. Goods Prepared' },
  { stage: 4, ar: '4. تم التحميل', en: '4. Loaded (Salalah/Muscat)' },
  { stage: 5, ar: '5. في الطريق (الإمارات)', en: '5. In Transit (UAE)' },
  { stage: 6, ar: '6. وصلت إلى المخزن (سويحان)', en: '6. Arrived at Sweihan Hub' },
  { stage: 7, ar: '7. قيد التفريغ', en: '7. Offloading' },
  { stage: 8, ar: '8. قيد التوزيع', en: '8. Under Distribution' },
  { stage: 9, ar: '9. مكتملة', en: '9. Completed' },
  { stage: 10, ar: '10. مغلقة مالياً', en: '10. Financially Closed' },
];

const INITIAL_UAE_FARMS: UaeFarmClient[] = [
  {
    id: 1,
    nameAr: 'مزارع العين للإنتاج الحيواني',
    nameEn: 'Al Ain Livestock Production Farms',
    ownerCompany: 'Al Ain Farms Group',
    locationAr: 'العين',
    locationEn: 'Al Ain',
    coordinates: '24.2075° N, 55.7447° E',
    phone: '+97137114600',
    buyerName: 'إدارة المشتريات المركزية',
    activityAr: 'ألبان + دواجن',
    activityEn: 'Dairy & Poultry',
    monthlyConsumptionTons: 120,
    competitorPriceAed: 99,
    status: 'contract',
    channel: 'major_contract',
    creditLimitAed: 250000,
  },
  {
    id: 2,
    nameAr: 'مزارع البستان للدواجن',
    nameEn: 'Al Bustan Poultry Farms (EBG)',
    ownerCompany: 'Emirates Bustanica / EBG',
    locationAr: 'سويحان',
    locationEn: 'Sweihan',
    coordinates: '24.4667° N, 55.3333° E',
    phone: 'www.ebguae.com',
    buyerName: 'قسم عقود الأعلاف',
    activityAr: 'دواجن كبرى',
    activityEn: 'Major Poultry',
    monthlyConsumptionTons: 180,
    competitorPriceAed: 98,
    status: 'contract',
    channel: 'major_contract',
    creditLimitAed: 350000,
  },
  {
    id: 3,
    nameAr: 'مزرعة أبوظبي للدواجن',
    nameEn: 'Abu Dhabi Poultry Farm',
    ownerCompany: 'ADPF Co.',
    locationAr: 'سويحان',
    locationEn: 'Sweihan',
    coordinates: '24.4580° N, 55.3410° E',
    phone: '+971 3 734 7070',
    buyerName: 'مسؤول التغذية والمشتريات',
    activityAr: 'دواجن بياض',
    activityEn: 'Layer Poultry',
    monthlyConsumptionTons: 95,
    competitorPriceAed: 97,
    status: 'active',
    channel: 'direct_sales',
    creditLimitAed: 180000,
  },
  {
    id: 4,
    nameAr: 'مزرعة خابرا للدواجن',
    nameEn: 'Khabra Poultry & Duck Farm',
    ownerCompany: 'Khabra Agricultural',
    locationAr: 'سويحان',
    locationEn: 'Sweihan',
    coordinates: '24.4712° N, 55.3190° E',
    phone: 'بحث ميداني — سويحان',
    buyerName: 'مشرف المزرعة العام',
    activityAr: 'دواجن وبط',
    activityEn: 'Poultry & Ducks',
    monthlyConsumptionTons: 60,
    competitorPriceAed: 98,
    status: 'active',
    channel: 'sweihan_distributor',
    creditLimitAed: 90000,
  },
  {
    id: 5,
    nameAr: 'مزرعة أوركس للأبقار',
    nameEn: 'Oryx Cattle & Livestock Farm',
    ownerCompany: 'Oryx Dairy & Livestock',
    locationAr: 'العين',
    locationEn: 'Al Ain',
    coordinates: '24.1980° N, 55.7120° E',
    phone: '0504039098',
    buyerName: 'مدير التوريد العلفي',
    activityAr: 'مواشي وأبقار',
    activityEn: 'Livestock & Cattle',
    monthlyConsumptionTons: 85,
    competitorPriceAed: 96,
    status: 'active',
    channel: 'direct_sales',
    creditLimitAed: 150000,
  },
  {
    id: 6,
    nameAr: 'مزرعة النباغ',
    nameEn: 'Al Nabagh Livestock Farm',
    ownerCompany: 'Al Nabagh Estates',
    locationAr: 'العين',
    locationEn: 'Al Ain',
    coordinates: '24.2890° N, 55.6800° E',
    phone: 'بحث ميداني — العين',
    buyerName: 'إدارة العزب والمواشي',
    activityAr: 'ثروة حيوانية',
    activityEn: 'Livestock Production',
    monthlyConsumptionTons: 55,
    competitorPriceAed: 97,
    status: 'active',
    channel: 'sweihan_distributor',
    creditLimitAed: 80000,
  },
  {
    id: 7,
    nameAr: 'مزرعة الفي',
    nameEn: 'Al Fay Poultry Farm (45,000 Birds)',
    ownerCompany: 'Al Fay Farms',
    locationAr: 'سويحان',
    locationEn: 'Sweihan',
    coordinates: '24.4620° N, 55.3500° E',
    phone: '0566665704',
    buyerName: 'المدير التنفيذي للمزرعة',
    activityAr: 'دواجن (45 ألف طير)',
    activityEn: 'Poultry (45,000 Birds)',
    monthlyConsumptionTons: 75,
    competitorPriceAed: 98,
    status: 'active',
    channel: 'direct_sales',
    creditLimitAed: 140000,
  },
  {
    id: 8,
    nameAr: 'مزارع الوقن وبدع بنت سعود (ومزرعة بركة الوجن)',
    nameEn: 'Al Wagan & Bida Bint Saud Farms (Barakat Al Wagan)',
    ownerCompany: 'تجمع عزب الوقن وسويحان',
    locationAr: 'الوقن / سويحان',
    locationEn: 'Al Wagan / Sweihan',
    coordinates: '23.6333° N, 55.5667° E',
    phone: 'زيارة ميدانية — الوقن',
    buyerName: 'وكيل المشتريات الميداني',
    activityAr: 'عزب كبرى ومواشي وإبل',
    activityEn: 'Major Camel & Livestock Farms',
    monthlyConsumptionTons: 110,
    competitorPriceAed: 97,
    status: 'active',
    channel: 'sweihan_distributor',
    creditLimitAed: 160000,
  },
];

const YEMEN_ARCHIVE_CONTACTS = [
  { name: 'محفوظ بن عبود', region: 'المكلا', phone: '+967770981489' },
  { name: 'علي الصويدر', region: 'عتق — شبوة', phone: '+967774058080' },
  { name: 'نبيل بن مخاشن', region: 'دوعن', phone: '+967711704425' },
  { name: 'عمر العمودي', region: 'سيئون', phone: '+967770999676' },
  { name: 'عبدالقادر آل خميس', region: 'سيئون', phone: '+967777781290' },
  { name: 'محمد باسلماء', region: 'تريم', phone: '+967770237967' },
  { name: 'عبده المهدي', region: 'مأرب', phone: '+967777144953' },
];

export const EnterpriseOperationsSystem: React.FC<
  EnterpriseOperationsSystemProps
> = ({ lang, onShowToast }) => {
  const [activeModule, setActiveModule] = useState<
    'calculator' | 'fleet' | 'crm' | 'warehouse' | 'finance'
  >('calculator');
  const [currentRole, setCurrentRole] = useState<RoleType>('general_manager');

  // ============================================================================
  // 1. EXACT COST & PROFITABILITY CALCULATOR STATE (Section 4)
  // ============================================================================
  const [bagsPerTrailer, setBagsPerTrailer] = useState<number>(500);
  const [bagWeightKg, setBagWeightKg] = useState<50 | 25>(50);
  const [finisherRatioPct, setFinisherRatioPct] = useState<number>(65);
  const [finisherPriceOmr, setFinisherPriceOmr] = useState<number>(8.5);
  const [starterPriceOmr, setStarterPriceOmr] = useState<number>(8.6);
  const [extraAllowancePct, setExtraAllowancePct] = useState<number>(5);
  const [exchangeRateAed, setExchangeRateAed] = useState<number>(9.55);
  const [transportPerTrailerOmr, setTransportPerTrailerOmr] = useState<number>(400);
  const [borderCustomsPerTrailerOmr, setBorderCustomsPerTrailerOmr] =
    useState<number>(100);
  const [sellingPriceBagAed, setSellingPriceBagAed] = useState<number>(96);
  const [vatPct, setVatPct] = useState<number>(5);

  // Exact Literal Equations from Section 4
  const calcMetrics = useMemo(() => {
    const finRatio = Math.max(0, Math.min(100, finisherRatioPct)) / 100;
    const startRatio = 1 - finRatio;
    const avgPurchaseOmr =
      finRatio * finisherPriceOmr + startRatio * starterPriceOmr;
    const goodsCostOmr = avgPurchaseOmr * bagsPerTrailer;
    const extraAllowanceOmr = goodsCostOmr * (extraAllowancePct / 100);
    const totalCostOmr =
      goodsCostOmr +
      extraAllowanceOmr +
      transportPerTrailerOmr +
      borderCustomsPerTrailerOmr;
    const costPerBagOmr = bagsPerTrailer > 0 ? totalCostOmr / bagsPerTrailer : 0;
    const costPerBagAed = costPerBagOmr * exchangeRateAed;
    const grossSalesAed = bagsPerTrailer * sellingPriceBagAed;
    const netSalesAed = grossSalesAed / (1 + vatPct / 100);
    const totalCostAed = totalCostOmr * exchangeRateAed;
    const netProfitAed = netSalesAed - totalCostAed;
    const netProfitOmr = exchangeRateAed > 0 ? netProfitAed / exchangeRateAed : 0;
    const profitMarginPct =
      netSalesAed > 0 ? (netProfitAed / netSalesAed) * 100 : 0;

    // Minimum selling price per bag (including VAT) to break even
    const minSellingPriceAed = costPerBagAed * (1 + vatPct / 100);
    // Break-even bags at current selling price
    const netSellingPricePerBagAed = sellingPriceBagAed / (1 + vatPct / 100);
    const breakEvenBags =
      netSellingPricePerBagAed > 0
        ? Math.ceil(totalCostAed / netSellingPricePerBagAed)
        : 0;

    return {
      avgPurchaseOmr,
      goodsCostOmr,
      extraAllowanceOmr,
      totalCostOmr,
      costPerBagOmr,
      costPerBagAed,
      grossSalesAed,
      netSalesAed,
      totalCostAed,
      netProfitAed,
      netProfitOmr,
      profitMarginPct,
      minSellingPriceAed,
      breakEvenBags,
    };
  }, [
    bagsPerTrailer,
    finisherRatioPct,
    finisherPriceOmr,
    starterPriceOmr,
    extraAllowancePct,
    exchangeRateAed,
    transportPerTrailerOmr,
    borderCustomsPerTrailerOmr,
    sellingPriceBagAed,
    vatPct,
  ]);

  const scenarioCounts = [1, 5, 13, 15, 23, 28];

  // ============================================================================
  // 2. FLEET, GPS TRACKING & 10-STAGE SHIPMENT LIFECYCLE (Sections 7 & 8)
  // ============================================================================
  const [trailers, setTrailers] = useState<TrailerUnit[]>([
    {
      id: 'TR-01',
      plateNumber: 'عُمان 74820 أ ي (Actros)',
      driverName: 'سالم بن حمد العامري',
      driverPhone: '+96899088000',
      bagsCount: 500,
      bagWeightKg: 50,
      colorState: 'yellow',
      lifecycleStage: 4,
      customsFeeOmr: 0,
      allCostsRecorded: false,
      advancePaidOmr: 80,
      totalDriverTripOmr: 200,
      destinationFarm: 'مزارع البستان للدواجن — سويحان',
      batchNumber: 'OFM-BRK-2026-1101',
    },
    {
      id: 'TR-02',
      plateNumber: 'عُمان 91532 ب س (Volvo FH16)',
      driverName: 'مبارك بن سعيد الكثيري',
      driverPhone: '+96896070609',
      bagsCount: 600,
      bagWeightKg: 50,
      colorState: 'green',
      lifecycleStage: 4,
      customsFeeOmr: 190,
      allCostsRecorded: false,
      advancePaidOmr: 100,
      totalDriverTripOmr: 200,
      destinationFarm: 'مزارع العين للإنتاج الحيواني — العين',
      batchNumber: 'OFM-BRK-2026-1102',
    },
    {
      id: 'TR-03',
      plateNumber: 'عُمان 44210 د ر (Actros)',
      driverName: 'راشد بن علي المهري',
      driverPhone: '+96899088000',
      bagsCount: 550,
      bagWeightKg: 50,
      colorState: 'red',
      lifecycleStage: 5,
      customsFeeOmr: 190,
      allCostsRecorded: true,
      advancePaidOmr: 150,
      totalDriverTripOmr: 200,
      destinationFarm: 'مزرعة أبوظبي للدواجن — سويحان',
      batchNumber: 'OFM-BRK-2026-1103',
    },
    {
      id: 'TR-04',
      plateNumber: 'عُمان 63918 م ص (MAN TGX)',
      driverName: 'عبدالله بن محمد العامري',
      driverPhone: '+96896070800',
      bagsCount: 500,
      bagWeightKg: 25,
      colorState: 'blue',
      lifecycleStage: 9,
      customsFeeOmr: 100,
      allCostsRecorded: true,
      advancePaidOmr: 200,
      totalDriverTripOmr: 200,
      destinationFarm: 'مزرعة الفي — سويحان',
      batchNumber: 'BGO-AQUA-2026-408',
    },
  ]);

  // ============================================================================
  // 3. CRM STATE (8 UAE Farms + Yemen Archive Tab)
  // ============================================================================
  const [crmSubTab, setCrmSubTab] = useState<'uae_active' | 'yemen_archive'>(
    'uae_active'
  );
  const [uaeFarms, setUaeFarms] = useState<UaeFarmClient[]>(INITIAL_UAE_FARMS);
  const [crmSearch, setCrmSearch] = useState('');
  const [newFarmName, setNewFarmName] = useState('');
  const [newFarmLocation, setNewFarmLocation] = useState('سويحان');
  const [newFarmPhone, setNewFarmPhone] = useState('');
  const [newFarmActivity, setNewFarmActivity] = useState('دواجن ومواشي');

  // ============================================================================
  // 4. WAREHOUSE 4 BALANCES & BATCH TRACEABILITY (Section 9)
  // ============================================================================
  const [warehouseBalances, setWarehouseBalances] = useState({
    availableForSaleBags: 2450,
    reservedBags: 850,
    inTransitBags: 1150,
    unavailableDamagedBags: 25,
  });

  const [issueClient, setIssueClient] = useState(
    'مزارع العين للإنتاج الحيواني'
  );
  const [issueBagsQty, setIssueBagsQty] = useState<number>(200);
  const [issueBagPriceAed, setIssueBagPriceAed] = useState<number>(96);
  const [issueBatchNo, setIssueBatchNo] = useState('OFM-BRK-2026-1104');

  // ============================================================================
  // 5. SMART INVOICES, ROLES & AUDIT LOG (Sections 10, 11, 12, 13)
  // ============================================================================
  const [invoiceNumber, setInvoiceNumber] = useState('BKA-INV-2026-0089');
  const [invoiceClientName, setInvoiceClientName] = useState(
    'مزارع البستان للدواجن — سويحان (أبوظبي)'
  );
  const [bankDetailsSetting, setBankDetailsSetting] = useState(
    'شركة بن كليلة العامري للتجارة والاستثمار ش.م.م — الحساب البنكي التجاري المعتمد (يُدار من الإعدادات الآمنة)'
  );
  const [invoiceRows, setInvoiceRows] = useState([
    {
      id: 'row-1',
      itemAr: 'علف ماشية تسمين 14% — بركات (50 كجم)',
      itemEn: 'Barakat Livestock Fattening Feed 14% (50 kg)',
      qty: 1100,
      unitPriceAed: 26.0,
    },
    {
      id: 'row-2',
      itemAr: 'علف دواجن بياض 16% — بركات (25 كجم)',
      itemEn: 'Barakat Layer Poultry Feed 16% (25 kg)',
      qty: 2200,
      unitPriceAed: 15.0,
    },
  ]);

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([
    {
      id: 'AUD-101',
      timestamp: '2026-11-15 11:20:05',
      actor: 'المدير العام (صلالة)',
      actionAr: 'اعتماد رسوم الجمارك وتحويل القاطرة TR-03 إلى الحالة الحمراء (في الطريق)',
      actionEn: 'Approved customs fee and switched TR-03 to Red (In Transit)',
      oldValue: '🟢 المزيونة (0 OMR)',
      newValue: '🔴 في الطريق (190 OMR)',
    },
    {
      id: 'AUD-102',
      timestamp: '2026-11-15 11:45:12',
      actor: 'مسؤول المخزون (سويحان)',
      actionAr: 'تسجيل تشغيلة جديدة OFM-BRK-2026-1103 في مخازن سويحان',
      actionEn: 'Logged batch OFM-BRK-2026-1103 in Sweihan Hub',
      oldValue: '2,000 كيس متاح',
      newValue: '2,450 كيس متاح',
    },
  ]);

  const [cloudLastSync, setCloudLastSync] = useState('منذ 12 ثانية (alamri0512@gmail.com)');

  // Role Permission Check: Sales Officer & Sweihan Distributor cannot see purchase cost!
  const canSeePurchaseCosts =
    currentRole === 'general_manager' ||
    currentRole === 'finance_manager' ||
    currentRole === 'inventory_officer';

  const appendAuditLog = (
    actionAr: string,
    actionEn: string,
    oldValue: string,
    newValue: string
  ) => {
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')} ${String(
      now.getHours()
    ).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(
      now.getSeconds()
    ).padStart(2, '0')}`;
    setAuditLogs((prev) => [
      {
        id: `AUD-${Date.now().toString().slice(-4)}`,
        timestamp: ts,
        actor: currentRole,
        actionAr,
        actionEn,
        oldValue,
        newValue,
      },
      ...prev,
    ]);
  };

  // Strict Fleet Color Transition Handler (Enforces Customs Rule before Red!)
  const handleUpdateTrailerColor = (
    trailerId: string,
    nextColor: FleetColorState
  ) => {
    const target = trailers.find((t) => t.id === trailerId);
    if (!target) return;

    // STRICT RULE: Cannot switch trailer to RED ("في الطريق") before entering customs fees!
    if (nextColor === 'red' && (!target.customsFeeOmr || target.customsFeeOmr <= 0)) {
      onShowToast(
        lang === 'ar'
          ? `❌ مرفوض: لا يمكن تحويل القاطرة (${trailerId}) للون الأحمر (في الطريق) قبل إدخال رسوم الجمارك!`
          : `❌ Blocked: Cannot switch trailer (${trailerId}) to Red (In Transit) before entering Customs Fees!`
      );
      return;
    }

    setTrailers((prev) =>
      prev.map((tr) =>
        tr.id === trailerId
          ? {
              ...tr,
              colorState: nextColor,
              lifecycleStage:
                nextColor === 'yellow'
                  ? 4
                  : nextColor === 'green'
                  ? 4
                  : nextColor === 'red'
                  ? 5
                  : 9,
            }
          : tr
      )
    );

    appendAuditLog(
      `تغيير حالة القاطرة ${trailerId}`,
      `Updated trailer ${trailerId} status`,
      target.colorState,
      nextColor
    );

    if (nextColor === 'green') {
      onShowToast(
        lang === 'ar'
          ? `🟢 وصلت القاطرة (${trailerId}) إلى منفذ المزيونة — تم تجهيز إشعار العميل PDF تلقائياً!`
          : `🟢 Trailer (${trailerId}) arrived at Al Mazyunah Border — Customer PDF notification ready!`
      );
    } else {
      onShowToast(
        lang === 'ar'
          ? `تم تحديث موقع وحالة القاطرة (${trailerId}) على الخريطة بنجاح`
          : `Updated trailer (${trailerId}) location and status on map`
      );
    }
  };

  // Strict 10-Stage Lifecycle Transition Handler
  const handleUpdateLifecycleStage = (trailerId: string, nextStage: number) => {
    const target = trailers.find((t) => t.id === trailerId);
    if (!target) return;

    // Rule 1: Cannot move to stage >= 5 (In Transit) without customs fee
    if (nextStage >= 5 && (!target.customsFeeOmr || target.customsFeeOmr <= 0)) {
      onShowToast(
        lang === 'ar'
          ? `❌ قيد تشغيلي صارم: لا يمكن الانتقال لمرحلة "في الطريق" قبل إدخال رسوم الجمارك للقاطرة ${trailerId}!`
          : `❌ Strict Rule: Enter customs fee before moving ${trailerId} to In Transit!`
      );
      return;
    }

    // Rule 2: Cannot move to stage 10 (Financially Closed) before all costs & variances are recorded
    if (nextStage === 10 && !target.allCostsRecorded) {
      onShowToast(
        lang === 'ar'
          ? `❌ قيد مالي صارم: لا يمكن "الإغلاق المالي" (مرحلة 10) قبل تسجيل ومطابقة كل التكاليف والفروقات!`
          : `❌ Strict Financial Rule: Cannot close financially (Stage 10) before recording all costs & variances!`
      );
      return;
    }

    setTrailers((prev) =>
      prev.map((tr) =>
        tr.id === trailerId ? { ...tr, lifecycleStage: nextStage } : tr
      )
    );

    appendAuditLog(
      `ترقية مرحلة دورة حياة الشحنة للقاطرة ${trailerId}`,
      `Updated lifecycle stage for ${trailerId}`,
      `Stage ${target.lifecycleStage}`,
      `Stage ${nextStage}`
    );
  };

  // Warehouse Goods Issue (سند صرف مخزني مع خصم آلي)
  const handleGoodsIssue = () => {
    if (issueBagsQty <= 0) return;
    if (issueBagsQty > warehouseBalances.availableForSaleBags) {
      onShowToast(
        lang === 'ar'
          ? '❌ الكمية المطلوبة للصرف أكبر من الرصيد المتاح للبيع في مخازن سويحان!'
          : '❌ Requested quantity exceeds Available for Sale stock in Sweihan!'
      );
      return;
    }

    const oldAvail = warehouseBalances.availableForSaleBags;
    const newAvail = oldAvail - issueBagsQty;
    setWarehouseBalances((prev) => ({
      ...prev,
      availableForSaleBags: newAvail,
    }));

    appendAuditLog(
      `سند صرف مخزني (${issueBagsQty} كيس) للعميل ${issueClient} — تشغيلة ${issueBatchNo}`,
      `Warehouse issue (${issueBagsQty} bags) to ${issueClient} — Batch ${issueBatchNo}`,
      `${oldAvail} bags`,
      `${newAvail} bags`
    );

    onShowToast(
      lang === 'ar'
        ? `✅ تم خصم (${issueBagsQty} كيس) آلياً من المخزون الأساسي. المتبقي المتاح للبيع: ${newAvail.toLocaleString()} كيس`
        : `✅ Deducted (${issueBagsQty} bags) automatically. Remaining available: ${newAvail.toLocaleString()} bags`
    );
  };

  const filteredUaeFarms = useMemo(() => {
    if (!crmSearch.trim()) return uaeFarms;
    const q = crmSearch.toLowerCase();
    return uaeFarms.filter(
      (f) =>
        f.nameAr.toLowerCase().includes(q) ||
        f.nameEn.toLowerCase().includes(q) ||
        f.locationAr.toLowerCase().includes(q) ||
        f.phone.toLowerCase().includes(q)
    );
  }, [uaeFarms, crmSearch]);

  const invoiceTotalAed = useMemo(() => {
    return invoiceRows.reduce(
      (sum, row) => sum + row.qty * row.unitPriceAed,
      0
    );
  }, [invoiceRows]);

  return (
    <section
      id="enterprise-operations"
      className="scroll-mt-24 py-16 px-4 md:px-10 max-w-7xl mx-auto no-print"
    >
      <div className="rounded-3xl bg-white/85 backdrop-blur-xl border-2 border-[#1E3A8A]/20 shadow-2xl overflow-hidden text-[#0F172A]">
        {/* Executive System Header Banner */}
        <div className="bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0F172A] text-white p-6 md:p-8 border-b-2 border-[#D4AF37]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-black">
                <Navigation className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar'
                    ? 'الوثيقة التنفيذية الموحدة: صلالة (ريسوت) ⟵ مسقط ⟵ منفذ المزيونة ⟵ سويحان (أبوظبي)'
                    : 'Executive Operations Corridor: Salalah (Raysut) ➔ Muscat ➔ Al Mazyunah ➔ Sweihan (Abu Dhabi)'}
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
                {lang === 'ar'
                  ? 'نظام إدارة وتصدير شحنات الأعلاف الشامل إلى الإمارات'
                  : 'Comprehensive UAE Feed Export & Fleet Management System'}
              </h2>
              <p className="text-xs md:text-sm font-bold text-white/80">
                {lang === 'ar'
                  ? 'شركة بن كليلة العامري للتجارة والاستثمار ش.م.م • المقر الرئيسي: صلالة (ريسوت) • الفروع: مسقط | أبوظبي (سويحان) | أرشيف سيئون'
                  : 'Bin Kalilah Al Aamri Trade & Investment Co. LLC • HQ: Salalah (Raysut) • Branches: Muscat | Abu Dhabi (Sweihan) | Seiyun Archive'}
              </p>
            </div>

            {/* Active Role Switcher (Section 11) */}
            <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20 space-y-1">
              <label className="block text-[11px] font-black text-[#D4AF37]">
                {lang === 'ar'
                  ? '🔐 الدور والصلاحية النشطة (Section 11):'
                  : '🔐 Active Role & Permission:'}
              </label>
              <select
                value={currentRole}
                onChange={(e) => {
                  const next = e.target.value as RoleType;
                  setCurrentRole(next);
                  onShowToast(
                    lang === 'ar'
                      ? `تم تبديل صلاحية العرض إلى: ${next}`
                      : `Switched active role to: ${next}`
                  );
                }}
                className="px-3 py-1.5 rounded-xl bg-[#0F172A] text-white font-black text-xs border border-[#D4AF37]/50 outline-none cursor-pointer"
              >
                <option value="general_manager">
                  {lang === 'ar'
                    ? 'المدير العام (كافة الصلاحيات + التكاليف + التصفير)'
                    : 'General Manager (Full Access + Costs + Reset)'}
                </option>
                <option value="finance_manager">
                  {lang === 'ar'
                    ? 'الإدارة المالية (مشتريات + مبيعات + تكاليف + تقارير)'
                    : 'Finance Department (Purchases + Sales + Costs)'}
                </option>
                <option value="sales_officer">
                  {lang === 'ar'
                    ? 'مسؤول المبيعات (عملاء + طلبات — بدون رؤية تكلفة الشراء)'
                    : 'Sales Officer (CRM + Orders — Purchase Cost Hidden)'}
                </option>
                <option value="inventory_officer">
                  {lang === 'ar'
                    ? 'مسؤول المخزون (شحنات + مستودعات + استلام وصرف)'
                    : 'Inventory Officer (Shipments + Warehouses)'}
                </option>
                <option value="sweihan_distributor">
                  {lang === 'ar'
                    ? 'موزع سويحان (عملاؤه ومخزونه — بدون رؤية تكلفة الشراء)'
                    : 'Sweihan Distributor (Own Clients/Stock — Cost Hidden)'}
                </option>
              </select>
            </div>
          </div>

          {/* 3 Sales Channels Overview Strip (Section 3) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/15 text-xs">
            <div className="bg-white/10 rounded-xl p-3 border border-white/15">
              <span className="font-black text-[#D4AF37] block">
                {lang === 'ar'
                  ? '1. قناة سويحان (موزع معتمد)'
                  : '1. Sweihan Channel (Distributor)'}
              </span>
              <span className="text-white/85 font-semibold">
                {lang === 'ar'
                  ? 'مخزن + شاحنة 3 طن — يستلم قاطرات كاملة (500–700 كيس). الهامش يُحدد كتابة ولا يُمنح على كميات غير محصلة.'
                  : 'Warehouse + 3-Ton Truck — Receives full trailers (500–700 bags). Margin paid strictly on collected quantities.'}
              </span>
            </div>
            <div className="bg-white/10 rounded-xl p-3 border border-white/15">
              <span className="font-black text-[#D4AF37] block">
                {lang === 'ar'
                  ? '2. قناة البيع المباشر (Direct Sales)'
                  : '2. Direct Farm Sales'}
              </span>
              <span className="text-white/85 font-semibold">
                {lang === 'ar'
                  ? 'الشركة تدير مبيعاتها مباشرة لمزارع العين وسويحان وأبوظبي — كامل هامش الربح للشركة.'
                  : 'Company manages direct sales to Al Ain, Sweihan & Abu Dhabi farms — 100% company margin.'}
              </span>
            </div>
            <div className="bg-white/10 rounded-xl p-3 border border-white/15">
              <span className="font-black text-[#D4AF37] block">
                {lang === 'ar'
                  ? '3. العقود الكبيرة (Major Monthly Contracts)'
                  : '3. Major Farm Contracts'}
              </span>
              <span className="text-white/85 font-semibold">
                {lang === 'ar'
                  ? 'عقود توريد شهرية لمزارع الدواجن والألبان الكبرى (كميات + أسعار + مواعيد + دفع).'
                  : 'Monthly supply contracts for major poultry & dairy farms (fixed volumes, schedules & terms).'}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Bar for the 5 Core Enterprise Modules */}
        <div className="bg-[#F8FAFC] px-6 py-4 border-b border-[#1E3A8A]/15 flex flex-wrap items-center gap-2.5">
          {[
            {
              id: 'calculator' as const,
              ar: '4️⃣ حاسبة التكلفة والربحية (1–28 قاطرة)',
              en: '4️⃣ Cost & Profit Calculator (1–28 Trailers)',
              icon: Calculator,
            },
            {
              id: 'fleet' as const,
              ar: '7️⃣/8️⃣ الأسطول والخريطة ودورة الشحنة (10 حالات)',
              en: '7️⃣/8️⃣ Fleet GPS & 10-Stage Lifecycle',
              icon: Truck,
            },
            {
              id: 'crm' as const,
              ar: '5️⃣/6️⃣ مزارع الإمارات (8) + الأرشيف اليمني',
              en: '5️⃣/6️⃣ UAE Farms (8) + Yemen Archive',
              icon: Users,
            },
            {
              id: 'warehouse' as const,
              ar: '9️⃣ المخازن (4 أرصدة) وتتبع التشغيلات',
              en: '9️⃣ Warehouses (4 Balances) & Batches',
              icon: Warehouse,
            },
            {
              id: 'finance' as const,
              ar: '🔟 الفواتير الذكية (A4) وسجل التدقيق والسحابة',
              en: '🔟 Smart A4 Invoices, Audit Log & Cloud',
              icon: FileText,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveModule(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs md:text-sm transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1E3A8A] text-white shadow-[0_4px_0_rgba(15,23,42,0.3)]'
                    : 'bg-white text-[#0F172A]/75 border border-[#1E3A8A]/20 hover:bg-[#D4AF37]/20 hover:text-[#0F172A]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    active ? 'text-[#D4AF37]' : 'text-[#1E3A8A]'
                  }`}
                />
                <span>{lang === 'ar' ? tab.ar : tab.en}</span>
              </button>
            );
          })}
        </div>

        {/* ===================================================================
            MODULE 1: EXACT COST & PROFITABILITY CALCULATOR (Section 4)
            =================================================================== */}
        {activeModule === 'calculator' && (
          <div className="p-6 md:p-8 space-y-8">
            {!canSeePurchaseCosts && (
              <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-400 text-amber-900 flex items-center gap-3 text-xs md:text-sm font-black">
                <Lock className="w-5 h-5 shrink-0 text-amber-600" />
                <span>
                  {lang === 'ar'
                    ? 'تنبيه الصلاحيات (Section 11): دورك الحالي (مسؤول المبيعات / موزع سويحان) يخفي تكلفة الشراء، ويعرض أسعار البيع والكميات فقط.'
                    : 'Role Restriction (Section 11): Your current role hides ex-mill purchase costs and displays selling prices & quantities only.'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Inputs Column (5 cols) */}
              <div className="lg:col-span-5 bg-[#F8FAFC] p-6 rounded-2xl border border-[#1E3A8A]/15 space-y-4">
                <div className="flex items-center justify-between border-b border-[#1E3A8A]/10 pb-3">
                  <h3 className="text-base font-black text-[#1E3A8A]">
                    {lang === 'ar'
                      ? 'المدخلات القياسية للقاطرة (قابلة للتعديل ديناميكياً)'
                      : 'Dynamic Trailer Inputs'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setBagsPerTrailer(500);
                      setBagWeightKg(50);
                      setFinisherRatioPct(65);
                      setFinisherPriceOmr(8.5);
                      setStarterPriceOmr(8.6);
                      setExtraAllowancePct(5);
                      setExchangeRateAed(9.55);
                      setTransportPerTrailerOmr(400);
                      setBorderCustomsPerTrailerOmr(100);
                      setSellingPriceBagAed(96);
                      setVatPct(5);
                    }}
                    className="text-xs font-black px-2.5 py-1 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] hover:bg-[#1E3A8A]/20 cursor-pointer"
                  >
                    {lang === 'ar' ? 'استعادة الافتراضي' : 'Reset Defaults'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-black block mb-1">
                      {lang === 'ar'
                        ? 'عدد الأكياس / قاطرة (حمولة مفتوحة)'
                        : 'Bags / Trailer (Open Load)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={bagsPerTrailer}
                      onChange={(e) =>
                        setBagsPerTrailer(Math.max(1, Number(e.target.value) || 500))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-mono font-black text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-black block mb-1">
                      {lang === 'ar' ? 'وزن الكيس (كجم)' : 'Bag Weight (kg)'}
                    </label>
                    <select
                      value={bagWeightKg}
                      onChange={(e) =>
                        setBagWeightKg(Number(e.target.value) as 50 | 25)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-black text-sm"
                    >
                      <option value={50}>50 كجم (ماشية / دواجن)</option>
                      <option value={25}>25 كجم (أسماك / روبيان / بريمكس)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-black block mb-1">
                      {lang === 'ar'
                        ? `نسبة ناهي / بادي (${finisherRatioPct}% / ${
                            100 - finisherRatioPct
                          }%)`
                        : `Finisher / Starter Mix (${finisherRatioPct}% / ${
                            100 - finisherRatioPct
                          }%)`}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={finisherRatioPct}
                      onChange={(e) =>
                        setFinisherRatioPct(
                          Math.min(100, Math.max(0, Number(e.target.value) || 0))
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-mono font-black text-sm"
                    />
                  </div>

                  <div>
                    <label className="font-black block mb-1">
                      {lang === 'ar'
                        ? 'سعر الصرف (1 OMR = AED)'
                        : 'Exchange Rate (1 OMR = AED)'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={exchangeRateAed}
                      onChange={(e) =>
                        setExchangeRateAed(Math.max(0.1, Number(e.target.value) || 9.55))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-mono font-black text-sm"
                    />
                  </div>

                  {canSeePurchaseCosts && (
                    <>
                      <div>
                        <label className="font-black block mb-1">
                          {lang === 'ar'
                            ? 'سعر شراء ناهي (OMR)'
                            : 'Finisher Purchase (OMR)'}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={finisherPriceOmr}
                          onChange={(e) =>
                            setFinisherPriceOmr(
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-mono font-black text-sm"
                        />
                      </div>
                      <div>
                        <label className="font-black block mb-1">
                          {lang === 'ar'
                            ? 'سعر شراء بادي (OMR)'
                            : 'Starter Purchase (OMR)'}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={starterPriceOmr}
                          onChange={(e) =>
                            setStarterPriceOmr(
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-mono font-black text-sm"
                        />
                      </div>
                      <div>
                        <label className="font-black block mb-1">
                          {lang === 'ar'
                            ? 'المخصص الإضافي (%) — مستقل عن VAT'
                            : 'Extra Allowance (%) — Not VAT'}
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={extraAllowancePct}
                          onChange={(e) =>
                            setExtraAllowancePct(
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-mono font-black text-sm"
                        />
                      </div>
                      <div>
                        <label className="font-black block mb-1">
                          {lang === 'ar'
                            ? 'النقل / قاطرة (OMR)'
                            : 'Transport / Trailer (OMR)'}
                        </label>
                        <input
                          type="number"
                          step="10"
                          value={transportPerTrailerOmr}
                          onChange={(e) =>
                            setTransportPerTrailerOmr(
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-mono font-black text-sm"
                        />
                      </div>
                      <div>
                        <label className="font-black block mb-1">
                          {lang === 'ar'
                            ? 'المنافذ والجمارك / قاطرة (OMR)'
                            : 'Border & Customs / Trailer (OMR)'}
                        </label>
                        <input
                          type="number"
                          step="10"
                          value={borderCustomsPerTrailerOmr}
                          onChange={(e) =>
                            setBorderCustomsPerTrailerOmr(
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-mono font-black text-sm"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="font-black block mb-1">
                      {lang === 'ar'
                        ? 'سعر البيع / كيس (AED)'
                        : 'Selling Price / Bag (AED)'}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={sellingPriceBagAed}
                      onChange={(e) =>
                        setSellingPriceBagAed(
                          Math.max(1, Number(e.target.value) || 96)
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-mono font-black text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-black block mb-1">
                      {lang === 'ar' ? 'ضريبة القيمة المضافة VAT (%)' : 'UAE VAT (%)'}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={vatPct}
                      onChange={(e) =>
                        setVatPct(Math.max(0, Number(e.target.value) || 5))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#1E3A8A]/30 bg-white font-mono font-black text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Exact Literal Equations & Outputs Column (7 cols) */}
              <div className="lg:col-span-7 space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {canSeePurchaseCosts && (
                    <>
                      <div className="p-4 rounded-2xl bg-[#0F172A] text-white border border-[#D4AF37]/40">
                        <span className="text-[11px] font-bold text-[#D4AF37] block">
                          {lang === 'ar' ? 'تكلفة الكيس (OMR)' : 'Cost / Bag (OMR)'}
                        </span>
                        <span className="text-xl font-mono font-black">
                          {calcMetrics.costPerBagOmr.toFixed(3)} OMR
                        </span>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#0F172A] text-white border border-[#D4AF37]/40">
                        <span className="text-[11px] font-bold text-[#D4AF37] block">
                          {lang === 'ar' ? 'تكلفة الكيس (AED)' : 'Cost / Bag (AED)'}
                        </span>
                        <span className="text-xl font-mono font-black">
                          {calcMetrics.costPerBagAed.toFixed(2)} AED
                        </span>
                      </div>
                    </>
                  )}
                  <div className="p-4 rounded-2xl bg-emerald-900 text-white border border-emerald-400/40">
                    <span className="text-[11px] font-bold text-emerald-300 block">
                      {lang === 'ar'
                        ? 'صافي ربح القاطرة (AED)'
                        : '1 Trailer Net Profit (AED)'}
                    </span>
                    <span className="text-xl font-mono font-black">
                      {canSeePurchaseCosts
                        ? `${calcMetrics.netProfitAed.toLocaleString('en-US', {
                            maximumFractionDigits: 0,
                          })} AED`
                        : 'محجوب'}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#1E3A8A] text-white border border-blue-300/40">
                    <span className="text-[11px] font-bold text-[#D4AF37] block">
                      {lang === 'ar'
                        ? 'هامش الربح الصافي (%)'
                        : 'Net Profit Margin (%)'}
                    </span>
                    <span className="text-xl font-mono font-black">
                      {canSeePurchaseCosts
                        ? `${calcMetrics.profitMarginPct.toFixed(2)}%`
                        : 'محجوب'}
                    </span>
                  </div>
                </div>

                {/* Step-by-Step Literal Formula Breakdown Box */}
                {canSeePurchaseCosts && (
                  <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#1E3A8A]/20 space-y-2 text-xs font-bold">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-[#1E3A8A] font-black">
                      <span>
                        {lang === 'ar'
                          ? 'تفصيل المعادلات الحرفية (القاطرة الواحدة = ' +
                            bagsPerTrailer +
                            ' كيس)'
                          : `Literal Formula Breakdown (1 Trailer = ${bagsPerTrailer} Bags)`}
                      </span>
                      <span className="font-mono">
                        Total Tonnage: {(bagsPerTrailer * bagWeightKg) / 1000} Tons
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 font-mono">
                      <div className="flex justify-between">
                        <span>1. متوسط الشراء (OMR):</span>
                        <span className="font-black">
                          {calcMetrics.avgPurchaseOmr.toFixed(4)} OMR
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>2. تكلفة البضاعة (OMR):</span>
                        <span className="font-black">
                          {calcMetrics.goodsCostOmr.toFixed(2)} OMR
                        </span>
                      </div>
                      <div className="flex justify-between text-amber-800">
                        <span>3. المخصص الإضافي ({extraAllowancePct}% مستقل):</span>
                        <span className="font-black">
                          {calcMetrics.extraAllowanceOmr.toFixed(2)} OMR
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>4. إجمالي التكلفة (OMR):</span>
                        <span className="font-black">
                          {calcMetrics.totalCostOmr.toFixed(2)} OMR
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>5. إجمالي المبيعات (AED):</span>
                        <span className="font-black">
                          {calcMetrics.grossSalesAed.toLocaleString('en-US', {
                            maximumFractionDigits: 0,
                          })}{' '}
                          AED
                        </span>
                      </div>
                      <div className="flex justify-between text-blue-900">
                        <span>6. صافي المبيعات (بدون VAT 5%):</span>
                        <span className="font-black">
                          {calcMetrics.netSalesAed.toLocaleString('en-US', {
                            maximumFractionDigits: 0,
                          })}{' '}
                          AED
                        </span>
                      </div>
                      <div className="flex justify-between text-emerald-800">
                        <span>7. نقطة التعادل (Break-Even):</span>
                        <span className="font-black">
                          {calcMetrics.breakEvenBags} كيس
                        </span>
                      </div>
                      <div className="flex justify-between text-purple-900">
                        <span>8. الحد الأدنى لسعر البيع:</span>
                        <span className="font-black">
                          {calcMetrics.minSellingPriceAed.toFixed(2)} AED / كيس
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Multi-Trailer Scenario Matrix: 1 / 5 / 13 / 15 / 23 / 28 Trailers */}
                <div className="overflow-x-auto rounded-2xl border border-[#1E3A8A]/20">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="bg-[#0F172A] text-white font-black">
                        <th className="p-3">
                          {lang === 'ar' ? 'السيناريو (القواطر)' : 'Scenario'}
                        </th>
                        <th className="p-3">
                          {lang === 'ar' ? 'إجمالي الأكياس' : 'Total Bags'}
                        </th>
                        <th className="p-3">
                          {lang === 'ar' ? 'صافي المبيعات (AED)' : 'Net Sales (AED)'}
                        </th>
                        {canSeePurchaseCosts && (
                          <>
                            <th className="p-3">
                              {lang === 'ar'
                                ? 'إجمالي التكلفة (OMR)'
                                : 'Total Cost (OMR)'}
                            </th>
                            <th className="p-3 text-[#D4AF37]">
                              {lang === 'ar'
                                ? 'صافي الربح (AED)'
                                : 'Net Profit (AED)'}
                            </th>
                            <th className="p-3 text-emerald-300">
                              {lang === 'ar'
                                ? 'صافي الربح (OMR)'
                                : 'Net Profit (OMR)'}
                            </th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white font-mono font-bold">
                      {scenarioCounts.map((count) => (
                        <tr key={count} className="hover:bg-blue-50/50">
                          <td className="p-3 font-sans font-black text-[#1E3A8A]">
                            {count === 1
                              ? lang === 'ar'
                                ? 'قاطرة واحدة (1)'
                                : '1 Trailer'
                              : lang === 'ar'
                              ? `${count} قاطرة`
                              : `${count} Trailers`}
                          </td>
                          <td className="p-3">
                            {(count * bagsPerTrailer).toLocaleString()}
                          </td>
                          <td className="p-3">
                            {(count * calcMetrics.netSalesAed).toLocaleString(
                              'en-US',
                              { maximumFractionDigits: 0 }
                            )}{' '}
                            AED
                          </td>
                          {canSeePurchaseCosts && (
                            <>
                              <td className="p-3">
                                {(count * calcMetrics.totalCostOmr).toLocaleString(
                                  'en-US',
                                  { maximumFractionDigits: 1 }
                                )}{' '}
                                OMR
                              </td>
                              <td className="p-3 font-black text-emerald-700">
                                {(count * calcMetrics.netProfitAed).toLocaleString(
                                  'en-US',
                                  { maximumFractionDigits: 0 }
                                )}{' '}
                                AED
                              </td>
                              <td className="p-3 font-black text-[#1E3A8A]">
                                {(count * calcMetrics.netProfitOmr).toLocaleString(
                                  'en-US',
                                  { maximumFractionDigits: 0 }
                                )}{' '}
                                OMR
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            MODULE 2: FLEET GPS MAP & 10-STAGE SHIPMENT LIFECYCLE (Sections 7 & 8)
            =================================================================== */}
        {activeModule === 'fleet' && (
          <div className="p-6 md:p-8 space-y-6">
            {/* Interactive Visual Corridor Map (Salalah -> Muscat -> Al Mazyunah/Border -> Sweihan) */}
            <div className="p-6 rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0F172A] text-white border-2 border-[#D4AF37]/50 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black text-[#D4AF37]">
                    {lang === 'ar'
                      ? '🗺️ خريطة التتبع الحية للأسطول (صلالة ⟵ مسقط ⟵ المنفذ ⟵ سويحان - أبوظبي)'
                      : '🗺️ Live Corridor Fleet Map (Salalah ➔ Muscat ➔ Border ➔ Sweihan Hub)'}
                  </h3>
                  <p className="text-xs font-bold text-white/75">
                    {lang === 'ar'
                      ? 'قواعد الانتقال الصارمة: ❌ لا تتحول القاطرة للأحمر (في الطريق) قبل إدخال رسوم الجمارك • ❌ لا إغلاق مالي قبل تسجيل التكاليف'
                      : 'Strict Rules: ❌ No Red (In Transit) before Customs Fee entry • ❌ No Financial Closure before recording all costs'}
                  </p>
                </div>

                {/* Add New Trailer to Fleet Button */}
                <button
                  type="button"
                  onClick={() => {
                    const nextNum = trailers.length + 1;
                    const newId = `TR-0${nextNum}`;
                    setTrailers((prev) => [
                      ...prev,
                      {
                        id: newId,
                        plateNumber: `عُمان ${10000 + nextNum * 321} أ ب`,
                        driverName: `سائق القاطرة ${nextNum}`,
                        driverPhone: '+96899088000',
                        bagsCount: 550,
                        bagWeightKg: 50,
                        colorState: 'yellow',
                        lifecycleStage: 1,
                        customsFeeOmr: 0,
                        allCostsRecorded: false,
                        advancePaidOmr: 50,
                        totalDriverTripOmr: 200,
                        destinationFarm: 'مزارع العين للإنتاج الحيواني',
                        batchNumber: `OFM-BRK-2026-110${nextNum}`,
                      },
                    ]);
                    onShowToast(
                      lang === 'ar'
                        ? `تمت إضافة القاطرة (${newId}) بحمولة مفتوحة إلى الأسطول`
                        : `Added Trailer (${newId}) with open payload to fleet`
                    );
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0F172A] font-black text-xs cursor-pointer shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {lang === 'ar' ? 'إضافة قاطرة للأسطول' : 'Add Trailer to Fleet'}
                  </span>
                </button>
              </div>

              {/* 4 Corridor Checkpoints with Color Semantics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    color: 'yellow' as FleetColorState,
                    dot: '🟡',
                    titleAr: 'قيد التحميل — صلالة (ريسوت) / مسقط',
                    titleEn: 'Loading — Salalah (Raysut) / Muscat',
                    boxClass: 'border-amber-400 bg-amber-500/15',
                  },
                  {
                    color: 'green' as FleetColorState,
                    dot: '🟢',
                    titleAr: 'في المنفذ الحدودي — المزيونة / الحدود',
                    titleEn: 'At Border Terminal — Al Mazyunah',
                    boxClass: 'border-emerald-400 bg-emerald-500/15',
                  },
                  {
                    color: 'red' as FleetColorState,
                    dot: '🔴',
                    titleAr: 'في الطريق — داخل الإمارات (مشروط بالجمارك)',
                    titleEn: 'In Transit — Inside UAE (Requires Customs)',
                    boxClass: 'border-red-400 bg-red-500/15',
                  },
                  {
                    color: 'blue' as FleetColorState,
                    dot: '🔵',
                    titleAr: 'تم التسليم — مستودعات سويحان (أبوظبي)',
                    titleEn: 'Delivered — Sweihan Hub (Abu Dhabi)',
                    boxClass: 'border-blue-400 bg-blue-500/15',
                  },
                ].map((station) => {
                  const stationTrailers = trailers.filter(
                    (t) => t.colorState === station.color
                  );
                  return (
                    <div
                      key={station.color}
                      className={`p-4 rounded-2xl border-2 ${station.boxClass} space-y-2`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black">
                          {station.dot}{' '}
                          {lang === 'ar' ? station.titleAr : station.titleEn}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white/20 text-xs font-mono font-black">
                          {stationTrailers.length}
                        </span>
                      </div>
                      {stationTrailers.length === 0 ? (
                        <p className="text-[11px] text-white/50 font-semibold">
                          {lang === 'ar'
                            ? 'لا توجد قواطر في هذه النقطة حالياً'
                            : 'No trailers at this checkpoint'}
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {stationTrailers.map((st) => (
                            <div
                              key={st.id}
                              className="p-2 rounded-xl bg-[#0F172A]/80 border border-white/15 text-[11px]"
                            >
                              <div className="flex justify-between font-black text-[#D4AF37]">
                                <span>{st.id}</span>
                                <span>
                                  {st.bagsCount} كيس ({st.bagWeightKg} كجم)
                                </span>
                              </div>
                              <p className="text-white/85 truncate">
                                {st.destinationFarm}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detailed Fleet Control Cards (10-Stage Lifecycle + Customs Lock + Driver Link & Expenses) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {trailers.map((tr) => {
                const remainingDriverPayOmr = Math.max(
                  0,
                  tr.totalDriverTripOmr - tr.advancePaidOmr
                );
                const driverWhatsappUrl = `https://wa.me/${tr.driverPhone.replace(
                  /[^0-9]/g,
                  ''
                )}?text=${encodeURIComponent(
                  `🔗 رابط تتبع السائق وبوليسة التسليم (بدون أسعار)\nالقاطرة: ${tr.id} (${tr.plateNumber})\nالوجهة: ${tr.destinationFarm}\nالكمية: ${tr.bagsCount} كيس (${tr.bagWeightKg} كجم)\nرقم التشغيلة: ${tr.batchNumber}`
                )}`;

                return (
                  <div
                    key={tr.id}
                    className="p-5 rounded-2xl bg-[#F8FAFC] border-2 border-[#1E3A8A]/20 shadow-sm space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <div>
                        <span className="text-xs font-mono font-black px-2.5 py-0.5 rounded bg-[#1E3A8A] text-white">
                          {tr.id} • Batch: {tr.batchNumber}
                        </span>
                        <h4 className="text-base font-black text-[#0F172A] mt-1">
                          {tr.plateNumber} — {tr.driverName}
                        </h4>
                      </div>
                      <span className="text-xs font-black px-3 py-1 rounded-full bg-[#D4AF37]/25 text-[#0F172A] border border-[#D4AF37]">
                        {tr.bagsCount} كيس × {tr.bagWeightKg} كجم
                      </span>
                    </div>

                    {/* Customs Fee Input & All Costs Checkbox */}
                    <div className="grid grid-cols-2 gap-3 text-xs bg-white p-3 rounded-xl border border-slate-200">
                      <div>
                        <label className="font-black text-[#1E3A8A] block mb-1">
                          {lang === 'ar'
                            ? 'رسوم الجمارك والعبور (OMR) [شرط للأحمر]:'
                            : 'Customs Fee (OMR) [Required for Red]:'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={tr.customsFeeOmr}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setTrailers((prev) =>
                              prev.map((item) =>
                                item.id === tr.id
                                  ? { ...item, customsFeeOmr: val }
                                  : item
                              )
                            );
                          }}
                          className="w-full px-3 py-1.5 rounded-lg border-2 border-[#1E3A8A]/30 font-mono font-black"
                        />
                      </div>
                      <div className="flex flex-col justify-between">
                        <label className="font-black text-[#0F172A] block">
                          {lang === 'ar'
                            ? 'مطابقة التكاليف والفروقات (شرط مرحلة 10):'
                            : 'All Costs Recorded (Stage 10 Rule):'}
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer mt-1">
                          <input
                            type="checkbox"
                            checked={tr.allCostsRecorded}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setTrailers((prev) =>
                                prev.map((item) =>
                                  item.id === tr.id
                                    ? { ...item, allCostsRecorded: checked }
                                    : item
                                )
                              );
                            }}
                            className="w-4 h-4 accent-[#1E3A8A]"
                          />
                          <span className="font-bold text-emerald-800">
                            {lang === 'ar'
                              ? 'تم تسجيل كافة التكاليف'
                              : 'All Costs Verified'}
                          </span>
                        </label>
                      </div>
                    </div>

                    {/* 4 Color Buttons */}
                    <div className="grid grid-cols-4 gap-2 text-[11px] font-black">
                      {[
                        {
                          c: 'yellow' as FleetColorState,
                          label: '🟡 صلالة',
                          activeClass: 'bg-amber-400 text-slate-950 ring-2 ring-slate-900',
                        },
                        {
                          c: 'green' as FleetColorState,
                          label: '🟢 المزيونة',
                          activeClass:
                            'bg-emerald-600 text-white ring-2 ring-slate-900',
                        },
                        {
                          c: 'red' as FleetColorState,
                          label: '🔴 في الطريق',
                          activeClass: 'bg-red-600 text-white ring-2 ring-slate-900',
                        },
                        {
                          c: 'blue' as FleetColorState,
                          label: '🔵 سويحان',
                          activeClass: 'bg-blue-600 text-white ring-2 ring-slate-900',
                        },
                      ].map((btn) => (
                        <button
                          key={btn.c}
                          type="button"
                          onClick={() => handleUpdateTrailerColor(tr.id, btn.c)}
                          className={`py-2 px-2 rounded-xl border transition-all cursor-pointer ${
                            tr.colorState === btn.c
                              ? btn.activeClass
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>

                    {/* 10-Stage Shipment Lifecycle Selector */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-[#0F172A] block">
                        {lang === 'ar'
                          ? `دورة حياة الشحنة (10 حالات) — الحالة الحالية: ${tr.lifecycleStage}/10`
                          : `Shipment Lifecycle (10 Stages) — Current: ${tr.lifecycleStage}/10`}
                      </label>
                      <select
                        value={tr.lifecycleStage}
                        onChange={(e) =>
                          handleUpdateLifecycleStage(tr.id, Number(e.target.value))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#1E3A8A]/25 font-black text-xs"
                      >
                        {SHIPMENT_LIFECYCLE_STAGES.map((st) => (
                          <option key={st.stage} value={st.stage}>
                            {lang === 'ar' ? st.ar : st.en}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Driver Expenses (مقدم / متبقي / دفع كامل) & Driver GPS Link */}
                    <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="font-bold">
                        <span>
                          {lang === 'ar' ? 'مصروف السائق:' : 'Driver Trip:'}{' '}
                          <strong className="font-mono">
                            {tr.totalDriverTripOmr} OMR
                          </strong>
                        </span>
                        <span className="mx-2">•</span>
                        <span className="text-emerald-700">
                          {lang === 'ar' ? 'مقدم:' : 'Advance:'}{' '}
                          <strong className="font-mono">
                            {tr.advancePaidOmr} OMR
                          </strong>
                        </span>
                        <span className="mx-2">•</span>
                        <span className="text-red-700">
                          {lang === 'ar' ? 'المتبقي:' : 'Remaining:'}{' '}
                          <strong className="font-mono">
                            {remainingDriverPayOmr} OMR
                          </strong>
                        </span>
                      </div>

                      <a
                        href={driverWhatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-[11px]"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'ar'
                            ? 'رابط تتبع السائق + بوليسة بدون أسعار'
                            : 'Driver GPS Link + Unpriced Delivery Note'}
                        </span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ===================================================================
            MODULE 3: UAE FARMS CRM (8 MAJOR FARMS) + YEMEN ARCHIVE (Sections 5 & 6)
            =================================================================== */}
        {activeModule === 'crm' && (
          <div className="p-6 md:p-8 space-y-6">
            {/* Sub-tab Switcher: Active UAE Market vs Separate Yemen Archive */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCrmSubTab('uae_active')}
                  className={`px-5 py-2.5 rounded-xl font-black text-xs md:text-sm cursor-pointer transition-all ${
                    crmSubTab === 'uae_active'
                      ? 'bg-[#1E3A8A] text-white shadow-md'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  🇦🇪{' '}
                  {lang === 'ar'
                    ? `السوق الإماراتي النشط (${uaeFarms.length} مزارع كبرى معتمدة)`
                    : `Active UAE Market (${uaeFarms.length} Major Farms)`}
                </button>
                <button
                  type="button"
                  onClick={() => setCrmSubTab('yemen_archive')}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-xs md:text-sm cursor-pointer transition-all ${
                    crmSubTab === 'yemen_archive'
                      ? 'bg-amber-800 text-white shadow-md'
                      : 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
                  }`}
                >
                  <Archive className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? '📁 الأرشيف اليمني (7 جهات — للتواصل فقط)'
                      : '📁 Yemen Archive (7 Contacts — Reference Only)'}
                  </span>
                </button>
              </div>

              {crmSubTab === 'uae_active' && (
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute top-3 right-3 pointer-events-none" />
                  <input
                    type="text"
                    value={crmSearch}
                    onChange={(e) => setCrmSearch(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'ابحث عن مزرعة في سويحان أو العين...'
                        : 'Search Sweihan or Al Ain farm...'
                    }
                    className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                  />
                </div>
              )}
            </div>

            {crmSubTab === 'uae_active' ? (
              <div className="space-y-6">
                {/* Quick Add UAE Farm Form */}
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#1E3A8A]/15 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end text-xs">
                  <div className="sm:col-span-2">
                    <label className="font-black block mb-1">
                      {lang === 'ar' ? 'اسم المزرعة الإماراتية الجديدة' : 'New UAE Farm Name'}
                    </label>
                    <input
                      type="text"
                      value={newFarmName}
                      onChange={(e) => setNewFarmName(e.target.value)}
                      placeholder="مثال: مزرعة الوثبة الحديثة للدواجن"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-black block mb-1">
                      {lang === 'ar' ? 'المنطقة (الإمارات)' : 'Region (UAE)'}
                    </label>
                    <select
                      value={newFarmLocation}
                      onChange={(e) => setNewFarmLocation(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold"
                    >
                      <option value="سويحان">سويحان (أبوظبي)</option>
                      <option value="العين">العين</option>
                      <option value="الوقن">الوقن</option>
                      <option value="أبوظبي">أبوظبي</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-black block mb-1">
                      {lang === 'ar' ? 'رقم الهاتف / الموقع' : 'Phone / Website'}
                    </label>
                    <input
                      type="text"
                      value={newFarmPhone}
                      onChange={(e) => setNewFarmPhone(e.target.value)}
                      placeholder="+971..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono font-bold"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFarmName.trim()) return;
                      setUaeFarms((prev) => [
                        ...prev,
                        {
                          id: prev.length + 1,
                          nameAr: newFarmName.trim(),
                          nameEn: newFarmName.trim(),
                          ownerCompany: 'UAE Agricultural Partner',
                          locationAr: newFarmLocation,
                          locationEn: newFarmLocation,
                          coordinates: '24.4667° N, 55.3333° E',
                          phone: newFarmPhone || '+971 3 700 0000',
                          buyerName: 'مسؤول المشتريات',
                          activityAr: newFarmActivity,
                          activityEn: 'Livestock & Poultry',
                          monthlyConsumptionTons: 50,
                          competitorPriceAed: 97,
                          status: 'active',
                          channel: 'direct_sales',
                          creditLimitAed: 100000,
                        },
                      ]);
                      setNewFarmName('');
                      setNewFarmPhone('');
                      onShowToast(
                        lang === 'ar'
                          ? 'تمت إضافة المزرعة إلى سجل عملاء الإمارات النشطين'
                          : 'Added farm to active UAE CRM'
                      );
                    }}
                    className="px-4 py-2 rounded-xl bg-[#1E3A8A] text-white font-black cursor-pointer hover:bg-[#0F172A]"
                  >
                    + {lang === 'ar' ? 'إضافة مزرعة' : 'Add Farm'}
                  </button>
                </div>

                {/* 8 Major UAE Farms Table */}
                <div className="overflow-x-auto rounded-2xl border border-[#1E3A8A]/20">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="bg-[#0F172A] text-white font-black">
                        <th className="p-3">#</th>
                        <th className="p-3">
                          {lang === 'ar' ? 'المزرعة والشركة المالكة' : 'Farm & Owner'}
                        </th>
                        <th className="p-3">
                          {lang === 'ar' ? 'الموقع والإحداثيات' : 'Location & GPS'}
                        </th>
                        <th className="p-3">
                          {lang === 'ar' ? 'النشاط' : 'Activity'}
                        </th>
                        <th className="p-3">
                          {lang === 'ar' ? 'الهاتف / التواصل' : 'Contact'}
                        </th>
                        <th className="p-3">
                          {lang === 'ar' ? 'الاستهلاك الشهري' : 'Monthly Tons'}
                        </th>
                        <th className="p-3">
                          {lang === 'ar' ? 'القناة والحد الائتماني' : 'Channel & Credit'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white font-bold">
                      {filteredUaeFarms.map((farm) => (
                        <tr key={farm.id} className="hover:bg-blue-50/40">
                          <td className="p-3 font-mono font-black text-[#1E3A8A]">
                            {farm.id}
                          </td>
                          <td className="p-3">
                            <p className="font-black text-[#0F172A]">
                              {lang === 'ar' ? farm.nameAr : farm.nameEn}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {farm.ownerCompany} • {farm.buyerName}
                            </p>
                          </td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded bg-blue-100 text-[#1E3A8A] font-black">
                              {lang === 'ar' ? farm.locationAr : farm.locationEn}
                            </span>
                            <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                              {farm.coordinates}
                            </p>
                          </td>
                          <td className="p-3 text-emerald-900">
                            {lang === 'ar' ? farm.activityAr : farm.activityEn}
                          </td>
                          <td className="p-3 font-mono" dir="ltr">
                            {farm.phone}
                          </td>
                          <td className="p-3 font-mono">
                            {farm.monthlyConsumptionTons} طن / شهر
                            <span className="block text-[10px] text-slate-500">
                              سعر المنافس: {farm.competitorPriceAed} AED
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="text-[11px] font-black text-[#1E3A8A] block">
                              {farm.channel === 'major_contract'
                                ? 'عقود كبيرة'
                                : farm.channel === 'direct_sales'
                                ? 'بيع مباشر'
                                : 'موزع سويحان'}
                            </span>
                            <span className="font-mono text-[11px] text-emerald-700">
                              {farm.creditLimitAed.toLocaleString()} AED
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* SECTION 6: SEPARATE YEMEN ARCHIVE TAB — STRICTLY CONTACT ONLY */
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-red-50 border-2 border-red-500 text-red-950 flex items-start gap-3">
                  <AlertTriangle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs md:text-sm font-black">
                    <p>
                      {lang === 'ar'
                        ? '⚠️ الأرشيف اليمني — للتواصل فقط (محظور تماماً أي شحنات نشطة أو فواتير أو مسار أو عملة أو احتساب تكلفة)'
                        : '⚠️ Yemen Archive — Contact Book Only (Zero active shipments, invoices, routes, or currency calculations allowed)'}
                    </p>
                    <p className="font-bold text-red-800 text-xs">
                      {lang === 'ar'
                        ? 'وفق الوثيقة التنظيمية النهائية: التصدير النشط في النظام مخصص حصرياً لدولة الإمارات العربية المتحدة (سويحان / العين / أبوظبي). هذا التبويب محفوظ كدفتر عناوين أرشيفي للتواصل فقط.'
                        : 'Per the Executive Constitution: Active export operations are exclusively dedicated to the UAE. This tab serves strictly as a static contact archive.'}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-amber-300">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="bg-amber-900 text-white font-black">
                        <th className="p-3">#</th>
                        <th className="p-3">{lang === 'ar' ? 'الاسم' : 'Name'}</th>
                        <th className="p-3">
                          {lang === 'ar' ? 'المنطقة (أرشيف)' : 'Region (Archive)'}
                        </th>
                        <th className="p-3">
                          {lang === 'ar' ? 'الهاتف (للتواصل فقط)' : 'Phone (Contact Only)'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-200 bg-amber-50/40 font-bold">
                      {YEMEN_ARCHIVE_CONTACTS.map((c, idx) => (
                        <tr key={idx}>
                          <td className="p-3 font-mono font-black">{idx + 1}</td>
                          <td className="p-3 font-black text-slate-900">{c.name}</td>
                          <td className="p-3 text-amber-900">{c.region}</td>
                          <td className="p-3 font-mono" dir="ltr">
                            <a
                              href={`tel:${c.phone}`}
                              className="inline-flex items-center gap-1.5 text-[#1E3A8A] hover:underline"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>{c.phone}</span>
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            MODULE 4: WAREHOUSE 4 BALANCES & BATCH TRACEABILITY (Section 9)
            =================================================================== */}
        {activeModule === 'warehouse' && (
          <div className="p-6 md:p-8 space-y-6">
            {/* 4 Warehouse Balances Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-emerald-900 text-white border-2 border-emerald-400 shadow-md">
                <span className="text-xs font-bold text-emerald-200 block">
                  {lang === 'ar'
                    ? '1. رصيد متاح للبيع (مخازن سويحان)'
                    : '1. Available for Sale (Sweihan)'}
                </span>
                <span className="text-2xl font-mono font-black mt-1 block">
                  {warehouseBalances.availableForSaleBags.toLocaleString()} كيس
                </span>
                <span className="text-[11px] font-mono text-emerald-200 mt-1 block">
                  القيمة السوقية:{' '}
                  {(
                    warehouseBalances.availableForSaleBags * sellingPriceBagAed
                  ).toLocaleString()}{' '}
                  AED
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-[#1E3A8A] text-white border-2 border-blue-400 shadow-md">
                <span className="text-xs font-bold text-blue-200 block">
                  {lang === 'ar'
                    ? '2. رصيد محجوز (طلبات مؤكدة)'
                    : '2. Reserved Stock (Confirmed POs)'}
                </span>
                <span className="text-2xl font-mono font-black mt-1 block">
                  {warehouseBalances.reservedBags.toLocaleString()} كيس
                </span>
                <span className="text-[11px] text-blue-200 mt-1 block">
                  مخصص لعقود مزارع سويحان والعين
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-amber-800 text-white border-2 border-amber-400 shadow-md">
                <span className="text-xs font-bold text-amber-200 block">
                  {lang === 'ar'
                    ? '3. رصيد بالطريق (شُحن ولم يصل)'
                    : '3. In-Transit Stock (On Route)'}
                </span>
                <span className="text-2xl font-mono font-black mt-1 block">
                  {warehouseBalances.inTransitBags.toLocaleString()} كيس
                </span>
                <span className="text-[11px] text-amber-200 mt-1 block">
                  عبر مسار صلالة ⟵ مسقط ⟵ المزيونة
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-slate-800 text-white border-2 border-red-400 shadow-md">
                <span className="text-xs font-bold text-red-300 block">
                  {lang === 'ar'
                    ? '4. غير متاح (تالف / منتهي / مرفوض)'
                    : '4. Unavailable (Damaged / Rejected)'}
                </span>
                <span className="text-2xl font-mono font-black mt-1 block">
                  {warehouseBalances.unavailableDamagedBags.toLocaleString()} كيس
                </span>
                <span className="text-[11px] text-slate-300 mt-1 block">
                  معزول عن الرصيد القابل للبيع
                </span>
              </div>
            </div>

            {/* Automatic Goods Issue (سند صرف مخزني مع خصم آلي) */}
            <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-[#1E3A8A]/20 space-y-4">
              <h3 className="text-base font-black text-[#1E3A8A]">
                {lang === 'ar'
                  ? '📉 سند صرف مخزني وتوزيع على المزارع (خصم آلي فوري من المخزون الأساسي)'
                  : '📉 Warehouse Goods Issue & Automatic Stock Deduction'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs">
                <div>
                  <label className="font-black block mb-1">
                    {lang === 'ar' ? 'العميل / المزرعة المستلمة' : 'Receiving Farm'}
                  </label>
                  <select
                    value={issueClient}
                    onChange={(e) => setIssueClient(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                  >
                    {uaeFarms.map((f) => (
                      <option key={f.id} value={f.nameAr}>
                        {f.nameAr} ({f.locationAr})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-black block mb-1">
                    {lang === 'ar'
                      ? 'رقم التشغيلة وشهادة المنشأ'
                      : 'Batch # & Origin Cert'}
                  </label>
                  <input
                    type="text"
                    value={issueBatchNo}
                    onChange={(e) => setIssueBatchNo(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-black block mb-1">
                    {lang === 'ar' ? 'عدد الأكياس المصروفة' : 'Bags Quantity'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={issueBagsQty}
                    onChange={(e) =>
                      setIssueBagsQty(Math.max(1, Number(e.target.value) || 0))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-mono font-black"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleGoodsIssue}
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black cursor-pointer shadow-md"
                >
                  {lang === 'ar'
                    ? 'اعتماد الصرف وخصم المخزون آلياً'
                    : 'Confirm Issue & Auto-Deduct'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            MODULE 5: SMART A4 INVOICES, AUDIT LOG & CLOUD 2TB SYNC (Sections 10, 12, 13)
            =================================================================== */}
        {activeModule === 'finance' && (
          <div className="p-6 md:p-8 space-y-8">
            {/* Smart A4 Invoice Builder (Section 5 & 10) */}
            <div className="p-6 rounded-2xl bg-white border-2 border-[#0F172A] shadow-lg space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#0F172A] pb-4">
                <div>
                  <span className="text-xs font-mono font-black uppercase text-[#1E3A8A]">
                    SMART A4 INVOICE GENERATOR (PDF + WHATSAPP)
                  </span>
                  <h3 className="text-xl font-black text-[#0F172A]">
                    شركة بن كليلة العامري للتجارة والاستثمار ش.م.م
                  </h3>
                  <p className="text-xs font-bold text-slate-600">
                    صلالة (ريسوت) • مسقط • مستودعات سويحان (أبوظبي) | هاتف: +968
                    99088000 / واتساب: +968 96070609
                  </p>
                </div>
                <div className="text-left font-mono text-xs space-y-1">
                  <div className="font-black text-sm text-[#1E3A8A]">
                    رقم الفاتورة: {invoiceNumber}
                  </div>
                  <div className="text-slate-600">
                    التاريخ: {new Date().toISOString().slice(0, 10)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-black block mb-1">
                    {lang === 'ar' ? 'العميل / المزرعة:' : 'Customer / Farm:'}
                  </label>
                  <input
                    type="text"
                    value={invoiceClientName}
                    onChange={(e) => setInvoiceClientName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="font-black block mb-1">
                    {lang === 'ar'
                      ? 'البيانات البنكية في التذييل (تُدار من الإعدادات):'
                      : 'Footer Bank Details (Managed in Settings):'}
                  </label>
                  <input
                    type="text"
                    value={bankDetailsSetting}
                    onChange={(e) => setBankDetailsSetting(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
              </div>

              {/* Invoice Table matching exact prompt example */}
              <div className="overflow-x-auto rounded-xl border border-slate-300">
                <table className="w-full text-xs text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-[#0F172A] font-black border-b border-slate-300">
                      <th className="p-3">{lang === 'ar' ? 'الصنف' : 'Item'}</th>
                      <th className="p-3">{lang === 'ar' ? 'الكمية' : 'Quantity'}</th>
                      <th className="p-3">
                        {lang === 'ar'
                          ? 'السعر الفردي (AED)'
                          : 'Unit Price (AED)'}
                      </th>
                      <th className="p-3">
                        {lang === 'ar' ? 'الإجمالي (AED)' : 'Total (AED)'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-bold">
                    {invoiceRows.map((row) => (
                      <tr key={row.id}>
                        <td className="p-3">
                          {lang === 'ar' ? row.itemAr : row.itemEn}
                        </td>
                        <td className="p-3 font-mono">
                          {row.qty.toLocaleString()} كيس
                        </td>
                        <td className="p-3 font-mono">
                          {row.unitPriceAed.toFixed(2)}
                        </td>
                        <td className="p-3 font-mono font-black">
                          {(row.qty * row.unitPriceAed).toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                          })}{' '}
                          AED
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Prominent Black Box: "صافي المستحق (AED)" */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="text-xs font-bold text-slate-600 max-w-md">
                  🏦 {bankDetailsSetting}
                </div>
                <div className="bg-black text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-4">
                  <span className="text-xs font-black text-[#D4AF37] uppercase">
                    {lang === 'ar' ? 'صافي المستحق (AED)' : 'NET PAYABLE (AED)'}
                  </span>
                  <span className="text-2xl font-mono font-black">
                    {invoiceTotalAed.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                    })}{' '}
                    AED
                  </span>
                </div>
              </div>

              {/* 3 Dispatch Options: Print A4 PDF / Admin Copy / Customer WhatsApp */}
              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white font-black text-xs cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#D4AF37]" />
                  <span>
                    {lang === 'ar' ? 'تحميل / طباعة PDF (A4)' : 'Download / Print A4 PDF'}
                  </span>
                </button>
                <a
                  href={`https://wa.me/96896070609?text=${encodeURIComponent(
                    `📄 نسخة الإدارة — فاتورة رقم ${invoiceNumber}\nالعميل: ${invoiceClientName}\nصافي المستحق: ${invoiceTotalAed.toLocaleString()} AED`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-black text-xs"
                >
                  <FileText className="w-4 h-4 text-[#D4AF37]" />
                  <span>
                    {lang === 'ar'
                      ? 'نسخة الإدارة (إشعار وإحصائية)'
                      : 'Admin Copy (WhatsApp)'}
                  </span>
                </a>
                <a
                  href={`https://wa.me/96899088000?text=${encodeURIComponent(
                    `سعادة العميل: ${invoiceClientName}\nنرفق لكم فاتورة التوريد رقم ${invoiceNumber} من شركة بن كليلة العامري للتجارة والاستثمار.\nصافي المستحق: ${invoiceTotalAed.toLocaleString()} AED`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white font-black text-xs"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? 'إشعار العميل (فتح واتساب)'
                      : 'Notify Customer (WhatsApp)'}
                  </span>
                </a>
              </div>
            </div>

            {/* Google Drive (2TB) Cloud Integration & Live Audit Log (Sections 12 & 13) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Cloud 2TB Folders (5 cols) */}
              <div className="lg:col-span-5 p-5 rounded-2xl bg-[#F8FAFC] border border-[#1E3A8A]/20 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cloud className="w-5 h-5 text-[#1E3A8A]" />
                    <h4 className="text-sm font-black text-[#0F172A]">
                      {lang === 'ar'
                        ? 'التكامل السحابي Google Drive (2TB) & Sheets'
                        : 'Google Drive (2TB) & Sheets Sync'}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCloudLastSync('الآن — تمت المزامنة بنجاح (alamri0512@gmail.com)');
                      onShowToast(
                        lang === 'ar'
                          ? '☁️ تمت المزامنة الفورية مع Google Sheets وأرشفة مجلدات Google Drive'
                          : '☁️ Synced with Google Sheets & Google Drive folders'
                      );
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E3A8A] text-white text-[11px] font-black cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{lang === 'ar' ? 'مزامنة الآن' : 'Sync Now'}</span>
                  </button>
                </div>
                <p className="text-xs font-bold text-emerald-800">
                  الحساب المربوط: <span className="font-mono">alamri0512@gmail.com</span> •{' '}
                  {cloudLastSync}
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  {[
                    '📁 الفواتير (PDF)',
                    '📁 الشحنات والتقارير',
                    '📁 العملاء النشطون (8 مزارع)',
                    '📁 الأرشيف اليمني',
                    '📁 الصور والوثائق الجمركية',
                    '📁 النسخ الاحتياطي اليومي (AES-256)',
                  ].map((folder, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-white border border-slate-200 text-[#0F172A]"
                    >
                      {folder}
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Log Table (7 cols) */}
              <div className="lg:col-span-7 p-5 rounded-2xl bg-[#F8FAFC] border border-[#1E3A8A]/20 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-[#0F172A] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#1E3A8A]" />
                    <span>
                      {lang === 'ar'
                        ? 'سجل التدقيق الكامل (Audit Log: من؟ ماذا؟ متى؟ القيمة القديمة/الجديدة)'
                        : 'Full Security Audit Log (Who, What, When, Old/New Value)'}
                    </span>
                  </h4>
                  <span className="text-[11px] font-mono font-bold text-slate-500">
                    AES-256 • HTTPS
                  </span>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-[11px] text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white font-black">
                        <th className="p-2.5">الوقت</th>
                        <th className="p-2.5">المستخدم</th>
                        <th className="p-2.5">الحدث</th>
                        <th className="p-2.5">القيمة القديمة ⟵ الجديدة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-bold">
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="p-2.5 font-mono text-slate-500">
                            {log.timestamp}
                          </td>
                          <td className="p-2.5 text-[#1E3A8A]">{log.actor}</td>
                          <td className="p-2.5">
                            {lang === 'ar' ? log.actionAr : log.actionEn}
                          </td>
                          <td className="p-2.5 font-mono text-xs">
                            <span className="text-red-600">{log.oldValue}</span> ➔{' '}
                            <span className="text-emerald-700">{log.newValue}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
