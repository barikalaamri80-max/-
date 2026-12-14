export type Lang = 'ar' | 'en';
export type ProductCategory = 'poultry' | 'livestock' | 'aquaculture';
export type BagCutoutShape = 'woven-sack' | 'handle-bag' | 'aqua-sack' | 'transparent-png';

export interface TranslationStrings {
  brandSub: string;
  catalogSections: string;
  poultry: string;
  livestock: string;
  aquaculture: string;
  khazaenNav: string;
  aboutUs: string;
  shippingCalcNav: string;
  orderStatusNav: string;
  purchaseOrderNav: string;
  mediaGalleryNav: string;
  certificationsNav: string;
  assistantNav: string;
  advancedControls: string;
  exportPdf: string;
  refLabel: string;
  authorizedBadge: string;
  madeInOmanBadge: string;
  searchPlaceholder: string;
  clearSearch: string;
  resetFilter: string;
  noProductsTitle: string;
  showAllProducts: string;
  priceLabel: string;
  exFactoryLabel: string;
  deliveredSweihanLabel: string;
  btnAddItem: string;
  btnAddShort: string;
  btnViewSpecs: string;
  nutritionalAnalysisTitle: string;
  crudeProtein: string;
  crudeFat: string;
  crudeFiber: string;
  calcium: string;
  phosphorus: string;
  metabolizableEnergy: string;
  lysine: string;
  methionine: string;
  feedingStage: string;
  calcTitle: string;
  calcSubtitle: string;
  calcSelectScenario: string;
  scenario500Label: string;
  scenario700Label: string;
  calcStarterBags: string;
  calcFinisherBags: string;
  calcLivestockBags: string;
  calcAquaBags: string;
  totalWeight: string;
  trailersReq: string;
  exWorksCost: string;
  allocationFee: string;
  transportCost: string;
  customsCost: string;
  totalDeliveredCostOmr: string;
  totalDeliveredCostAed: string;
  costPerBagSweihan: string;
  feasibilityLegal: string;
  feasibilityHeavy: string;
  feasibilityCustom: string;
  orderStatusTitle: string;
  orderStatusSubtitle: string;
  status1: string;
  status2: string;
  status3: string;
  status4: string;
  status5: string;
  activeStageBadge: string;
  poTitle: string;
  poSubtitle: string;
  lblClientName: string;
  lblDestination: string;
  lblDeliveryDate: string;
  lblProduct: string;
  lblQuantity: string;
  colProduct: string;
  colWeight: string;
  colQuantity: string;
  colUnitPriceOmr: string;
  colUnitPriceAed: string;
  colTotalOmr: string;
  colTotalAed: string;
  grandTotal: string;
  btnSendWhatsapp: string;
  certTitle: string;
  certCountLabel: string;
  mediaTitle: string;
  mediaSubtitle: string;
  aiSectionTitle: string;
  aiSectionSubtitle: string;
  footerAbout: string;
  contactTel: string;
  contactLocation: string;
  footerRights: string;
}

export const translations: Record<Lang, TranslationStrings> = {
  ar: {
    brandSub:
      'تصدير أعلاف بركات وشركة المطاحن العُمانية (أكوا) إلى الإمارات (سويحان • العين • أبوظبي) — التوصيل إلى أماكنكم حيثما كنتم',
    catalogSections: 'أقسام كتالوج أعلاف بركات والمطاحن العُمانية',
    poultry: 'أعلاف الدواجن والطيور (بركات)',
    livestock: 'أعلاف الماشية والمجترات وباقات الربيع (بركات)',
    aquaculture: 'أعلاف الأسماك والروبيان (منتجات المطاحن العُمانية)',
    khazaenNav: 'قسم توريد أعلاف الأسماك والأحياء المائية',
    aboutUs: 'نبذة الشركة ومن نحن (الهوية الاستراتيجية)',
    shippingCalcNav: 'حاسبة الكميات وحمولة القواطر وطلب عرض السعر',
    orderStatusNav: 'مراحل التوريد والتوصيل إلى أماكنكم',
    purchaseOrderNav: 'تحديد الكميات وطلب عرض السعر للتوريد',
    mediaGalleryNav: 'معرض الفيديو والأسطول ومستودعات سويحان',
    certificationsNav: 'شهادات الجودة والاعتماد (المطاحن العُمانية)',
    assistantNav: 'المساعد الذكي لأعلاف بركات والمطاحن العُمانية',
    advancedControls: 'لوحة التحكم والإعدادات',
    exportPdf: 'طباعة الكتالوج (PDF)',
    refLabel: '',
    authorizedBadge:
      'حصرياً منتجات أعلاف بركات وشركة المطاحن العُمانية (أكوا) — خط تصدير الإمارات (سويحان • العين • أبوظبي)',
    madeInOmanBadge: 'صنع في سلطنة عُمان • التوصيل إلى أماكنكم حيثما كنتم',
    searchPlaceholder:
      'ابحث برمز المنتج (BRK-PLT-01) أو الاسم (بادي لاحم، نامي، ناهي، بياض، حمام، ماشية، إبل، سبوس، شعير، ذرة، أسماك، روبيان)...',
    clearSearch: 'مسح البحث',
    resetFilter: 'إلغاء التصفية',
    noProductsTitle: 'لم يتم العثور على أعلاف مطابقة',
    showAllProducts: 'عرض كافة الـ 18 منتجاً',
    priceLabel: 'لمعرفة السعر تواصل معنا — أو حدد كميتك وسنزودك بعرض السعر',
    exFactoryLabel: 'لمعرفة السعر تواصل معنا',
    deliveredSweihanLabel: 'واصل سويحان / العين / أبوظبي',
    btnAddItem: 'إضافة الصنف والكمية لطلب عرض السعر',
    btnAddShort: 'حدد كميتك لطلب السعر',
    btnViewSpecs: 'البطاقة الفنية والتحليل',
    nutritionalAnalysisTitle:
      'جدول التحليل الغذائي المعتمد — أعلاف بركات وشركة المطاحن العُمانية (أكوا)',
    crudeProtein: 'البروتين الخام (Crude Protein)',
    crudeFat: 'الدهن الخام (Crude Fat)',
    crudeFiber: 'الألياف الخام (Crude Fiber)',
    calcium: 'الكالسيوم (Calcium)',
    phosphorus: 'الفسفور الكلي (Total Phosphorus)',
    metabolizableEnergy: 'الطاقة التمثيلية (Metabolizable Energy)',
    lysine: 'اللايسين (Lysine)',
    methionine: 'الميثيونين + السيستين (Methionine)',
    feedingStage: 'المواصفات التصديرية وطريقة الاستخدام',
    calcTitle: 'حاسبة الكميات وحمولة القواطر وطلب عرض السعر (سويحان • العين • أبوظبي)',
    calcSubtitle:
      'حدد كميتك المطلوبة بالأكياس والأطنان وسنزودك بعرض سعر مخصص واصل إلى موقعك في دولة الإمارات',
    calcSelectScenario: 'اختر نظام حمولة القاطرة التصديرية لتحديد كميتك:',
    scenario500Label: 'الحمولة القانونية المعتمدة: 500 جونية (25 طن صافي - بدون مخالفات محورية)',
    scenario700Label: 'حمولة مقارنة عالية: 700 جونية (35 طن صافي - تتطلب تصريح محاور خاصة)',
    calcStarterBags: 'أكياس علف دواجن بادي / بياض بركات (50 كجم)',
    calcFinisherBags: 'أكياس علف دواجن ناهي تسمين بركات (50 كجم)',
    calcLivestockBags: 'أكياس أعلاف الماشية والإبل وباقات الربيع بركات (40 / 50 كجم)',
    calcAquaBags: 'أكياس أعلاف الأسماك والروبيان — أكوا (25 كجم)',
    totalWeight: 'إجمالي الوزن الصافي للكمية المحددة',
    trailersReq: 'عدد قواطر التصدير المطلوبة (سعة 25 طن/قاطرة)',
    exWorksCost: 'لمعرفة السعر تواصل معنا',
    allocationFee: 'التخصيص والتجهيز',
    transportCost: 'خط الشحن البري المباشر (عُمان -> مستودعات سويحان / العين / أبوظبي)',
    customsCost: 'التخليص الجمركي وشهادات المطابقة (COA)',
    totalDeliveredCostOmr: 'آلية التسعير المعتمدة',
    totalDeliveredCostAed: 'لمعرفة السعر تواصل معنا',
    costPerBagSweihan: 'التوصيل المباشر إلى أماكنكم حيثما كنتم',
    feasibilityLegal:
      'حمولة قانونية مثالية (25 طن صافي / 500 جونية) — متوافقة 100% مع قوانين الطرق في عُمان والإمارات',
    feasibilityHeavy:
      'تنبيه: الحمولة تتجاوز 25 طن للقاطرة الواحدة — يُنصح بتوزيعها على قواطر 500 جونية لضمان سلاسة العبور المحوري',
    feasibilityCustom:
      'حجم طلبية مخصص — يتم جدولة القواطر المباشرة من مطاحن مطرح وخزائن إلى سويحان والعين وأبوظبي',
    orderStatusTitle:
      'مسار التوريد والفسح الجمركي (من مسقط وخزائن إلى مستودعات سويحان ومزارع الإمارات)',
    orderStatusSubtitle:
      'تتبع مراحل تجهيز وفحص وتصدير شحنات أعلاف بركات والمطاحن العُمانية (أكوا) إلى دولة الإمارات',
    status1: 'تخصيص الإنتاج الطازج (المطاحن العُمانية / خزائن)',
    status2: 'الفحص المخبري وشهادة المطابقة (COA & OFM)',
    status3: 'العبور الحدودي والتخليص الجمركي السريع (MOCCAE)',
    status4: 'التفريغ في مستودعات سويحان المركزية (أبوظبي)',
    status5: 'التوصيل المباشر إلى أماكنكم حيثما كنتم في الإمارات',
    activeStageBadge: 'المرحلة النشطة حالياً',
    poTitle: 'تحديد الكميات المطلوبة وطلب عرض السعر والتوريد للإمارات',
    poSubtitle:
      'حدد الأصناف والكميات المطلوبة ثم تواصل معنا عبر الواتساب وسنزودك بعرض السعر المخصص حسب كميتك',
    lblClientName: 'اسم المزرعة / الشركة المستوردة في الإمارات',
    lblDestination: 'وجهة التسليم في الإمارات (سويحان / العين / أبوظبي)',
    lblDeliveryDate: 'تاريخ التوريد المطلوب',
    lblProduct: 'اختر الصنف من كتالوج بركات والمطاحن العُمانية (18 منتجاً معتمداً)',
    lblQuantity: 'الكمية المطلوبة (عدد الأكياس / الجواني)',
    colProduct: 'الصنف والنوع',
    colWeight: 'العبوة',
    colQuantity: 'الكمية المحددة (أكياس)',
    colUnitPriceOmr: 'السعر',
    colUnitPriceAed: 'عرض السعر',
    colTotalOmr: 'حالة التسعير',
    colTotalAed: 'التوصيل',
    grandTotal: 'إجمالي الكمية المحددة لطلب عرض السعر',
    btnSendWhatsapp: 'إرسال الكمية وطلب عرض السعر عبر الواتساب',
    certTitle: 'الاعتمادات الرقابية وشهادات التصدير للإمارات (MOCCAE & OFM)',
    certCountLabel: '4 اعتمادات رسمية للتصدير',
    mediaTitle: 'معرض العمليات اللوجستية والخلفيات ومستودعات سويحان',
    mediaSubtitle:
      'توثيق حي لأسطول قواطر شركة بن كليلة العامري في المنافذ الحدودية ومستودعات سويحان وأساليب التحميل القياسية',
    aiSectionTitle: 'المساعد الذكي لتصدير أعلاف بركات والمطاحن العُمانية إلى الإمارات',
    aiSectionSubtitle:
      'مستشار تفاعلي فوري للإجابة عن المنتجات الـ 18، نسب البروتين، تحديد الكميات لطلب عرض السعر، وطلب العينات المخبرية',
    footerAbout:
      'شركة بن كليلة العامري للتجارة والاستثمار ش.م.م (س.ت: 1111041 - صلالة، سلطنة عُمان) — الشريك اللوجستي والمصدر المعتمد لأعلاف شركة المطاحن العُمانية (أعلاف بركات وأعلاف الأسماك والروبيان - أكوا) إلى دولة الإمارات العربية المتحدة.',
    contactTel: 'قنوات التواصل المباشر وإدارة التصدير (أخوكم / بريك العامري)',
    contactLocation:
      'المقر الرئيسي: شركة بن كليلة العامري للتجارة والاستثمار — سلطنة عُمان، صلالة | المركز اللوجستي للتوزيع: دولة الإمارات العربية المتحدة',
    footerRights:
      '© 2026 شركة بن كليلة العامري للتجارة والاستثمار ش.م.م — جميع الحقوق محفوظة لكتالوج تصدير أعلاف بركات والمطاحن العُمانية إلى الإمارات.',
  },
  en: {
    brandSub:
      'Barakat & Oman Flour Mills (Aqua) Feeds Export to UAE (Sweihan • Al Ain • Abu Dhabi) — Delivery Wherever You Are',
    catalogSections: 'Barakat & Oman Flour Mills Feed Catalog Sections',
    poultry: 'Poultry & Bird Feeds (Barakat)',
    livestock: 'Livestock, Ruminant & Spring Pasture Feeds (Barakat)',
    aquaculture: 'Fish & Shrimp Feeds (Oman Flour Mills - Aqua)',
    khazaenNav: 'Khazaen Aquaculture Feed Facility',
    aboutUs: 'Executive Introduction & About Us',
    shippingCalcNav: 'Quantity & Trailer Calculator (Request Quote)',
    orderStatusNav: 'Supply Pipeline & Direct Farm Delivery',
    purchaseOrderNav: 'Select Quantities & Request Price Quote',
    mediaGalleryNav: 'Video Showcase & Sweihan Hub Gallery',
    certificationsNav: 'Oman Flour Mills & MOCCAE Certifications',
    assistantNav: 'Smart AI Feed Export Assistant',
    advancedControls: 'Admin Control Panel & Settings',
    exportPdf: 'Print Catalog (PDF)',
    refLabel: '',
    authorizedBadge:
      'Exclusively Barakat & Oman Flour Mills (Aqua) Feeds — UAE Export Line (Sweihan • Al Ain • Abu Dhabi)',
    madeInOmanBadge: 'Made in Sultanate of Oman • Direct Delivery Wherever You Are',
    searchPlaceholder:
      'Search by Product ID (BRK-PLT-01) or name (Broiler Starter, Grower, Finisher, Layer, Pigeon, Livestock, Camel, Bran, Barley, Corn, Fish, Shrimp)...',
    clearSearch: 'Clear Search',
    resetFilter: 'Reset Filter',
    noProductsTitle: 'No matching feed products found',
    showAllProducts: 'Show All 18 Feed Products',
    priceLabel: 'Contact us for pricing — Specify your quantity to receive a custom quote',
    exFactoryLabel: 'Contact us for pricing',
    deliveredSweihanLabel: 'Delivered Sweihan / Al Ain / Abu Dhabi',
    btnAddItem: 'Add Item & Quantity for Price Quote',
    btnAddShort: 'Specify Qty for Quote',
    btnViewSpecs: 'Technical Card & Specs',
    nutritionalAnalysisTitle:
      'Certified Nutritional Analysis — Barakat & Oman Flour Mills (Aqua)',
    crudeProtein: 'Crude Protein',
    crudeFat: 'Crude Fat',
    crudeFiber: 'Crude Fiber (Max)',
    calcium: 'Calcium (Ca)',
    phosphorus: 'Total Phosphorus (P)',
    metabolizableEnergy: 'Metabolizable Energy (ME)',
    lysine: 'Lysine',
    methionine: 'Methionine / Meth+Cystine',
    feedingStage: 'Export Specifications & Application',
    calcTitle:
      'Quantity & Trailer Load Calculator — Request Custom Quote (Sweihan • Al Ain • Abu Dhabi)',
    calcSubtitle:
      'Specify your required quantities in bags and tons to receive a customized price quote delivered to your location in the UAE',
    calcSelectScenario: 'Select Export Trailer Load Preset to Specify Your Quantity:',
    scenario500Label: 'Standard Legal Load: 500 Bags (25 Tons Net — Zero Axle Fines)',
    scenario700Label: 'High-Volume Comparison: 700 Bags (35 Tons Net — Multi-Trailer Split)',
    calcStarterBags: 'Barakat Poultry Starter / Layer Bags (50 kg)',
    calcFinisherBags: 'Barakat Broiler Finisher Feed Bags (50 kg)',
    calcLivestockBags: 'Barakat Livestock, Camel & Spring Pasture Bags (40 / 50 kg)',
    calcAquaBags: 'Oman Flour Mills (Aqua) Fish & Shrimp Bags (25 kg)',
    totalWeight: 'Total Net Weight for Selected Quantity',
    trailersReq: 'Required Export Trailers (25 Tons / Trailer)',
    exWorksCost: 'Contact us for pricing',
    allocationFee: 'Production Quota & Handling',
    transportCost: 'Direct Overland Route (Oman -> Sweihan / Al Ain / Abu Dhabi)',
    customsCost: 'Customs Clearance & COA Certification',
    totalDeliveredCostOmr: 'Official Pricing Policy',
    totalDeliveredCostAed: 'Contact us for pricing',
    costPerBagSweihan: 'Direct Delivery to Your Location Wherever You Are',
    feasibilityLegal:
      'Optimal Legal Trailer Load (25 Tons / 500 Bags) — 100% Compliant with Oman & UAE Axle Regulations',
    feasibilityHeavy:
      'Notice: Load exceeds 25 Tons per single trailer — We recommend splitting into 500-bag legal loads for seamless border transit',
    feasibilityCustom:
      'Custom Shipment Volume — Scheduled via direct trailers from Muttrah & Khazaen Mills to Sweihan, Al Ain & Abu Dhabi',
    orderStatusTitle:
      'UAE Export & Customs Clearance Pipeline (Muscat & Khazaen to Sweihan Hub)',
    orderStatusSubtitle:
      'Real-time operational workflow for fresh Barakat & Oman Flour Mills (Aqua) feed shipments exported overland to UAE',
    status1: 'Fresh Production Quota (Oman Flour Mills / Khazaen)',
    status2: 'Lab Quality Control & COA Certification',
    status3: 'Border Crossing & Fast-Track UAE MOCCAE Clearance',
    status4: 'Unloading at Sweihan Central Warehouses',
    status5: 'Direct Delivery to Your Location Wherever You Are in UAE',
    activeStageBadge: 'Active Corridor Stage',
    poTitle: 'Select Required Quantities & Request Custom Price Quote for UAE Supply',
    poSubtitle:
      'Select feed products and specify your required quantities, then contact us via WhatsApp to receive your custom price quote',
    lblClientName: 'Importing Farm / Company Name in UAE',
    lblDestination: 'UAE Delivery Destination (Sweihan / Al Ain / Abu Dhabi)',
    lblDeliveryDate: 'Requested Delivery Date',
    lblProduct: 'Select Feed Product from Barakat & Oman Flour Mills Catalog (18 Products)',
    lblQuantity: 'Required Quantity (Number of Bags)',
    colProduct: 'Feed Product',
    colWeight: 'Pack Size',
    colQuantity: 'Selected Qty (Bags)',
    colUnitPriceOmr: 'Pricing',
    colUnitPriceAed: 'Price Quote',
    colTotalOmr: 'Quote Status',
    colTotalAed: 'Delivery',
    grandTotal: 'Total Selected Quantity for Price Quote',
    btnSendWhatsapp: 'Send Quantities & Request Price Quote via WhatsApp',
    certTitle: 'UAE Export Compliance & Quality Certifications (MOCCAE & OFM)',
    certCountLabel: '4 Official Export Certifications',
    mediaTitle: 'Live Logistics Videos, Border Fleet & Sweihan Warehouses Gallery',
    mediaSubtitle:
      'Authentic visual documentation of Bin Kalilah Al Aamri trailers at the Oman–UAE border and Sweihan warehouses',
    aiSectionTitle: 'Smart AI Advisor for Barakat & Oman Flour Mills Feed Export to UAE',
    aiSectionSubtitle:
      'Instant bilingual AI specialist for all 18 approved feed products, nutritional formulas, quantity planning, and lab samples',
    footerAbout:
      'Bin Kalilah Al Aamri Trade & Investment Co. LLC (CR: 1111041 - Salalah, Sultanate of Oman) — Authorized Logistics & Regional Export Partner for Oman Flour Mills (Barakat & Aqua Feeds) to the United Arab Emirates.',
    contactTel: 'Direct Export Desk & Official Contacts (Barik Al Aamri)',
    contactLocation:
      'HQ: Salalah, Sultanate of Oman | Aquaculture Plant: Khazaen Economic City | UAE Hub: Sweihan Warehouses, UAE',
    footerRights:
      '© 2026 Bin Kalilah Al Aamri Trade & Investment Co. LLC — All Rights Reserved. Barakat & Oman Flour Mills UAE Feed Export Catalog.',
  },
};
