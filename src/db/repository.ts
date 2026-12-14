import { desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  users,
  trailersShipments,
  warehouseInventory,
  financialVouchers,
  uaeCustomers,
  financialLedger,
  documentsArchive,
  executionOpsCycles,
} from './schema.ts';

export async function getOrCreateUser(
  uid: string,
  email: string,
  role = 'command_operator'
) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        role,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to synchronize user record.', { cause: error });
  }
}

export async function seedInitialOperationsIfEmpty() {
  try {
    // Ensure all 5 export trailers exist (TR-01 .. TR-05)
    const existingTrailers = await db.select().from(trailersShipments);
    if (existingTrailers.length < 5) {
      const fiveTrailers = [
        {
          waybillCode: 'BOL-2026-9901',
          trailerNumber: 'TR-01',
          trailerPlate: 'OM-77420-TR',
          driverName: 'سالم بن حمد الحارثي',
          driverPhone: '+96899088000',
          customerName: 'مزرعة بركة الوقن للدواجن والإنتاج الحيواني',
          customerPhone: '+96899088000',
          unloadingLocation: 'الإمارات — العين / منطقة الوقن — المستودع رقم 4',
          cargoCategory: 'أعلاف بركات للدواجن (ناهي 19% بروتين) — 500 كيس',
          bagsCount: 500,
          weightTons: '25.00',
          dispatchDate: '2026-11-20 06:00',
          etaDate: '2026-11-20 15:30',
          status: 'at_border',
          loadingTime: '2026-11-20 06:15',
          inTransitTime: '2026-11-20 07:40',
          atBorderTime: '2026-11-20 12:10',
          unloadedTime: '—',
          paymentVoucherRef: '',
          paymentVoucherApproved: false,
          customsFeeAmount: '145.00',
          vatAmount: '215.00',
          transportCostIndex: '350.00',
          exportRegime: 'abudhabi_trader_license',
          gpsCoordinates: '24.2412° N, 55.9781° E',
          gpsLat: '24.241200',
          gpsLng: '55.978100',
          driverTrackingActive: true,
          corridorSector: 'منفذ خطم الشكلة الحدودي — بوابة الفسح الجمركي',
        },
        {
          waybillCode: 'BOL-2026-9902',
          trailerNumber: 'TR-02',
          trailerPlate: 'OM-88315-TR',
          driverName: 'راشد بن سعيد الكعبي',
          driverPhone: '+96896070609',
          customerName: 'شركة ومزارع سويحان الاستراتيجية للثروة الحيوانية',
          customerPhone: '+96896070609',
          unloadingLocation: 'الإمارات — سويحان — المنطقة اللوجستية للمزارع',
          cargoCategory: 'أعلاف بركات الحيوانية + ذرة صفراء وكسب فول الصويا — 500 كيس',
          bagsCount: 500,
          weightTons: '25.00',
          dispatchDate: '2026-11-20 07:30',
          etaDate: '2026-11-20 17:00',
          status: 'in_transit',
          loadingTime: '2026-11-20 07:45',
          inTransitTime: '2026-11-20 09:15',
          atBorderTime: '—',
          unloadedTime: '—',
          paymentVoucherRef: '',
          paymentVoucherApproved: false,
          customsFeeAmount: '150.00',
          vatAmount: '220.00',
          transportCostIndex: '360.00',
          exportRegime: 'abudhabi_trader_license',
          gpsCoordinates: '23.9145° N, 56.4210° E',
          gpsLat: '23.914500',
          gpsLng: '56.421000',
          driverTrackingActive: true,
          corridorSector: 'الطريق السريع عبري — حفيت الدولي',
        },
        {
          waybillCode: 'BOL-2026-9903',
          trailerNumber: 'TR-03',
          trailerPlate: 'OM-91204-TR',
          driverName: 'سعيد بن محمد العامري',
          driverPhone: '+96899088000',
          customerName: 'مؤسسة الظفرة للأعلاف والمواد الخام الزراعية',
          customerPhone: '+96899088000',
          unloadingLocation: 'الإمارات — أبوظبي / الظفرة — مخازن الأعلاف المركزية',
          cargoCategory: 'القمح الأوكراني والروسي + نخالة القمح ورايس هاسك — 500 كيس',
          bagsCount: 500,
          weightTons: '25.00',
          dispatchDate: '2026-11-20 05:00',
          etaDate: '2026-11-20 13:00',
          status: 'unloaded',
          loadingTime: '2026-11-20 05:10',
          inTransitTime: '2026-11-20 06:25',
          atBorderTime: '2026-11-20 09:50',
          unloadedTime: '2026-11-20 12:45',
          paymentVoucherRef: 'PV-2026-703',
          paymentVoucherApproved: true,
          customsFeeAmount: '140.00',
          vatAmount: '210.00',
          transportCostIndex: '340.00',
          exportRegime: 'abudhabi_trader_license',
          gpsCoordinates: '24.4764° N, 54.8891° E',
          gpsLat: '24.476400',
          gpsLng: '54.889100',
          driverTrackingActive: true,
          corridorSector: 'مستودعات العميل — سويحان / أبوظبي (تم التفريغ)',
        },
        {
          waybillCode: 'BOL-2026-9904',
          trailerNumber: 'TR-04',
          trailerPlate: 'OM-65490-TR',
          driverName: 'مسلم بن أحمد المعشني',
          driverPhone: '+96896070609',
          customerName: 'مزارع العين النموذجية للأبقار الحلوب والمواشي',
          customerPhone: '+96896070609',
          unloadingLocation: 'الإمارات — العين / سيح الحرز — بوابة التفريغ 2',
          cargoCategory: 'أعلاف بركات للأبقار الحلوب 18% بروتين + مكملات — 500 كيس',
          bagsCount: 500,
          weightTons: '25.00',
          dispatchDate: '2026-11-20 09:30',
          etaDate: '2026-11-20 19:00',
          status: 'loading',
          loadingTime: '2026-11-20 09:40',
          inTransitTime: '—',
          atBorderTime: '—',
          unloadedTime: '—',
          paymentVoucherRef: '',
          paymentVoucherApproved: false,
          customsFeeAmount: '145.00',
          vatAmount: '215.00',
          transportCostIndex: '350.00',
          exportRegime: 'abudhabi_trader_license',
          gpsCoordinates: '23.6143° N, 58.5453° E',
          gpsLat: '23.614300',
          gpsLng: '58.545300',
          driverTrackingActive: false,
          corridorSector: 'رصيف التحميل المباشر — سلطنة عُمان',
        },
        {
          waybillCode: 'BOL-2026-9905',
          trailerNumber: 'TR-05',
          trailerPlate: 'OM-54180-TR',
          driverName: 'خالد بن سالم الكثيري',
          driverPhone: '+96899088000',
          customerName: 'مجمع المرموم والروية لتجارة الأعلاف والحبوب',
          customerPhone: '+96899088000',
          unloadingLocation: 'الإمارات — طريق العين - دبي / منطقة المرموم',
          cargoCategory: 'ذرة صفراء + فول الصويا + حبوب وبقوليات علفية — 500 كيس',
          bagsCount: 500,
          weightTons: '25.00',
          dispatchDate: '2026-11-20 08:15',
          etaDate: '2026-11-20 16:45',
          status: 'at_border',
          loadingTime: '2026-11-20 08:20',
          inTransitTime: '2026-11-20 09:50',
          atBorderTime: '2026-11-20 13:05',
          unloadedTime: '—',
          paymentVoucherRef: '',
          paymentVoucherApproved: false,
          customsFeeAmount: '160.00',
          vatAmount: '225.00',
          transportCostIndex: '375.00',
          exportRegime: 'transit_corridor',
          gpsCoordinates: '24.2190° N, 55.9510° E',
          gpsLat: '24.219000',
          gpsLng: '55.951000',
          driverTrackingActive: true,
          corridorSector: 'المنفذ الجمركي الحدودي — بانتظار اعتماد سند الصرف',
        },
      ];

      for (const tr of fiveTrailers) {
        await db
          .insert(trailersShipments)
          .values(tr)
          .onConflictDoUpdate({
            target: trailersShipments.waybillCode,
            set: {
              trailerNumber: tr.trailerNumber,
              customerName: tr.customerName,
              customerPhone: tr.customerPhone,
              unloadingLocation: tr.unloadingLocation,
              loadingTime: tr.loadingTime,
              inTransitTime: tr.inTransitTime,
              atBorderTime: tr.atBorderTime,
              unloadedTime: tr.unloadedTime,
            },
          });
      }
    }

    // Seed Barakat Feeds + Raw Materials & Supplements in Warehouse Inventory
    const existingInv = await db.select().from(warehouseInventory);
    if (existingInv.length < 6) {
      const catalogInventoryItems = [
        {
          skuCode: 'BRK-PLT-01',
          zoneName: 'مخازن أعلاف بركات — قسم الدواجن',
          categoryTitle:
            'أعلاف بركات للدواجن (بادي 23%، نامي 21%، ناهي 19%، بياض 17.5% غنية بالبروتين)',
          productGroup: 'barakat_poultry',
          availableBags: 3800,
          reservedBags: 1000,
          inTransitBags: 1000,
          reorderThresholdBags: 1000,
          lastMovementType: 'INBOUND',
          lastMovementQty: 1000,
          isDeletionLocked: true,
        },
        {
          skuCode: 'BRK-LVS-02',
          zoneName: 'مخازن أعلاف بركات — قسم الثروة الحيوانية',
          categoryTitle:
            'أعلاف بركات الحيوانية الغنية بالبروتين (تسمين مواشي، أبقار حلوب 18%، إبل وخيول)',
          productGroup: 'barakat_livestock',
          availableBags: 3200,
          reservedBags: 850,
          inTransitBags: 500,
          reorderThresholdBags: 900,
          lastMovementType: 'ALLOCATION',
          lastMovementQty: 500,
          isDeletionLocked: true,
        },
        {
          skuCode: 'RAW-CRN-03',
          zoneName: 'مستودعات المواد الخام الاستراتيجية — صلالة وسويحان',
          categoryTitle: 'الذرة الصفراء العلفية النقية (Yellow Corn Grade 1)',
          productGroup: 'raw_materials',
          availableBags: 2600,
          reservedBags: 500,
          inTransitBags: 500,
          reorderThresholdBags: 750,
          lastMovementType: 'INBOUND',
          lastMovementQty: 500,
          isDeletionLocked: true,
        },
        {
          skuCode: 'RAW-SOY-04',
          zoneName: 'مستودعات المواد الخام الاستراتيجية — صلالة وسويحان',
          categoryTitle: 'كسب فول الصويا عالي البروتين (Soybean Meal 46%–48%)',
          productGroup: 'raw_materials',
          availableBags: 2100,
          reservedBags: 450,
          inTransitBags: 500,
          reorderThresholdBags: 600,
          lastMovementType: 'INBOUND',
          lastMovementQty: 500,
          isDeletionLocked: true,
        },
        {
          skuCode: 'RAW-BRN-05',
          zoneName: 'مستودعات المواد الخام الاستراتيجية — صلالة وسويحان',
          categoryTitle: 'نخالة القمح الطبيعية والقمح الأوكراني والروسي المعتمد',
          productGroup: 'raw_materials',
          availableBags: 2950,
          reservedBags: 700,
          inTransitBags: 500,
          reorderThresholdBags: 800,
          lastMovementType: 'OUTBOUND',
          lastMovementQty: 500,
          isDeletionLocked: true,
        },
        {
          skuCode: 'RAW-HSK-06',
          zoneName: 'مستودعات المواد الخام والمكملات الغذائية',
          categoryTitle:
            'رايس هاسك (قشور الأرز) + الحبوب والبقوليات والمكملات الغذائية والفيتامينات',
          productGroup: 'supplements',
          availableBags: 1950,
          reservedBags: 400,
          inTransitBags: 250,
          reorderThresholdBags: 500,
          lastMovementType: 'INBOUND',
          lastMovementQty: 400,
          isDeletionLocked: true,
        },
      ];

      for (const item of catalogInventoryItems) {
        await db
          .insert(warehouseInventory)
          .values(item)
          .onConflictDoUpdate({
            target: warehouseInventory.skuCode,
            set: {
              categoryTitle: item.categoryTitle,
              productGroup: item.productGroup,
              isDeletionLocked: true,
            },
          });
      }
    }

    // Seed Official A4 Financial Vouchers (Purchase Invoice, Sales Invoice, Border Payment Voucher, Settlement)
    const existingVouchers = await db.select().from(financialVouchers).limit(1);
    if (existingVouchers.length === 0) {
      await db
        .insert(financialVouchers)
        .values([
          {
            voucherNo: 'PUR-2026-501',
            voucherType: 'PURCHASE_INVOICE',
            linkedWaybillCode: 'BOL-2026-9901',
            partyName: 'شركة المطاحن العمانية ش.م.ع.ع — أعلاف بركات',
            partyTaxTrn: 'OM-1100234901',
            itemsDescription:
              'شراء وتوريد 500 كيس (25 طن) أعلاف بركات للدواجن — ناهي 19% بروتين خالي من اليوريا',
            bagsQty: 500,
            weightTons: '25.00',
            subtotalAmount: '3850.00',
            customsDutyAmount: '0.00',
            vatAmount: '192.50',
            transportAmount: '0.00',
            totalAmount: '4042.50',
            currency: 'OMR',
            bankTransferDetails:
              'بنك مسقط — حساب شركة بن كليلة العامري للتجارة والاستثمار ش.م.م — فرع صلالة',
            approvalStatus: 'APPROVED',
            issueDate: '2026-11-20',
            notes: 'فاتورة شراء مصدرية معتمدة ومطابقة لشهادة الفحص المخبري GMP+.',
          },
          {
            voucherNo: 'SAL-2026-601',
            voucherType: 'SALES_INVOICE',
            linkedWaybillCode: 'BOL-2026-9901',
            partyName: 'مزرعة بركة الوقن للدواجن والإنتاج الحيواني — العين / الإمارات',
            partyTaxTrn: '100258623600003',
            itemsDescription:
              'توريد وتصدير 500 كيس (25 طن) أعلاف بركات للدواجن — تسليم مخازن العميل في الوقن / العين',
            bagsQty: 500,
            weightTons: '25.00',
            subtotalAmount: '4350.00',
            customsDutyAmount: '145.00',
            vatAmount: '215.00',
            transportAmount: '350.00',
            totalAmount: '5060.00',
            currency: 'OMR',
            bankTransferDetails:
              'بنك مسقط / التحويل البنكي الإقليمي المعتمد — لصالح شركة بن كليلة العامري للتجارة والاستثمار ش.م.م',
            approvalStatus: 'APPROVED',
            issueDate: '2026-11-20',
            notes: 'فاتورة بيع ضريبية رسمية شاملة النقل والتخليص الجمركي.',
          },
          {
            voucherNo: 'PV-2026-703',
            voucherType: 'PAYMENT_VOUCHER',
            linkedWaybillCode: 'BOL-2026-9903',
            partyName: 'إدارة المنفذ الجمركي والرسوم الضريبية والنقل اللوجستي',
            partyTaxTrn: '100258623600003',
            itemsDescription:
              'سند صرف رسوم المنفذ الجمركي وضريبة القيمة المضافة وتكاليف نقل القاطرة TR-03 (BOL-2026-9903)',
            bagsQty: 500,
            weightTons: '25.00',
            subtotalAmount: '0.00',
            customsDutyAmount: '140.00',
            vatAmount: '210.00',
            transportAmount: '340.00',
            totalAmount: '690.00',
            currency: 'OMR',
            bankTransferDetails:
              'سداد جمركي وضريبي إلكتروني معتمد + تحويل أجرة النقل للسائق',
            approvalStatus: 'APPROVED',
            issueDate: '2026-11-20',
            notes: 'تم اعتماد سند الصرف الجمركي وفتح قفل التفريغ الإجرائي للقاطرة TR-03.',
          },
          {
            voucherNo: 'SET-2026-803',
            voucherType: 'FINANCIAL_SETTLEMENT',
            linkedWaybillCode: 'BOL-2026-9903',
            partyName: 'مؤسسة الظفرة للأعلاف والمواد الخام الزراعية — أبوظبي',
            partyTaxTrn: '100258623600003',
            itemsDescription:
              'إشعار تسوية مالية ومطابقة استلام نهائية للشحنة BOL-2026-9903 بعد التفريغ في المستودع',
            bagsQty: 500,
            weightTons: '25.00',
            subtotalAmount: '4400.00',
            customsDutyAmount: '140.00',
            vatAmount: '210.00',
            transportAmount: '340.00',
            totalAmount: '5090.00',
            currency: 'OMR',
            bankTransferDetails:
              'تسوية معتمدة بالحساب الجاري التجاري — شركة بن كليلة العامري للتجارة والاستثمار ش.م.م',
            approvalStatus: 'APPROVED',
            issueDate: '2026-11-20',
            notes: 'تمت المطابقة المحاسبية الكاملة وإغلاق دورة الشحنة بنجاح.',
          },
        ])
        .onConflictDoNothing();
    }

    // Seed UAE Customers & Farms Database (Protected from Accidental Deletion)
    const existingCustomers = await db.select().from(uaeCustomers).limit(1);
    if (existingCustomers.length === 0) {
      await db
        .insert(uaeCustomers)
        .values([
          {
            customerCode: 'UAE-CUST-01',
            companyOrFarmName: 'مزرعة بركة الوقن للدواجن والإنتاج الحيواني',
            contactPerson: 'إدارة المشتريات والتغذية',
            phoneWhatsapp: '96899088000',
            email: 'ps@benkalilaalamri.com',
            emirateRegion: 'العين — منطقة الوقن',
            unloadingAddress: 'منطقة الوقن — قطاع المزارع التجارية — مستودع رقم 4',
            taxTrn: '100258623600003',
            preferredProducts:
              'أعلاف بركات للدواجن (بادي 23%، ناهي 19%) + ذرة صفراء وكسب فول الصويا',
            activeWaybillCode: 'BOL-2026-9901',
            activeInvoiceNo: 'SAL-2026-601',
            isApprovedProtected: true,
          },
          {
            customerCode: 'UAE-CUST-02',
            companyOrFarmName: 'شركة ومزارع سويحان الاستراتيجية للثروة الحيوانية',
            contactPerson: 'مدير العمليات والمخازن',
            phoneWhatsapp: '96896070609',
            email: 'alamri0512@gmail.com',
            emirateRegion: 'أبوظبي — سويحان',
            unloadingAddress: 'سويحان — المجمع اللوجستي لمزارع الثروة الحيوانية',
            taxTrn: '100258623600003',
            preferredProducts:
              'أعلاف بركات الحيوانية + نخالة القمح + القمح الأوكراني والروسي',
            activeWaybillCode: 'BOL-2026-9902',
            activeInvoiceNo: 'SAL-2026-602',
            isApprovedProtected: true,
          },
          {
            customerCode: 'UAE-CUST-03',
            companyOrFarmName: 'مؤسسة الظفرة للأعلاف والمواد الخام الزراعية',
            contactPerson: 'قسم التوريد والاستيراد',
            phoneWhatsapp: '96899088000',
            email: 'ps@benkalilaalamri.com',
            emirateRegion: 'أبوظبي — الظفرة',
            unloadingAddress: 'منطقة الظفرة — المستودعات المركزية للأعلاف والحبوب',
            taxTrn: '100258623600003',
            preferredProducts:
              'القمح الأوكراني والروسي + رايس هاسك + الحبوب والبقوليات والمكملات',
            activeWaybillCode: 'BOL-2026-9903',
            activeInvoiceNo: 'SET-2026-803',
            isApprovedProtected: true,
          },
          {
            customerCode: 'UAE-CUST-04',
            companyOrFarmName: 'مزارع العين النموذجية للأبقار الحلوب والمواشي',
            contactPerson: 'المشرف البيطري العام',
            phoneWhatsapp: '96896070609',
            email: 'alamri0512@gmail.com',
            emirateRegion: 'العين — سيح الحرز',
            unloadingAddress: 'العين — طريق سيح الحرز — بوابة التفريغ رقم 2',
            taxTrn: '100258623600003',
            preferredProducts:
              'أعلاف بركات للأبقار الحلوب 18% بروتين + كسب فول الصويا ومكملات',
            activeWaybillCode: 'BOL-2026-9904',
            activeInvoiceNo: 'SAL-2026-604',
            isApprovedProtected: true,
          },
        ])
        .onConflictDoNothing();
    }
  } catch (error) {
    console.error('Database initial seed failed:', error);
    throw new Error('Failed to initialize command center data.', {
      cause: error,
    });
  }
}

export async function getCommandCenterSnapshot() {
  try {
    await seedInitialOperationsIfEmpty();

    const [
      trailers,
      inventory,
      vouchers,
      customers,
      financials,
      documents,
      cycles,
    ] = await Promise.all([
      db.select().from(trailersShipments).orderBy(trailersShipments.id),
      db.select().from(warehouseInventory).orderBy(warehouseInventory.id),
      db
        .select()
        .from(financialVouchers)
        .orderBy(desc(financialVouchers.id)),
      db.select().from(uaeCustomers).orderBy(uaeCustomers.id),
      db.select().from(financialLedger).orderBy(financialLedger.id),
      db.select().from(documentsArchive).orderBy(desc(documentsArchive.id)),
      db
        .select()
        .from(executionOpsCycles)
        .orderBy(executionOpsCycles.stageOrder),
    ]);

    return {
      trailers,
      inventory,
      vouchers,
      customers,
      financials,
      documents,
      cycles,
    };
  } catch (error) {
    console.error('Database query failed in getCommandCenterSnapshot:', error);
    throw new Error(
      'Failed to load Command Center PostgreSQL snapshot. Please try again later.',
      { cause: error }
    );
  }
}

// Enforce Mandatory Border Payment Voucher Lock before transitioning to 'unloaded' (تم التفريغ)
export async function advanceTrailerStageRecord(
  id: number,
  targetStage: 'loading' | 'in_transit' | 'at_border' | 'unloaded',
  gpsCoordinates?: string,
  gpsLat?: string,
  gpsLng?: string
) {
  try {
    const existingRows = await db
      .select()
      .from(trailersShipments)
      .where(eq(trailersShipments.id, id));
    const current = existingRows[0];
    if (!current) {
      throw new Error('لم يتم العثور على سجل القاطرة المطلوبة.');
    }

    // MANDATORY PROCEDURAL LOCK AT BORDER
    if (targetStage === 'unloaded' && !current.paymentVoucherApproved) {
      throw new Error(
        'قفل إجرائي إلزامي عند المنفذ: يمنع النظام انتقال القاطرة إلى مرحلة (تم التفريغ) إلا بعد إصدار واعتماد سند الصرف الخاص بدفع مصاريف المنفذ الجمركي والرسوم وضريبة القيمة المضافة وتكاليف النقل.'
      );
    }

    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const updatePayload: Partial<typeof trailersShipments.$inferInsert> = {
      status: targetStage,
    };

    if (targetStage === 'loading') {
      updatePayload.loadingTime = nowStamp;
    } else if (targetStage === 'in_transit') {
      updatePayload.inTransitTime = nowStamp;
      if (current.loadingTime === '—') updatePayload.loadingTime = nowStamp;
    } else if (targetStage === 'at_border') {
      updatePayload.atBorderTime = nowStamp;
      if (current.inTransitTime === '—') updatePayload.inTransitTime = nowStamp;
    } else if (targetStage === 'unloaded') {
      updatePayload.unloadedTime = nowStamp;
    }

    if (gpsCoordinates) updatePayload.gpsCoordinates = gpsCoordinates;
    if (gpsLat) updatePayload.gpsLat = gpsLat;
    if (gpsLng) updatePayload.gpsLng = gpsLng;

    const result = await db
      .update(trailersShipments)
      .set(updatePayload)
      .where(eq(trailersShipments.id, id))
      .returning();

    return result[0];
  } catch (error) {
    console.error('Failed to advance trailer stage:', error);
    throw error instanceof Error
      ? error
      : new Error('Failed to advance trailer stage.', { cause: error });
  }
}

// Full Unrestricted Update of Rented Trailer & Shipment Details + Automatic 5% VAT on Base Purchase Value & 0% Customs Duty
export async function updateTrailerFullDetailsRecord(
  id: number,
  input: {
    waybillCode?: string;
    trailerNumber?: string;
    trailerPlate?: string;
    driverName?: string;
    driverPhone?: string;
    customerName?: string;
    customerPhone?: string;
    unloadingLocation?: string;
    cargoCategory?: string;
    bagsCount?: number;
    weightTons?: string;
    dispatchDate?: string;
    etaDate?: string;
    basePurchaseCostOmr?: string;
    clearanceFeesAed?: string;
    clearanceFeesOmr?: string;
    otherExpensesOmr?: string;
    transportCostIndex?: string;
    salesAmountOmr?: string;
    corridorSector?: string;
  }
) {
  try {
    const existingRows = await db
      .select()
      .from(trailersShipments)
      .where(eq(trailersShipments.id, id));
    const current = existingRows[0];
    if (!current) {
      throw new Error('لم يتم العثور على سجل الشحنة المطلوبة للتعديل.');
    }

    const basePurchase = Number(
      input.basePurchaseCostOmr ?? current.basePurchaseCostOmr ?? 3850
    );
    // Strict rule: 0% Customs Duty, 5% VAT strictly on Base Goods Purchase Value
    const calculatedVatOmr = (basePurchase * 0.05).toFixed(3);

    const updatePayload: Partial<typeof trailersShipments.$inferInsert> = {
      waybillCode: input.waybillCode?.trim() || current.waybillCode,
      trailerNumber: input.trailerNumber?.trim() || current.trailerNumber,
      trailerPlate: input.trailerPlate?.trim() || current.trailerPlate,
      driverName: input.driverName?.trim() || current.driverName,
      driverPhone: input.driverPhone?.trim() || current.driverPhone,
      customerName: input.customerName?.trim() || current.customerName,
      customerPhone: input.customerPhone?.trim() || current.customerPhone,
      unloadingLocation:
        input.unloadingLocation?.trim() || current.unloadingLocation,
      cargoCategory: input.cargoCategory?.trim() || current.cargoCategory,
      bagsCount:
        input.bagsCount !== undefined
          ? Number(input.bagsCount)
          : current.bagsCount,
      weightTons: input.weightTons?.trim() || current.weightTons,
      dispatchDate: input.dispatchDate?.trim() || current.dispatchDate,
      etaDate: input.etaDate?.trim() || current.etaDate,
      basePurchaseCostOmr: basePurchase.toFixed(3),
      customsFeeAmount: '0.000', // No customs duty (0%)
      vatAmount: calculatedVatOmr, // 5% VAT strictly on base purchase cost
      clearanceFeesAed:
        input.clearanceFeesAed !== undefined
          ? Number(input.clearanceFeesAed).toFixed(2)
          : current.clearanceFeesAed,
      clearanceFeesOmr:
        input.clearanceFeesOmr !== undefined
          ? Number(input.clearanceFeesOmr).toFixed(3)
          : current.clearanceFeesOmr,
      otherExpensesOmr:
        input.otherExpensesOmr !== undefined
          ? Number(input.otherExpensesOmr).toFixed(3)
          : current.otherExpensesOmr,
      transportCostIndex:
        input.transportCostIndex !== undefined
          ? Number(input.transportCostIndex).toFixed(3)
          : current.transportCostIndex,
      salesAmountOmr:
        input.salesAmountOmr !== undefined
          ? Number(input.salesAmountOmr).toFixed(3)
          : current.salesAmountOmr,
      corridorSector: input.corridorSector?.trim() || current.corridorSector,
    };

    const result = await db
      .update(trailersShipments)
      .set(updatePayload)
      .where(eq(trailersShipments.id, id))
      .returning();

    return result[0];
  } catch (error) {
    console.error('Failed to update trailer full details:', error);
    throw error instanceof Error
      ? error
      : new Error('Failed to update trailer details.', { cause: error });
  }
}

// Create a New Rented Truck Shipment Record with Custom Numbers (No fixed defaults required)
export async function createRentedTrailerShipmentRecord(input: {
  waybillCode: string;
  trailerNumber: string;
  trailerPlate: string;
  driverName: string;
  driverPhone: string;
  customerName: string;
  customerPhone: string;
  unloadingLocation: string;
  cargoCategory: string;
  bagsCount: number;
  weightTons: string;
  basePurchaseCostOmr: string;
  clearanceFeesAed: string;
  clearanceFeesOmr: string;
  otherExpensesOmr: string;
  transportCostIndex: string;
  salesAmountOmr: string;
}) {
  try {
    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const basePurchase = Number(input.basePurchaseCostOmr || 3850);
    const vat5Pct = (basePurchase * 0.05).toFixed(3);

    const rows = await db
      .insert(trailersShipments)
      .values({
        waybillCode:
          input.waybillCode?.trim() ||
          `BOL-2026-${Date.now().toString().slice(-4)}`,
        trailerNumber:
          input.trailerNumber?.trim() ||
          `TR-${Date.now().toString().slice(-2)}`,
        trailerPlate: input.trailerPlate?.trim() || 'OM-RENTED-TR',
        driverName: input.driverName?.trim() || 'سائق شاحنة مستأجرة',
        driverPhone: input.driverPhone?.trim() || '+96899088000',
        customerName:
          input.customerName?.trim() || 'عميل معتمد — الإمارات العربية المتحدة',
        customerPhone: input.customerPhone?.trim() || '+96899088000',
        unloadingLocation:
          input.unloadingLocation?.trim() || 'الإمارات — موقع تفريغ العميل',
        cargoCategory:
          input.cargoCategory?.trim() || 'أعلاف بركات ومواد خام علفية',
        bagsCount: Number(input.bagsCount) || 500,
        weightTons: input.weightTons || '25.00',
        dispatchDate: nowStamp,
        etaDate: nowStamp,
        status: 'loading',
        loadingTime: nowStamp,
        inTransitTime: '—',
        atBorderTime: '—',
        unloadedTime: '—',
        paymentVoucherRef: '',
        paymentVoucherApproved: false,
        basePurchaseCostOmr: basePurchase.toFixed(3),
        customsFeeAmount: '0.000',
        vatAmount: vat5Pct,
        clearanceFeesAed: Number(input.clearanceFeesAed || 500).toFixed(2),
        clearanceFeesOmr: Number(input.clearanceFeesOmr || 52.5).toFixed(3),
        otherExpensesOmr: Number(input.otherExpensesOmr || 0).toFixed(3),
        transportCostIndex: Number(input.transportCostIndex || 350).toFixed(3),
        salesAmountOmr: Number(input.salesAmountOmr || 4950).toFixed(3),
        exportRegime: 'abudhabi_trader_license',
        gpsCoordinates: '23.6143° N, 58.5453° E',
        gpsLat: '23.614300',
        gpsLng: '58.545300',
        driverTrackingActive: false,
        corridorSector: 'رصيف التحميل — شاحنة مستأجرة مسجلة',
      })
      .returning();

    return rows[0];
  } catch (error) {
    console.error('Failed to create rented trailer shipment:', error);
    throw new Error('Failed to create rented trailer shipment.', {
      cause: error,
    });
  }
}

// Issue & Approve Border Customs Payment Voucher -> Unlocks Trailer Unloading Stage
// Enforces 0% Customs Duty, 5% VAT strictly on Base Purchase Cost, Clearance Fees (e.g. 500 AED -> OMR) + Receipt Expenses
export async function issueAndApproveBorderPaymentVoucher(input: {
  trailerId: number;
  waybillCode: string;
  partyName: string;
  bagsQty: number;
  weightTons: string;
  basePurchaseCostOmr?: string;
  customsDutyAmount?: string;
  vatAmount?: string;
  clearanceFeesAed?: string;
  clearanceFeesOmr?: string;
  otherExpensesOmr?: string;
  transportAmount: string;
  exchangeRateAedToOmr?: string;
  notes?: string;
}) {
  try {
    const existingRows = await db
      .select()
      .from(trailersShipments)
      .where(eq(trailersShipments.id, input.trailerId));
    const currentTrailer = existingRows[0];

    const basePurchase = Number(
      input.basePurchaseCostOmr ??
        currentTrailer?.basePurchaseCostOmr ??
        3850
    );
    // Strict tax rule: 0% customs duty, 5% VAT on base purchase goods cost only
    const vat5PctOmr = Number((basePurchase * 0.05).toFixed(3));
    const rateAedToOmr = Number(input.exchangeRateAedToOmr || 0.105);
    const clearanceAed = Number(
      input.clearanceFeesAed ?? currentTrailer?.clearanceFeesAed ?? 500
    );
    const clearanceOmr =
      input.clearanceFeesOmr !== undefined
        ? Number(input.clearanceFeesOmr)
        : Number((clearanceAed * rateAedToOmr).toFixed(3));
    const otherExpOmr = Number(
      input.otherExpensesOmr ?? currentTrailer?.otherExpensesOmr ?? 0
    );
    const transportOmr = Number(input.transportAmount || 350);

    const voucherNo = `PV-2026-${Date.now().toString().slice(-4)}`;
    // Total Border & Logistics Payment Voucher in OMR = 5% VAT on Base Goods + Clearance Fees (OMR) + Other Receipt Expenses (OMR) + Transport (OMR)
    const totalVoucherOmr = (
      vat5PctOmr +
      clearanceOmr +
      otherExpOmr +
      transportOmr
    ).toFixed(3);

    const createdVoucherRows = await db
      .insert(financialVouchers)
      .values({
        voucherNo,
        voucherType: 'PAYMENT_VOUCHER',
        linkedWaybillCode: input.waybillCode,
        partyName:
          input.partyName ||
          'إدارة المنفذ والتخليص الجمركي وضريبة القيمة المضافة والنقل',
        partyTaxTrn: '100258623600003',
        itemsDescription: `سند صرف المنفذ للشحنة (${input.waybillCode}): ضريبة قيمة مضافة 5% على البضاعة الأساسية (${vat5PctOmr.toFixed(
          3
        )} ر.ع) + رسوم جمركية (0.000 ر.ع معفاة) + تخليص وإفراج جمركي (${clearanceAed.toFixed(
          2
        )} درهم = ${clearanceOmr.toFixed(
          3
        )} ر.ع) + مصاريف إيصالات أخرى (${otherExpOmr.toFixed(
          3
        )} ر.ع) + أجرة النقل (${transportOmr.toFixed(3)} ر.ع)`,
        bagsQty: input.bagsQty || 500,
        weightTons: input.weightTons || '25.00',
        subtotalAmount: basePurchase.toFixed(3),
        customsDutyAmount: '0.000',
        vatAmount: vat5PctOmr.toFixed(3),
        clearanceFeesOmr: clearanceOmr.toFixed(3),
        otherExpensesOmr: otherExpOmr.toFixed(3),
        transportAmount: transportOmr.toFixed(3),
        totalAmount: totalVoucherOmr,
        currency: 'OMR',
        originalCurrency: 'AED',
        originalAmount: clearanceAed.toFixed(2),
        exchangeRateToOmr: rateAedToOmr.toFixed(5),
        bankTransferDetails:
          'سداد إلكتروني معتمد لضريبة القيمة المضافة 5% ومصاريف التخليص والإفراج الجمركي وأجرة النقل بالريال العماني — شركة بن كليلة العامري للتجارة والاستثمار ش.م.م',
        approvalStatus: 'APPROVED',
        issueDate: new Date().toISOString().slice(0, 10),
        notes:
          input.notes ||
          `تم اعتماد سند الصرف بالريال العماني (رسوم جمركية 0%، ضريبة قيمة مضافة 5% على قيمة الشراء الأساسية فقط، تخليص ${clearanceAed} درهم = ${clearanceOmr.toFixed(
            3
          )} ر.ع) وفتح قفل التفريغ.`,
      })
      .returning();

    const updatedTrailerRows = await db
      .update(trailersShipments)
      .set({
        paymentVoucherRef: voucherNo,
        paymentVoucherApproved: true,
        basePurchaseCostOmr: basePurchase.toFixed(3),
        customsFeeAmount: '0.000',
        vatAmount: vat5PctOmr.toFixed(3),
        clearanceFeesAed: clearanceAed.toFixed(2),
        clearanceFeesOmr: clearanceOmr.toFixed(3),
        otherExpensesOmr: otherExpOmr.toFixed(3),
        transportCostIndex: transportOmr.toFixed(3),
      })
      .where(eq(trailersShipments.id, input.trailerId))
      .returning();

    return {
      voucher: createdVoucherRows[0],
      trailer: updatedTrailerRows[0],
    };
  } catch (error) {
    console.error('Failed to issue border payment voucher:', error);
    throw new Error('Failed to issue and approve border payment voucher.', {
      cause: error,
    });
  }
}

export async function createFinancialVoucherRecord(input: {
  voucherType: string;
  linkedWaybillCode: string;
  partyName: string;
  partyTaxTrn?: string;
  itemsDescription: string;
  bagsQty: number;
  weightTons: string;
  subtotalAmount: string;
  customsDutyAmount?: string;
  vatAmount?: string;
  clearanceFeesOmr?: string;
  otherExpensesOmr?: string;
  transportAmount: string;
  originalCurrency?: string;
  originalAmount?: string;
  exchangeRateToOmr?: string;
  bankTransferDetails: string;
  notes: string;
}) {
  try {
    const prefix =
      input.voucherType === 'PURCHASE_INVOICE'
        ? 'PUR'
        : input.voucherType === 'SALES_INVOICE'
        ? 'SAL'
        : input.voucherType === 'PAYMENT_VOUCHER'
        ? 'PV'
        : input.voucherType === 'WAYBILL_BOL'
        ? 'BOL'
        : 'SET';
    const voucherNo = `${prefix}-2026-${Date.now().toString().slice(-4)}`;

    const sub = Number(input.subtotalAmount || 0);
    // Strict rule: 0% customs duty, 5% VAT on base purchase goods cost
    const vat5Pct =
      input.vatAmount !== undefined
        ? Number(input.vatAmount)
        : Number((sub * 0.05).toFixed(3));
    const clearanceOmr = Number(input.clearanceFeesOmr || 0);
    const otherExpOmr = Number(input.otherExpensesOmr || 0);
    const transportOmr = Number(input.transportAmount || 0);

    const totalAmount = (
      sub +
      vat5Pct +
      clearanceOmr +
      otherExpOmr +
      transportOmr
    ).toFixed(3);

    const rows = await db
      .insert(financialVouchers)
      .values({
        voucherNo,
        voucherType: input.voucherType,
        linkedWaybillCode: input.linkedWaybillCode,
        partyName: input.partyName,
        partyTaxTrn: input.partyTaxTrn || '100258623600003',
        itemsDescription: input.itemsDescription,
        bagsQty: input.bagsQty || 500,
        weightTons: input.weightTons || '25.00',
        subtotalAmount: sub.toFixed(3),
        customsDutyAmount: '0.000',
        vatAmount: vat5Pct.toFixed(3),
        clearanceFeesOmr: clearanceOmr.toFixed(3),
        otherExpensesOmr: otherExpOmr.toFixed(3),
        transportAmount: transportOmr.toFixed(3),
        totalAmount,
        currency: 'OMR',
        originalCurrency: input.originalCurrency || 'OMR',
        originalAmount: Number(input.originalAmount || sub).toFixed(2),
        exchangeRateToOmr: Number(input.exchangeRateToOmr || 1).toFixed(5),
        bankTransferDetails: input.bankTransferDetails,
        approvalStatus: 'APPROVED',
        issueDate: new Date().toISOString().slice(0, 10),
        notes: input.notes,
      })
      .returning();

    return rows[0];
  } catch (error) {
    console.error('Failed to create financial voucher:', error);
    throw new Error('Failed to create financial voucher record.', {
      cause: error,
    });
  }
}

export async function updateDriverLiveGpsRecord(
  waybillCode: string,
  lat: number,
  lng: number,
  corridorSector?: string
) {
  try {
    const formattedCoords = `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
    const updateData: Partial<typeof trailersShipments.$inferInsert> = {
      gpsCoordinates: formattedCoords,
      gpsLat: lat.toFixed(6),
      gpsLng: lng.toFixed(6),
      driverTrackingActive: true,
    };
    if (corridorSector) {
      updateData.corridorSector = corridorSector;
    }

    const rows = await db
      .update(trailersShipments)
      .set(updateData)
      .where(eq(trailersShipments.waybillCode, waybillCode))
      .returning();

    return rows[0];
  } catch (error) {
    console.error('Failed to update driver live GPS:', error);
    throw new Error('Failed to update driver live GPS coordinates.', {
      cause: error,
    });
  }
}

export async function createUaeCustomerRecord(input: {
  companyOrFarmName: string;
  contactPerson: string;
  phoneWhatsapp: string;
  email: string;
  emirateRegion: string;
  unloadingAddress: string;
  taxTrn: string;
  preferredProducts: string;
}) {
  try {
    const customerCode = `UAE-CUST-${Date.now().toString().slice(-3)}`;
    const rows = await db
      .insert(uaeCustomers)
      .values({
        customerCode,
        companyOrFarmName: input.companyOrFarmName,
        contactPerson: input.contactPerson,
        phoneWhatsapp: input.phoneWhatsapp,
        email: input.email || 'ps@benkalilaalamri.com',
        emirateRegion: input.emirateRegion,
        unloadingAddress: input.unloadingAddress,
        taxTrn: input.taxTrn || '100258623600003',
        preferredProducts: input.preferredProducts,
        activeWaybillCode: 'BOL-2026-9901',
        activeInvoiceNo: 'SAL-2026-601',
        isApprovedProtected: true,
      })
      .returning();

    return rows[0];
  } catch (error) {
    console.error('Failed to create UAE customer:', error);
    throw new Error('Failed to create UAE customer record.', { cause: error });
  }
}

export async function updateWarehouseStockRecord(
  id: number,
  availableBags: number,
  reservedBags: number,
  inTransitBags: number,
  lastMovementType: string,
  lastMovementQty: number
) {
  try {
    const result = await db
      .update(warehouseInventory)
      .set({
        availableBags: Math.max(0, availableBags),
        reservedBags: Math.max(0, reservedBags),
        inTransitBags: Math.max(0, inTransitBags),
        lastMovementType,
        lastMovementQty,
        updatedAt: new Date(),
      })
      .where(eq(warehouseInventory.id, id))
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to update warehouse inventory:', error);
    throw new Error('Failed to update warehouse inventory record.', {
      cause: error,
    });
  }
}

// Safe Shipping Cycle Re-Initialization (Preserves Approved UAE Customers & Inventory Catalog)
export async function resetShippingCyclePreservingCustomers() {
  try {
    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const allTrailers = await db.select().from(trailersShipments);

    const updatedTrailers = [];
    for (const tr of allTrailers) {
      const rows = await db
        .update(trailersShipments)
        .set({
          status: 'loading',
          loadingTime: nowStamp,
          inTransitTime: '—',
          atBorderTime: '—',
          unloadedTime: '—',
          paymentVoucherRef: '',
          paymentVoucherApproved: false,
          driverTrackingActive: false,
          gpsCoordinates: '23.6143° N, 58.5453° E',
          gpsLat: '23.614300',
          gpsLng: '58.545300',
          corridorSector: 'رصيف التحميل المباشر — دورة شحن جديدة',
        })
        .where(eq(trailersShipments.id, tr.id))
        .returning();
      if (rows[0]) updatedTrailers.push(rows[0]);
    }

    return updatedTrailers;
  } catch (error) {
    console.error('Failed to reset shipping cycle:', error);
    throw new Error('Failed to safely reset shipping cycle.', { cause: error });
  }
}
