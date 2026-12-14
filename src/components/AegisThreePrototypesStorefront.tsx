import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Printer,
  CheckCircle2,
  AlertTriangle,
  MessageSquare,
  X,
  Send,
  Search,
  MapPin,
  Phone,
  Mail,
  Volume2,
  VolumeX,
  Sparkles,
  Pause,
  Play,
  Layers,
  Grid,
  Truck,
  Image as ImageIcon,
  Eye,
  PackageCheck,
  Upload,
  RotateCcw,
  Scissors,
  Calculator,
} from 'lucide-react';
import {
  AEGIS_CORPORATE_IDENTITY,
  AegisStagingProduct,
  AegisSupplierItem,
  AegisCurrencyCode,
  AegisRfqSubmissionRecord,
  AegisGlassVisualConfig,
} from '../data/aegisErpData';
import { Lang } from '../data/feedCatalogData';
import {
  TransparentBagCutout,
  UniformCardTopLogoBadge,
  cleanProductTitle,
  extractWeightBadgesList,
  useOfficialBrandLogoUrl,
  useIndexedDbCategoryBgs,
  useGlassAndBgSettings,
  useIndexedDbCustomProducts,
  useDynamicCatalogOverrides,
} from './TransparentBagCutout';
import {
  AegisCategoryFilterKey,
  readFileAsHighResDataUrl,
  saveBrandLogoToIndexedDB,
  resetBrandLogoInIndexedDB,
} from '../utils/aegisIndexedDb';
import { AegisSmartBagStudioModal } from './AegisSmartBagStudioModal';
import { useAppState } from '../store/useAppState';
import { ORDER_STATUS_OPTIONS } from './AdminAppStatePanel';

export type StorefrontPrototypeOption =
  | 'PROTOTYPE_1_DARK_EMERALD_GLASS'
  | 'PROTOTYPE_2_BENTO_SECTORS_GRID'
  | 'PROTOTYPE_3_OVERLAND_CORRIDOR_COMMAND';

interface AegisThreePrototypesStorefrontProps {
  lang: Lang;
  onToggleLang: () => void;
  approvedProducts: AegisStagingProduct[];
  suppliers: AegisSupplierItem[];
  onRfqSavedToServer: (record: AegisRfqSubmissionRecord) => void;
  activePrototype: StorefrontPrototypeOption;
  onSelectPrototype: (proto: StorefrontPrototypeOption) => void;
  visualConfig?: AegisGlassVisualConfig;
}

// ============================================================================
// SOFT WEB AUDIO MOVEMENT SOUND SYNTHESIZER (صوت خفيف واحترافي مع كل حركة)
// ============================================================================
function playSoftMovementSound(enabled: boolean, variant: 'rotate' | 'sector' | 'model' = 'rotate') {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);

    if (variant === 'rotate') {
      // Smooth 3D card turn whoosh-chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.085);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.038, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (variant === 'sector') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.1);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.044, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.exponentialRampToValueAtTime(750, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.042, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 240);
  } catch {
    // Ignore audio context autoplay restrictions until user interaction
  }
}

// ============================================================================
// INTERACTIVE GROUP COLLECTIONS & EXTRACTED INDIVIDUAL PRODUCTS MAPPING
// ============================================================================
export interface InteractiveGroupCollection {
  id: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  groupImageUrl: string;
  isPanorama?: boolean;
  extractedItems: Array<{
    sku: string;
    labelAr: string;
    labelEn: string;
    weight: string;
    extractedImgUrl: string;
    hotspotLeftPct: number;
    hotspotWidthPct: number;
  }>;
}

const INTERACTIVE_GROUP_COLLECTIONS: InteractiveGroupCollection[] = [
  {
    id: 'BG_PANORAMA_MAIN',
    titleAr: 'بانوراما الصوامع والشاحنة (4K)',
    titleEn: 'Silos & Overland Truck Panorama (4K)',
    subtitleAr: 'المشهد الرئيسي المزدوج: صوامع الحبوب والمزارع يساراً وشاحنة التوريد البري DAF يميناً',
    subtitleEn: 'Split-Horizon Panorama: Grain Silos & Alfalfa Farms left, Overland DAF Truck right',
    groupImageUrl: '/assets/exact_ref/hero_split_bg_clean.jpg',
    isPanorama: true,
    extractedItems: [],
  },
  {
    id: 'GROUP_BARAKAT_8_LINEUP',
    titleAr: 'مجموعة أعلاف بركات الكاملة (8 منتجات مستخرجة)',
    titleEn: 'Barakat Complete 8-Product Collection',
    subtitleAr: 'اضغط على أي كيس داخل صورة المجموعة لعرض المنتج المستخرج منفرداً أو عيّن المجموعة كخلفية تفاعلية',
    subtitleEn: 'Click any sack inside the group photo to inspect the extracted single product or set as interactive background',
    groupImageUrl: '/assets/aistudio/image_67774094__2__01db9cac.jpg',
    extractedItems: [
      {
        sku: 'BRK-010',
        labelAr: 'مخلوط نخالة وشعير (Bran/Barley Mix)',
        labelEn: 'Bran/Barley Mix',
        weight: '30 كجم',
        extractedImgUrl: '/assets/cutouts/brk_bran_barley_clean.png',
        hotspotLeftPct: 3,
        hotspotWidthPct: 11.8,
      },
      {
        sku: 'BRK-002',
        labelAr: 'علف حيواني بركات (Animal Feed)',
        labelEn: 'Barakat Animal Feed',
        weight: '50 كجم / 30 كجم',
        extractedImgUrl: '/assets/cutouts/brk_animal_feed_50kg_clean.png',
        hotspotLeftPct: 15.2,
        hotspotWidthPct: 11.8,
      },
      {
        sku: 'BRK-005',
        labelAr: 'علف الإبل بركات (Camel Feed)',
        labelEn: 'Barakat Camel Feed',
        weight: '30 كجم / 50 كجم',
        extractedImgUrl: '/assets/cutouts/brk_camel_feed_clean.png',
        hotspotLeftPct: 27.4,
        hotspotWidthPct: 11.6,
      },
      {
        sku: 'BRK-003',
        labelAr: 'زاد الخير بركات (Zaad Al Khair)',
        labelEn: 'Zaad Al Khair Feed',
        weight: '30 كجم / 50 كجم',
        extractedImgUrl: '/assets/cutouts/brk_zaad_alkhair_clean.png',
        hotspotLeftPct: 39.2,
        hotspotWidthPct: 12.0,
      },
      {
        sku: 'BRK-015',
        labelAr: 'شعير بركات (Barley)',
        labelEn: 'Barakat Feed Barley',
        weight: '30 كجم',
        extractedImgUrl: '/assets/cutouts/brk_barley_30kg_clean.png',
        hotspotLeftPct: 51.4,
        hotspotWidthPct: 11.5,
      },
      {
        sku: 'BRK-001',
        labelAr: 'علف متعدد الإستعمالات (General Ruminant)',
        labelEn: 'General Ruminant Feed',
        weight: '50 كجم / 30 كجم',
        extractedImgUrl: '/assets/cutouts/brk_general_ruminant_50kg_clean.png',
        hotspotLeftPct: 63.1,
        hotspotWidthPct: 11.6,
      },
      {
        sku: 'BRK-011',
        labelAr: 'مخلوط الحبوب مضاف إليه التمر (Mix Grain)',
        labelEn: 'Barakat Mix Grain Added with Dates',
        weight: '30 كجم',
        extractedImgUrl: '/assets/cutouts/brk_mix_grain_dates_30kg_clean.png',
        hotspotLeftPct: 74.8,
        hotspotWidthPct: 11.2,
      },
      {
        sku: 'BRK-012',
        labelAr: 'قمح مضغوط (Flaked Wheat)',
        labelEn: 'Barakat Flaked Wheat',
        weight: '20 كجم',
        extractedImgUrl: '/assets/cutouts/brk_flaked_wheat_clean.png',
        hotspotLeftPct: 86.2,
        hotspotWidthPct: 12.2,
      },
    ],
  },
  {
    id: 'GROUP_BIOGREEN_AQUA_4',
    titleAr: 'مجموعة ألفا أكوا البحرية (4 منتجات مستخرجة)',
    titleEn: 'Alpha Aqua Marine 4-Product Collection',
    subtitleAr: 'أعلاف الروبيان، الأسماك البحرية، أسماك المياه العذبة، وألفا بريمكس أكوا المستخرجة من صورة المجموعة',
    subtitleEn: 'Shrimp Feed, Marine Fish Feed, Freshwater Fish Feed, and Alpha Aqua Premix extracted from group photo',
    groupImageUrl: '/assets/aistudio/image_d7149837_e710b6c2.jpg',
    extractedItems: [
      {
        sku: 'BRK-AQ3',
        labelAr: 'علف الروبيان (Shrimp Feed)',
        labelEn: 'Bio Green Shrimp Feed',
        weight: '25 كجم',
        extractedImgUrl: '/assets/cutouts/aqua_shrimp_25kg_clean.png',
        hotspotLeftPct: 3.5,
        hotspotWidthPct: 22.5,
      },
      {
        sku: 'BRK-AQ2',
        labelAr: 'علف أسماك بحرية (Marine Fish Feed)',
        labelEn: 'Marine Fish Feed',
        weight: '25 كجم',
        extractedImgUrl: '/assets/aistudio/Screenshot_20261206_145034_com.instagram.android_edit_61108780125437__4__dfca92ce.png',
        hotspotLeftPct: 26.5,
        hotspotWidthPct: 22.5,
      },
      {
        sku: 'BRK-AQ1',
        labelAr: 'علف أسماك المياه العذبة (Freshwater Fish)',
        labelEn: 'Freshwater Fish Feed',
        weight: '25 كجم',
        extractedImgUrl: '/assets/cutouts/biogreen_freshwater_clean.png',
        hotspotLeftPct: 49.5,
        hotspotWidthPct: 23.0,
      },
      {
        sku: 'BRK-AQ4',
        labelAr: 'ألفا بريمكس أكوا (Alpha Aqua Premix)',
        labelEn: 'Alpha Aqua Premix',
        weight: '25 كجم',
        extractedImgUrl: '/assets/cutouts/aqua_alpha_premix_clean.png',
        hotspotLeftPct: 73.0,
        hotspotWidthPct: 23.5,
      },
    ],
  },
  {
    id: 'GROUP_BARAKAT_POULTRY_3',
    titleAr: 'مجموعة دواجن بركات الثلاثية (بادي / ناهي / بياض)',
    titleEn: 'Barakat Poultry 3-Stage Trio (Starter / Finisher / Layer)',
    subtitleAr: 'برنامج تغذية الدواجن المتكامل من المطاحن العُمانية — مستخرج إلى 3 منتجات مستقلة',
    subtitleEn: 'Complete poultry program from Oman Flour Mills extracted into 3 standalone products',
    groupImageUrl: '/assets/aistudio/image_58e6381f_f680ae28.jpg',
    extractedItems: [
      {
        sku: 'BRK-006',
        labelAr: 'علف دواجن بادي (Broiler Starter)',
        labelEn: 'Barakat Broiler Starter',
        weight: '50 كجم',
        extractedImgUrl: '/assets/cutouts/brk_broiler_starter_50kg_clean.png',
        hotspotLeftPct: 16,
        hotspotWidthPct: 20,
      },
      {
        sku: 'BRK-008',
        labelAr: 'علف دواجن ناهي (Broiler Finisher)',
        labelEn: 'Barakat Broiler Finisher',
        weight: '50 كجم',
        extractedImgUrl: '/assets/cutouts/brk_broiler_finisher_clean.png',
        hotspotLeftPct: 36,
        hotspotWidthPct: 29,
      },
      {
        sku: 'BRK-009',
        labelAr: 'علف دواجن بياض (Layer Feed)',
        labelEn: 'Barakat Layer Feed',
        weight: '50 كجم',
        extractedImgUrl: '/assets/cutouts/brk_layer_50kg_clean.png',
        hotspotLeftPct: 65,
        hotspotWidthPct: 20,
      },
    ],
  },
  {
    id: 'GROUP_BARAKAT_RUMINANT_BARLEY_3',
    titleAr: 'مجموعة المجترات والشعير المضغوط والدواجن',
    titleEn: 'Barakat Ruminant, Flaked Barley & Poultry Trio',
    subtitleAr: 'تشكيلة علف الدواجن وعلف متعدد الإستعمالات والشعير المضغوط (20 كجم)',
    subtitleEn: 'Poultry Feed, General Ruminant 50kg, and Steam-Flaked Barley 20kg',
    groupImageUrl: '/assets/aistudio/image_80fa8029-1_8345da51.jpg',
    extractedItems: [
      {
        sku: 'BRK-007',
        labelAr: 'علف دواجن بركات (Poultry Feed)',
        labelEn: 'Barakat Poultry Feed',
        weight: '50 كجم',
        extractedImgUrl: '/assets/cutouts/brk_poultry_50kg_clean.png',
        hotspotLeftPct: 16,
        hotspotWidthPct: 20,
      },
      {
        sku: 'BRK-001',
        labelAr: 'علف متعدد الإستعمالات (General Ruminant)',
        labelEn: 'Barakat General Ruminant',
        weight: '50 كجم',
        extractedImgUrl: '/assets/cutouts/brk_general_ruminant_50kg_clean.png',
        hotspotLeftPct: 36,
        hotspotWidthPct: 29,
      },
      {
        sku: 'BRK-013',
        labelAr: 'شعير مضغوط (Flaked Barley)',
        labelEn: 'Barakat Flaked Barley',
        weight: '20 كجم',
        extractedImgUrl: '/assets/cutouts/brk_flaked_barley_clean.png',
        hotspotLeftPct: 65,
        hotspotWidthPct: 20,
      },
    ],
  },
  {
    id: 'GROUP_BARAKAT_7_COLLECTION',
    titleAr: 'مجموعة بركات السباعية (7 أكياس متكاملة)',
    titleEn: 'Barakat 7-Bag Master Lineup',
    subtitleAr: 'تشكيلة مخلوط النخالة والشعير، القمح المضغوط، الشعير، وعلف المجترات والحيواني',
    subtitleEn: 'Bran/Barley Mix, Flaked Wheat, Barley, General Ruminant, and Animal Feed lineup',
    groupImageUrl: '/assets/aistudio/image_19d568f6_35b8d239.jpg',
    extractedItems: [
      {
        sku: 'BRK-007',
        labelAr: 'علف دواجن (Poultry)',
        labelEn: 'Poultry Feed',
        weight: '50 كجم',
        extractedImgUrl: '/assets/cutouts/brk_poultry_50kg_clean.png',
        hotspotLeftPct: 5,
        hotspotWidthPct: 12,
      },
      {
        sku: 'BRK-012',
        labelAr: 'قمح مضغوط (Flaked Wheat)',
        labelEn: 'Flaked Wheat',
        weight: '20 كجم',
        extractedImgUrl: '/assets/cutouts/brk_flaked_wheat_clean.png',
        hotspotLeftPct: 17,
        hotspotWidthPct: 12,
      },
      {
        sku: 'BRK-015',
        labelAr: 'شعير (Barley)',
        labelEn: 'Feed Barley',
        weight: '30 كجم',
        extractedImgUrl: '/assets/cutouts/brk_barley_30kg_clean.png',
        hotspotLeftPct: 29,
        hotspotWidthPct: 12,
      },
      {
        sku: 'BRK-010',
        labelAr: 'مخلوط نخالة وشعير (Bran/Barley Mix)',
        labelEn: 'Bran/Barley Mix',
        weight: '30 كجم',
        extractedImgUrl: '/assets/cutouts/brk_bran_barley_clean.png',
        hotspotLeftPct: 41,
        hotspotWidthPct: 18,
      },
      {
        sku: 'BRK-001',
        labelAr: 'علف متعدد الإستعمالات (General Ruminant)',
        labelEn: 'General Ruminant',
        weight: '50 كجم',
        extractedImgUrl: '/assets/cutouts/brk_general_ruminant_50kg_clean.png',
        hotspotLeftPct: 59,
        hotspotWidthPct: 13,
      },
      {
        sku: 'BRK-002',
        labelAr: 'علف حيواني (Animal Feed)',
        labelEn: 'Animal Feed',
        weight: '50 كجم',
        extractedImgUrl: '/assets/cutouts/brk_animal_feed_50kg_clean.png',
        hotspotLeftPct: 72,
        hotspotWidthPct: 13,
      },
      {
        sku: 'BRK-013',
        labelAr: 'شعير مضغوط (Flaked Barley)',
        labelEn: 'Flaked Barley',
        weight: '20 كجم',
        extractedImgUrl: '/assets/cutouts/brk_flaked_barley_clean.png',
        hotspotLeftPct: 85,
        hotspotWidthPct: 12,
      },
    ],
  },
];

// ============================================================================
// 4 POP-OUT ANIMAL SECTOR CARDS (قطاعات الثروة الحيوانية)
// ============================================================================
type SectorFilterKey = 'ALL' | 'CAMELS' | 'CATTLE' | 'POULTRY' | 'SHEEP' | 'AQUA' | 'RAW';

interface ExactSectorCardItem {
  key: SectorFilterKey;
  labelAr: string;
  labelEn: string;
  imageUrl: string;
}

const EXACT_4_SECTOR_CARDS: ExactSectorCardItem[] = [
  {
    key: 'CAMELS',
    labelAr: 'الإبل والهجن',
    labelEn: 'Camels',
    imageUrl: '/assets/aistudio/063e164588fa305d960dd90b47c2102f_2108f3a2.jpg',
  },
  {
    key: 'CATTLE',
    labelAr: 'الأبقار الحلوب',
    labelEn: 'Cattle & Dairy',
    imageUrl: '/assets/cutouts/sector_cow_blended_clean.png',
  },
  {
    key: 'POULTRY',
    labelAr: 'الدواجن والطيور',
    labelEn: 'Poultry & Birds',
    imageUrl: '/assets/aistudio/df0df0149ca09a63df9195f5d191805c_9faa9487.jpg',
  },
  {
    key: 'SHEEP',
    labelAr: 'الأغنام والماعز',
    labelEn: 'Sheep & Goats',
    imageUrl: '/assets/aistudio/850508a2fb27eb92606164c3bea777a8_cb3b4d47.jpg',
  },
];

const UAE_EMIRATES = [
  'أبوظبي / العين / سويحان (Abu Dhabi / Al Ain / Sweihan)',
  'دبي (Dubai)',
  'الشارقة (Sharjah)',
  'رأس الخيمة (Ras Al Khaimah)',
  'الفجيرة (Fujairah)',
  'عجمان (Ajman)',
  'أم القيوين (Umm Al Quwain)',
];

const INTERACTIVE_4K_BG_SCENES = [
  {
    id: 'SCENE_SPLIT_MAIN',
    labelAr: 'بانوراما الصوامع والشاحنة',
    labelEn: 'Silos & DAF Truck Panorama',
    imgUrl: '/assets/exact_ref/hero_split_bg_clean.jpg',
  },
  {
    id: 'SCENE_BORDER_GATE',
    labelAr: 'منفذ الحدود (عُمان ➔ الإمارات)',
    labelEn: 'UAE–Oman Border Crossing',
    imgUrl: '/assets/aistudio/Videoframe_20260904_003413_com.huawei.himovie.overseas_bd162967.jpg',
  },
  {
    id: 'SCENE_CAMELS_TRUCK',
    labelAr: 'أسطول الإبل والمسار البري',
    labelEn: 'Camels & Overland Fleet',
    imgUrl: '/assets/aistudio/1741136747984_39927a31.jpg',
  },
  {
    id: 'SCENE_FARM_DELIVERY',
    labelAr: 'التفريغ المباشر بالمزرعة',
    labelEn: 'Direct Farm Unloading',
    imgUrl: '/assets/aistudio/file_000000002c0c61f7b9dafa13bf26f6b6_84abe999.png',
  },
  {
    id: 'SCENE_WAREHOUSE_LOADING',
    labelAr: 'المستودعات والتحميل',
    labelEn: 'Warehouse & Forklift Loading',
    imgUrl: '/assets/aistudio/1749134009956_f0a20f03.png',
  },
  {
    id: 'SCENE_PORT_CONTAINER',
    labelAr: 'الاستيراد والموانئ',
    labelEn: 'Port & Container Logistics',
    imgUrl: '/assets/aistudio/file_000000009e9c61f7a00679721e78f0f8__1__389b0e7e.png',
  },
  {
    id: 'SCENE_FIELD_PICKUP',
    labelAr: 'التوزيع الميداني السريع',
    labelEn: 'Field Pickup Distribution',
    imgUrl: '/assets/aistudio/file_00000000ece86230941b3df27742fa99_95afb570.png',
  },
  {
    id: 'SCENE_TRUCK_GPS',
    labelAr: 'مقصورة القيادة GPS',
    labelEn: 'Fleet GPS Cockpit',
    imgUrl: '/assets/aistudio/file_000000008704623087d04b83947f7c8a_2_eba9e249.jpg',
  },
];

const MANUFACTURER_FILTER_PILLS: Array<{
  id: string;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'ALL', labelAr: 'الكل', labelEn: 'All' },
  { id: 'MFG-ATYAB', labelAr: '1. المطاحن العُمانية (أعلاف بركات)', labelEn: '1. Oman Flour Mills (Barakat Feeds)' },
  { id: 'MFG-NATIONAL', labelAr: '2. الوطنية للأعلاف', labelEn: '2. National Feeds' },
  { id: 'MFG-SALALAH', labelAr: '3. صلالة للأعلاف (مطاحن صلالة)', labelEn: '3. Salalah Feed Co. (Salalah Mills)' },
  { id: 'MFG-RASEED', labelAr: '4. الرصيد للأعلاف', labelEn: '4. Al-Raseed Feeds' },
  { id: 'MFG-REEM', labelAr: '5. مصنع ريم الأوطان', labelEn: '5. Reem Al-Awtan Factory' },
  { id: 'MFG-NAJD', labelAr: '6. مصنع النجد', labelEn: '6. Al-Najd Feeds' },
  { id: 'MFG-DHOFAR', labelAr: '7. مصنع أعلاف ظفار (السنابل)', labelEn: '7. Dhofar Cattle Feed (Al-Sanabil)' },
  { id: 'MFG-RAW-IMPORT', labelAr: '8. الاستيراد المباشر — بن كليلة العامري', labelEn: '8. Direct Import — Bin Kalilah Al-Amri' },
];

const CATEGORY_8_FILTER_PILLS: Array<{
  key: AegisCategoryFilterKey;
  labelAr: string;
  labelEn: string;
}> = [
  { key: 'ALL', labelAr: 'الكل', labelEn: 'All' },
  { key: 'CATTLE', labelAr: 'الأبقار', labelEn: 'Cattle' },
  { key: 'CAMELS', labelAr: 'الإبل', labelEn: 'Camels' },
  { key: 'SHEEP_GOATS', labelAr: 'الأغنام والماعز', labelEn: 'Sheep & Goats' },
  { key: 'POULTRY', labelAr: 'الدواجن', labelEn: 'Poultry' },
  { key: 'BIRDS', labelAr: 'الطيور', labelEn: 'Birds' },
  { key: 'AQUACULTURE', labelAr: 'الأسماك والروبيان', labelEn: 'Fish & Shrimp' },
  { key: 'GRAINS_GENERAL', labelAr: 'الحبوب والأعلاف العامة', labelEn: 'Grains & General Feeds' },
];

const GOLDEN_PARTICLE_SEEDS = [
  { left: '8%', top: '18%', size: 5, delay: '0s', duration: '9s' },
  { left: '22%', top: '64%', size: 4, delay: '1.4s', duration: '11s' },
  { left: '37%', top: '28%', size: 6, delay: '2.8s', duration: '10s' },
  { left: '52%', top: '76%', size: 4, delay: '0.7s', duration: '12s' },
  { left: '66%', top: '22%', size: 5, delay: '3.2s', duration: '9.5s' },
  { left: '79%', top: '58%', size: 6, delay: '1.9s', duration: '10.5s' },
  { left: '91%', top: '34%', size: 4, delay: '4.1s', duration: '11.5s' },
];

function matchProductTo8Category(
  p: AegisStagingProduct,
  cat: string,
  customCategoryLabelAr?: string,
  customCategoryLabelEn?: string
): boolean {
  if (cat === 'ALL') return true;
  const text = `${p.productNameAr} ${p.productNameEn} ${p.categoryAr} ${p.categoryEn} ${p.marketingDescriptionAr}`.toLowerCase();

  if (cat.startsWith('CUSTOM_CAT_')) {
    const arKey = (customCategoryLabelAr || '').toLowerCase().trim();
    const enKey = (customCategoryLabelEn || '').toLowerCase().trim();
    return (
      (p as unknown as { customCategoryKey?: string }).customCategoryKey === cat ||
      (Boolean(arKey) && text.includes(arKey)) ||
      (Boolean(enKey) && text.includes(enKey))
    );
  }
  if (cat === 'AQUACULTURE') {
    return p.officialCategory === 'AQUACULTURE' || /أسماك|روبيان|أكوا|بحرية|fish|shrimp|aqua/i.test(text);
  }
  if (cat === 'BIRDS') {
    return /حمام|طيور|صقور|باجري|حب الشمس|مسيبلو|pigeon|bird|falcon|love|sunflower|bajri/i.test(text);
  }
  if (cat === 'POULTRY') {
    return (
      (p.officialCategory === 'POULTRY' && !/حمام|صقور|pigeon|falcon/i.test(text)) ||
      /دواجن|دجاج|بادي|نامي|ناهي|بياض|لاحم|الناموس|broiler|layer|poultry/i.test(text)
    );
  }
  if (cat === 'CAMELS') {
    return /إبل|هجن|camel|شامل للإبل/i.test(text);
  }
  if (cat === 'CATTLE') {
    return /أبقار|حلوب|حليب|عجول|dairy|cattle|milk|calf/i.test(text);
  }
  if (cat === 'SHEEP_GOATS') {
    return /أغنام|ماعز|ضأن|شامل للماعز|صغار المواشي|تسمين|زاد الخير|الجوري|sheep|goat|fattening|lamb/i.test(text);
  }
  if (cat === 'GRAINS_GENERAL') {
    return (
      p.officialCategory === 'GRAIN_AND_RAW_FEED' ||
      /حبوب|شعير|قمح|نخالة|سبوس|ذرة|صويا|برسيم|رودس|أملاح|ملح|دبس|بقوليات|متعدد|عام|مراعي|مجترات|barley|wheat|bran|corn|soy|alfalfa|rhodes|salt|molasses|general/i.test(
        text
      )
    );
  }
  return true;
}

export const AegisThreePrototypesStorefront: React.FC<
  AegisThreePrototypesStorefrontProps
> = ({
  lang,
  onToggleLang,
  approvedProducts,
  suppliers,
  onRfqSavedToServer,
  activePrototype,
  onSelectPrototype,
}) => {
  const isAr = lang === 'ar';
  const { appState } = useAppState();
  const activeBrandLogoUrl = useOfficialBrandLogoUrl();
  const categoryBgs = useIndexedDbCategoryBgs();
  const glassAndBgSettings = useGlassAndBgSettings();
  const customStudioProducts = useIndexedDbCustomProducts();
  const dynamicCatalogOverrides = useDynamicCatalogOverrides();

  const brandLogoFileInputRef = useRef<HTMLInputElement | null>(null);
  const [manualSceneOverrideUrl, setManualSceneOverrideUrl] = useState<string | null>(null);
  const [activeCategory8, setActiveCategory8] = useState<string>('ALL');
  const [isSmartStudioOpen, setIsSmartStudioOpen] = useState<boolean>(false);
  const [smartStudioTargetSku, setSmartStudioTargetSku] = useState<string | undefined>(undefined);
  const [isTrailerCalcModalOpen, setIsTrailerCalcModalOpen] = useState<boolean>(false);
  const [trailerBagsCount, setTrailerBagsCount] = useState<number>(500);
  const [trailerBagWeightKg, setTrailerBagWeightKg] = useState<number>(50);
  const [hoveredCardTilt, setHoveredCardTilt] = useState<{
    sku: string;
    rx: number;
    ry: number;
  } | null>(null);

  const effectiveCategoryPills = useMemo(() => {
    const deletedSet = new Set(dynamicCatalogOverrides.deletedCategoryKeys);
    const baseList = CATEGORY_8_FILTER_PILLS.filter((c) => !deletedSet.has(c.key)).map((c) => {
      const renamed = dynamicCatalogOverrides.renamedCategories[c.key];
      return {
        key: String(c.key),
        labelAr: renamed?.labelAr || c.labelAr,
        labelEn: renamed?.labelEn || c.labelEn,
        bgImgUrl: undefined as string | undefined,
      };
    });
    const customList = dynamicCatalogOverrides.customCategories
      .filter((c) => !deletedSet.has(c.key))
      .map((c) => {
        const renamed = dynamicCatalogOverrides.renamedCategories[c.key];
        return {
          key: c.key,
          labelAr: renamed?.labelAr || c.labelAr,
          labelEn: renamed?.labelEn || c.labelEn,
          bgImgUrl: c.bgImgUrl,
        };
      });
    return [...baseList, ...customList];
  }, [dynamicCatalogOverrides]);

  const activeSceneImgUrl = useMemo(() => {
    if (manualSceneOverrideUrl) return manualSceneOverrideUrl;
    const customCat = effectiveCategoryPills.find((c) => c.key === activeCategory8);
    if (customCat?.bgImgUrl) return customCat.bgImgUrl;
    return (
      categoryBgs[activeCategory8 as AegisCategoryFilterKey] ||
      categoryBgs.ALL ||
      INTERACTIVE_4K_BG_SCENES[0].imgUrl
    );
  }, [manualSceneOverrideUrl, effectiveCategoryPills, categoryBgs, activeCategory8]);

  const handleUploadOfficialLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsHighResDataUrl(file);
      await saveBrandLogoToIndexedDB(dataUrl);
    } catch {
      // ignore read errors
    }
  };

  // Strictly approved public storefront products + custom studio products + dynamic overrides, 100% deduplicated
  const publicCatalog = useMemo(() => {
    const seenIds = new Set<string>();
    const seenSkus = new Set<string>();
    const deletedSkuSet = new Set(dynamicCatalogOverrides.deletedProductSkus);
    const deduped: AegisStagingProduct[] = [];

    const applyEditPatch = (item: AegisStagingProduct): AegisStagingProduct => {
      const patch = dynamicCatalogOverrides.editedProducts[item.sku];
      if (!patch) return item;
      return {
        ...item,
        productNameAr: patch.productNameAr ?? item.productNameAr,
        productNameEn: patch.productNameEn ?? item.productNameEn,
        companyAr: patch.companyAr ?? item.companyAr,
        companyEn: patch.companyEn ?? item.companyEn,
        categoryAr: patch.categoryAr ?? item.categoryAr,
        categoryEn: patch.categoryEn ?? item.categoryEn,
        crudeProtein: patch.crudeProtein ?? item.crudeProtein,
        weightSize: patch.weightSize ?? item.weightSize,
        form: patch.form ?? item.form,
        marketingDescriptionAr: patch.marketingDescriptionAr ?? item.marketingDescriptionAr,
        marketingDescriptionEn: patch.marketingDescriptionEn ?? item.marketingDescriptionEn,
        imgUrl: patch.imgUrl ?? item.imgUrl,
      };
    };

    for (const cp of customStudioProducts) {
      if (deletedSkuSet.has(cp.sku)) continue;
      const mappedCustom: AegisStagingProduct & { customCategoryKey?: string } = {
        sku: cp.sku,
        sourceGroupId: (cp.sourceGroupId as AegisStagingProduct['sourceGroupId']) || 'MFG-RAW-IMPORT',
        compositeImportKey: `${cp.sourceGroupId}::${cp.sku}`,
        productVariantId: `PV-CUSTOM-${cp.sku}`,
        companyAr: cp.companyAr,
        companyEn: cp.companyEn,
        productNameAr: cp.productNameAr,
        productNameEn: cp.productNameEn,
        categoryAr: cp.categoryAr,
        categoryEn: cp.categoryEn,
        officialCategory:
          cp.categoryKey === 'AQUACULTURE'
            ? 'AQUACULTURE'
            : cp.categoryKey === 'POULTRY' || cp.categoryKey === 'BIRDS'
            ? 'POULTRY'
            : cp.categoryKey === 'GRAINS_GENERAL'
            ? 'GRAIN_AND_RAW_FEED'
            : 'LIVESTOCK',
        crudeProtein: cp.crudeProtein,
        weightSize: cp.weightSize,
        form: cp.form,
        marketingDescriptionAr: cp.marketingDescriptionAr,
        marketingDescriptionEn: cp.marketingDescriptionEn,
        feedingGuidelinesAr: 'يُقدم وفق برنامج التغذية المعتمد مع توفير المياه النظيفة.',
        feedingGuidelinesEn: 'Serve according to standard feeding guidelines with clean water.',
        storeImageTag: `${cp.sku.toLowerCase()}.png`,
        imgUrl: cp.imgUrl || `/images/${cp.sku.toLowerCase()}.png`,
        verificationStatus: 'Approved Custom Studio Product',
        salalahAvailability: 'Available',
        uaeAvailability: 'Direct Overland Truck to UAE Address',
        seiyunAvailability: 'Upon Export Request',
        sourceNote: 'Smart Bag Studio IndexedDB',
        stagingDecision: 'APPROVED_FOR_STOREFRONT',
        conflictFlag: 'NONE',
        authorizedDistributorBadgeEnabled: true,
        customCategoryKey: String(cp.categoryKey),
      };
      seenIds.add(mappedCustom.productVariantId);
      seenSkus.add(mappedCustom.sku);
      deduped.push(applyEditPatch(mappedCustom));
    }

    for (const p of approvedProducts) {
      if (
        !deletedSkuSet.has(p.sku) &&
        p.stagingDecision === 'APPROVED_FOR_STOREFRONT' &&
        p.officialCategory !== 'HOLD_PENDING_CATEGORY'
      ) {
        const vId = p.productVariantId || p.compositeImportKey;
        if (!seenIds.has(vId) && !seenSkus.has(p.sku)) {
          seenIds.add(vId);
          seenSkus.add(p.sku);
          deduped.push(applyEditPatch(p));
        }
      }
    }
    return deduped;
  }, [approvedProducts, customStudioProducts, dynamicCatalogOverrides]);

  // Active sector filter
  const [activeSector, setActiveSector] = useState<SectorFilterKey>('ALL');
  const [selectedFactoryFilter, setSelectedFactoryFilter] = useState<string>('ALL');

  // Filter products by dynamic category bar, 4-sector box, & factory
  const sectorFilteredProducts = useMemo(() => {
    const activePill = effectiveCategoryPills.find((c) => c.key === activeCategory8);
    return publicCatalog.filter((p) => {
      if (selectedFactoryFilter !== 'ALL' && p.sourceGroupId !== selectedFactoryFilter) {
        return false;
      }
      if (activeCategory8 !== 'ALL') {
        return matchProductTo8Category(
          p,
          activeCategory8,
          activePill?.labelAr,
          activePill?.labelEn
        );
      }
      if (activeSector === 'ALL') return true;
      const text = `${p.productNameAr} ${p.productNameEn} ${p.categoryAr} ${p.marketingDescriptionAr}`.toLowerCase();
      if (activeSector === 'CAMELS') {
        return text.includes('إبل') || text.includes('camel') || text.includes('شامل') || text.includes('مراعي') || p.officialCategory === 'LIVESTOCK';
      }
      if (activeSector === 'CATTLE') {
        return text.includes('أبقار') || text.includes('حليب') || text.includes('dairy') || text.includes('cattle') || p.officialCategory === 'LIVESTOCK';
      }
      if (activeSector === 'POULTRY') {
        return p.officialCategory === 'POULTRY';
      }
      if (activeSector === 'SHEEP') {
        return text.includes('أغنام') || text.includes('ماعز') || text.includes('تسمين') || text.includes('صغار') || text.includes('مجترات') || p.officialCategory === 'LIVESTOCK';
      }
      if (activeSector === 'AQUA') {
        return p.officialCategory === 'AQUACULTURE';
      }
      if (activeSector === 'RAW') {
        return p.officialCategory === 'GRAIN_AND_RAW_FEED';
      }
      return true;
    });
  }, [publicCatalog, activeCategory8, activeSector, selectedFactoryFilter, effectiveCategoryPills]);

  // ==========================================================================
  // SINGLE-PRODUCT 3D ROTATOR STATE
  // ==========================================================================
  const [activeProductIndex, setActiveProductIndex] = useState(0);
  const [rotationPhase, setRotationPhase] = useState<'idle' | 'out-left' | 'out-right' | 'in-left' | 'in-right'>('idle');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoRotatePaused, setAutoRotatePaused] = useState(false);

  // Interactive Background State (Panorama OR any Group Collection Image + 3D mouse parallax)
  const [activeBgCollectionId, setActiveBgCollectionId] = useState<string>('BG_PANORAMA_MAIN');
  const [activeGroupShowcaseId, setActiveGroupShowcaseId] = useState<string>('GROUP_BARAKAT_8_LINEUP');
  const [parallaxOffset, setParallaxOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const activeBgCollection = useMemo(
    () =>
      INTERACTIVE_GROUP_COLLECTIONS.find((c) => c.id === activeBgCollectionId) ||
      INTERACTIVE_GROUP_COLLECTIONS[0],
    [activeBgCollectionId]
  );

  const activeGroupShowcase = useMemo(
    () =>
      INTERACTIVE_GROUP_COLLECTIONS.find((c) => c.id === activeGroupShowcaseId) ||
      INTERACTIVE_GROUP_COLLECTIONS[1],
    [activeGroupShowcaseId]
  );

  // Current single product displayed alone in the 3D rotator
  const currentSingleProduct = useMemo(() => {
    const list = sectorFilteredProducts.length > 0 ? sectorFilteredProducts : publicCatalog;
    if (list.length === 0) return null;
    const safeIdx = ((activeProductIndex % list.length) + list.length) % list.length;
    return list[safeIdx];
  }, [sectorFilteredProducts, publicCatalog, activeProductIndex]);

  const totalProductsInRotator = useMemo(() => {
    const list = sectorFilteredProducts.length > 0 ? sectorFilteredProducts : publicCatalog;
    return list.length;
  }, [sectorFilteredProducts, publicCatalog]);

  // Preload images to ensure zero flicker
  useEffect(() => {
    const urls = [
      '/assets/exact_ref/official_corporate_seal.png',
      '/assets/exact_ref/hero_split_bg_clean.jpg',
      ...EXACT_4_SECTOR_CARDS.map((s) => s.imageUrl),
      ...INTERACTIVE_GROUP_COLLECTIONS.map((g) => g.groupImageUrl),
      ...publicCatalog.slice(0, 18).map((p) => p.imgUrl),
    ];
    urls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [publicCatalog]);

  // Smooth 3D rotation to next/previous single product
  const rotateSingleProduct = useCallback(
    (direction: 'next' | 'prev', targetIdx?: number) => {
      if (totalProductsInRotator <= 1 && targetIdx === undefined) return;
      playSoftMovementSound(soundEnabled, 'rotate');
      setRotationPhase(direction === 'next' ? 'out-left' : 'out-right');

      setTimeout(() => {
        if (typeof targetIdx === 'number') {
          setActiveProductIndex(targetIdx);
        } else {
          setActiveProductIndex((prev) =>
            direction === 'next'
              ? (prev + 1) % Math.max(1, totalProductsInRotator)
              : (prev - 1 + Math.max(1, totalProductsInRotator)) % Math.max(1, totalProductsInRotator)
          );
        }
        setRotationPhase(direction === 'next' ? 'in-right' : 'in-left');
        setTimeout(() => {
          setRotationPhase('idle');
        }, 230);
      }, 170);
    },
    [totalProductsInRotator, soundEnabled]
  );

  // Jump directly to a specific SKU (e.g., when clicking a bag inside a Group Image!)
  const selectProductBySku = useCallback(
    (sku: string) => {
      const list = sectorFilteredProducts.length > 0 ? sectorFilteredProducts : publicCatalog;
      const foundInFiltered = list.findIndex((p) => p.sku === sku);
      if (foundInFiltered >= 0) {
        rotateSingleProduct('next', foundInFiltered);
      } else {
        setActiveSector('ALL');
        setSelectedFactoryFilter('ALL');
        const foundInAll = publicCatalog.findIndex((p) => p.sku === sku);
        if (foundInAll >= 0) {
          rotateSingleProduct('next', foundInAll);
        }
      }
    },
    [sectorFilteredProducts, publicCatalog, rotateSingleProduct]
  );

  // Manual rotation only — products never change automatically
  const [activeOverlayModal, setActiveOverlayModal] = useState<
    'NONE' | 'CATALOG' | 'LOGISTICS' | 'ABOUT' | 'CONTACT'
  >('NONE');
  const [isRfqDrawerOpen, setIsRfqDrawerOpen] = useState(false);
  const [expandedGridSku, setExpandedGridSku] = useState<string | null>(null);

  // Interactive 3D Background Parallax handler
  const handleMouseMoveParallax = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    setParallaxOffset({
      x: Math.max(-14, Math.min(14, normX * -22)),
      y: Math.max(-10, Math.min(10, normY * -16)),
    });
  };

  // Switch sector with smooth 3D rotation & soft sound + sync 8-category interactive background
  const handleSelectSector = (sector: SectorFilterKey) => {
    const nextSector = activeSector === sector ? 'ALL' : sector;
    playSoftMovementSound(soundEnabled, 'sector');
    setManualSceneOverrideUrl(null);
    const mappedCat8: AegisCategoryFilterKey =
      nextSector === 'CATTLE'
        ? 'CATTLE'
        : nextSector === 'CAMELS'
        ? 'CAMELS'
        : nextSector === 'SHEEP'
        ? 'SHEEP_GOATS'
        : nextSector === 'POULTRY'
        ? 'POULTRY'
        : nextSector === 'AQUA'
        ? 'AQUACULTURE'
        : nextSector === 'RAW'
        ? 'GRAINS_GENERAL'
        : 'ALL';
    setActiveCategory8(mappedCat8);
    setRotationPhase('out-left');
    setTimeout(() => {
      setActiveSector(nextSector);
      setActiveProductIndex(0);
      setRotationPhase('in-right');
      setTimeout(() => {
        setRotationPhase('idle');
      }, 220);
    }, 150);
  };

  // Switch 8-Category / dynamic category filter with smooth crossfade background & soft sound
  const handleSelectCategory8 = (catKey: string) => {
    playSoftMovementSound(soundEnabled, 'sector');
    setManualSceneOverrideUrl(null);
    setActiveCategory8(catKey);
    const mappedSector: SectorFilterKey =
      catKey === 'CATTLE'
        ? 'CATTLE'
        : catKey === 'CAMELS'
        ? 'CAMELS'
        : catKey === 'SHEEP_GOATS'
        ? 'SHEEP'
        : catKey === 'POULTRY' || catKey === 'BIRDS'
        ? 'POULTRY'
        : catKey === 'AQUACULTURE'
        ? 'AQUA'
        : catKey === 'GRAINS_GENERAL'
        ? 'RAW'
        : 'ALL';
    setActiveSector(mappedSector);
    setActiveProductIndex(0);
  };

  // Switch between the 3 Customer Models
  const handleSwitchCustomerModel = (proto: StorefrontPrototypeOption) => {
    if (proto === activePrototype) return;
    playSoftMovementSound(soundEnabled, 'model');
    onSelectPrototype(proto);
  };

  // Touch swipe state for the single-product rotator
  const touchStartXRef = useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const deltaX = (e.changedTouches[0]?.clientX ?? touchStartXRef.current) - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) > 36) {
      rotateSingleProduct(deltaX > 0 ? 'prev' : 'next');
    }
  };

  // ==========================================================================
  // OVERLAND RFQ DRAWER STATE (Zero public prices, Server-saved Reference ID)
  // ==========================================================================
  const [searchQuery, setSearchQuery] = useState('');
  const [quoteCurrency, setQuoteCurrency] = useState<AegisCurrencyCode>('OMR');
  const [rfqProduct, setRfqProduct] = useState<AegisStagingProduct | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [companyOrFarmName, setCompanyOrFarmName] = useState('');
  const [phoneWhatsapp, setPhoneWhatsapp] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [selectedOriginFactoryId, setSelectedOriginFactoryId] = useState<string>('MFG-ATYAB');
  const [loadingAddressNote, setLoadingAddressNote] = useState(
    'المطاحن العُمانية — مسقط، سلطنة عُمان (شحن بري مباشر)'
  );
  const [selectedUaeEmirate, setSelectedUaeEmirate] = useState<string>(UAE_EMIRATES[0]);
  const [uaeDeliveryAddress, setUaeDeliveryAddress] = useState('');
  const [borderCrossingPort, setBorderCrossingPort] = useState('');
  const [requestedQuantity, setRequestedQuantity] = useState<number>(20);
  const [requestedUnit, setRequestedUnit] = useState<'BAGS' | 'TONS' | 'BALES'>('TONS');
  const [customerNotes, setCustomerNotes] = useState('');
  const [isSubmittingRfq, setIsSubmittingRfq] = useState(false);
  const [rfqErrorMsg, setRfqErrorMsg] = useState<string | null>(null);
  const [savedRfqResult, setSavedRfqResult] = useState<{
    referenceNumber: string;
    savedRecord: AegisRfqSubmissionRecord;
  } | null>(null);

  const openRfqForProduct = (product?: AegisStagingProduct | null) => {
    playSoftMovementSound(soundEnabled, 'model');
    const target = product || currentSingleProduct || publicCatalog[0] || null;
    setRfqProduct(target);
    if (target) {
      setSelectedOriginFactoryId(target.sourceGroupId);
      const matchedSupplier = suppliers.find((s) => s.sourceGroupId === target.sourceGroupId);
      setLoadingAddressNote(
        matchedSupplier
          ? `${matchedSupplier.nameAr} — ${matchedSupplier.locationAr}`
          : `${target.companyAr} — سلطنة عُمان`
      );
    }
    setRfqErrorMsg(null);
    setSavedRfqResult(null);
    setIsRfqDrawerOpen(true);
  };

  const handleSubmitOverlandRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    setRfqErrorMsg(null);

    if (!customerName.trim() || !phoneWhatsapp.trim() || !uaeDeliveryAddress.trim()) {
      setRfqErrorMsg(
        isAr
          ? 'يرجى تعبئة اسم العميل ورقم الهاتف وعنوان التسليم التفصيلي داخل الإمارات العربية المتحدة.'
          : 'Please complete your name, phone number, and detailed delivery address inside the UAE.'
      );
      return;
    }

    setIsSubmittingRfq(true);
    try {
      const originSupplier = suppliers.find((s) => s.sourceGroupId === selectedOriginFactoryId);
      const idempotencyKey = `RFQ-${phoneWhatsapp.replace(/\D/g, '')}-${rfqProduct?.sku || 'GEN'}-${requestedQuantity}-${Date.now()}`;

      const response = await fetch('/api/aegis/rfq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          customerName: customerName.trim(),
          companyOrFarmName: companyOrFarmName.trim() || 'مزرعة / شركة خاصة',
          phoneWhatsapp: phoneWhatsapp.trim(),
          email: emailAddress.trim(),
          preferredCurrency: quoteCurrency,
          originFactoryId: selectedOriginFactoryId,
          originFactoryNameAr: originSupplier?.nameAr || rfqProduct?.companyAr || 'المطاحن العُمانية — مسقط',
          loadingAddressAr: loadingAddressNote.trim(),
          uaeDeliveryAddressAr: uaeDeliveryAddress.trim(),
          uaeEmirateAr: selectedUaeEmirate,
          transportMode: 'OVERLAND_TRUCK_ONLY',
          borderCrossingPortAr: borderCrossingPort.trim(),
          items: [
            {
              sku: rfqProduct?.sku || 'BRK-001',
              productVariantId: rfqProduct?.productVariantId || 'PV-ATYAB-BRK-001-50KG',
              productNameAr: rfqProduct?.productNameAr || 'علف بركات للمجترات العام',
              quantity: Number(requestedQuantity) || 1,
              unit: requestedUnit,
            },
          ],
          notes: customerNotes.trim(),
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.ok || !data.referenceNumber) {
        throw new Error(
          data.error ||
            (isAr
              ? 'تعذر حفظ الطلب في قاعدة البيانات الخادمية.'
              : 'Failed to persist RFQ in server database.')
        );
      }

      setSavedRfqResult({
        referenceNumber: data.referenceNumber,
        savedRecord: data.record,
      });
      onRfqSavedToServer(data.record);
    } catch (err) {
      setRfqErrorMsg(
        err instanceof Error
          ? err.message
          : isAr
          ? 'حدث خطأ أثناء الاتصال بالخادم.'
          : 'Network error while saving inquiry.'
      );
    } finally {
      setIsSubmittingRfq(false);
    }
  };

  // Search-filtered catalog for full catalog modal
  const modalFilteredCatalog = useMemo(() => {
    return publicCatalog.filter((item) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.productNameAr.toLowerCase().includes(q) ||
        item.productNameEn.toLowerCase().includes(q) ||
        item.companyAr.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q)
      );
    });
  }, [publicCatalog, searchQuery]);

  // Compute CSS 3D transform for the single rotating product card
  const getSingleProduct3DStyle = (): React.CSSProperties => {
    switch (rotationPhase) {
      case 'out-left':
        return {
          transform: 'perspective(1200px) rotateY(-34deg) translateX(-44px) scale(0.91)',
          opacity: 0,
          transition: 'transform 170ms cubic-bezier(0.4, 0, 0.2, 1), opacity 160ms ease-in',
        };
      case 'out-right':
        return {
          transform: 'perspective(1200px) rotateY(34deg) translateX(44px) scale(0.91)',
          opacity: 0,
          transition: 'transform 170ms cubic-bezier(0.4, 0, 0.2, 1), opacity 160ms ease-in',
        };
      case 'in-right':
        return {
          transform: 'perspective(1200px) rotateY(24deg) translateX(28px) scale(0.95)',
          opacity: 0.4,
          transition: 'none',
        };
      case 'in-left':
        return {
          transform: 'perspective(1200px) rotateY(-24deg) translateX(-28px) scale(0.95)',
          opacity: 0.4,
          transition: 'none',
        };
      default:
        return {
          transform: 'perspective(1200px) rotateY(0deg) translateX(0px) scale(1)',
          opacity: 1,
          transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease-out',
        };
    }
  };

  const [showProductDetailsInline, setShowProductDetailsInline] = useState(false);

  // Reusable Transparent Single-Product 3D Rotator (Crystal Glass + Single Top-Centered White-Framed Logo + Large Cutout Bag)
  const renderSingleProduct3DRotator = () => {
    if (!currentSingleProduct) return null;

    const cleanTitle = cleanProductTitle(
      isAr ? currentSingleProduct.productNameAr : currentSingleProduct.productNameEn
    );
    const weightBadges = extractWeightBadgesList(currentSingleProduct.weightSize);

    return (
      <div
        className="relative w-full max-w-[460px] mx-auto select-none"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Left Circular Arrow (<) */}
        <button
          type="button"
          onClick={() => {
            setShowProductDetailsInline(false);
            rotateSingleProduct('prev');
          }}
          aria-label="Previous Product"
          className="absolute -start-3 sm:-start-11 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full aegis-tab9-card text-[#D4AF37] hover:text-white flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
        >
          <ChevronLeft className="w-4 h-4 stroke-[2.6]" />
        </button>

        {/* Right Circular Arrow (>) */}
        <button
          type="button"
          onClick={() => {
            setShowProductDetailsInline(false);
            rotateSingleProduct('next');
          }}
          aria-label="Next Product"
          className="absolute -end-3 sm:-end-11 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full aegis-tab9-card text-[#D4AF37] hover:text-white flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
        >
          <ChevronRight className="w-4 h-4 stroke-[2.6]" />
        </button>

        {/* CRYSTAL GLASS SINGLE PRODUCT CARD WITH LOCKED DIMENSIONS */}
        <div
          style={getSingleProduct3DStyle()}
          onClick={() => setShowProductDetailsInline((prev) => !prev)}
          className="relative rounded-[22px] px-4 py-3.5 min-h-[395px] aegis-3d-luxury-glass-card cursor-pointer transition-all overflow-hidden flex flex-col justify-between group"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          {/* Top Bar: Product Counter */}
          <div className="relative flex items-center justify-end z-20 shrink-0" dir="rtl">
            <span className="px-2.5 py-0.5 rounded-md bg-[#081426]/80 text-[#F5D061] border border-[#D4AF37]/50 aegis-tabular text-[11px] font-extrabold">
              {activeProductIndex + 1} / {Math.max(1, totalProductsInRotator)}
            </span>
          </div>

          {/* Default View: Vertical 3D Bag Cutout with Elliptical Floor Shadow + Structured 3-Part Data Panel */}
          {!showProductDetailsInline ? (
            <div className="flex flex-col items-center text-center my-1 relative z-10 flex-1 justify-between">
              <TransparentBagCutout
                src={currentSingleProduct.imgUrl}
                alt={cleanTitle}
                sku={currentSingleProduct.sku}
                manufacturer={currentSingleProduct.companyAr}
                className="h-48 sm:h-52 w-full object-contain transition-transform duration-300 group-hover:scale-105"
                containerClassName="bka-dimension-locked-rotator-stage py-1"
              />

              {/* Structured Bottom Panel: (1) Arabic + English Name, (2) Manufacturer, (3) Golden Weight Badges */}
              <div className="w-full pt-2 border-t border-[#D4AF37]/30 space-y-1.5">
                <h3 className="aegis-3d-card-title text-sm sm:text-base line-clamp-2 min-h-[2.5rem]">
                  {cleanProductTitle(currentSingleProduct.productNameAr)}
                </h3>
                <p className="text-[11px] font-semibold text-slate-200/90 line-clamp-1" dir="ltr">
                  {cleanProductTitle(currentSingleProduct.productNameEn)}
                </p>
                <div className="text-[11.5px] aegis-gold-kicker line-clamp-1">
                  {isAr ? currentSingleProduct.companyAr : currentSingleProduct.companyEn}
                </div>

                <div className="pt-0.5 flex flex-wrap items-center justify-center gap-1.5">
                  {weightBadges.map((wBadge, wIdx) => (
                    <span
                      key={`${currentSingleProduct.sku}-rot-w-${wIdx}`}
                      dir="rtl"
                      className="px-3 py-0.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-[#081426] border border-[#F5D061] aegis-tabular text-xs font-black shadow-sm"
                    >
                      {wBadge}
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1 text-[#F8FAFC] text-[11px] font-semibold bg-[#081426]/75 px-2.5 py-0.5 rounded-lg border border-[#D4AF37]/35">
                    <Eye className="w-3 h-3 text-[#D4AF37]" />
                    {isAr ? 'اضغط للمواصفات' : 'Specs'}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Internal Specs View inside the exact same card */
            <div className="my-2 space-y-2 text-xs bg-[#081426]/85 p-3.5 rounded-xl border border-[#D4AF37]/50 relative z-10 flex-1 flex flex-col justify-center">
              <div className="flex items-center justify-between gap-2">
                <span className="aegis-3d-card-title text-sm truncate">{cleanTitle}</span>
                <span className="aegis-tabular text-[11px] font-bold text-[#D4AF37] shrink-0">
                  {currentSingleProduct.sku}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] aegis-3d-body">
                <span>
                  {isAr ? 'البروتين:' : 'Protein:'}{' '}
                  <strong className="text-[#D4AF37] aegis-tabular">{currentSingleProduct.crudeProtein}</strong>
                </span>
                <span>·</span>
                <span>
                  {isAr ? 'الأوزان المتوفرة:' : 'Weights:'}{' '}
                  <strong className="text-[#F5D061] aegis-tabular">{weightBadges.join(' / ')}</strong>
                </span>
                <span>·</span>
                <span>
                  {isAr ? 'الشكل:' : 'Form:'} <strong>{currentSingleProduct.form}</strong>
                </span>
              </div>
              <p className="text-xs aegis-3d-body line-clamp-3">
                {isAr
                  ? currentSingleProduct.marketingDescriptionAr
                  : currentSingleProduct.marketingDescriptionEn}
              </p>
            </div>
          )}

          {/* Bottom Compact Bar Inside Card */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#D4AF37]/25 relative z-10 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openRfqForProduct(currentSingleProduct);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#D4AF37] hover:bg-[#F5D061] text-[#081426] border border-[#F5D061] text-[11px] font-extrabold cursor-pointer transition-colors shadow"
            >
              <Truck className="w-3.5 h-3.5 text-[#081426]" />
              <span>{isAr ? 'اطلب عرض سعر للتصدير / الجملة' : 'Request Export / Wholesale Quote'}</span>
            </button>

            <span className="text-[11px] aegis-gold-kicker">
              {showProductDetailsInline
                ? isAr
                  ? 'اضغط لإخفاء البيانات'
                  : 'Click to close'
                : isAr
                ? 'تفاصيل المنتج'
                : 'Details'}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const scrollToSection = (sectionId: string) => {
    playSoftMovementSound(soundEnabled, 'model');
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden overflow-y-auto font-sans"
      dir="ltr"
      onMouseMove={handleMouseMoveParallax}
    >
      {/* ====================================================================
       * 1. CRYSTAL-CLEAR FULL-VIEWPORT INTERACTIVE 4K BACKGROUND (Royal Navy Base)
       *    Zero-flicker persistent GPU layer + Slow Ken Burns + Parallax + Golden Particles
       * ==================================================================== */}
      <div className="fixed inset-0 z-0 pointer-events-none bg-gradient-to-br from-[#081426] to-[#102442] overflow-hidden bka-bg-layer-gpu">
        <div
          className="w-full h-full bka-bg-layer-gpu"
          style={{
            transform: `translate3d(${parallaxOffset.x}px, ${parallaxOffset.y}px, 0)`,
            transition: 'transform 220ms ease-out',
          }}
        >
          <img
            src={activeSceneImgUrl}
            alt="Bin Kalilah Al-Amri Interactive 4K Category Background"
            loading="eager"
            decoding="async"
            className={`w-full h-full object-cover object-center transition-opacity duration-700 bka-bg-layer-gpu ${
              glassAndBgSettings.kenBurnsEnabled ? 'aegis-ken-burns-bg' : ''
            }`}
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Light Overlay Dimming (15%–20% default, customizable via Owner Portal) */}
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-500"
          style={{
            background: `linear-gradient(180deg, rgba(8, 20, 38, ${
              (glassAndBgSettings.bgDimOpacityPct / 100) * 1.15
            }) 0%, rgba(16, 36, 66, ${
              (glassAndBgSettings.bgDimOpacityPct / 100) * 0.75
            }) 50%, rgba(8, 20, 38, ${
              (glassAndBgSettings.bgDimOpacityPct / 100) * 1.35
            }) 100%)`,
          }}
        />

        {/* Subtle Floating Golden Light Particles Layer */}
        {glassAndBgSettings.particlesEnabled && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {GOLDEN_PARTICLE_SEEDS.map((pt, i) => (
              <span
                key={`vp-gold-pt-${i}`}
                className="aegis-golden-particle absolute rounded-full"
                style={{
                  left: pt.left,
                  top: pt.top,
                  width: `${pt.size}px`,
                  height: `${pt.size}px`,
                  animationDelay: pt.delay,
                  animationDuration: pt.duration,
                  background: 'radial-gradient(circle, #F5D061 0%, rgba(212,175,55,0.45) 60%, transparent 100%)',
                  boxShadow: '0 0 10px rgba(245, 208, 97, 0.75)',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Hidden High-Res Official Logo Input (IndexedDB) */}
      <input
        ref={brandLogoFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadOfficialLogo}
        className="hidden"
      />

      {/* ====================================================================
       * 2. MAIN COMPACT SCROLLABLE FOREGROUND CONTENT WRAPPER
       * ==================================================================== */}
      <div className="relative z-10 flex flex-col pb-10 px-3 sm:px-6 max-w-[1120px] mx-auto space-y-3.5">
        {/* ------------------------------------------------------------------
         * A. TOP DOCKED ROYAL NAVY & GOLD CAPSULE NAVBAR
         *    Features Official Circular Seal inside 75px × 75px White Circle Frame
         * ------------------------------------------------------------------ */}
        <header className="sticky top-0 z-40 w-full flex flex-col items-center no-print">
          <div className="w-full max-w-[1080px] aegis-tab9-glass rounded-b-[24px] px-3.5 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2">
            {/* Left Zone: Royal Gold CTA "Get a Quote | اطلب تسعيرة الآن" */}
            <div className="flex items-center gap-2.5 sm:gap-4">
              <button
                type="button"
                onClick={() => openRfqForProduct(currentSingleProduct)}
                className="bg-[#D4AF37] hover:bg-[#F5D061] text-[#081426] font-extrabold text-[11px] sm:text-xs px-3.5 py-2 rounded-lg shadow-md border border-[#F5D061] cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
              >
                Get a Quote | اطلب تسعيرة الآن
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('contact-section')}
                className="text-white/95 hover:text-[#D4AF37] font-bold text-xs cursor-pointer transition-colors whitespace-nowrap"
              >
                {isAr ? 'اتصل بنا' : 'Contact'}
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('contact-section')}
                className="text-white/95 hover:text-[#D4AF37] font-bold text-xs cursor-pointer transition-colors whitespace-nowrap flex items-center gap-1"
              >
                <Truck className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{isAr ? 'اللوجستيات' : 'Logistics'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsTrailerCalcModalOpen(true)}
                className="px-2.5 py-1.5 rounded-lg bg-[#081426]/85 hover:bg-[#102442] text-[#F5D061] border border-[#D4AF37]/50 font-extrabold text-[11px] cursor-pointer transition-colors whitespace-nowrap flex items-center gap-1"
              >
                <Calculator className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{isAr ? 'حاسبة القواطر' : 'Trailer Calc'}</span>
              </button>
            </div>

            {/* Center Zone: OFFICIAL CORPORATE SEAL LOGO (75px × 75px pure white circular frame) */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveSector('ALL');
                  setSelectedFactoryFilter('ALL');
                  setActiveOverlayModal('NONE');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{ width: '75px', height: '75px' }}
                className="bka-logo-circle-frame cursor-pointer group transition-transform hover:scale-105 shrink-0"
                title="شركة بن كليلة العامري للتجارة والاستثمار ش.م.م"
              >
                <img
                  src={activeBrandLogoUrl}
                  alt="Bin Kalilah Al-Amri Official Corporate Seal"
                  className="w-full h-full rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </button>
            </div>

            {/* Right Zone: المنتجات + من نحن + الرئيسية + Language + Sound */}
            <div className="flex items-center gap-2.5 sm:gap-3.5">
              <button
                type="button"
                onClick={() => scrollToSection('compact-products-section')}
                className="text-white/95 hover:text-[#D4AF37] font-bold text-xs cursor-pointer transition-colors whitespace-nowrap"
              >
                {isAr ? 'المنتجات' : 'Products'}
              </button>

              <button
                type="button"
                onClick={() => {
                  playSoftMovementSound(soundEnabled, 'model');
                  setActiveOverlayModal('ABOUT');
                }}
                className="text-white/95 hover:text-[#D4AF37] font-bold text-xs cursor-pointer transition-colors whitespace-nowrap"
              >
                {isAr ? 'من نحن' : 'About Us'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSector('ALL');
                  setSelectedFactoryFilter('ALL');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-[#D4AF37] font-extrabold text-xs cursor-pointer whitespace-nowrap"
              >
                {isAr ? 'الرئيسية' : 'Home'}
              </button>

              {/* Language Switcher */}
              <div className="flex items-center gap-1 pl-1 border-l border-white/20">
                <button
                  type="button"
                  onClick={onToggleLang}
                  className="flex items-center gap-1 cursor-pointer group"
                >
                  <span className="text-white font-bold text-xs group-hover:text-[#D4AF37] transition-colors">
                    {isAr ? 'العربية' : 'English'}
                  </span>
                  <span className="bg-[#D4AF37] text-[#081426] font-black text-[10px] px-1.5 py-0.5 rounded shadow-sm">
                    {isAr ? 'EN' : 'AR'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  title={isAr ? 'صوت التنقل الخفيف (تشغيل / كتم)' : 'Soft Movement Audio'}
                  className="p-1 rounded-full text-white/80 hover:text-[#D4AF37] cursor-pointer transition-colors"
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* ==================================================================
         * 1. HERO SECTION — 160px × 160px WHITE-FRAMED OFFICIAL CORPORATE SEAL
         *    + Company Title
         * ================================================================== */}
        <section className="flex flex-col items-center justify-center pt-1 gap-2.5">
          <div className="w-full max-w-[780px] rounded-[24px] aegis-tab9-glass px-5 py-4 text-center flex flex-col items-center relative">
            {/* 160px × 160px Official Circular Logo inside Pure White Circular Frame */}
            <div className="relative mb-3 flex flex-col items-center">
              <div
                style={{ width: '160px', height: '160px' }}
                className="bka-logo-circle-frame mx-auto transition-transform duration-300 hover:scale-[1.03]"
              >
                <img
                  src={activeBrandLogoUrl}
                  alt="شعار شركة بن كليلة العامري للتجارة والاستثمار ش.م.م"
                  className="w-full h-full rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            <h2 className="aegis-3d-heading text-lg sm:text-[22px] tracking-tight">
              {appState.companyNameAr || 'شركة بن كليلة العامري للتجارة والاستثمار ش.م.م'}
            </h2>
            <h1 className="aegis-3d-heading text-xl sm:text-[26px] tracking-wide mt-0.5">
              {appState.companyName || 'BIN KALILAH AL-AMRI TRADING & INVESTMENT LLC'}
            </h1>
            <p className="aegis-gold-kicker text-xs sm:text-[15px] tracking-wide mb-1">
              {isAr ? appState.heroTitleAr : appState.heroTitle}
            </p>
            <p className="aegis-3d-body font-semibold text-xs sm:text-sm">
              الجودة في كل تفصيل، والثقة في كل شحنة
            </p>
            <p className="aegis-3d-body text-[11px] sm:text-xs text-[#F8FAFC]/90">
              Quality in every detail. Trust in every shipment
            </p>
          </div>
        </section>

        {/* ==================================================================
         * 2. SECTORS BOX — قطاعات الثروة الحيوانية (Crystal Glass over Royal Navy)
         * ================================================================== */}
        <section className="flex justify-center">
          <div className="w-full max-w-[1080px] rounded-[20px] aegis-tab9-glass px-3.5 sm:px-5 pt-2.5 pb-3">
            <div className="flex items-center justify-between mb-1 px-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleSelectSector('ALL')}
                  className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${
                    activeSector === 'ALL'
                      ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                      : 'bg-[#081426]/65 text-white border-[#D4AF37]/35 hover:border-[#D4AF37]'
                  }`}
                >
                  {isAr ? 'الكل' : 'All'} ({publicCatalog.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSector('AQUA')}
                  className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${
                    activeSector === 'AQUA'
                      ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                      : 'bg-[#081426]/65 text-white border-[#D4AF37]/35 hover:border-[#D4AF37]'
                  }`}
                >
                  {isAr ? 'الأسماك والأحياء المائية' : 'Aquaculture'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSector('RAW')}
                  className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${
                    activeSector === 'RAW'
                      ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                      : 'bg-[#081426]/65 text-white border-[#D4AF37]/35 hover:border-[#D4AF37]'
                  }`}
                >
                  {isAr ? 'الحبوب والأملاح والمواد الخام' : 'Grains & Salt'}
                </button>
              </div>
              <h2 className="aegis-3d-heading text-xs sm:text-[15px] tracking-tight">
                {isAr ? 'قطاعات الثروة الحيوانية' : 'Livestock Sectors'}
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5 items-stretch">
              {EXACT_4_SECTOR_CARDS.map((card) => {
                const isSelected = activeSector === card.key;
                return (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => handleSelectSector(card.key)}
                    className={`group relative w-full rounded-2xl overflow-hidden border transition-all duration-300 cursor-pointer focus:outline-none ${
                      isSelected
                        ? 'border-[#D4AF37] ring-2 ring-[#D4AF37] scale-[1.03] shadow-[0_8px_20px_rgba(212,175,55,0.55)]'
                        : 'border-white/30 hover:border-[#D4AF37]/80 hover:scale-[1.01] shadow-md'
                    }`}
                  >
                    <div className="relative w-full h-32 sm:h-40 bg-slate-900/40 overflow-hidden">
                      <img
                        src={card.imageUrl}
                        alt={isAr ? card.labelAr : card.labelEn}
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105 pointer-events-none select-none"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2.5 py-2 text-center">
                        <span className="block text-xs sm:text-sm font-black text-white drop-shadow">
                          {isAr ? card.labelAr : card.labelEn}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================================================================
         * 3. 3D LUXURY CRYSTAL GLASS PRODUCTS SECTION — حلول الأعلاف الرائدة
         *    + 8-Category Filter Bar with Smooth Crossfade Animated Backgrounds
         *    + Complete 9-Manufacturer Filter Bar
         *    + Single-Product 3D Rotator
         *    + Responsive 4-Column 3D Luxury Glass Product Cards with Hover Tilt
         * ================================================================== */}
        <section id="compact-products-section" className="flex justify-center">
          <div
            className="relative w-full max-w-[1080px] rounded-[24px] overflow-hidden border border-[#D4AF37]/45 shadow-2xl px-3.5 sm:px-5 pt-4 pb-5 space-y-4"
            style={
              {
                '--aegis-card-glass-opacity': (glassAndBgSettings.glassOpacityPct / 100).toFixed(2),
                '--aegis-card-glass-blur': `${glassAndBgSettings.glassBlurPx}px`,
              } as React.CSSProperties
            }
          >
            {/* INTERACTIVE ANIMATED CATEGORY BACKGROUND LAYER BEHIND THE PRODUCT GRID */}
            <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
              {CATEGORY_8_FILTER_PILLS.map((cat) => {
                const bgUrl = categoryBgs[cat.key] || categoryBgs.ALL;
                const isCatActive = activeCategory8 === cat.key;
                return (
                  <img
                    key={`cat-bg-${cat.key}`}
                    src={bgUrl}
                    alt={cat.labelAr}
                    className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
                      isCatActive ? 'opacity-100' : 'opacity-0'
                    } ${glassAndBgSettings.kenBurnsEnabled ? 'aegis-ken-burns-bg' : ''}`}
                    style={{
                      transform: `translate3d(${parallaxOffset.x * 0.6}px, ${parallaxOffset.y * 0.6}px, 0) scale(1.04)`,
                    }}
                    referrerPolicy="no-referrer"
                  />
                );
              })}

              {/* Light Overlay Dimming (15%–20% default so the background stays crystal clear) */}
              <div
                className="absolute inset-0 transition-opacity duration-500"
                style={{
                  background: `linear-gradient(180deg, rgba(8, 20, 38, ${
                    (glassAndBgSettings.bgDimOpacityPct / 100) * 1.1
                  }) 0%, rgba(16, 36, 66, ${
                    (glassAndBgSettings.bgDimOpacityPct / 100) * 0.85
                  }) 50%, rgba(8, 20, 38, ${
                    (glassAndBgSettings.bgDimOpacityPct / 100) * 1.25
                  }) 100%)`,
                }}
              />

              {/* Subtle Golden Light Particles inside the Products Showcase */}
              {glassAndBgSettings.particlesEnabled && (
                <div className="absolute inset-0 overflow-hidden">
                  {GOLDEN_PARTICLE_SEEDS.map((pt, i) => (
                    <span
                      key={`sec-gold-pt-${i}`}
                      className="aegis-golden-particle absolute rounded-full"
                      style={{
                        left: pt.left,
                        top: pt.top,
                        width: `${pt.size}px`,
                        height: `${pt.size}px`,
                        animationDelay: pt.delay,
                        animationDuration: pt.duration,
                        background:
                          'radial-gradient(circle, #F5D061 0%, rgba(212,175,55,0.45) 60%, transparent 100%)',
                        boxShadow: '0 0 10px rgba(245, 208, 97, 0.75)',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* FOREGROUND CONTENT INSIDE PRODUCTS SECTION */}
            <div className="relative z-10 space-y-4">
              {/* Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => openRfqForProduct(currentSingleProduct)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#F5D061] text-[#081426] border border-[#F5D061] text-xs font-extrabold cursor-pointer transition-all flex items-center gap-1.5 shadow"
                  >
                    <Truck className="w-3.5 h-3.5 text-[#081426]" />
                    <span>{isAr ? 'طلب توريد Supply Inquiry' : 'Supply Inquiry'}</span>
                  </button>

                  {/* Compact Search Input */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#D4AF37] absolute top-1/2 -translate-y-1/2 end-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={isAr ? 'بحث سريع...' : 'Quick search...'}
                      className="pe-8 ps-3 py-1.5 w-40 sm:w-52 rounded-lg bg-[#081426]/80 border border-[#D4AF37]/45 text-xs font-semibold text-[#F8FAFC] placeholder:text-slate-300/60 focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <h2 className="aegis-3d-heading text-base sm:text-lg tracking-tight">
                  {isAr ? 'حلول الأعلاف الرائدة والوكالات المعتمدة' : 'Leading Feed Solutions & Authorized Brands'}
                </h2>
              </div>

              {/* DYNAMIC CATEGORY INTERACTIVE FILTER BAR ([الكل | الأبقار | الإبل | الأغنام والماعز | الدواجن | الطيور | الأسماك والروبيان | الحبوب والأعلاف العامة + أقسام مخصصة]) */}
              <div
                className="flex flex-wrap items-center justify-center gap-1.5 pt-1 pb-2 border-b border-[#D4AF37]/30"
                dir={isAr ? 'rtl' : 'ltr'}
              >
                {effectiveCategoryPills.map((cat) => {
                  const isSelected = activeCategory8 === cat.key;
                  const count =
                    cat.key === 'ALL'
                      ? publicCatalog.length
                      : publicCatalog.filter((p) =>
                          matchProductTo8Category(p, cat.key, cat.labelAr, cat.labelEn)
                        ).length;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => handleSelectCategory8(cat.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-[#081426] border-[#F5D061] shadow-[0_4px_14px_rgba(212,175,55,0.45)] scale-[1.03]'
                          : 'bg-[#081426]/65 text-white/95 border-[#D4AF37]/40 hover:bg-[#102442]/80 hover:border-[#D4AF37]'
                      }`}
                    >
                      <span>{isAr ? cat.labelAr : cat.labelEn}</span>
                      <span
                        className={`ms-1.5 px-1.5 py-0.5 rounded-md text-[10px] aegis-tabular ${
                          isSelected ? 'bg-[#081426]/20 text-[#081426]' : 'bg-white/10 text-[#F5D061]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* COMPLETE 9-MANUFACTURER FILTER BAR (شريط الفلترة المتكامل للمصانع والشركات) */}
              <div
                className="flex flex-wrap items-center justify-center gap-1.5 pb-2 border-b border-[#D4AF37]/25"
                dir={isAr ? 'rtl' : 'ltr'}
              >
                {MANUFACTURER_FILTER_PILLS.map((pill) => {
                  const isSelected = selectedFactoryFilter === pill.id;
                  const count =
                    pill.id === 'ALL'
                      ? publicCatalog.length
                      : publicCatalog.filter((p) => p.sourceGroupId === pill.id).length;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => {
                        playSoftMovementSound(soundEnabled, 'sector');
                        setSelectedFactoryFilter(pill.id);
                        setActiveProductIndex(0);
                      }}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061] shadow-[0_4px_14px_rgba(212,175,55,0.4)] scale-[1.02]'
                          : 'bg-[#081426]/55 text-white/90 border-[#D4AF37]/30 hover:bg-[#102442]/80 hover:border-[#D4AF37]'
                      }`}
                    >
                      <span>{isAr ? pill.labelAr : pill.labelEn}</span>
                      <span
                        className={`ms-1.5 px-1.5 py-0.5 rounded-md text-[10px] aegis-tabular ${
                          isSelected ? 'bg-[#081426]/20 text-[#081426]' : 'bg-white/10 text-[#F5D061]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* A. Manual Single-Product 3D Rotator */}
              {renderSingleProduct3DRotator()}

              {/* B. 3D Luxury Crystal-Glass Product Cards Grid with 3D Hover Tilt & Locked Dimensions */}
              <div
                className="bka-dimension-locked-grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pt-1"
                dir={isAr ? 'rtl' : 'ltr'}
              >
                {sectorFilteredProducts
                  .filter((item) => {
                    if (!searchQuery.trim()) return true;
                    const q = searchQuery.toLowerCase();
                    return (
                      item.productNameAr.toLowerCase().includes(q) ||
                      item.productNameEn.toLowerCase().includes(q) ||
                      item.companyAr.toLowerCase().includes(q) ||
                      item.sku.toLowerCase().includes(q)
                    );
                  })
                  .map((item, idx) => {
                    const isDataOpen = expandedGridSku === item.sku;
                    const cleanArTitle = cleanProductTitle(item.productNameAr);
                    const cleanEnTitle = cleanProductTitle(item.productNameEn);
                    const weightBadges = extractWeightBadgesList(item.weightSize);
                    const isTilted = hoveredCardTilt?.sku === item.sku;

                    return (
                      <div
                        key={item.productVariantId}
                        onPointerMove={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const nx = (e.clientX - rect.left) / rect.width - 0.5;
                          const ny = (e.clientY - rect.top) / rect.height - 0.5;
                          setHoveredCardTilt({
                            sku: item.sku,
                            rx: Math.max(-7, Math.min(7, -ny * 12)),
                            ry: Math.max(-7, Math.min(7, nx * 12)),
                          });
                        }}
                        onPointerLeave={() => {
                          if (hoveredCardTilt?.sku === item.sku) {
                            setHoveredCardTilt(null);
                          }
                        }}
                        onClick={() => {
                          playSoftMovementSound(soundEnabled, 'rotate');
                          setExpandedGridSku((prev) => (prev === item.sku ? null : item.sku));
                          setActiveProductIndex(idx);
                        }}
                        style={{
                          transform: isTilted
                            ? `perspective(1000px) rotateX(${hoveredCardTilt.rx}deg) rotateY(${hoveredCardTilt.ry}deg) translateY(-4px)`
                            : 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)',
                        }}
                        className="bka-dimension-locked-card group relative min-h-[355px] rounded-[20px] p-3.5 aegis-3d-luxury-glass-card cursor-pointer overflow-hidden"
                      >
                        {/* UNIFIED TOP-RIGHT PINNED SKU BADGE */}
                        <UniformCardTopLogoBadge label={item.sku} />

                        {!isDataOpen ? (
                          <>
                            {/* VERTICAL 3D TRANSPARENT BAG CUTOUT WITH LOCKED DIMENSIONS */}
                            <TransparentBagCutout
                              src={item.imgUrl}
                              alt={isAr ? cleanArTitle : cleanEnTitle}
                              sku={item.sku}
                              manufacturer={item.companyAr}
                              className="h-44 sm:h-48 w-full object-contain transition-transform duration-300 group-hover:scale-105"
                              containerClassName="bka-dimension-locked-image-stage my-auto py-1 z-10"
                            />

                            {/* STRUCTURED 3-PART HIGH-CONTRAST DATA PANEL BELOW BAG:
                                1. Product Name (Arabic + English subtitle)
                                2. Manufacturer Name
                                3. Prominent Golden Weight Badge(s) */}
                            <div className="relative z-10 text-center pt-2.5 border-t border-[#D4AF37]/30 space-y-1.5 shrink-0">
                              {/* 1. Product Name (Arabic + English subtitle) */}
                              <h3 className="aegis-3d-card-title text-xs sm:text-[13.5px] line-clamp-2 min-h-[2.25rem]">
                                {isAr ? cleanArTitle : cleanEnTitle}
                              </h3>
                              <p
                                className="text-[10.5px] font-semibold text-slate-200/85 line-clamp-1"
                                dir={isAr ? 'ltr' : 'rtl'}
                              >
                                {isAr ? cleanEnTitle : cleanArTitle}
                              </p>

                              {/* 2. Manufacturer Name */}
                              <div className="text-[11px] aegis-gold-kicker line-clamp-1 px-1">
                                {isAr ? item.companyAr : item.companyEn}
                              </div>

                              {/* 3. Prominent Golden Weight Badges (e.g. 50 كجم / 40 كجم / 25 كجم) */}
                              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                                {weightBadges.map((wBadge, wIdx) => (
                                  <span
                                    key={`${item.sku}-w-${wIdx}`}
                                    dir="rtl"
                                    className="px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-[#081426] border border-[#F5D061] aegis-tabular text-[11px] font-black shadow-sm"
                                  >
                                    {wBadge}
                                  </span>
                                ))}
                              </div>

                              {/* Direct Export / Wholesale Quote Button */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openRfqForProduct(item);
                                }}
                                className="w-full mt-1 py-1.5 px-2.5 rounded-lg bg-[#081426]/80 hover:bg-[#D4AF37] text-[#F5D061] hover:text-[#081426] font-extrabold text-[11px] border border-[#D4AF37]/60 flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm"
                              >
                                <Truck className="w-3.5 h-3.5 shrink-0" />
                                <span>{isAr ? 'اطلب عرض سعر للتصدير / الجملة' : 'Request Export / Wholesale Quote'}</span>
                              </button>
                            </div>
                          </>
                        ) : (
                          /* Internal Technical Specs View (Toggles cleanly inside the card on click) */
                          <div className="relative z-10 flex flex-col justify-between flex-1 text-start text-xs aegis-3d-body pt-2">
                            <div className="space-y-1.5">
                              <div className="aegis-3d-card-title text-xs text-[#D4AF37] line-clamp-2">
                                {isAr ? cleanArTitle : cleanEnTitle}
                              </div>
                              <div className="bg-[#081426]/85 rounded-xl p-2.5 border border-[#D4AF37]/45 space-y-1 text-[11px]">
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-300">{isAr ? 'الرمز:' : 'SKU:'}</span>
                                  <span className="aegis-tabular font-bold text-[#D4AF37]">{item.sku}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-300">{isAr ? 'البروتين:' : 'Protein:'}</span>
                                  <span className="aegis-tabular font-bold text-white">{item.crudeProtein}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-300">{isAr ? 'الأوزان:' : 'Weights:'}</span>
                                  <span className="aegis-tabular font-bold text-[#F5D061]">{weightBadges.join(' / ')}</span>
                                </div>
                                <div className="truncate">
                                  <span className="text-slate-300">{isAr ? 'الشكل:' : 'Form:'} </span>
                                  <span className="font-semibold text-white">{item.form}</span>
                                </div>
                              </div>
                              <p className="text-[11px] aegis-3d-body line-clamp-2">
                                {isAr ? item.marketingDescriptionAr : item.marketingDescriptionEn}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openRfqForProduct(item);
                              }}
                              className="w-full mt-2 py-1.5 px-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#F5D061] text-[#081426] font-extrabold text-[11px] border border-[#F5D061] flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Truck className="w-3.5 h-3.5 text-[#081426] shrink-0" />
                              <span>{isAr ? 'اطلب عرض سعر للتصدير / الجملة' : 'Request Export / Wholesale Quote'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              {/* Bottom Action Bar */}
              <div className="pt-1 flex items-center justify-between flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openRfqForProduct(currentSingleProduct)}
                  className="px-4 py-1.5 rounded-lg bg-[#081426]/80 hover:bg-[#102442] text-white border border-[#D4AF37]/60 text-xs font-extrabold cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <Truck className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{isAr ? 'طلب استفسار وتوريد' : 'Request Supply Inquiry'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveOverlayModal('CATALOG')}
                  className="px-4 py-1.5 rounded-lg bg-[#D4AF37]/20 hover:bg-[#D4AF37]/35 text-[#F5D061] border border-[#D4AF37]/55 text-xs font-extrabold cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>{isAr ? 'عرض الكتالوج الكامل' : 'View Full Catalog'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==================================================================
         * 4. FOOTER & LOGISTICS BAR WITH HIGH-CONTRAST WHITE-FRAMED LOGO
         * ================================================================== */}
        <footer
          id="contact-section"
          className="w-full max-w-[1080px] mx-auto rounded-[20px] aegis-tab9-glass px-4 py-3.5 text-white"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Official Logo inside Bright Contrasting Frame in Footer */}
            <div className="flex items-center gap-3">
              <div className="bka-footer-logo-frame flex items-center gap-2.5 shrink-0">
                <img
                  src={activeBrandLogoUrl}
                  alt="شعار شركة بن كليلة العامري للتجارة والاستثمار"
                  className="w-12 h-12 rounded-full object-contain"
                  referrerPolicy="no-referrer"
                />
                <div className="text-[#081426] text-start">
                  <div className="text-xs font-black leading-tight">
                    شركة بن كليلة العامري للتجارة والاستثمار
                  </div>
                  <div className="text-[10px] font-extrabold text-[#102442]">
                    BIN KALILAH AL-AMRI TRADING &amp; INVESTMENT
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-1.5 text-[11px]">
              <div className="flex items-center gap-1.5 font-black text-[#F5D061]">
                <Truck className="w-4 h-4 text-[#D4AF37]" />
                <span>
                  {isAr
                    ? 'شحن بري مباشر: مسقط • صلالة • السويق • ثمريت ➔ دولة الإمارات العربية المتحدة'
                    : 'Direct Overland: Oman ➔ UAE'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 font-bold text-white/95">
                <span className="inline-flex items-center gap-1" dir="ltr">
                  <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
                  {AEGIS_CORPORATE_IDENTITY.phones[0]?.display || '+968 9908 8000'}
                </span>
                <span className="inline-flex items-center gap-1" dir="ltr">
                  <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
                  {AEGIS_CORPORATE_IDENTITY.phones[2]?.display || '+971 50 566 0033'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
                  {AEGIS_CORPORATE_IDENTITY.emails[0]?.address || 'barikalaamri80@gmail.com'}
                </span>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* ====================================================================
       * 3. ON-DEMAND GLASS MODALS (Full Catalog, Logistics, About, Contact)
       * ==================================================================== */}
      {activeOverlayModal !== 'NONE' && (
        <div
          className="fixed inset-0 z-[150] bg-black/65 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto no-print"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <div className="w-full max-w-5xl rounded-3xl bg-[#081426]/95 border-2 border-[#D4AF37] text-white shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
            <div className="p-4 sm:p-5 bg-[#102442] border-b border-[#D4AF37]/40 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bka-logo-circle-frame shrink-0">
                  <img
                    src={activeBrandLogoUrl}
                    alt="Bin Kalilah Al-Amri Corporate Seal"
                    className="w-full h-full rounded-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-white">
                    {activeOverlayModal === 'CATALOG' &&
                      (isAr
                        ? 'الكتالوج الكامل وصور المجموعات المستخرجة (صفر أسعار عامة)'
                        : 'Full Product Catalog & Extracted Group Items (Zero Public Prices)')}
                    {activeOverlayModal === 'LOGISTICS' &&
                      (isAr
                        ? 'مسار التوريد البري المباشر (سلطنة عُمان ➔ الإمارات العربية المتحدة)'
                        : 'Direct Overland Truck Corridor (Oman Origin Factory ➔ UAE Address)')}
                    {activeOverlayModal === 'ABOUT' &&
                      (isAr
                        ? 'من نحن — شركة بن كليلة العامري للتجارة والاستثمار ش.م.م (CR: 1349820)'
                        : 'About Us — Bin Kalilah Al-Amri Trading and Investment LLC (CR: 1349820)')}
                    {activeOverlayModal === 'CONTACT' &&
                      (isAr
                        ? 'قنوات الاتصال المعتمدة والمواقع المرجعية'
                        : 'Verified Contact Channels & Reference Locations')}
                  </h3>
                  <p className="text-xs text-[#F5D061] font-semibold">
                    {AEGIS_CORPORATE_IDENTITY.sloganAr} — {AEGIS_CORPORATE_IDENTITY.sloganEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#F5D061]" />
                  <span>{isAr ? 'طباعة PDF' : 'Print PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOverlayModal('NONE')}
                  className="p-2 rounded-xl bg-black/30 hover:bg-black/50 text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {activeOverlayModal === 'CATALOG' && (
                <>
                  <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                    <div className="relative w-full sm:max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 right-3.5" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={
                          isAr
                            ? 'ابحث باسم العلف، المصنع، أو الرمز (SKU)...'
                            : 'Search feed name, manufacturer, or SKU...'
                        }
                        className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[#081426] border border-[#D4AF37]/40 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <div className="text-xs font-bold text-[#F5D061]">
                      {isAr
                        ? `إجمالي المنتجات المعتمدة: ${modalFilteredCatalog.length} منتج (اضغط لاختياره في المنصة الدوارة أو طلب عرض سعر)`
                        : `Approved Products: ${modalFilteredCatalog.length} items`}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-fr">
                    {modalFilteredCatalog.map((item) => {
                      const cleanTitle = cleanProductTitle(
                        isAr ? item.productNameAr : item.productNameEn
                      );
                      const weightBadges = extractWeightBadgesList(item.weightSize);
                      return (
                        <div
                          key={item.productVariantId}
                          className="rounded-2xl aegis-tab9-card p-4 flex flex-col justify-between transition-all group"
                        >
                          <div>
                            <UniformCardTopLogoBadge
                              label={isAr ? item.companyAr : item.companyEn}
                            />
                            <TransparentBagCutout
                              src={item.imgUrl}
                              alt={cleanTitle}
                              sku={item.sku}
                              manufacturer={item.companyAr}
                              className="h-44 w-full object-contain scale-105 transition-transform duration-300 group-hover:scale-110"
                              containerClassName="relative flex items-center justify-center w-full min-h-[184px] my-1"
                            />
                            <h4 className="aegis-3d-card-title text-sm text-center mb-1">
                              {cleanTitle}
                            </h4>
                            <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2">
                              {weightBadges.map((wBadge, wIdx) => (
                                <span
                                  key={`${item.sku}-mod-w-${wIdx}`}
                                  dir="rtl"
                                  className="px-2.5 py-0.5 rounded-md bg-[#081426]/85 border border-[#D4AF37]/50 text-[#F5D061] aegis-tabular text-xs font-extrabold"
                                >
                                  {wBadge}
                                </span>
                              ))}
                            </div>
                            <p className="text-xs aegis-3d-body line-clamp-2 mb-3">
                              {isAr ? item.marketingDescriptionAr : item.marketingDescriptionEn}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-[#D4AF37]/25 space-y-2">
                            <div className="flex items-center justify-between text-[11px] aegis-3d-body">
                              <span>
                                {isAr ? 'البروتين:' : 'Protein:'}{' '}
                                <strong className="text-white aegis-tabular">{item.crudeProtein}</strong>
                              </span>
                              <span className="aegis-tabular font-bold text-[#D4AF37]">{item.sku}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveOverlayModal('NONE');
                                  selectProductBySku(item.sku);
                                }}
                                className="flex-1 py-2 rounded-xl bg-[#081426]/85 hover:bg-[#102442] text-[#F5D061] border border-[#D4AF37]/40 font-bold text-xs cursor-pointer transition-colors flex items-center justify-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{isAr ? 'عرض منفرد' : 'View Single'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveOverlayModal('NONE');
                                  openRfqForProduct(item);
                                }}
                                className="flex-1 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#081426] font-extrabold text-xs border border-[#F5D061] cursor-pointer transition-colors"
                              >
                                {isAr ? 'اطلب تسعيرة' : 'Get Quote'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {activeOverlayModal === 'LOGISTICS' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#102442]/80 border border-[#D4AF37]/60">
                    <h4 className="text-sm sm:text-base font-black text-[#F5D061] mb-2">
                      {isAr
                        ? 'سياسة مسار التوريد البري المباشر (سلطنة عُمان ➔ الإمارات العربية المتحدة)'
                        : 'Direct Overland Supply Corridor Policy (Oman ➔ UAE)'}
                    </h4>
                    <p className="text-xs sm:text-sm text-white/95 leading-relaxed">
                      {isAr
                        ? AEGIS_CORPORATE_IDENTITY.overlandCorridorPolicy.ruleAr
                        : AEGIS_CORPORATE_IDENTITY.overlandCorridorPolicy.ruleEn}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {suppliers.map((sup) => (
                      <div
                        key={sup.id}
                        className="p-4 rounded-2xl bg-[#102442]/60 border border-[#D4AF37]/30 flex flex-col justify-between"
                      >
                        <div>
                          <span className="text-[11px] font-mono text-[#F5D061]">
                            {sup.sourceGroupId}
                          </span>
                          <h5 className="text-sm font-black text-white mt-0.5">
                            {isAr ? sup.nameAr : sup.nameEn}
                          </h5>
                          <p className="text-xs text-slate-300 mt-1">
                            {isAr ? sup.brandNameAr : sup.brandNameEn} —{' '}
                            {isAr ? sup.locationAr : sup.locationEn}
                          </p>
                        </div>
                        <div className="mt-3 pt-2 border-t border-white/10 text-[11px] text-[#D4AF37] font-bold">
                          {sup.purchaseChannelAr}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeOverlayModal === 'ABOUT' && (
                <div className="space-y-4">
                  <div className="p-5 rounded-2xl bg-[#102442]/75 border border-[#D4AF37]/50 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 bka-logo-circle-frame shrink-0">
                        <img
                          src={activeBrandLogoUrl}
                          alt="Corporate Seal"
                          className="w-full h-full rounded-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div>
                        <div className="text-xs font-black text-[#F5D061]">
                          CR: {AEGIS_CORPORATE_IDENTITY.commercialRegistrationNo}
                        </div>
                        <h4 className="text-lg font-black text-white">
                          {appState.companyNameAr || AEGIS_CORPORATE_IDENTITY.legalNameAr}
                        </h4>
                        <p className="text-sm font-bold text-slate-300">
                          {appState.companyName || AEGIS_CORPORATE_IDENTITY.legalNameEn}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                      {isAr
                        ? appState.aboutAr || AEGIS_CORPORATE_IDENTITY.commercialRoleAr
                        : appState.aboutEn || AEGIS_CORPORATE_IDENTITY.commercialRoleEn}
                    </p>
                  </div>
                </div>
              )}

              {activeOverlayModal === 'CONTACT' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-[#102442]/70 border border-[#D4AF37]/30 space-y-3">
                    <h4 className="text-sm font-black text-[#F5D061]">
                      {isAr ? 'أرقام التواصل المباشر والواتساب' : 'Direct Phone & WhatsApp Channels'}
                    </h4>
                    {AEGIS_CORPORATE_IDENTITY.phones.map((ph) => (
                      <div
                        key={ph.e164}
                        className="p-3 rounded-xl bg-[#081426] border border-[#D4AF37]/25 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">
                            {isAr ? ph.labelAr : ph.labelEn}
                          </div>
                          <div className="text-sm font-black text-[#F5D061] mt-0.5" dir="ltr">
                            {ph.display}
                          </div>
                        </div>
                        <Phone className="w-4 h-4 text-[#D4AF37]" />
                      </div>
                    ))}

                    <h4 className="text-sm font-black text-[#F5D061] pt-2">
                      {isAr ? 'البريد الإلكتروني الرسمي' : 'Official Email'}
                    </h4>
                    {AEGIS_CORPORATE_IDENTITY.emails
                      .filter((em) => em.status === 'VERIFIED_ACTIVE')
                      .map((em) => (
                        <div
                          key={em.address}
                          className="p-2.5 rounded-xl bg-[#081426] border border-[#D4AF37]/25 flex items-center justify-between text-xs font-mono text-white"
                        >
                          <span>{em.address}</span>
                          <Mail className="w-4 h-4 text-[#F5D061]" />
                        </div>
                      ))}
                  </div>

                  <div className="p-4 rounded-2xl bg-[#102442]/70 border border-[#D4AF37]/30 space-y-3">
                    <h4 className="text-sm font-black text-[#F5D061]">
                      {isAr
                        ? 'مواقع الخريطة المرجعية (Plus Codes)'
                        : 'Reference Map Locations (Plus Codes)'}
                    </h4>
                    {AEGIS_CORPORATE_IDENTITY.footerMapLocations.map((loc) => (
                      <div
                        key={loc.id}
                        className="p-3 rounded-xl bg-[#081426] border border-[#D4AF37]/25 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-white">
                            {isAr ? loc.titleAr : loc.titleEn}
                          </span>
                          <MapPin className="w-4 h-4 text-[#F5D061]" />
                        </div>
                        <div className="text-xs font-mono text-[#D4AF37]">
                          {loc.plusCodeShort} ({loc.plusCodeFull})
                        </div>
                        <p className="text-[11px] text-amber-300/90">{loc.disclaimerAr}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
       * 4. DIRECT OVERLAND SUPPLY QUOTE DRAWER (POST /api/aegis/rfq)
       * ==================================================================== */}
      {isRfqDrawerOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto no-print"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <div className="w-full max-w-2xl rounded-3xl bg-[#081426] border-2 border-[#D4AF37] text-white shadow-2xl overflow-hidden my-auto">
            <div className="p-5 bg-[#102442] border-b border-[#D4AF37]/40 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bka-logo-circle-frame shrink-0">
                  <img
                    src={activeBrandLogoUrl}
                    alt="Official Corporate Seal"
                    className="w-full h-full rounded-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-white">
                    {isAr
                      ? 'طلب عرض سعر وتوريد بري مباشر (عُمان ➔ الإمارات)'
                      : 'Direct Overland Supply Quotation Request (Oman ➔ UAE)'}
                  </h3>
                  <p className="text-xs text-[#F5D061] font-semibold">
                    {isAr
                      ? 'شحن بري بالشاحنات فقط من المصنع العُماني المعتمد إلى عنوان التسليم في الإمارات'
                      : 'Direct overland truck freight from the fulfilling Omani factory to your UAE address'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRfqDrawerOpen(false)}
                className="p-2 rounded-xl bg-black/30 hover:bg-black/50 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {savedRfqResult ? (
              <div className="p-6 space-y-5">
                <div className="p-5 rounded-2xl bg-emerald-950/60 border-2 border-emerald-500/60 text-center space-y-2">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                  <h4 className="text-lg font-black text-white">
                    {isAr
                      ? 'تم حفظ طلب عرض السعر في قاعدة البيانات بنجاح'
                      : 'Quotation Request Persisted in Server Database'}
                  </h4>
                  <div className="inline-block px-4 py-2 rounded-xl bg-black/50 border border-[#D4AF37] font-mono text-base font-black text-[#F3E1A0]">
                    {savedRfqResult.referenceNumber}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <a
                    href={`https://wa.me/96899088000?text=${encodeURIComponent(
                      `السلام عليكم شركة بن كليلة العامري للتجارة والاستثمار، تم تسجيل طلب عرض سعر رقم: ${savedRfqResult.referenceNumber} — المنتج: ${
                        rfqProduct?.productNameAr || ''
                      } — الكمية: ${requestedQuantity} ${requestedUnit} — التسليم البري: ${selectedUaeEmirate}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm text-center flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>
                      {isAr
                        ? 'إرسال إشعار واتساب اختياري بالرقم المرجعي'
                        : 'Optional WhatsApp Follow-Up with Reference ID'}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setIsRfqDrawerOpen(false)}
                    className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitOverlandRfq} className="p-5 sm:p-6 space-y-4">
                {rfqErrorMsg && (
                  <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-200 text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{rfqErrorMsg}</span>
                  </div>
                )}

                <div className="p-3.5 rounded-2xl aegis-tab9-card flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {rfqProduct && (
                      <div className="w-14 h-16 shrink-0">
                        <TransparentBagCutout
                          src={rfqProduct.imgUrl}
                          alt={rfqProduct.productNameAr}
                          className="h-14 w-14 object-contain"
                          containerClassName="relative flex items-center justify-center w-14 h-16"
                        />
                      </div>
                    )}
                    <div>
                      <div className="text-[11px] font-bold text-[#F3E1A0]">
                        {isAr ? 'المنتج المطلوب تسعيره' : 'Selected Feed Product'}
                      </div>
                      <div className="text-sm font-black text-white">
                        {rfqProduct
                          ? isAr
                            ? rfqProduct.productNameAr
                            : rfqProduct.productNameEn
                          : isAr
                          ? 'توريد أعلاف بالجملة'
                          : 'Bulk Feed Supply'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                    {(['OMR', 'AED'] as AegisCurrencyCode[]).map((curr) => (
                      <button
                        key={curr}
                        type="button"
                        onClick={() => setQuoteCurrency(curr)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer ${
                          quoteCurrency === curr
                            ? 'bg-[#D4AF37] text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {curr}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      {isAr ? 'اسم العميل / المسؤول *' : 'Customer / Contact Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      {isAr ? 'رقم الهاتف / واتساب *' : 'Phone / WhatsApp *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={phoneWhatsapp}
                      onChange={(e) => setPhoneWhatsapp(e.target.value)}
                      placeholder="+971 / +968"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#F3E1A0] mb-1">
                      {isAr ? 'مصنع الانطلاق الفعلي (سلطنة عُمان) *' : 'Actual Origin Factory (Oman) *'}
                    </label>
                    <select
                      value={selectedOriginFactoryId}
                      onChange={(e) => setSelectedOriginFactoryId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                    >
                      {suppliers.map((sup) => (
                        <option key={sup.sourceGroupId} value={sup.sourceGroupId}>
                          {isAr
                            ? `${sup.nameAr} (${sup.locationAr})`
                            : `${sup.nameEn} (${sup.locationEn})`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-emerald-300 mb-1">
                      {isAr ? 'الإمارة (الإمارات العربية المتحدة فقط) *' : 'UAE Emirate (Overland Only) *'}
                    </label>
                    <select
                      value={selectedUaeEmirate}
                      onChange={(e) => setSelectedUaeEmirate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                    >
                      {UAE_EMIRATES.map((em) => (
                        <option key={em} value={em}>
                          {em}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-emerald-300 mb-1">
                      {isAr
                        ? 'عنوان التسليم التفصيلي داخل الإمارات *'
                        : 'Detailed Delivery Address inside UAE *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={uaeDeliveryAddress}
                      onChange={(e) => setUaeDeliveryAddress(e.target.value)}
                      placeholder={
                        isAr
                          ? 'مثال: العين - منطقة سويحان - مزرعة رقم ...'
                          : 'e.g., Al Ain - Sweihan - Farm location...'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      {isAr ? 'الكمية والوحدة *' : 'Quantity & Unit *'}
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={1}
                        required
                        value={requestedQuantity}
                        onChange={(e) => setRequestedQuantity(Number(e.target.value))}
                        className="w-20 px-2.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-black text-white"
                      />
                      <select
                        value={requestedUnit}
                        onChange={(e) => setRequestedUnit(e.target.value as 'BAGS' | 'TONS' | 'BALES')}
                        className="flex-1 px-2 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                      >
                        <option value="TONS">{isAr ? 'طن' : 'Tons'}</option>
                        <option value="BAGS">{isAr ? 'كيس' : 'Bags'}</option>
                        <option value="BALES">{isAr ? 'بالة' : 'Bales'}</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsRfqDrawerOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingRfq}
                    className="px-6 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#c99b2e] text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {isSubmittingRfq
                        ? isAr
                          ? 'جاري الحفظ...'
                          : 'Saving...'
                        : isAr
                        ? 'حفظ الطلب وإصدار رقم مرجعي'
                        : 'Save Inquiry & Issue Reference ID'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
       * 5. INTERACTIVE TRAILER LOAD CALCULATOR MODAL (حاسبة القواطر والشحن البري)
       * ==================================================================== */}
      {isTrailerCalcModalOpen && (
        <div
          className="fixed inset-0 z-[170] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 no-print"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <div className="w-full max-w-lg rounded-3xl bg-[#081426] border-2 border-[#D4AF37] text-white shadow-2xl overflow-hidden">
            <div className="p-4 sm:p-5 bg-[#102442] border-b border-[#D4AF37]/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center text-[#F5D061]">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white">
                    {isAr
                      ? 'حاسبة القواطر والحمولة البرية (عُمان ➔ الإمارات)'
                      : 'Overland Trailer Load Calculator (Oman ➔ UAE)'}
                  </h3>
                  <p className="text-[11px] text-[#F5D061] font-bold">
                    {isAr
                      ? 'احسب عدد الأكياس والأطنان الصافية وعدد القواطر (سعة 25 طن) والتوصيل خلال 48 ساعة'
                      : 'Calculate bags, net metric tons, and 25-ton trailers (48-hour delivery)'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTrailerCalcModalOpen(false)}
                className="p-1.5 rounded-xl bg-black/35 hover:bg-black/55 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-300 mb-1.5">
                    {isAr ? 'عدد الأكياس المطلوبة' : 'Number of Bags'}
                  </label>
                  <input
                    type="number"
                    min={10}
                    step={10}
                    value={trailerBagsCount}
                    onChange={(e) => setTrailerBagsCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#102442] border border-[#D4AF37]/50 text-sm font-black text-white aegis-tabular outline-none focus:border-[#F5D061]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-300 mb-1.5">
                    {isAr ? 'وزن الكيس الواحد (كجم)' : 'Single Bag Weight (KG)'}
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[50, 40, 30, 25].map((wKg) => (
                      <button
                        key={wKg}
                        type="button"
                        onClick={() => setTrailerBagWeightKg(wKg)}
                        className={`py-2 rounded-xl text-xs font-black aegis-tabular cursor-pointer border transition-all ${
                          trailerBagWeightKg === wKg
                            ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                            : 'bg-[#102442] text-white border-[#D4AF37]/35 hover:border-[#D4AF37]'
                        }`}
                      >
                        {wKg} kg
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {(() => {
                const totalKg = trailerBagsCount * trailerBagWeightKg;
                const totalTons = totalKg / 1000;
                const trailers25Ton = Math.max(1, Math.ceil(totalTons / 25));
                const capacityRatioPct = Math.min(
                  100,
                  Math.round((totalTons / (trailers25Ton * 25)) * 100)
                );
                const bagsPer25TonTrailer = Math.floor(25000 / trailerBagWeightKg);
                const currentOrderOption =
                  ORDER_STATUS_OPTIONS.find((o) => o.value === appState.orderStatus) ||
                  ORDER_STATUS_OPTIONS[0];

                return (
                  <>
                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="p-3 rounded-2xl bg-[#102442]/80 border border-[#D4AF37]/40">
                        <span className="text-[11px] font-bold text-slate-300 block">
                          {isAr ? 'الوزن الصافي' : 'Net Tonnage'}
                        </span>
                        <span className="text-lg font-black text-[#F5D061] aegis-tabular">
                          {totalTons.toFixed(2)} {isAr ? 'طن' : 'T'}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-[#102442]/80 border border-[#D4AF37]/40">
                        <span className="text-[11px] font-bold text-slate-300 block">
                          {isAr ? 'عدد القواطر (25 طن)' : '25T Trailers'}
                        </span>
                        <span className="text-lg font-black text-emerald-400 aegis-tabular">
                          {trailers25Ton} {isAr ? 'قاطرة' : 'Trailer(s)'}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-[#102442]/80 border border-[#D4AF37]/40">
                        <span className="text-[11px] font-bold text-slate-300 block">
                          {isAr ? 'سعة القاطرة الواحدة' : 'Full 25T Load'}
                        </span>
                        <span className="text-sm font-black text-white aegis-tabular">
                          {bagsPer25TonTrailer} {isAr ? 'كيس' : 'bags'}
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#102442]/60 border border-[#D4AF37]/30 space-y-2 text-xs">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-slate-300">
                          {isAr ? 'نسبة تعبئة القاطرة:' : 'Trailer Fill Ratio:'}
                        </span>
                        <span className="text-[#F5D061] aegis-tabular font-black">
                          {capacityRatioPct}%
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#081426] overflow-hidden border border-[#D4AF37]/30">
                        <div
                          className="h-full bg-gradient-to-r from-[#D4AF37] to-emerald-400 transition-all duration-300"
                          style={{ width: `${capacityRatioPct}%` }}
                        />
                      </div>
                      <div className="pt-1 flex items-center justify-between text-[11px] text-slate-300">
                        <span>
                          {isAr
                            ? 'حالة التجهيز المرجعية (appState):'
                            : 'Reference Order Stage (appState):'}
                        </span>
                        <span className="font-extrabold text-[#F5D061]">
                          {isAr ? currentOrderOption.ar : currentOrderOption.en} ({appState.orderStatus}/5)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsTrailerCalcModalOpen(false)}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        {isAr ? 'إغلاق' : 'Close'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRequestedQuantity(Number(totalTons.toFixed(2)) || 25);
                          setRequestedUnit('TONS');
                          setCustomerNotes(
                            `حاسبة القواطر: ${trailerBagsCount} كيس × ${trailerBagWeightKg} كجم = ${totalTons.toFixed(
                              2
                            )} طن (${trailers25Ton} قاطرة)`
                          );
                          setIsTrailerCalcModalOpen(false);
                          openRfqForProduct(currentSingleProduct);
                        }}
                        className="px-5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#081426] text-xs font-black cursor-pointer shadow-lg flex items-center gap-1.5"
                      >
                        <Truck className="w-4 h-4" />
                        <span>
                          {isAr
                            ? 'اعتماد الحمولة وطلب عرض السعر الآن'
                            : 'Apply Load & Request Quote'}
                        </span>
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
       * 6. SMART PRODUCT BAG IMAGE PROCESSOR & 8-POINT CROP STUDIO MODAL
       * ==================================================================== */}
      <AegisSmartBagStudioModal
        isOpen={isSmartStudioOpen}
        onClose={() => setIsSmartStudioOpen(false)}
        initialTargetSku={smartStudioTargetSku}
        existingProducts={publicCatalog.map((p) => ({
          sku: p.sku,
          productNameAr: p.productNameAr,
          companyAr: p.companyAr,
          imgUrl: p.imgUrl,
        }))}
      />
    </div>
  );
};
