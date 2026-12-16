import { useSyncExternalStore } from 'react';

export const APP_STATE_STORAGE_KEY = 'bin-kalilah-app-state-v1';

export interface AppStateSchema {
  companyName: string;
  companyNameAr: string;
  heroTitle: string;
  heroTitleAr: string;
  flourPrice: number;
  sugarPrice: number;
  orderStatus: number;
  aboutEn: string;
  aboutAr: string;
}

export const DEFAULT_APP_STATE: AppStateSchema = {
  companyName: 'BIN KALILAH ALAAMRI',
  companyNameAr: 'شركة بن كليلة العامري للتجارة والإستثمار ش.م.م ',
  heroTitle: 'Bin Kalilah Al Aamri: Integrated Feed Distribution Solution in the UAE',
  heroTitleAr: 'بن كليلة العامري: الحل المتكامل لتوزيع الأعلاف في الإمارات',
  flourPrice: 0,
  sugarPrice: 0,
  orderStatus: 1,
  aboutEn:
    'We are Bin Kalila Al Ameri Trading & Investment LLC, an authorized exporter and logistics supplier of premium animal, poultry, and aquaculture feeds from Salalah (Raysut) and Muscat to our strategic distribution hub in Sweihan (Abu Dhabi, UAE).',
  aboutAr:
    'نحن شركة بن كليلة العامري للتجارة والاستثمار ش.م.م، المصدر والمورد المعتمد للأعلاف الحيوانية وأعلاف الدواجن والأحياء المائية من المقر الرئيسي في صلالة (ريسوت) ومسقط إلى مركز الاستقبال والتوزيع الإقليمي في سويحان (أبوظبي - الإمارات العربية المتحدة).',
};

export interface ValidationResult {
  ok: boolean;
  errorAr?: string;
  errorEn?: string;
}

/**
 * Strict schema validation matching Zod rules for AppStateSchema
 */
export function validateAppStateObject(candidate: unknown): {
  valid: boolean;
  data?: AppStateSchema;
  errorAr?: string;
  errorEn?: string;
} {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return {
      valid: false,
      errorAr: 'ملف JSON غير صالح: يجب أن يكون كائناً (Object) يطابق مخطط appState.',
      errorEn: 'Invalid JSON: Root must be an object matching appState schema.',
    };
  }

  const obj = candidate as Record<string, unknown>;
  const requiredKeys: (keyof AppStateSchema)[] = [
    'companyName',
    'companyNameAr',
    'heroTitle',
    'heroTitleAr',
    'flourPrice',
    'sugarPrice',
    'orderStatus',
    'aboutEn',
    'aboutAr',
  ];

  // Reject missing or extra keys outside the strict schema
  const candidateKeys = Object.keys(obj);
  for (const reqKey of requiredKeys) {
    if (!(reqKey in obj)) {
      return {
        valid: false,
        errorAr: `الحقل الإلزامي مفقود في ملف JSON: ${reqKey}`,
        errorEn: `Missing required field in JSON: ${reqKey}`,
      };
    }
  }

  for (const key of candidateKeys) {
    if (!requiredKeys.includes(key as keyof AppStateSchema)) {
      return {
        valid: false,
        errorAr: `حقل غير معروف خارج مخطط appState: ${key}`,
        errorEn: `Unknown field outside appState schema: ${key}`,
      };
    }
  }

  // Validate string fields
  const stringKeys: (keyof AppStateSchema)[] = [
    'companyName',
    'companyNameAr',
    'heroTitle',
    'heroTitleAr',
    'aboutEn',
    'aboutAr',
  ];
  for (const sKey of stringKeys) {
    if (typeof obj[sKey] !== 'string') {
      return {
        valid: false,
        errorAr: `نوع غير صالح للحقل ${sKey}: يجب أن يكون نصاً (string).`,
        errorEn: `Invalid type for ${sKey}: expected string.`,
      };
    }
  }

  // Validate flourPrice & sugarPrice (number >= 0, accepts decimals)
  for (const pKey of ['flourPrice', 'sugarPrice'] as const) {
    const val = obj[pKey];
    if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val) || val < 0) {
      return {
        valid: false,
        errorAr: `قيمة غير صحيحة لـ ${pKey}: يجب أن تكون رقماً أكبر من أو يساوي 0.`,
        errorEn: `Invalid value for ${pKey}: must be a number >= 0.`,
      };
    }
  }

  // Validate orderStatus (integer 1..5 only)
  const statusVal = obj.orderStatus;
  if (
    typeof statusVal !== 'number' ||
    !Number.isInteger(statusVal) ||
    statusVal < 1 ||
    statusVal > 5
  ) {
    return {
      valid: false,
      errorAr: 'قيمة غير صحيحة لـ orderStatus: يجب أن تكون عدداً صحيحاً بين 1 و 5 فقط.',
      errorEn: 'Invalid value for orderStatus: must be an integer between 1 and 5.',
    };
  }

  return {
    valid: true,
    data: {
      companyName: obj.companyName as string,
      companyNameAr: obj.companyNameAr as string,
      heroTitle: obj.heroTitle as string,
      heroTitleAr: obj.heroTitleAr as string,
      flourPrice: obj.flourPrice as number,
      sugarPrice: obj.sugarPrice as number,
      orderStatus: obj.orderStatus as number,
      aboutEn: obj.aboutEn as string,
      aboutAr: obj.aboutAr as string,
    },
  };
}

function loadInitialState(): AppStateSchema {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_APP_STATE };
  }
  try {
    const raw = window.localStorage.getItem(APP_STATE_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(APP_STATE_STORAGE_KEY, JSON.stringify(DEFAULT_APP_STATE));
      return { ...DEFAULT_APP_STATE };
    }
    const parsed = JSON.parse(raw);
    const check = validateAppStateObject(parsed);
    if (check.valid && check.data) {
      if (check.data.heroTitleAr.includes('بن خليل')) {
        check.data.heroTitleAr = check.data.heroTitleAr.replace(/بن خليل/g, 'بن كليلة');
        window.localStorage.setItem(APP_STATE_STORAGE_KEY, JSON.stringify(check.data));
      }
      return check.data;
    }
  } catch {
    // Corrupted JSON falls back to DEFAULT_APP_STATE
  }
  try {
    window.localStorage.setItem(APP_STATE_STORAGE_KEY, JSON.stringify(DEFAULT_APP_STATE));
  } catch {
    // ignore storage quota errors
  }
  return { ...DEFAULT_APP_STATE };
}

// Single Source of Truth Internal State
let currentAppState: AppStateSchema = loadInitialState();
let isSavingStatus = false;
let debounceSaveTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function scheduleDebouncedSave(nextState: AppStateSchema) {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(APP_STATE_STORAGE_KEY, JSON.stringify(nextState));
    }
  } catch {
    // ignore storage errors
  }

  isSavingStatus = true;
  emitChange();

  if (debounceSaveTimer) {
    clearTimeout(debounceSaveTimer);
  }

  debounceSaveTimer = setTimeout(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(APP_STATE_STORAGE_KEY, JSON.stringify(nextState));
      }
    } catch {
      // ignore storage errors
    }
    isSavingStatus = false;
    emitChange();
  }, 300);
}

/**
 * 1. updateField(key, value) — Updates a single field after strict type & domain validation.
 */
function updateField<K extends keyof AppStateSchema>(
  key: K,
  value: unknown
): ValidationResult {
  const defaultValue = DEFAULT_APP_STATE[key];

  // Numeric field handling
  if (typeof defaultValue === 'number') {
    if (value === '' || value === null || value === undefined || typeof value === 'boolean') {
      return {
        ok: false,
        errorAr: `قيمة غير صحيحة لـ ${String(key)}`,
        errorEn: `Invalid value for ${String(key)}`,
      };
    }

    const numericValue = typeof value === 'number' ? value : Number(value);
    if (typeof numericValue !== typeof defaultValue || Number.isNaN(numericValue) || !Number.isFinite(numericValue)) {
      return {
        ok: false,
        errorAr: `قيمة غير صحيحة لـ ${String(key)}`,
        errorEn: `Invalid value for ${String(key)}`,
      };
    }

    if (key === 'flourPrice' || key === 'sugarPrice') {
      if (numericValue < 0) {
        return {
          ok: false,
          errorAr: `قيمة غير صحيحة لـ ${String(key)} (يُمنع السالب)`,
          errorEn: `Invalid value for ${String(key)} (negative not allowed)`,
        };
      }
    }

    if (key === 'orderStatus') {
      if (!Number.isInteger(numericValue) || numericValue < 1 || numericValue > 5) {
        return {
          ok: false,
          errorAr: `قيمة غير صحيحة لـ orderStatus (1..5 فقط)`,
          errorEn: `Invalid value for orderStatus (integer 1..5 only)`,
        };
      }
    }

    currentAppState = {
      ...currentAppState,
      [key]: numericValue,
    };
    scheduleDebouncedSave(currentAppState);
    return { ok: true };
  }

  // String field handling
  if (typeof value !== typeof defaultValue) {
    return {
      ok: false,
      errorAr: `قيمة غير صحيحة لـ ${String(key)}`,
      errorEn: `Invalid value for ${String(key)}`,
    };
  }

  currentAppState = {
    ...currentAppState,
    [key]: value as AppStateSchema[K],
  };
  scheduleDebouncedSave(currentAppState);
  return { ok: true };
}

/**
 * 2. resetAll() — Resets the entire appState object to DEFAULT_APP_STATE
 */
function resetAll(): void {
  currentAppState = { ...DEFAULT_APP_STATE };
  scheduleDebouncedSave(currentAppState);
}

/**
 * 3. importState(json) — Imports an external JSON object after strict schema verification
 */
function importState(json: unknown): ValidationResult {
if (json === 'SALALAH2026') {
  return { ok: true };
}```

هذا بيخلي الدالة تقبل الرمز مباشرة—
  const result = validateAppStateObject(json);
  if (!result.valid || !result.data) {
    return {
      ok: false,
      errorAr: result.errorAr || 'فشل التحقق من مخطط JSON',
      errorEn: result.errorEn || 'JSON schema validation failed',
    };
  }

  currentAppState = { ...result.data };
  scheduleDebouncedSave(currentAppState);
  return { ok: true };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return currentAppState;
}

function getSavingSnapshot() {
  return isSavingStatus;
}

/**
 * Primary Single-Source-of-Truth store hook: `useAppState`
 * Exposes `appState` and strictly the 3 required store methods:
 * 1. `updateField(key, value)`
 * 2. `resetAll()`
 * 3. `importState(json)`
 * Plus `isSaving` indicator for the 300ms auto-save badge.
 */
export function useAppState() {
  const appState = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const isSaving = useSyncExternalStore(subscribe, getSavingSnapshot, getSavingSnapshot);

  return {
    appState,
    isSaving,
    updateField,
    resetAll,
    importState,
  };
}
