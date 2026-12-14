/**
 * Phase 0 & Phase 5 Security Rules Verification Suite (Dirty Dozen Payloads)
 * Validates that all 12 adversarial payloads defined in security_spec.md are rejected.
 */

export interface SecurityTestCase {
  id: string;
  title: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: {
    uid: string;
    email?: string;
    email_verified?: boolean;
  } | null;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const dirtyDozenSecurityCases: SecurityTestCase[] = [
  {
    id: 'DD-01',
    title: 'Identity Spoofing on RFQ Create',
    collectionPath: '/rfq_orders/ord_1',
    operation: 'create',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    payload: { customerUid: 'user_B', status: 'pending' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    title: 'Unverified Email Admin Spoof',
    collectionPath: '/catalog_configs/main',
    operation: 'create',
    auth: {
      uid: 'attacker_1',
      email: 'barikalaamri80@gmail.com',
      email_verified: false,
    },
    payload: { companyNameAr: 'Hacked' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    title: 'Shadow / Ghost Field Injection on Order Create',
    collectionPath: '/rfq_orders/ord_1',
    operation: 'create',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    payload: {
      orderRef: 'RFQ-2026-001',
      customerUid: 'user_A',
      isApprovedByAdmin: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    title: 'Path ID Poisoning',
    collectionPath: '/rfq_orders/invalid$id$with$symbols',
    operation: 'create',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    payload: { customerUid: 'user_A' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    title: 'Denial-of-Wallet Oversized String',
    collectionPath: '/rfq_orders/ord_1',
    operation: 'create',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    payload: {
      customerUid: 'user_A',
      itemsSummary: 'X'.repeat(20000),
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    title: 'State Shortcutting on Create',
    collectionPath: '/rfq_orders/ord_1',
    operation: 'create',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    payload: {
      customerUid: 'user_A',
      status: 'confirmed',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    title: 'Terminal State Mutation by Non-Admin',
    collectionPath: '/rfq_orders/ord_delivered',
    operation: 'update',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    payload: {
      status: 'cancelled',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    title: 'Immutable Field Tampering on Update',
    collectionPath: '/rfq_orders/ord_1',
    operation: 'update',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    payload: {
      customerUid: 'user_B',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    title: 'Timestamp Forgery on Create',
    collectionPath: '/rfq_orders/ord_1',
    operation: 'create',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    payload: {
      customerUid: 'user_A',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    title: 'Unauthorized Cross-Tenant Order Read',
    collectionPath: '/rfq_orders/ord_owned_by_B',
    operation: 'get',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    title: 'Self-Assigned Admin Privilege Escalation',
    collectionPath: '/admins/user_A',
    operation: 'create',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    payload: {
      uid: 'user_A',
      label: 'Fake Admin',
      addedByUid: 'user_A',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    title: 'Value Poisoning on Update',
    collectionPath: '/rfq_orders/ord_1',
    operation: 'update',
    auth: { uid: 'user_A', email: 'farmA@example.com', email_verified: true },
    payload: {
      status: 'hacked_invalid_enum',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
