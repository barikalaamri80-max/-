import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. Users & RBAC Table (Firebase Auth UID Linked)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  role: text('role').notNull().default('command_operator'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 2. Five Independent Export Trailers, Procedural Stages (Zero Color Indicators), Timestamps, Border Voucher Lock & Live GPS
export const trailersShipments = pgTable('trailers_shipments', {
  id: serial('id').primaryKey(),
  waybillCode: text('waybill_code').notNull().unique(),
  trailerNumber: text('trailer_number').notNull(), // TR-01 .. TR-05
  trailerPlate: text('trailer_plate').notNull(),
  driverName: text('driver_name').notNull(),
  driverPhone: text('driver_phone').notNull(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  unloadingLocation: text('unloading_location').notNull(),
  cargoCategory: text('cargo_category').notNull(),
  bagsCount: integer('bags_count').notNull(),
  weightTons: numeric('weight_tons', { precision: 10, scale: 2 }).notNull(),
  dispatchDate: text('dispatch_date').notNull(),
  etaDate: text('eta_date').notNull(),
  // Procedural Stage: 'loading' (قيد التحميل) | 'in_transit' (في الطريق) | 'at_border' (عند المنفذ) | 'unloaded' (تم التفريغ)
  status: text('status').notNull().default('loading'),
  loadingTime: text('loading_time').notNull().default('—'),
  inTransitTime: text('in_transit_time').notNull().default('—'),
  atBorderTime: text('at_border_time').notNull().default('—'),
  unloadedTime: text('unloaded_time').notNull().default('—'),
  // Mandatory Border Customs Payment Voucher Lock & Accurate OMR Financial Accounting
  paymentVoucherRef: text('payment_voucher_ref').notNull().default(''),
  paymentVoucherApproved: boolean('payment_voucher_approved')
    .notNull()
    .default(false),
  basePurchaseCostOmr: numeric('base_purchase_cost_omr', {
    precision: 12,
    scale: 3,
  })
    .notNull()
    .default('3850.000'),
  customsFeeAmount: numeric('customs_fee_amount', {
    precision: 10,
    scale: 3,
  })
    .notNull()
    .default('0.000'), // 0% Customs Duty
  vatAmount: numeric('vat_amount', { precision: 10, scale: 3 })
    .notNull()
    .default('192.500'), // 5% VAT strictly on Base Purchase Cost
  clearanceFeesAed: numeric('clearance_fees_aed', {
    precision: 10,
    scale: 2,
  })
    .notNull()
    .default('500.00'), // e.g. 500 AED Clearance & Release fee
  clearanceFeesOmr: numeric('clearance_fees_omr', {
    precision: 10,
    scale: 3,
  })
    .notNull()
    .default('52.500'), // Converted to OMR automatically
  otherExpensesOmr: numeric('other_expenses_omr', {
    precision: 10,
    scale: 3,
  })
    .notNull()
    .default('0.000'),
  transportCostIndex: numeric('transport_cost_index', {
    precision: 10,
    scale: 3,
  })
    .notNull()
    .default('350.000'),
  salesAmountOmr: numeric('sales_amount_omr', {
    precision: 12,
    scale: 3,
  })
    .notNull()
    .default('4950.000'),
  exportRegime: text('export_regime').notNull(),
  gpsCoordinates: text('gps_coordinates').notNull(),
  gpsLat: numeric('gps_lat', { precision: 10, scale: 6 })
    .notNull()
    .default('23.614328'),
  gpsLng: numeric('gps_lng', { precision: 10, scale: 6 })
    .notNull()
    .default('58.545284'),
  driverTrackingActive: boolean('driver_tracking_active')
    .notNull()
    .default(false),
  corridorSector: text('corridor_sector').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 3. Warehouse & Categorized Inventory Matrix (Barakat Feeds + Raw Materials, Protected Against Deletion)
export const warehouseInventory = pgTable('warehouse_inventory', {
  id: serial('id').primaryKey(),
  skuCode: text('sku_code').notNull().unique(),
  zoneName: text('zone_name').notNull(),
  categoryTitle: text('category_title').notNull(),
  productGroup: text('product_group').notNull().default('barakat_feeds'), // 'barakat_poultry' | 'barakat_livestock' | 'raw_materials' | 'supplements'
  availableBags: integer('available_bags').notNull(),
  reservedBags: integer('reserved_bags').notNull(),
  inTransitBags: integer('in_transit_bags').notNull(),
  reorderThresholdBags: integer('reorder_threshold_bags').notNull(),
  lastMovementType: text('last_movement_type').notNull(),
  lastMovementQty: integer('last_movement_qty').notNull(),
  isDeletionLocked: boolean('is_deletion_locked').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 4. Financial Cycle & Official Printable A4 Accounting Vouchers (Purchase Invoice, Sales Invoice, Customs Payment Voucher, Settlement)
export const financialVouchers = pgTable('financial_vouchers', {
  id: serial('id').primaryKey(),
  voucherNo: text('voucher_no').notNull().unique(),
  voucherType: text('voucher_type').notNull(), // 'PURCHASE_INVOICE' | 'SALES_INVOICE' | 'PAYMENT_VOUCHER' | 'WAYBILL_BOL' | 'FINANCIAL_SETTLEMENT'
  linkedWaybillCode: text('linked_waybill_code').notNull(),
  partyName: text('party_name').notNull(),
  partyTaxTrn: text('party_tax_trn').notNull().default('100258623600003'),
  itemsDescription: text('items_description').notNull(),
  bagsQty: integer('bags_qty').notNull().default(500),
  weightTons: numeric('weight_tons', { precision: 10, scale: 2 })
    .notNull()
    .default('25.00'),
  subtotalAmount: numeric('subtotal_amount', { precision: 12, scale: 3 })
    .notNull()
    .default('3850.000'),
  customsDutyAmount: numeric('customs_duty_amount', { precision: 10, scale: 3 })
    .notNull()
    .default('0.000'), // 0% Customs Duty
  vatAmount: numeric('vat_amount', { precision: 10, scale: 3 })
    .notNull()
    .default('192.500'), // 5% VAT strictly on Base Goods Purchase Value
  clearanceFeesOmr: numeric('clearance_fees_omr', { precision: 10, scale: 3 })
    .notNull()
    .default('52.500'), // e.g. 500 AED = 52.500 OMR
  otherExpensesOmr: numeric('other_expenses_omr', { precision: 10, scale: 3 })
    .notNull()
    .default('0.000'),
  transportAmount: numeric('transport_amount', { precision: 10, scale: 3 })
    .notNull()
    .default('350.000'),
  totalAmount: numeric('total_amount', { precision: 12, scale: 3 })
    .notNull()
    .default('4445.000'),
  currency: text('currency').notNull().default('OMR'),
  originalCurrency: text('original_currency').notNull().default('OMR'),
  originalAmount: numeric('original_amount', { precision: 12, scale: 2 })
    .notNull()
    .default('0.00'),
  exchangeRateToOmr: numeric('exchange_rate_to_omr', { precision: 10, scale: 5 })
    .notNull()
    .default('1.00000'),
  bankTransferDetails: text('bank_transfer_details').notNull(),
  approvalStatus: text('approval_status').notNull().default('APPROVED'), // 'APPROVED' | 'PENDING'
  issueDate: text('issue_date').notNull(),
  notes: text('notes').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 5. UAE Approved Customers & Farms Database (Protected from Accidental Deletion + 1-Click WhatsApp Notifications)
export const uaeCustomers = pgTable('uae_customers', {
  id: serial('id').primaryKey(),
  customerCode: text('customer_code').notNull().unique(),
  companyOrFarmName: text('company_or_farm_name').notNull(),
  contactPerson: text('contact_person').notNull(),
  phoneWhatsapp: text('phone_whatsapp').notNull(),
  email: text('email').notNull().default('ps@benkalilaalamri.com'),
  emirateRegion: text('emirate_region').notNull(), // 'سويحان - أبوظبي' | 'العين - الوقن' | 'أبوظبي - الظفرة' | 'دبي والشارقة'
  unloadingAddress: text('unloading_address').notNull(),
  taxTrn: text('tax_trn').notNull().default('100258623600003'),
  preferredProducts: text('preferred_products').notNull(),
  activeWaybillCode: text('active_waybill_code').notNull().default('BOL-2026-9901'),
  activeInvoiceNo: text('active_invoice_no').notNull().default('INV-SAL-2026-101'),
  isApprovedProtected: boolean('is_approved_protected').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// 6. Legacy Financial Ledger Table (Retained for Export Channel Comparison)
export const financialLedger = pgTable('financial_ledger', {
  id: serial('id').primaryKey(),
  ledgerRef: text('ledger_ref').notNull().unique(),
  operationTitle: text('operation_title').notNull(),
  exportChannel: text('export_channel').notNull(),
  totalPurchasesIndex: numeric('total_purchases_index', {
    precision: 12,
    scale: 2,
  }).notNull(),
  landedBagUnitIndex: numeric('landed_bag_unit_index', {
    precision: 10,
    scale: 2,
  }).notNull(),
  agreedMarginPct: numeric('agreed_margin_pct', {
    precision: 5,
    scale: 2,
  }).notNull(),
  taxAndCustomsIndex: numeric('tax_and_customs_index', {
    precision: 10,
    scale: 2,
  }).notNull(),
  receivablesStatus: text('receivables_status').notNull(),
  complianceNotes: text('compliance_notes').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 7. Central Document Library & Regulatory Archive
export const documentsArchive = pgTable('documents_archive', {
  id: serial('id').primaryKey(),
  docCode: text('doc_code').notNull().unique(),
  titleAr: text('title_ar').notNull(),
  titleEn: text('title_en').notNull(),
  docCategory: text('doc_category').notNull(),
  linkedOperationRef: text('linked_operation_ref').notNull(),
  distributorMoqBags: integer('distributor_moq_bags').notNull(),
  deliveryUnloadingRule: text('delivery_unloading_rule').notNull(),
  marginGovernancePolicy: text('margin_governance_policy').notNull(),
  verificationBadge: text('verification_badge').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 8. Execution Roadmap & Daily Operational Workflow Cycle
export const executionOpsCycles = pgTable('execution_ops_cycles', {
  id: serial('id').primaryKey(),
  cycleCode: text('cycle_code').notNull().unique(),
  trackType: text('track_type').notNull(),
  stageOrder: integer('stage_order').notNull(),
  titleAr: text('title_ar').notNull(),
  titleEn: text('title_en').notNull(),
  kpiMetric: text('kpi_metric').notNull(),
  completionPct: integer('completion_pct').notNull(),
  assignedUnit: text('assigned_unit').notNull(),
  status: text('status').notNull().default('active'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const usersRelations = relations(users, () => ({}));
