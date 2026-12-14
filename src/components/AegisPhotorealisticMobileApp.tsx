/// <reference types="google.maps" />
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useMapsLibrary,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  Home,
  Package,
  Handshake,
  Truck,
  MapPin,
  CheckCircle2,
  Send,
  X,
  Sparkles,
  Pause,
  Play,
  Search,
  Phone,
  Mail,
  Info,
  ShieldCheck,
  Award,
  TrendingUp,
} from 'lucide-react';
import {
  AegisStagingProduct,
  AegisSupplierItem,
  AegisRfqSubmissionRecord,
  AegisGlassVisualConfig,
  AegisManufacturerGroupId,
  AEGIS_CORPORATE_IDENTITY,
} from '../data/aegisErpData';
import {
  TransparentBagCutout,
  useOfficialBrandLogoUrl,
  useIndexedDbProductImages,
  useIndexedDbCustomProducts,
  useDynamicCatalogOverrides,
  cleanProductTitle,
} from './TransparentBagCutout';
import heroGrainsCleanBanner from '../assets/images/hero_grains_clean_1796907075787.jpg';

const GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

export type MobileNavTab = 'HOME' | 'ABOUT' | 'PRODUCTS' | 'RELATIONS' | 'SHIPMENTS' | 'CONTACT';
export type ActiveBranchKey = 'SALALAH_OMR' | 'SWEIHAN_AED';
export type AnimalSectorFilterKey =
  | 'ALL'
  | 'SHEEP'
  | 'POULTRY'
  | 'CATTLE'
  | 'CAMEL'
  | 'AQUA'
  | 'RAW_GRAINS';

interface AegisPhotorealisticMobileAppProps {
  approvedProducts: AegisStagingProduct[];
  suppliers: AegisSupplierItem[];
  visualConfig?: AegisGlassVisualConfig;
  onRfqSavedToServer: (record: AegisRfqSubmissionRecord) => void;
  onOpenSmartAssistant?: () => void;
  onSwitchToDesktop3D?: () => void;
  onSwitchToDesktop3DView?: () => void;
}

interface RouteMetrics {
  distanceKm: string;
  durationHours: string;
}

interface CorridorWaypoint {
  id: string;
  titleAr: string;
  subtitleAr: string;
  badgeAr: string;
  position: google.maps.LatLngLiteral;
  kind: 'ORIGIN' | 'BORDER' | 'TRUCK' | 'DESTINATION';
}

const CORRIDOR_WAYPOINTS: CorridorWaypoint[] = [
  {
    id: 'WP-OMAN-ORIGIN',
    titleAr: 'شركة المطاحن العُمانية — سلطنة عُمان',
    subtitleAr: 'نقطة التحميل المعتمدة للتوريد والتصدير إلى دولة الإمارات العربية المتحدة',
    badgeAr: '1. سلطنة عُمان 🇴🇲',
    position: { lat: 23.6185, lng: 58.5638 },
    kind: 'ORIGIN',
  },
  {
    id: 'WP-TRUCK-45',
    titleAr: 'تريلة رقم 45 • التصدير البري المباشر إلى الإمارات',
    subtitleAr: 'شهادة التحليل والتصريح الجمركي: جاهز • حمولة أعلاف متجهة إلى سويحان',
    badgeAr: 'تريلة 45 • تتبع مباشر 🚛',
    position: { lat: 23.9512, lng: 56.6214 },
    kind: 'TRUCK',
  },
  {
    id: 'WP-KHATM-SHIKLAH',
    titleAr: 'منفذ خطم الشكلة الحدودي (عُمان ➔ العين)',
    subtitleAr: 'التخليص الجمركي وفحص الحجر الزراعي والبيطري المباشر',
    badgeAr: '2. منفذ خطم الشكلة',
    position: { lat: 24.1589, lng: 55.8261 },
    kind: 'BORDER',
  },
  {
    id: 'WP-SWEIHAN',
    titleAr: 'سويحان والوثبة — إمارة أبوظبي (الإمارات)',
    subtitleAr: 'وجهة التسليم المباشر لمزارع وعملاء التصدير في سويحان والوثبة والعين',
    badgeAr: '3. سويحان (التسليم) 🇦🇪',
    position: { lat: 24.4628, lng: 55.3442 },
    kind: 'DESTINATION',
  },
];

const OverlandCorridorRouteLayer: React.FC<{
  originKey: string;
  borderKey: string;
  destinationKey: string;
  onRouteComputed?: (metrics: RouteMetrics) => void;
}> = ({ originKey, borderKey, destinationKey, onRouteComputed }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);
  const onRouteComputedRef = useRef(onRouteComputed);

  useEffect(() => {
    onRouteComputedRef.current = onRouteComputed;
  });

  useEffect(() => {
    if (!routesLib || !map || !originKey || !destinationKey) {
      return;
    }

    const requestKey = `${originKey}->${borderKey}->${destinationKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const parseCoord = (key: string): google.maps.LatLngLiteral => {
      const [latStr, lngStr] = key.split(',');
      return { lat: Number(latStr), lng: Number(lngStr) };
    };

    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: parseCoord(originKey),
        destination: parseCoord(destinationKey),
        intermediates: borderKey ? [{ location: parseCoord(borderKey) }] : [],
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;

        if (!routes || routes.length === 0) return;
        const primaryRoute = routes[0];

        const createdPolylines = primaryRoute.createPolylines();
        createdPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#34D399',
            strokeOpacity: 0.95,
            strokeWeight: 4,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = createdPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 28);
        }

        const distKm = ((primaryRoute.distanceMeters ?? 385000) / 1000).toFixed(0);
        const durHrs = ((primaryRoute.durationMillis ?? 14400000) / 3600000).toFixed(1);
        onRouteComputedRef.current?.({
          distanceKm: `${distKm} كم`,
          durationHours: `${durHrs} ساعة`,
        });
      })
      .catch(() => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, borderKey, destinationKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

/**
 * الترتيب المعتمد للمصانع الـ 8 وقسم الاستيراد المباشر التابع لشركة بن كليلة العامري
 * مع الشعارات الرسمية المعتمدة لكل مصنع:
 * 1. المطاحن العُمانية (شعار أعلاف بركات فقط)
 * 2. الوطنية للأعلاف (شعار الشركة الوطنية لتنمية الثروة الحيوانية)
 * 3. شركة صلالة للأعلاف التابعة لشركة مطاحن صلالة (شعار شركة مطاحن صلالة — الترسين الأزرقين وسنبلتي القمح)
 * 4. الرصيد للأعلاف (شعار شركة الرصيد الدائري المحسّن)
 * 5. مصنع ريم الأوطان
 * 6. مصنع النجد (شعار أعلاف النجد — الشمس الخضراء المستخرجة من وسط الكيس)
 * 7. مصنع أعلاف ظفار (شعار أعلاف السنابل A'Sanabil)
 * 8. شركة بن كليلة العامري للتجارة والاستثمار — الاستيراد المباشر
 */
interface OrderedFactoryMeta {
  orderNumber: number;
  id: string;
  sourceGroupId: AegisManufacturerGroupId;
  nameAr: string;
  nameEn: string;
  fullTitleAr: string;
  specialtyAr: string;
  locationAr: string;
  logoUrl: string;
  secondaryLogoUrl?: string;
}

const ORDERED_8_FACTORIES: OrderedFactoryMeta[] = [
  {
    orderNumber: 1,
    id: 'FAC-1-OMAN-FLOUR-MILLS',
    sourceGroupId: 'MFG-ATYAB',
    nameAr: '1. المطاحن العُمانية',
    nameEn: 'Oman Flour Mills (Barakat Feeds)',
    fullTitleAr: 'شركة المطاحن العُمانية (أعلاف بركات)',
    specialtyAr: 'أعلاف بركات للدواجن والمواشي والأبقار والإبل وزاد الخير',
    locationAr: 'مسقط — سلطنة عُمان',
    logoUrl: '/assets/aistudio/9fb681d0f0224855a02cbf02ca3282ad5644c257b17b466cb59546b34075eb40_4d267edc.jpg',
  },
  {
    orderNumber: 2,
    id: 'FAC-2-NATIONAL-FEED',
    sourceGroupId: 'MFG-NATIONAL',
    nameAr: '2. الوطنية للأعلاف',
    nameEn: 'Omani National Livestock Development Co.',
    fullTitleAr: 'الشركة الوطنية للأعلاف (National Feed)',
    specialtyAr: 'مركز إدرار الحليب، التسمين السريع، شامل للإبل، والدواجن',
    locationAr: 'صلالة — المنطقة الصناعية (ريسوت)',
    logoUrl: '/assets/aistudio/______-_______-______-______-________a588b2bb.jpg',
  },
  {
    orderNumber: 3,
    id: 'FAC-3-SALALAH-MILLS',
    sourceGroupId: 'MFG-SALALAH',
    nameAr: '3. صلالة للأعلاف',
    nameEn: 'Salalah Feed Co. (Salalah Mills)',
    fullTitleAr: 'شركة صلالة للأعلاف (التابعة لشركة مطاحن صلالة)',
    specialtyAr: 'سبوس ونخالة القمح النقية، أعلاف الأبقار الحلوب، التسمين، والدواجن',
    locationAr: 'صلالة — المنطقة الصناعية (ريسوت)',
    logoUrl: '/assets/cutouts/salalah_mills_logo_clean.png',
  },
  {
    orderNumber: 4,
    id: 'FAC-4-AL-RASEED',
    sourceGroupId: 'MFG-RASEED',
    nameAr: '4. الرصيد للأعلاف',
    nameEn: 'Al Raseed Animal Feed Co.',
    fullTitleAr: 'شركة ومصنع الرصيد للأعلاف الحيوانية',
    specialtyAr: 'نخالة قمح الرصيد، خلطة الرصيد للمواشي، وشعير الرصيد المنظف',
    locationAr: 'صلالة — محافظة ظفار',
    logoUrl: '/assets/cutouts/alraseed_logo_clean.png',
  },
  {
    orderNumber: 5,
    id: 'FAC-5-REEM-AL-AWTAN',
    sourceGroupId: 'MFG-REEM',
    nameAr: '5. مصنع ريم الأوطان',
    nameEn: 'Reem Al Awtan Feed Factory',
    fullTitleAr: 'مصنع ريم الأوطان للأعلاف (السويق)',
    specialtyAr: 'علف الدواجن البياض واللاحم، علف الناموس، خلطات الحبوب، والبرسيم',
    locationAr: 'ولاية السويق — شمال الباطنة',
    logoUrl: '/assets/cutouts/reem_broiler_25kg_clean.png',
  },
  {
    orderNumber: 6,
    id: 'FAC-6-AL-NAJD',
    sourceGroupId: 'MFG-NAJD',
    nameAr: '6. مصنع النجد',
    nameEn: 'Al Najd Feeds (Dhofar)',
    fullTitleAr: 'شركة ومصنع النجد للتنمية الزراعية (أعلاف النجد)',
    specialtyAr: 'مكبوس متميز عالي البروتين، بالات برسيم النجد المجفف، وحشيشة الرودس',
    locationAr: 'ولاية ثمريت (منطقة النجد) — محافظة ظفار',
    logoUrl: '/assets/cutouts/alnajd_logo_clean.png',
  },
  {
    orderNumber: 7,
    id: 'FAC-7-DHOFAR-FEED',
    sourceGroupId: 'MFG-DHOFAR',
    nameAr: '7. مصنع أعلاف ظفار',
    nameEn: "Dhofar Cattle Feed Co. (A'Sanabil)",
    fullTitleAr: "شركة ظفار للأعلاف الحيوانية (أعلاف السنابل — A'Sanabil)",
    specialtyAr: 'علف السنابل العام 14%، إدرار الحليب 18%، المجروش 12%-13%، والدواجن',
    locationAr: 'صلالة — محافظة ظفار',
    logoUrl: '/assets/aistudio/FUyx14xw_400x400_3cf5c649.jpg',
  },
  {
    orderNumber: 8,
    id: 'FAC-8-BIN-KALILAH-DIRECT-IMPORT',
    sourceGroupId: 'MFG-RAW-IMPORT',
    nameAr: '8. الاستيراد المباشر — بن كليلة العامري',
    nameEn: 'Bin Kalilah Al-Amri Direct Import',
    fullTitleAr:
      'شركة بن كليلة العامري للتجارة والاستثمار — قسم الاستيراد المباشر (نخالة القمح من اليمن وكينيا)',
    specialtyAr:
      'استيراد مباشر: نخالة القمح من اليمن وكينيا، الذرة الصفراء، كسب الصويا، الشعير، والأملاح المعدنية',
    locationAr: 'مدرج تحت شركة بن كليلة العامري للتجارة والاستثمار (صلالة ⇄ الإمارات)',
    logoUrl: '/assets/aistudio/Screenshot_20261205_034412_433c2481.jpg',
  },
];

interface AnimalSectorCardMeta {
  key: AnimalSectorFilterKey;
  titleAr: string;
  subtitleEn: string;
  badgeIcon: string;
  imageUrl: string;
  matchKeywords: string[];
}

const ANIMAL_SECTORS: AnimalSectorCardMeta[] = [
  {
    key: 'SHEEP',
    titleAr: 'الأغنام والماعز',
    subtitleEn: 'Sheep & Goat Feed',
    badgeIcon: '🐑',
    imageUrl: '/assets/aistudio/850508a2fb27eb92606164c3bea777a8_cb3b4d47.jpg',
    matchKeywords: ['أغنام', 'ماعز', 'مواشي', 'تسمين', 'عام', 'مراعي', 'زاد الخير', 'مجروش', 'رعي'],
  },
  {
    key: 'POULTRY',
    titleAr: 'الدواجن والطيور',
    subtitleEn: 'Poultry & Bird Feed',
    badgeIcon: '🐓',
    imageUrl: '/assets/aistudio/df0df0149ca09a63df9195f5d191805c_9faa9487.jpg',
    matchKeywords: ['دواجن', 'لاحم', 'بياض', 'صيصان', 'طيور', 'حمام', 'بادئ', 'نامي', 'ناهي'],
  },
  {
    key: 'CATTLE',
    titleAr: 'الأبقار الحلوب والتسمين',
    subtitleEn: 'Dairy & Beef Cattle',
    badgeIcon: '🐄',
    imageUrl: '/assets/cutouts/sector_cow_blended_clean.png',
    matchKeywords: ['أبقار', 'حليب', 'إدرار', 'ادرار', 'حلوب', 'تسمين', 'عجول', 'صغار', 'مواشي'],
  },
  {
    key: 'CAMEL',
    titleAr: 'الإبل والهجن',
    subtitleEn: 'Camel & Racing Feed',
    badgeIcon: '🐪',
    imageUrl: '/assets/aistudio/063e164588fa305d960dd90b47c2102f_2108f3a2.jpg',
    matchKeywords: ['إبل', 'ابل', 'هجن', 'شامل', 'ناموس', 'سباق', 'مراعي'],
  },
];

const EXTRA_SECTOR_PILLS: { key: AnimalSectorFilterKey; labelAr: string; matchKeywords: string[] }[] = [
  {
    key: 'ALL',
    labelAr: 'الكل (جميع القطاعات)',
    matchKeywords: [],
  },
  {
    key: 'AQUA',
    labelAr: 'الأسماك والروبيان',
    matchKeywords: ['أسماك', 'روبيان', 'بحري', 'أكوا', 'aqua', 'fish', 'shrimp'],
  },
  {
    key: 'RAW_GRAINS',
    labelAr: 'المواد الخام والحبوب والنخالة',
    matchKeywords: ['نخالة', 'سبوس', 'شعير', 'ذرة', 'صويا', 'برسيم', 'رودس', 'قش', 'حبوب', 'ملح', 'تمر', 'شوري'],
  },
];

const MOBILE_DAYTIME_BG_SLIDES = [
  '/src/assets/images/hero_silos_alfalfa_4k_1796286155241.jpg',
  '/assets/exact_ref/hero_split_bg_clean.jpg',
  '/assets/aistudio/Videoframe_20260904_003413_com.huawei.himovie.overseas_bd162967.jpg',
  '/assets/aistudio/1741136747984_39927a31.jpg',
];

const IsolatedDaytimeBackgroundSlideshow: React.FC<{ paused: boolean }> = React.memo(
  ({ paused }) => {
    const [bgSlideIdx, setBgSlideIdx] = useState<number>(0);

    useEffect(() => {
      MOBILE_DAYTIME_BG_SLIDES.forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    }, []);

    useEffect(() => {
      if (paused) return;
      const timer = window.setInterval(() => {
        setBgSlideIdx((prev) => (prev + 1) % MOBILE_DAYTIME_BG_SLIDES.length);
      }, 2000);
      return () => window.clearInterval(timer);
    }, [paused]);

    return (
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#071A12]">
        {MOBILE_DAYTIME_BG_SLIDES.map((slideUrl, sIdx) => (
          <img
            key={slideUrl}
            src={slideUrl}
            alt="مزارع الأعلاف الخضراء ومستودعات الصوامع النهارية"
            loading="eager"
            decoding="sync"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
              bgSlideIdx === sIdx ? 'opacity-100' : 'opacity-0'
            }`}
            referrerPolicy="no-referrer"
          />
        ))}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10, 26, 18, 0.18) 0%, rgba(12, 28, 20, 0.24) 55%, rgba(8, 22, 15, 0.32) 100%)',
          }}
        />
      </div>
    );
  }
);

export const AegisPhotorealisticMobileApp: React.FC<
  AegisPhotorealisticMobileAppProps
> = ({
  approvedProducts,
  onRfqSavedToServer,
  onOpenSmartAssistant,
}) => {
  const officialLogoUrl = useOfficialBrandLogoUrl();
  const customProductImages = useIndexedDbProductImages();
  const customStudioProducts = useIndexedDbCustomProducts();
  const dynamicCatalogOverrides = useDynamicCatalogOverrides();

  const [activeBranch, setActiveBranch] = useState<ActiveBranchKey>('SALALAH_OMR');
  const [activeNavTab, setActiveNavTab] = useState<MobileNavTab>('HOME');
  const [selectedFactoryGroupId, setSelectedFactoryGroupId] = useState<string>('ALL');
  const [selectedSectorKey, setSelectedSectorKey] = useState<AnimalSectorFilterKey>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [uiLang, setUiLang] = useState<'AR' | 'EN'>('AR');
  const [selectedWaypointId, setSelectedWaypointId] = useState<string | null>('WP-TRUCK-45');
  const [routeMetrics, setRouteMetrics] = useState<RouteMetrics>({
    distanceKm: '385 كم',
    durationHours: '4.0 ساعة',
  });
  const [bgRotationPaused, setBgRotationPaused] = useState<boolean>(false);

  // Quantity Quote Request Modal State
  const [quoteModalProduct, setQuoteModalProduct] = useState<{
    sku: string;
    titleAr: string;
    factoryAr: string;
    imgUrl: string;
    weightSize: string;
    sourceGroupId: AegisManufacturerGroupId;
  } | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryFarmAddress, setDeliveryFarmAddress] = useState(
    'سويحان — مزارع التصدير (إمارة أبوظبي)'
  );
  const [quantityTons, setQuantityTons] = useState<number>(25);
  const [packageOption, setPackageOption] = useState<string>('50 كجم');
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [quoteReferenceResult, setQuoteReferenceResult] = useState<string | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const activeWaypoint = useMemo(
    () => CORRIDOR_WAYPOINTS.find((w) => w.id === selectedWaypointId) || null,
    [selectedWaypointId]
  );

  // Group all approved catalog products + custom studio products + dynamic overrides under the exact 8 ordered factories
  const factoriesWithProducts = useMemo(() => {
    const deletedSkuSet = new Set(dynamicCatalogOverrides.deletedProductSkus);
    const seenSkus = new Set<string>();
    const combinedItems: AegisStagingProduct[] = [];

    const applyPatch = (item: AegisStagingProduct): AegisStagingProduct => {
      const patch = dynamicCatalogOverrides.editedProducts[item.sku];
      if (!patch) return item;
      return {
        ...item,
        productNameAr: patch.productNameAr ?? item.productNameAr,
        productNameEn: patch.productNameEn ?? item.productNameEn,
        companyAr: patch.companyAr ?? item.companyAr,
        companyEn: patch.companyEn ?? item.companyEn,
        crudeProtein: patch.crudeProtein ?? item.crudeProtein,
        weightSize: patch.weightSize ?? item.weightSize,
        form: patch.form ?? item.form,
        imgUrl: patch.imgUrl ?? item.imgUrl,
      };
    };

    for (const cp of customStudioProducts) {
      if (deletedSkuSet.has(cp.sku) || seenSkus.has(cp.sku)) continue;
      seenSkus.add(cp.sku);
      combinedItems.push(
        applyPatch({
          sku: cp.sku,
          sourceGroupId: (cp.sourceGroupId as AegisManufacturerGroupId) || 'MFG-RAW-IMPORT',
          compositeImportKey: `${cp.sourceGroupId}::${cp.sku}`,
          productVariantId: `PV-CUSTOM-${cp.sku}`,
          companyAr: cp.companyAr,
          companyEn: cp.companyEn,
          productNameAr: cp.productNameAr,
          productNameEn: cp.productNameEn,
          categoryAr: cp.categoryAr,
          categoryEn: cp.categoryEn,
          officialCategory: 'LIVESTOCK',
          crudeProtein: cp.crudeProtein,
          weightSize: cp.weightSize,
          form: cp.form,
          marketingDescriptionAr: cp.marketingDescriptionAr,
          marketingDescriptionEn: cp.marketingDescriptionEn,
          feedingGuidelinesAr: '',
          feedingGuidelinesEn: '',
          storeImageTag: `${cp.sku}.png`,
          imgUrl: cp.imgUrl,
          verificationStatus: 'Approved Custom Studio Product',
          salalahAvailability: 'Available',
          uaeAvailability: 'Direct Overland Truck to UAE Address',
          seiyunAvailability: 'Upon Export Request',
          sourceNote: 'Smart Bag Studio',
          stagingDecision: 'APPROVED_FOR_STOREFRONT',
          conflictFlag: 'NONE',
          authorizedDistributorBadgeEnabled: true,
        })
      );
    }

    for (const p of approvedProducts) {
      if (
        p.stagingDecision === 'APPROVED_FOR_STOREFRONT' &&
        !deletedSkuSet.has(p.sku) &&
        !seenSkus.has(p.sku)
      ) {
        seenSkus.add(p.sku);
        combinedItems.push(applyPatch(p));
      }
    }

    const q = searchQuery.trim().toLowerCase();

    const matchesSector = (item: AegisStagingProduct): boolean => {
      if (selectedSectorKey === 'ALL') return true;
      const haystack = `${item.productNameAr} ${item.productNameEn} ${item.categoryAr} ${item.categoryEn} ${item.marketingDescriptionAr}`.toLowerCase();
      const cardMeta = ANIMAL_SECTORS.find((s) => s.key === selectedSectorKey);
      if (cardMeta) {
        return cardMeta.matchKeywords.some((kw) => haystack.includes(kw.toLowerCase()));
      }
      const pillMeta = EXTRA_SECTOR_PILLS.find((s) => s.key === selectedSectorKey);
      if (pillMeta && pillMeta.matchKeywords.length > 0) {
        return pillMeta.matchKeywords.some((kw) => haystack.includes(kw.toLowerCase()));
      }
      return true;
    };

    const matchesSearch = (item: AegisStagingProduct): boolean => {
      if (!q) return true;
      const haystack = `${item.sku} ${item.productNameAr} ${item.productNameEn} ${item.companyAr} ${item.companyEn} ${item.categoryAr} ${item.weightSize} ${item.crudeProtein}`.toLowerCase();
      return haystack.includes(q);
    };

    return ORDERED_8_FACTORIES.map((factory) => {
      const items = combinedItems.filter(
        (p) =>
          p.sourceGroupId === factory.sourceGroupId &&
          matchesSector(p) &&
          matchesSearch(p)
      );
      return {
        ...factory,
        products: items,
      };
    }).filter((f) => {
      if (selectedFactoryGroupId !== 'ALL' && f.sourceGroupId !== selectedFactoryGroupId) {
        return false;
      }
      if ((q || selectedSectorKey !== 'ALL') && f.products.length === 0) {
        return false;
      }
      return true;
    });
  }, [
    approvedProducts,
    customStudioProducts,
    dynamicCatalogOverrides,
    selectedFactoryGroupId,
    selectedSectorKey,
    searchQuery,
  ]);

  const handleOpenQuoteModal = (item: {
    sku: string;
    titleAr: string;
    factoryAr: string;
    imgUrl: string;
    weightSize: string;
    sourceGroupId: AegisManufacturerGroupId;
  }) => {
    setQuoteModalProduct(item);
    setPackageOption(item.weightSize || '50 كجم');
    setQuoteReferenceResult(null);
    setQuoteError(null);
  };

  const handleSubmitQuantityQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteModalProduct) return;
    if (!customerName.trim() || !customerPhone.trim()) {
      setQuoteError('يرجى إدخال اسم العميل ورقم التواصل (واتساب / اتصال).');
      return;
    }

    setSubmittingQuote(true);
    setQuoteError(null);
    try {
      const response = await fetch('/api/aegis/rfq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: `MOB-RFQ-${Date.now()}`,
          customerName: customerName.trim(),
          companyOrFarmName: 'مزرعة سويحان / الوثبة',
          phoneWhatsapp: customerPhone.trim(),
          email: '',
          preferredCurrency: activeBranch === 'SALALAH_OMR' ? 'OMR' : 'AED',
          originFactoryId: quoteModalProduct.sourceGroupId,
          originFactoryNameAr: quoteModalProduct.factoryAr,
          loadingAddressAr: 'سلطنة عُمان — المصنع المعتمد',
          uaeDeliveryAddressAr: deliveryFarmAddress.trim(),
          uaeEmirateAr: 'أبوظبي / العين / سويحان',
          transportMode: 'OVERLAND_TRUCK_ONLY',
          borderCrossingPortAr: 'منفذ خطم الشكلة الحدودي',
          items: [
            {
              sku: quoteModalProduct.sku,
              productVariantId: `PV-${quoteModalProduct.sku}`,
              productNameAr: `${quoteModalProduct.titleAr} (${packageOption})`,
              quantity: Number(quantityTons) || 25,
              unit: 'TONS',
            },
          ],
          notes: `طلب عرض كمية — الفرع المختار: ${
            activeBranch === 'SALALAH_OMR' ? 'صلالة (OMR)' : 'سويحان (AED)'
          }`,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.referenceNumber) {
        throw new Error(data.error || 'تعذر حفظ طلب عرض الكمية.');
      }
      setQuoteReferenceResult(data.referenceNumber);
      if (data.record) {
        onRfqSavedToServer(data.record);
      }
    } catch (err) {
      setQuoteError(
        err instanceof Error ? err.message : 'حدث خطأ أثناء إرسال الطلب.'
      );
    } finally {
      setSubmittingQuote(false);
    }
  };

  const scrollToMobileSection = (tab: MobileNavTab, elementId: string) => {
    setActiveNavTab(tab);
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      dir="rtl"
      className="bka-photorealistic-mobile-shell min-h-screen w-full relative flex justify-center items-start p-3 sm:p-6 overflow-x-hidden"
    >
      {/* ====================================================================
       * 1. BRIGHT DAYTIME 4K FARM & SILO WAREHOUSE BACKGROUND
       * ==================================================================== */}
      <IsolatedDaytimeBackgroundSlideshow paused={bgRotationPaused} />

      {/* ====================================================================
       * 2. MAIN MOBILE & RESPONSIVE ENTERPRISE CONTAINER
       * ==================================================================== */}
      <div className="relative z-10 w-full max-w-md lg:max-w-5xl space-y-4 pb-28">
        {/* ------------------------------------------------------------------
         * 1. الشريط العلوي المتكامل (Top Navigation Bar + Search + Official Seal + Branch/Lang)
         * ------------------------------------------------------------------ */}
        <header id="mob-section-home" className="glass-card p-4 sm:p-5 flex flex-col gap-3.5">
          {/* الصف الأول: الشعار الرسمي الجديد + اسم الشركة بالخط الثلاثي الأبعاد البارز + تبديل الفرع واللغة */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white border-2 border-[#D4AF37] flex items-center justify-center overflow-hidden shadow-xl shrink-0">
                <img
                  src={officialLogoUrl}
                  alt="شعار شركة بن كليلة العامري للتجارة والاستثمار ش.م.م"
                  className="w-full h-full object-contain rounded-full p-0.5 bg-white"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-black leading-snug tracking-wide">
                  {uiLang === 'AR'
                    ? 'شركة بن كليلة العامري للتجارة والاستثمار ش.م.م'
                    : 'BIN KALILAH AL-AMRI TRADING & INVESTMENT LLC'}
                </h1>
                <p className="text-xs sm:text-sm font-extrabold opacity-95 mt-0.5">
                  BIN KALILAH AL-AMRI TRADING & INVESTMENT LLC • السجل التجاري:{' '}
                  {AEGIS_CORPORATE_IDENTITY.commercialRegistrationNo}
                </p>
              </div>
            </div>

            {/* أزرار تبديل الفرع والعملة + اللغة + تثبيت الخلفية */}
            <div
              role="group"
              aria-label="تبديل الفرع واللغة"
              className="glass-subcard p-1.5 flex flex-wrap items-center justify-center gap-1.5 text-xs font-black self-start lg:self-center shrink-0"
            >
              <button
                type="button"
                onClick={() => setActiveBranch('SALALAH_OMR')}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  activeBranch === 'SALALAH_OMR'
                    ? 'glass-btn'
                    : 'opacity-85 hover:opacity-100'
                }`}
              >
                🇴🇲 عُمان (OMR)
              </button>
              <button
                type="button"
                onClick={() => setActiveBranch('SWEIHAN_AED')}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  activeBranch === 'SWEIHAN_AED'
                    ? 'glass-btn'
                    : 'opacity-85 hover:opacity-100'
                }`}
              >
                🇦🇪 الإمارات (AED)
              </button>
              <button
                type="button"
                onClick={() => setUiLang((prev) => (prev === 'AR' ? 'EN' : 'AR'))}
                className="px-2.5 py-1.5 rounded-xl glass-subcard hover:bg-white/20 transition-all cursor-pointer whitespace-nowrap"
              >
                {uiLang === 'AR' ? 'العربية | EN' : 'EN | العربية'}
              </button>
              <button
                type="button"
                onClick={() => setBgRotationPaused((prev) => !prev)}
                title={bgRotationPaused ? 'تشغيل تبديل الخلفيات' : 'تثبيت الخلفية'}
                className="px-2.5 py-1.5 rounded-xl glass-subcard hover:bg-white/20 transition-all cursor-pointer flex items-center gap-1"
              >
                {bgRotationPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span className="text-[10px]">{bgRotationPaused ? 'تشغيل' : 'تثبيت'}</span>
              </button>
            </div>
          </div>

          {/* الصف الثاني: أقسام الواجهة العلوية (الرئيسية، من نحن، المنتجات، اللوجستيات، اتصل بنا، اطلب تسعيرة الآن) + شريط البحث */}
          <div className="glass-subcard p-2.5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
            <nav
              aria-label="أقسام الموقع العلوية"
              className="flex flex-wrap items-center gap-1.5 text-xs font-black"
            >
              <button
                type="button"
                onClick={() => scrollToMobileSection('HOME', 'mob-section-home')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  activeNavTab === 'HOME' ? 'glass-btn' : 'hover:bg-white/15'
                }`}
              >
                الرئيسية
              </button>
              <button
                type="button"
                onClick={() => scrollToMobileSection('ABOUT', 'mob-section-about')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  activeNavTab === 'ABOUT' ? 'glass-btn' : 'hover:bg-white/15'
                }`}
              >
                من نحن
              </button>
              <button
                type="button"
                onClick={() => scrollToMobileSection('PRODUCTS', 'mob-section-products')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  activeNavTab === 'PRODUCTS' ? 'glass-btn' : 'hover:bg-white/15'
                }`}
              >
                منتجات الأعلاف
              </button>
              <button
                type="button"
                onClick={() => scrollToMobileSection('RELATIONS', 'mob-section-relations')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  activeNavTab === 'RELATIONS' ? 'glass-btn' : 'hover:bg-white/15'
                }`}
              >
                المصانع المعتمدة (8)
              </button>
              <button
                type="button"
                onClick={() => scrollToMobileSection('SHIPMENTS', 'mob-section-shipments')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  activeNavTab === 'SHIPMENTS' ? 'glass-btn' : 'hover:bg-white/15'
                }`}
              >
                اللوجستيات
              </button>
              <button
                type="button"
                onClick={() => scrollToMobileSection('CONTACT', 'mob-section-contact')}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                  activeNavTab === 'CONTACT' ? 'glass-btn' : 'hover:bg-white/15'
                }`}
              >
                تواصل معنا
              </button>
              <button
                type="button"
                onClick={() =>
                  handleOpenQuoteModal({
                    sku: 'BRK-003',
                    titleAr: 'طلب تسعيرة أعلاف بالجملة والتجزئة',
                    factoryAr: 'شركة بن كليلة العامري للتجارة والاستثمار',
                    imgUrl: '/assets/cutouts/brk_zaad_alkhair_clean.png',
                    weightSize: '40 كجم / 45 كجم / 50 كجم',
                    sourceGroupId: 'MFG-ATYAB',
                  })
                }
                className="glass-btn px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                اطلب تسعيرة الآن | Get a Quote
              </button>
            </nav>

            {/* مربع البحث السريع في المنتجات + المساعد الذكي */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-[190px]">
                <Search className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 opacity-80 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث في المنتجات أو المصانع..."
                  className="w-full pr-8 pl-3 py-1.5 rounded-xl glass-subcard text-xs font-black placeholder:text-white/80 focus:outline-none"
                />
              </div>
              {onOpenSmartAssistant && (
                <button
                  type="button"
                  onClick={onOpenSmartAssistant}
                  className="glass-btn px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>المساعد الذكي</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* ------------------------------------------------------------------
         * 2. واجهة العرض الرئيسية (Hero Banner: الحبوب والأعلاف بالصورة المرفقة + بطاقة الهوية الزجاجية)
         * ------------------------------------------------------------------ */}
        <section className="glass-card p-4 sm:p-5 space-y-4">
          <div className="relative w-full rounded-2xl overflow-hidden border border-white/45 shadow-2xl min-h-[240px] sm:min-h-[280px] flex items-center">
            <img
              src={heroGrainsCleanBanner}
              alt="أعلاف بالجملة والتجزئة — عُمان • الإمارات"
              loading="eager"
              decoding="sync"
              className="absolute inset-0 w-full h-full object-cover object-center"
              referrerPolicy="no-referrer"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(270deg, rgba(6, 28, 18, 0.78) 0%, rgba(8, 36, 24, 0.45) 52%, rgba(10, 32, 20, 0.16) 100%)',
              }}
            />

            <div className="relative z-10 w-full p-5 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <div className="inline-flex items-center gap-2 glass-badge px-3 py-1 rounded-full text-xs font-black">
                  <span>أعلاف بالجملة والتجزئة • عُمان ⇄ الإمارات</span>
                </div>
                <h2 className="text-xl sm:text-3xl font-black leading-tight">
                  شركة بن كليلة العامري للتجارة والاستثمار ش.م.م
                </h2>
                <p className="text-xs sm:text-sm font-black tracking-wide opacity-95">
                  BIN KALILAH AL-AMRI TRADING & INVESTMENT LLC
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveBranch('SALALAH_OMR')}
                    className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      activeBranch === 'SALALAH_OMR'
                        ? 'glass-btn'
                        : 'glass-subcard hover:bg-white/20'
                    }`}
                  >
                    🇴🇲 صلالة • OMR
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveBranch('SWEIHAN_AED')}
                    className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      activeBranch === 'SWEIHAN_AED'
                        ? 'glass-btn'
                        : 'glass-subcard hover:bg-white/20'
                    }`}
                  >
                    🇦🇪 سويحان • AED
                  </button>
                </div>
                <p className="text-sm sm:text-base font-black text-emerald-200 pt-1">
                  الجودة في كل تفصيل، والثقة في كل شحنة • Quality in every detail. Trust in every shipment
                </p>
              </div>

              <div className="flex flex-col gap-2 shrink-0 self-stretch sm:self-center">
                <button
                  type="button"
                  onClick={() =>
                    handleOpenQuoteModal({
                      sku: 'BRK-003',
                      titleAr: 'طلب عرض سعر أعلاف بالجملة والتجزئة',
                      factoryAr: 'شركة بن كليلة العامري للتجارة والاستثمار',
                      imgUrl: '/assets/cutouts/brk_zaad_alkhair_clean.png',
                      weightSize: '40 كجم / 45 كجم / 50 كجم',
                      sourceGroupId: 'MFG-ATYAB',
                    })
                  }
                  className="glass-btn px-5 py-3 rounded-2xl text-sm font-black cursor-pointer shadow-xl text-center"
                >
                  اطلب عرض سعر الآن ➔
                </button>
                <button
                  type="button"
                  onClick={() => scrollToMobileSection('PRODUCTS', 'mob-section-products')}
                  className="glass-subcard px-4 py-2 rounded-xl text-xs font-black cursor-pointer hover:bg-white/20 text-center"
                >
                  استعراض الكتالوج المعتمد
                </button>
              </div>
            </div>
          </div>

          {/* ------------------------------------------------------------------
           * 3. شريط قطاعات الثروة الحيوانية (Animal Sectors Bar — مستوحى من التصميم المرفق)
           * ------------------------------------------------------------------ */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-black">
                  قطاعات الثروة الحيوانية (Animal Livestock Sectors)
                </h3>
                <p className="text-xs font-bold opacity-95">
                  اختر القطاع لتصفية المنتجات المخصصة للأغنام، الدواجن، الأبقار، الإبل، أو المواد الخام والحبوب
                </p>
              </div>
              {selectedSectorKey !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedSectorKey('ALL')}
                  className="glass-btn px-3 py-1 rounded-xl text-xs font-black cursor-pointer"
                >
                  إظهار جميع القطاعات
                </button>
              )}
            </div>

            {/* البطاقات الأربع الرئيسية بالصور الواقعية الاحترافية: الأغنام، الدواجن، الأبقار، الإبل */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ANIMAL_SECTORS.map((sec) => {
                const isSelected = selectedSectorKey === sec.key;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() => {
                      setSelectedSectorKey((prev) => (prev === sec.key ? 'ALL' : sec.key));
                      scrollToMobileSection('PRODUCTS', 'mob-section-products');
                    }}
                    className={`group glass-subcard overflow-hidden p-2 text-center transition-all cursor-pointer flex flex-col items-center justify-between gap-2 ${
                      isSelected
                        ? 'ring-2 ring-white bg-emerald-800/60 shadow-lg scale-[1.02]'
                        : 'hover:bg-white/15 hover:scale-[1.01]'
                    }`}
                  >
                    <div
                      className={`relative w-full h-36 sm:h-44 rounded-xl overflow-hidden border border-white/25 ${
                        sec.key === 'CATTLE'
                          ? 'bg-gradient-to-b from-emerald-300/15 via-white/5 to-emerald-950/45 backdrop-blur-[2px] flex items-end justify-center'
                          : 'bg-slate-900/40 shadow-inner'
                      }`}
                    >
                      {sec.key === 'CATTLE' && (
                        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(255,255,255,0.28)_0%,rgba(16,185,129,0.14)_48%,rgba(6,28,18,0.38)_100%)]" />
                      )}
                      <img
                        src={sec.imageUrl}
                        alt={sec.titleAr}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={
                          sec.key === 'CATTLE'
                            ? 'relative z-10 w-[94%] h-[96%] object-contain object-bottom transition-transform duration-300 group-hover:scale-110 drop-shadow-[0_12px_18px_rgba(0,0,0,0.68)]'
                            : 'w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105'
                        }
                      />
                      <div
                        className={`pointer-events-none absolute inset-x-0 bottom-0 h-12 ${
                          sec.key === 'CATTLE'
                            ? 'z-20 bg-gradient-to-t from-emerald-950/60 via-emerald-950/15 to-transparent'
                            : 'bg-gradient-to-t from-black/65 via-black/20 to-transparent'
                        }`}
                      />
                      {isSelected && (
                        <span className="absolute top-2 right-2 z-20 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white border border-white/40 shadow">
                          مُفعل
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col items-center gap-0.5 pb-1">
                      <span className="text-xs sm:text-sm font-black leading-tight">{sec.titleAr}</span>
                      <span className="text-[10px] font-bold opacity-90">{sec.subtitleEn}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* أزرار الفلترة الإضافية: الكل، الأسماك والروبيان، المواد الخام والحبوب */}
            <div className="flex flex-wrap items-center gap-2">
              {EXTRA_SECTOR_PILLS.map((pill) => {
                const isSelected = selectedSectorKey === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setSelectedSectorKey(pill.key)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
                      isSelected ? 'glass-btn' : 'glass-subcard hover:bg-white/15'
                    }`}
                  >
                    {pill.labelAr}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------
         * 4. قسم المصانع المعتمدة والشعارات الرسمية (1 إلى 8)
         * ------------------------------------------------------------------ */}
        <section id="mob-section-relations" className="glass-card p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-black">
                المصانع المعتمدة والشعارات الرسمية وقسم الاستيراد المباشر (8)
              </h2>
              <p className="text-xs font-bold opacity-95 mt-0.5">
                مرتبة حسب الأولوية المعتمدة — اضغط على أي مصنع لاستعراض منتجاته مباشرة
              </p>
            </div>

            {selectedFactoryGroupId !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedFactoryGroupId('ALL')}
                className="glass-btn px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
              >
                عرض جميع المصانع (8)
              </button>
            )}
          </div>

          <div className="bka-dimension-locked-grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {ORDERED_8_FACTORIES.map((fac) => {
              const isSelected = selectedFactoryGroupId === fac.sourceGroupId;
              return (
                <button
                  key={fac.id}
                  type="button"
                  onClick={() => {
                    setSelectedFactoryGroupId((prev) =>
                      prev === fac.sourceGroupId ? 'ALL' : fac.sourceGroupId
                    );
                    const secEl = document.getElementById(`factory-sec-${fac.sourceGroupId}`);
                    if (secEl) {
                      secEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }}
                  className={`glass-subcard p-3 text-right transition-all cursor-pointer flex flex-col justify-between overflow-hidden group h-full min-h-[184px] ${
                    isSelected ? 'ring-2 ring-white/85 bg-emerald-900/45' : 'hover:bg-white/15'
                  }`}
                >
                  {/* منصة الشعار الرسمي للمصنع بخلفية بيضاء نظيفة عالية الوضوح */}
                  <div className="relative w-full h-24 min-h-[92px] max-h-[92px] rounded-xl overflow-hidden mb-2.5 bg-white/95 border border-white/60 p-1.5 flex items-center justify-center gap-1.5 shrink-0 shadow-md">
                    {fac.secondaryLogoUrl ? (
                      <>
                        <img
                          src={fac.secondaryLogoUrl}
                          alt={fac.nameAr}
                          loading="eager"
                          decoding="sync"
                          className="h-full w-1/2 object-contain"
                          referrerPolicy="no-referrer"
                        />
                        <div className="w-[1px] h-12 bg-slate-300 shrink-0" />
                        <img
                          src={fac.logoUrl}
                          alt="شعار أعلاف بركات"
                          loading="eager"
                          decoding="sync"
                          className="h-full w-1/2 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </>
                    ) : (
                      <img
                        src={fac.logoUrl}
                        alt={fac.nameAr}
                        loading="eager"
                        decoding="sync"
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                    )}
                  </div>

                  <div className="flex flex-col justify-between flex-1">
                    <p className="text-xs sm:text-sm font-black leading-snug">
                      {fac.nameAr}
                    </p>
                    <p className="text-[11px] font-bold mt-0.5 line-clamp-2 opacity-95">
                      {fac.specialtyAr}
                    </p>
                    <p className="text-[10px] font-bold opacity-90 mt-1 truncate">
                      {fac.locationAr}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ------------------------------------------------------------------
         * 5. قسم الكتالوج: كل مصنع بالترتيب المعتمد (1 إلى 8) مع شعاره الرسمي وجميع منتجاته
         *    مع خيارات التكبير (+) والتصغير (-) والحذف (🗑️) والرفع المباشر مع الحفظ التلقائي
         * ------------------------------------------------------------------ */}
        <section id="mob-section-products" className="space-y-4">
          {factoriesWithProducts.map((factory) => (
            <div
              key={factory.id}
              id={`factory-sec-${factory.sourceGroupId}`}
              className="glass-card p-4 sm:p-5 space-y-3.5"
            >
              {/* رأس قسم المصنع الزجاجي الشفاف مع الشعار الرسمي للمصنع */}
              <div className="glass-subcard p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl glass-btn flex items-center justify-center text-sm font-black shrink-0">
                    {factory.orderNumber}
                  </div>

                  {/* الشعار الرسمي للمصنع بجانب اسم القسم */}
                  <div className="flex items-center gap-1.5 bg-white/95 px-2.5 py-1.5 rounded-xl border border-white/70 shadow-sm shrink-0">
                    {factory.secondaryLogoUrl && (
                      <img
                        src={factory.secondaryLogoUrl}
                        alt={factory.nameAr}
                        className="w-9 h-9 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <img
                      src={factory.logoUrl}
                      alt={factory.fullTitleAr}
                      className="w-10 h-10 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <div>
                    <h3 className="text-sm sm:text-base font-black leading-snug">
                      {factory.fullTitleAr}
                    </h3>
                    <p className="text-[11px] sm:text-xs font-bold opacity-95 mt-0.5">
                      {factory.specialtyAr} • {factory.locationAr}
                    </p>
                  </div>
                </div>
                <span className="glass-badge px-2.5 py-1 rounded-xl text-xs font-black whitespace-nowrap">
                  {factory.products.length} منتجات معتمدة
                </span>
              </div>

              {/* شبكة منتجات المصنع ببطاقات زجاجية شفافة جداً وأزرار التحكم بكل صورة (+ / - / حذف / رفع) */}
              <div className="bka-dimension-locked-grid grid-cols-2 sm:grid-cols-3 gap-3">
                {factory.products.map((item) => {
                  const effectiveImg = customProductImages[item.sku] || item.imgUrl;
                  const cleanTitle = cleanProductTitle(item.productNameAr);
                  return (
                    <div
                      key={item.productVariantId}
                      className="bka-dimension-locked-card glass-subcard p-3 transition-transform hover:-translate-y-0.5 group"
                    >
                      <div className="flex flex-col flex-1">
                        <div className="flex items-center justify-between gap-1 mb-2 shrink-0">
                          <span className="glass-badge text-[10px] font-black px-2 py-0.5 rounded-lg">
                            {item.weightSize}
                          </span>
                          <span className="text-[10px] font-black opacity-90">
                            {item.sku}
                          </span>
                        </div>

                        {/* منصة عرض صورة الكيس مع أزرار التكبير (+) والتصغير (-) والحذف (🗑️) والحفظ التلقائي الفوري */}
                        <TransparentBagCutout
                          src={effectiveImg}
                          alt={cleanTitle}
                          sku={item.sku}
                          manufacturer={item.companyAr}
                          className="h-40 w-full object-contain"
                          containerClassName="bka-dimension-locked-image-stage rounded-xl bg-transparent p-1.5 mb-2.5"
                        />

                        <h4 className="text-xs sm:text-sm font-black leading-snug line-clamp-2 min-h-[2.4rem]">
                          {cleanTitle}
                        </h4>
                        <p className="text-[11px] font-bold mt-1 opacity-95 truncate">
                          {factory.nameAr.replace(/^\d+\.\s*/, '')}
                        </p>
                        <p className="text-[10px] font-extrabold opacity-95 mt-0.5 truncate">
                          البروتين: {item.crudeProtein}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleOpenQuoteModal({
                            sku: item.sku,
                            titleAr: cleanTitle,
                            factoryAr: factory.fullTitleAr,
                            imgUrl: effectiveImg,
                            weightSize: item.weightSize,
                            sourceGroupId: item.sourceGroupId,
                          })
                        }
                        className="glass-btn w-full mt-3 py-2 rounded-xl text-xs font-black cursor-pointer shrink-0"
                      >
                        طلب عرض كمية
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {/* ------------------------------------------------------------------
         * 6. قسم "من نحن — القيمة المضافة" (مستوحى من الواجهة المرفقة)
         * ------------------------------------------------------------------ */}
        <section id="mob-section-about" className="glass-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-black flex items-center gap-2">
                <Info className="w-5 h-5 text-emerald-300" />
                <span>من نحن — القيمة المضافة لشركة بن كليلة العامري</span>
              </h2>
              <p className="text-xs font-bold opacity-95 mt-0.5">
                شراكة استراتيجية مع كبرى المطاحن ومصانع الأعلاف في سلطنة عُمان لتوريد وتصدير الأعلاف إلى دولة الإمارات
              </p>
            </div>
            <span className="glass-badge px-3 py-1 rounded-xl text-xs font-black">
              صلالة ⇄ سويحان • الإمارات
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="glass-subcard p-3.5 space-y-1.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0" />
                <h3 className="text-xs sm:text-sm font-black">
                  1. جودة قياسية وموحدة (المنبع)
                </h3>
              </div>
              <p className="text-[11px] font-bold opacity-95 leading-relaxed">
                توريد مباشر من خطوط إنتاج المطاحن العُمانية، الوطنية للأعلاف، مطاحن صلالة، الرصيد، ريم الأوطان، النجد، وأعلاف ظفار (السنابل) بأحدث معايير الفحص المخبري.
              </p>
            </div>

            <div className="glass-subcard p-3.5 space-y-1.5">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-300 shrink-0" />
                <h3 className="text-xs sm:text-sm font-black">
                  2. حلول لوجستية جبارة (الناقل)
                </h3>
              </div>
              <p className="text-[11px] font-bold opacity-95 leading-relaxed">
                أسطول شاحنات وقواطر مخصص للتصدير البري السريع عبر المنافذ الحدودية الرسمية إلى سويحان والعين والوثبة وكافة إمارات الدولة مع تخليص جمركي متكامل.
              </p>
            </div>

            <div className="glass-subcard p-3.5 space-y-1.5">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-300 shrink-0" />
                <h3 className="text-xs sm:text-sm font-black">
                  3. تسعير تنافسي (القيمة)
                </h3>
              </div>
              <p className="text-[11px] font-bold opacity-95 leading-relaxed">
                أسعار جملة وتصدير تنافسية بالريال العُماني (OMR) والدرهم الإماراتي (AED) للشحنات الكاملة وعقود التوريد الدورية للمزارع والعزب والشركات.
              </p>
            </div>

            <div className="glass-subcard p-3.5 space-y-1.5">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-300 shrink-0" />
                <h3 className="text-xs sm:text-sm font-black">
                  4. دعم تسويقي وحصري (الشريك)
                </h3>
              </div>
              <p className="text-[11px] font-bold opacity-95 leading-relaxed">
                توفير قسم الاستيراد المباشر لنخالة القمح من اليمن وكينيا والحبوب والأعلاف المالئة مع استشارات تغذية دقيقة لكل قطاع من قطاعات الثروة الحيوانية.
              </p>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------
         * 7. بطاقة التتبع اللوجستي والخريطة الفضائية النهارية
         * ------------------------------------------------------------------ */}
        <section id="mob-section-shipments" className="glass-card p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-black">
                التتبع اللوجستي المباشر لشحنات التصدير إلى سويحان والإمارات
              </h2>
              <p className="text-xs font-extrabold mt-0.5">
                مسار التصدير البري المعتمد ➔ منفذ خطم الشكلة ➔ سويحان ({routeMetrics.distanceKm} • {routeMetrics.durationHours})
              </p>
            </div>
            <span className="glass-btn px-3 py-1 rounded-full text-xs font-black whitespace-nowrap">
              قمر صناعي مباشر • Satellite
            </span>
          </div>

          <div className="relative w-full h-64 sm:h-80 rounded-2xl overflow-hidden border border-white/50 shadow-xl">
            {GOOGLE_MAPS_API_KEY ? (
              <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="ar" region="OM">
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultCenter={{ lat: 24.0, lng: 56.9 }}
                  defaultZoom={7}
                  mapTypeId="satellite"
                  gestureHandling="greedy"
                  disableDefaultUI={false}
                  mapTypeControl={false}
                  streetViewControl={false}
                  fullscreenControl={false}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{ width: '100%', height: '100%' }}
                >
                  <OverlandCorridorRouteLayer
                    originKey="23.6185,58.5638"
                    borderKey="24.1589,55.8261"
                    destinationKey="24.4628,55.3442"
                    onRouteComputed={setRouteMetrics}
                  />

                  {CORRIDOR_WAYPOINTS.map((wp) => (
                    <AdvancedMarker
                      key={wp.id}
                      position={wp.position}
                      title={wp.titleAr}
                      onClick={() => setSelectedWaypointId(wp.id)}
                    >
                      {wp.kind === 'TRUCK' ? (
                        <div className="glass-btn px-2.5 py-1 rounded-full flex items-center gap-1.5 border-2 border-white shadow-xl cursor-pointer">
                          <Truck className="w-4 h-4 text-white" />
                          <span className="text-[11px] font-black whitespace-nowrap">
                            تريلة 45 • خط التصدير إلى سويحان
                          </span>
                        </div>
                      ) : (
                        <div className="glass-subcard px-2.5 py-1 rounded-lg border border-white/75 text-[10px] font-black shadow-md cursor-pointer whitespace-nowrap">
                          {wp.badgeAr}
                        </div>
                      )}
                    </AdvancedMarker>
                  ))}

                  {activeWaypoint && (
                    <InfoWindow
                      position={activeWaypoint.position}
                      onCloseClick={() => setSelectedWaypointId(null)}
                    >
                      <div
                        dir="rtl"
                        className="p-2 rounded-lg bg-[#0B2418] text-white text-xs space-y-1 max-w-[240px]"
                      >
                        <div className="font-black text-xs">
                          {activeWaypoint.titleAr}
                        </div>
                        <div className="text-[11px] font-bold">
                          {activeWaypoint.subtitleAr}
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              </APIProvider>
            ) : (
              <div className="w-full h-full flex items-center justify-center glass-subcard p-4 text-center text-xs font-bold">
                جاري تحميل خريطة الأقمار الصناعية النهارية لمسار التصدير البري إلى سويحان...
              </div>
            )}

            <div className="absolute bottom-2.5 right-2.5 left-2.5 glass-subcard p-2.5 flex justify-between items-center gap-2 pointer-events-auto">
              <div className="min-w-0">
                <p className="text-xs font-black truncate">
                  تريلة رقم 45 • التصدير البري المباشر إلى سويحان
                </p>
                <p className="text-[11px] font-bold truncate">
                  شهادة التحليل والتصريح الجمركي (منفذ خطم الشكلة): جاهز
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWaypointId('WP-TRUCK-45')}
                className="glass-btn px-3 py-1.5 rounded-xl text-[11px] font-black shrink-0 cursor-pointer"
              >
                في الطريق
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSelectedWaypointId('WP-OMAN-ORIGIN')}
              className="glass-subcard py-2 px-2 text-[11px] font-black cursor-pointer hover:bg-white/20 truncate"
            >
              1. نقطة التحميل (عُمان)
            </button>
            <button
              type="button"
              onClick={() => setSelectedWaypointId('WP-KHATM-SHIKLAH')}
              className="glass-subcard py-2 px-2 text-[11px] font-black cursor-pointer hover:bg-white/20 truncate"
            >
              2. منفذ خطم الشكلة
            </button>
            <button
              type="button"
              onClick={() => setSelectedWaypointId('WP-SWEIHAN')}
              className="glass-subcard py-2 px-2 text-[11px] font-black cursor-pointer hover:bg-white/20 truncate"
            >
              3. سويحان (التسليم)
            </button>
          </div>
        </section>

        {/* ------------------------------------------------------------------
         * 8. قسم "تواصل معنا" وبيانات الاتصال الرسمية المعتمدة
         * ------------------------------------------------------------------ */}
        <section id="mob-section-contact" className="glass-card p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <img
                src={officialLogoUrl}
                alt="ختم شركة بن كليلة العامري"
                className="w-12 h-12 rounded-full bg-white p-0.5 object-contain border border-[#D4AF37]"
                referrerPolicy="no-referrer"
              />
              <div>
                <h2 className="text-base sm:text-lg font-black">
                  تواصل معنا — شركة بن كليلة العامري للتجارة والاستثمار ش.م.م
                </h2>
                <p className="text-xs font-bold opacity-95">
                  المقر الرئيسي: صلالة، محافظة ظفار — سلطنة عُمان • خط التصدير المباشر: سويحان وأبوظبي والعين (الإمارات)
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="glass-subcard p-3.5 flex items-center gap-3">
              <Phone className="w-5 h-5 text-emerald-300 shrink-0" />
              <div>
                <p className="text-xs font-black">أرقام التواصل المباشر وواتساب</p>
                <p dir="ltr" className="text-xs font-black text-emerald-200 mt-0.5">
                  +968 99088000 | +968 96070609
                </p>
              </div>
            </div>

            <div className="glass-subcard p-3.5 flex items-center gap-3">
              <Mail className="w-5 h-5 text-emerald-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-black">البريد الإلكتروني الرسمي</p>
                <p className="text-[11px] font-black text-emerald-200 mt-0.5 truncate">
                  alamri0512@gmail.com | bs@binkalilahalaamri.com
                </p>
              </div>
            </div>

            <div className="glass-subcard p-3.5 flex items-center gap-3">
              <MapPin className="w-5 h-5 text-emerald-300 shrink-0" />
              <div>
                <p className="text-xs font-black">المقر والمستودعات</p>
                <p className="text-[11px] font-bold mt-0.5">
                  صلالة، سلطنة عُمان ⇄ سويحان، دولة الإمارات
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ====================================================================
       * 5. شريط التنقل السفلي الزجاجي العائم (Bottom Navigation Bar)
       * ==================================================================== */}
      <nav
        aria-label="شريط التنقل السفلي"
        className="fixed bottom-3 left-3 right-3 max-w-md mx-auto glass-card px-3 py-2 flex justify-around items-center z-40"
      >
        <button
          type="button"
          onClick={() => scrollToMobileSection('HOME', 'mob-section-home')}
          className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl cursor-pointer transition-all min-w-[64px] min-h-[44px] ${
            activeNavTab === 'HOME' ? 'glass-btn' : 'hover:bg-white/10'
          }`}
        >
          <Home className="w-4 h-4" />
          <span className="text-[11px] font-black">الرئيسية</span>
        </button>

        <button
          type="button"
          onClick={() => scrollToMobileSection('PRODUCTS', 'mob-section-products')}
          className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl cursor-pointer transition-all min-w-[64px] min-h-[44px] ${
            activeNavTab === 'PRODUCTS' ? 'glass-btn' : 'hover:bg-white/10'
          }`}
        >
          <Package className="w-4 h-4" />
          <span className="text-[11px] font-black">المنتجات</span>
        </button>

        <button
          type="button"
          onClick={() => scrollToMobileSection('RELATIONS', 'mob-section-relations')}
          className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl cursor-pointer transition-all min-w-[64px] min-h-[44px] ${
            activeNavTab === 'RELATIONS' ? 'glass-btn' : 'hover:bg-white/10'
          }`}
        >
          <Handshake className="w-4 h-4" />
          <span className="text-[11px] font-black">المصانع</span>
        </button>

        <button
          type="button"
          onClick={() => scrollToMobileSection('SHIPMENTS', 'mob-section-shipments')}
          className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl cursor-pointer transition-all min-w-[64px] min-h-[44px] ${
            activeNavTab === 'SHIPMENTS' ? 'glass-btn' : 'hover:bg-white/10'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span className="text-[11px] font-black">الشحنات</span>
        </button>
      </nav>

      {/* ====================================================================
       * 6. نافذة طلب عرض كمية التصدير الزجاجية (Quantity Quote Modal)
       * ==================================================================== */}
      {quoteModalProduct && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[120] bg-black/55 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md glass-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">
                  طلب عرض كمية للتوريد والتصدير
                </h3>
                <p className="text-xs font-bold">
                  {quoteModalProduct.titleAr} • {quoteModalProduct.factoryAr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteModalProduct(null)}
                className="glass-subcard p-2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {quoteReferenceResult ? (
              <div className="glass-subcard p-4 space-y-3 text-center">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-300" />
                <p className="text-sm font-black">
                  تم استلام طلب عرض الكمية وحفظه بنجاح!
                </p>
                <p className="text-xs font-extrabold">
                  الرقم المرجعي للطلب: {quoteReferenceResult}
                </p>
                <button
                  type="button"
                  onClick={() => setQuoteModalProduct(null)}
                  className="glass-btn w-full py-2.5 rounded-xl text-xs font-black cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitQuantityQuote} className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {Array.from(
                    new Set(
                      quoteModalProduct.weightSize
                        .split('/')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    )
                  ).map((pkg) => (
                    <button
                      key={pkg}
                      type="button"
                      onClick={() => setPackageOption(pkg)}
                      className={`flex-1 min-w-[90px] py-2 px-2.5 rounded-xl text-xs font-black cursor-pointer ${
                        packageOption === pkg ? 'glass-btn' : 'glass-subcard'
                      }`}
                    >
                      عبوة {pkg}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">
                    اسم العميل أو المزرعة *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثال: مزرعة سويحان للإنتاج الحيواني"
                    className="w-full px-3.5 py-2.5 rounded-xl glass-subcard text-xs font-bold focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-black mb-1">
                      رقم الهاتف / واتساب *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+971 / +968"
                      className="w-full px-3.5 py-2.5 rounded-xl glass-subcard text-xs font-bold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black mb-1">
                      الكمية المطلوبة (بالطن) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={quantityTons}
                      onChange={(e) => setQuantityTons(Number(e.target.value) || 25)}
                      className="w-full px-3.5 py-2.5 rounded-xl glass-subcard text-xs font-black focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">
                    عنوان التسليم (سويحان / الوثبة / العين / صلالة) *
                  </label>
                  <input
                    type="text"
                    required
                    value={deliveryFarmAddress}
                    onChange={(e) => setDeliveryFarmAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-subcard text-xs font-bold focus:outline-none"
                  />
                </div>

                {quoteError && (
                  <div className="glass-subcard p-2.5 text-xs font-black border border-rose-400">
                    {quoteError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="glass-btn w-full py-2.5 rounded-xl text-xs font-black cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submittingQuote
                      ? 'جاري إرسال طلب العرض...'
                      : `تأكيد طلب عرض الكمية (${
                          activeBranch === 'SALALAH_OMR' ? 'OMR' : 'AED'
                        })`}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
