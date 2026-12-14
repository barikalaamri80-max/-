/**
 * Zero-dependency IndexedDB storage for Bin Kalilah Al-Amri Trading & Investment LLC
 * Preserves 100% original resolution for:
 * 1. Official Corporate Seal Logo
 * 2. Per-product authentic bag photography (auto/manual cropped in Smart Bag Studio)
 * 3. Per-category interactive animated background scenes (8 categories)
 * 4. Glass transparency & background clarity settings
 * 5. Newly added custom products from the Owner Portal
 */

const DB_NAME = 'AegisMediaDB_v1';
const DB_VERSION = 1;
const STORE_NAME = 'media_assets';

const BRAND_LOGO_KEY = 'bka_official_logo_highres_v3';
const PRODUCT_IMAGE_PREFIX = 'bka_product_image::';
const CATEGORY_BG_PREFIX = 'bka_category_bg::';
const VISUAL_SETTINGS_KEY = 'bka_visual_glass_settings_v1';
const CUSTOM_PRODUCTS_KEY = 'bka_custom_catalog_items_v1';

export type AegisCategoryFilterKey =
  | 'ALL'
  | 'CATTLE'
  | 'CAMELS'
  | 'SHEEP_GOATS'
  | 'POULTRY'
  | 'BIRDS'
  | 'AQUACULTURE'
  | 'GRAINS_GENERAL';

export interface AegisGlassAndBgSettings {
  glassOpacityPct: number; // 8 to 24 (default 10)
  glassBlurPx: number; // 8 to 24 (default 12)
  bgDimOpacityPct: number; // 10 to 45 (default 18)
  particlesEnabled: boolean;
  kenBurnsEnabled: boolean;
}

export const DEFAULT_GLASS_AND_BG_SETTINGS: AegisGlassAndBgSettings = {
  glassOpacityPct: 10,
  glassBlurPx: 12,
  bgDimOpacityPct: 18,
  particlesEnabled: true,
  kenBurnsEnabled: true,
};

export const DEFAULT_CATEGORY_BACKGROUNDS: Record<
  AegisCategoryFilterKey,
  {
    key: AegisCategoryFilterKey;
    labelAr: string;
    labelEn: string;
    subtitleAr: string;
    defaultImgUrl: string;
  }
> = {
  ALL: {
    key: 'ALL',
    labelAr: 'الكل',
    labelEn: 'All Feeds',
    subtitleAr: 'صوامع الحبوب والمزارع الخضراء وأسطول التوريد البري المباشر',
    defaultImgUrl: '/assets/exact_ref/hero_split_bg_clean.jpg',
  },
  CATTLE: {
    key: 'CATTLE',
    labelAr: 'الأبقار',
    labelEn: 'Cattle & Dairy',
    subtitleAr: 'مشهد احترافي لمزارع الأبقار الحلوب والمراعي الخضراء (إدرار الحليب والتسمين)',
    defaultImgUrl: '/src/assets/images/sector_holstein_dairy_cow_4k_1796286158345.jpg',
  },
  CAMELS: {
    key: 'CAMELS',
    labelAr: 'الإبل',
    labelEn: 'Camels',
    subtitleAr: 'مشهد صحراوي عُماني وظفاري فاخر مع الإبل وأسطول التوريد البري',
    defaultImgUrl: '/assets/aistudio/1741136747984_39927a31.jpg',
  },
  SHEEP_GOATS: {
    key: 'SHEEP_GOATS',
    labelAr: 'الأغنام والماعز',
    labelEn: 'Sheep & Goats',
    subtitleAr: 'مراعٍ جبلية خضراء وقطعان الأغنام والماعز وتغذية المراعي الطبيعية',
    defaultImgUrl: '/src/assets/images/sector_white_sheep_pasture_4k_1796286159053.jpg',
  },
  POULTRY: {
    key: 'POULTRY',
    labelAr: 'الدواجن',
    labelEn: 'Poultry',
    subtitleAr: 'مزرعة دواجن حديثة بإضاءة دافئة لبرامج البادي والنامي والناهي والبياض',
    defaultImgUrl: '/src/assets/images/poultry_broiler_farm_1774659029377.jpg',
  },
  BIRDS: {
    key: 'BIRDS',
    labelAr: 'الطيور',
    labelEn: 'Birds & Aviary',
    subtitleAr: 'خلفية طبيعية مشرقة لأعلاف الحمام وطيور السباق والزينة والخلطات المنقاة',
    defaultImgUrl: '/assets/aistudio/file_00000000ece86230941b3df27742fa99_95afb570.png',
  },
  AQUACULTURE: {
    key: 'AQUACULTURE',
    labelAr: 'الأسماك والروبيان',
    labelEn: 'Fish & Shrimp',
    subtitleAr: 'أعماق بحرية صافية وزرقاء تفاعلية لأعلاف الاستزراع السمكي والروبيان',
    defaultImgUrl: '/src/assets/images/aquaculture_fish_1774659030258.jpg',
  },
  GRAINS_GENERAL: {
    key: 'GRAINS_GENERAL',
    labelAr: 'الحبوب والأعلاف العامة',
    labelEn: 'Grains & General Feeds',
    subtitleAr: 'صوامع الحبوب، النخالة، الشعير، البرسيم، والأملاح المعدنية ومزارع الأعلاف',
    defaultImgUrl: '/src/assets/images/hero_silos_alfalfa_4k_1796286155241.jpg',
  },
};

function openAegisMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment.'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export function readFileAsHighResDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('FileReader did not produce a valid DataURL string.'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export async function saveBrandLogoToIndexedDB(dataUrl: string): Promise<void> {
  const db = await openAegisMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(dataUrl, BRAND_LOGO_KEY);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(new CustomEvent('aegis-indexeddb-updated', { detail: { type: 'logo' } }));
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getBrandLogoFromIndexedDB(): Promise<string | null> {
  try {
    const db = await openAegisMediaDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(BRAND_LOGO_KEY);
      req.onsuccess = () => {
        db.close();
        resolve(typeof req.result === 'string' && req.result.length > 0 ? req.result : null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function resetBrandLogoInIndexedDB(): Promise<void> {
  const db = await openAegisMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(BRAND_LOGO_KEY);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(new CustomEvent('aegis-indexeddb-updated', { detail: { type: 'logo' } }));
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function saveProductImageToIndexedDB(sku: string, dataUrl: string): Promise<void> {
  const db = await openAegisMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(dataUrl, `${PRODUCT_IMAGE_PREFIX}${sku}`);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(
        new CustomEvent('aegis-indexeddb-updated', { detail: { type: 'product', sku } })
      );
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function deleteProductImageFromIndexedDB(sku: string): Promise<void> {
  const db = await openAegisMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(`${PRODUCT_IMAGE_PREFIX}${sku}`);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(
        new CustomEvent('aegis-indexeddb-updated', { detail: { type: 'product', sku } })
      );
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getAllProductImagesFromIndexedDB(): Promise<Record<string, string>> {
  try {
    const db = await openAegisMediaDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const keysReq = store.getAllKeys();
      const valsReq = store.getAll();

      tx.oncomplete = () => {
        db.close();
        const result: Record<string, string> = {};
        const keys = keysReq.result || [];
        const vals = valsReq.result || [];
        for (let i = 0; i < keys.length; i++) {
          const k = String(keys[i]);
          if (k.startsWith(PRODUCT_IMAGE_PREFIX) && typeof vals[i] === 'string') {
            const sku = k.slice(PRODUCT_IMAGE_PREFIX.length);
            result[sku] = vals[i];
          }
        }
        resolve(result);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    return {};
  }
}

export async function saveCategoryBgToIndexedDB(
  category: AegisCategoryFilterKey,
  dataUrl: string
): Promise<void> {
  const db = await openAegisMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(dataUrl, `${CATEGORY_BG_PREFIX}${category}`);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(
        new CustomEvent('aegis-indexeddb-updated', { detail: { type: 'category_bg', category } })
      );
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function resetCategoryBgInIndexedDB(
  category: AegisCategoryFilterKey
): Promise<void> {
  const db = await openAegisMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(`${CATEGORY_BG_PREFIX}${category}`);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(
        new CustomEvent('aegis-indexeddb-updated', { detail: { type: 'category_bg', category } })
      );
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getAllCategoryBgsFromIndexedDB(): Promise<
  Partial<Record<AegisCategoryFilterKey, string>>
> {
  try {
    const db = await openAegisMediaDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const keysReq = store.getAllKeys();
      const valsReq = store.getAll();

      tx.oncomplete = () => {
        db.close();
        const result: Partial<Record<AegisCategoryFilterKey, string>> = {};
        const keys = keysReq.result || [];
        const vals = valsReq.result || [];
        for (let i = 0; i < keys.length; i++) {
          const k = String(keys[i]);
          if (k.startsWith(CATEGORY_BG_PREFIX) && typeof vals[i] === 'string') {
            const cat = k.slice(CATEGORY_BG_PREFIX.length) as AegisCategoryFilterKey;
            result[cat] = vals[i];
          }
        }
        resolve(result);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    return {};
  }
}

export async function saveGlassAndBgSettingsToIndexedDB(
  settings: AegisGlassAndBgSettings
): Promise<void> {
  const db = await openAegisMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(JSON.stringify(settings), VISUAL_SETTINGS_KEY);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(
        new CustomEvent('aegis-indexeddb-updated', { detail: { type: 'visual_settings' } })
      );
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getGlassAndBgSettingsFromIndexedDB(): Promise<AegisGlassAndBgSettings> {
  try {
    const db = await openAegisMediaDb();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(VISUAL_SETTINGS_KEY);
      req.onsuccess = () => {
        db.close();
        if (typeof req.result === 'string') {
          try {
            const parsed = JSON.parse(req.result);
            resolve({ ...DEFAULT_GLASS_AND_BG_SETTINGS, ...parsed });
            return;
          } catch {
            // fallback
          }
        }
        resolve(DEFAULT_GLASS_AND_BG_SETTINGS);
      };
      req.onerror = () => {
        db.close();
        resolve(DEFAULT_GLASS_AND_BG_SETTINGS);
      };
    });
  } catch {
    return DEFAULT_GLASS_AND_BG_SETTINGS;
  }
}

export const deleteCategoryBgFromIndexedDB = resetCategoryBgInIndexedDB;

export interface AegisCustomCatalogProduct {
  sku: string;
  sourceGroupId: string;
  productNameAr: string;
  productNameEn: string;
  companyAr: string;
  companyEn: string;
  categoryAr: string;
  categoryEn: string;
  weightSize: string;
  categoryKey: AegisCategoryFilterKey;
  crudeProtein: string;
  form: string;
  marketingDescriptionAr: string;
  marketingDescriptionEn: string;
  imgUrl: string;
  createdAt?: string;
}

export async function saveCustomCatalogProductsToIndexedDB<T>(items: T[]): Promise<void> {
  const db = await openAegisMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(JSON.stringify(items), CUSTOM_PRODUCTS_KEY);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(
        new CustomEvent('aegis-indexeddb-updated', { detail: { type: 'custom_products' } })
      );
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getCustomCatalogProductsFromIndexedDB<T = AegisCustomCatalogProduct>(): Promise<T[]> {
  try {
    const db = await openAegisMediaDb();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(CUSTOM_PRODUCTS_KEY);
      req.onsuccess = () => {
        db.close();
        if (typeof req.result === 'string') {
          try {
            const parsed = JSON.parse(req.result);
            if (Array.isArray(parsed)) {
              resolve(parsed);
              return;
            }
          } catch {
            // fallback
          }
        }
        resolve([]);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    });
  } catch {
    return [];
  }
}

export const getCustomProductsFromIndexedDB = () =>
  getCustomCatalogProductsFromIndexedDB<AegisCustomCatalogProduct>();

export async function saveCustomProductToIndexedDB(
  product: AegisCustomCatalogProduct
): Promise<void> {
  const existing = await getCustomProductsFromIndexedDB();
  const filtered = existing.filter((p) => p.sku !== product.sku);
  await saveCustomCatalogProductsToIndexedDB([product, ...filtered]);
}

// ============================================================================
// DYNAMIC SECTIONS (CATEGORIES) & PRODUCTS CRUD + UNDO DELETE STACK
// ============================================================================
const DYNAMIC_CATALOG_OVERRIDES_KEY = 'bka_dynamic_catalog_overrides_v1';

export interface AegisDynamicCategoryItem {
  key: string;
  labelAr: string;
  labelEn: string;
  bgImgUrl?: string;
}

export interface AegisDynamicCatalogSnapshot {
  customCategories: AegisDynamicCategoryItem[];
  renamedCategories: Record<string, { labelAr: string; labelEn: string }>;
  deletedCategoryKeys: string[];
  deletedProductSkus: string[];
  imageScales: Record<string, number>;
  hiddenImageSkus: string[];
  editedProducts: Record<
    string,
    {
      productNameAr?: string;
      productNameEn?: string;
      companyAr?: string;
      companyEn?: string;
      categoryAr?: string;
      categoryEn?: string;
      categoryKey?: string;
      crudeProtein?: string;
      weightSize?: string;
      form?: string;
      marketingDescriptionAr?: string;
      marketingDescriptionEn?: string;
      imgUrl?: string;
    }
  >;
}

export interface AegisDynamicCatalogOverrides extends AegisDynamicCatalogSnapshot {
  undoStack: Array<{
    id: string;
    timestampIso: string;
    descriptionAr: string;
    snapshot: AegisDynamicCatalogSnapshot;
  }>;
}

export const DEFAULT_DYNAMIC_CATALOG_OVERRIDES: AegisDynamicCatalogOverrides = {
  customCategories: [],
  renamedCategories: {},
  deletedCategoryKeys: [],
  deletedProductSkus: [],
  imageScales: {},
  hiddenImageSkus: [],
  editedProducts: {},
  undoStack: [],
};

export function getDynamicCatalogOverrides(): AegisDynamicCatalogOverrides {
  if (typeof window === 'undefined') return DEFAULT_DYNAMIC_CATALOG_OVERRIDES;
  try {
    const raw = window.localStorage.getItem(DYNAMIC_CATALOG_OVERRIDES_KEY);
    if (!raw) return DEFAULT_DYNAMIC_CATALOG_OVERRIDES;
    const parsed = JSON.parse(raw);
    return {
      customCategories: Array.isArray(parsed.customCategories) ? parsed.customCategories : [],
      renamedCategories:
        parsed.renamedCategories && typeof parsed.renamedCategories === 'object'
          ? parsed.renamedCategories
          : {},
      deletedCategoryKeys: Array.isArray(parsed.deletedCategoryKeys)
        ? parsed.deletedCategoryKeys
        : [],
      deletedProductSkus: Array.isArray(parsed.deletedProductSkus)
        ? parsed.deletedProductSkus
        : [],
      imageScales:
        parsed.imageScales && typeof parsed.imageScales === 'object'
          ? parsed.imageScales
          : {},
      hiddenImageSkus: Array.isArray(parsed.hiddenImageSkus)
        ? parsed.hiddenImageSkus
        : [],
      editedProducts:
        parsed.editedProducts && typeof parsed.editedProducts === 'object'
          ? parsed.editedProducts
          : {},
      undoStack: Array.isArray(parsed.undoStack) ? parsed.undoStack : [],
    };
  } catch {
    return DEFAULT_DYNAMIC_CATALOG_OVERRIDES;
  }
}

export function saveDynamicCatalogOverrides(next: AegisDynamicCatalogOverrides): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DYNAMIC_CATALOG_OVERRIDES_KEY, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent('aegis-indexeddb-updated', { detail: { type: 'dynamic_catalog' } })
    );
  } catch {
    // ignore storage quota errors
  }
}

function createSnapshotFromOverrides(
  overrides: AegisDynamicCatalogOverrides
): AegisDynamicCatalogSnapshot {
  return {
    customCategories: [...overrides.customCategories],
    renamedCategories: { ...overrides.renamedCategories },
    deletedCategoryKeys: [...overrides.deletedCategoryKeys],
    deletedProductSkus: [...overrides.deletedProductSkus],
    imageScales: { ...overrides.imageScales },
    hiddenImageSkus: [...overrides.hiddenImageSkus],
    editedProducts: { ...overrides.editedProducts },
  };
}

export function adjustProductImageScale(sku: string, delta: number): number {
  const current = getDynamicCatalogOverrides();
  const prevScale = typeof current.imageScales[sku] === 'number' ? current.imageScales[sku] : 1.0;
  const nextScale = Math.max(0.55, Math.min(1.55, Math.round((prevScale + delta) * 100) / 100));
  const next: AegisDynamicCatalogOverrides = {
    ...current,
    imageScales: {
      ...current.imageScales,
      [sku]: nextScale,
    },
  };
  saveDynamicCatalogOverrides(next);
  return nextScale;
}

export function setProductImageScale(sku: string, exactScale: number): number {
  const current = getDynamicCatalogOverrides();
  const clamped = Math.max(0.55, Math.min(1.55, Math.round(exactScale * 100) / 100));
  const next: AegisDynamicCatalogOverrides = {
    ...current,
    imageScales: {
      ...current.imageScales,
      [sku]: clamped,
    },
  };
  saveDynamicCatalogOverrides(next);
  return clamped;
}

export async function removeProductImageWithAutoSave(sku: string): Promise<void> {
  const current = getDynamicCatalogOverrides();
  const snapshot = createSnapshotFromOverrides(current);
  const next: AegisDynamicCatalogOverrides = {
    ...current,
    hiddenImageSkus: Array.from(new Set([...current.hiddenImageSkus, sku])),
    undoStack: [
      {
        id: `UNDO-IMG-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        descriptionAr: `حذف صورة المنتج (${sku})`,
        snapshot,
      },
      ...current.undoStack,
    ].slice(0, 25),
  };
  saveDynamicCatalogOverrides(next);
  try {
    await deleteProductImageFromIndexedDB(sku);
  } catch {
    // ignore IndexedDB delete error if no custom image was stored
  }
}

export function restoreDefaultProductImageWithAutoSave(sku: string): void {
  const current = getDynamicCatalogOverrides();
  const next: AegisDynamicCatalogOverrides = {
    ...current,
    hiddenImageSkus: current.hiddenImageSkus.filter((id) => id !== sku),
  };
  saveDynamicCatalogOverrides(next);
}

export function addDynamicCategory(labelAr: string, labelEn: string, bgImgUrl?: string): void {
  const current = getDynamicCatalogOverrides();
  const key = `CUSTOM_CAT_${Date.now().toString().slice(-5)}`;
  const next: AegisDynamicCatalogOverrides = {
    ...current,
    customCategories: [
      ...current.customCategories,
      {
        key,
        labelAr: labelAr.trim(),
        labelEn: labelEn.trim() || labelAr.trim(),
        bgImgUrl,
      },
    ],
  };
  saveDynamicCatalogOverrides(next);
}

export function renameDynamicCategory(key: string, labelAr: string, labelEn: string): void {
  const current = getDynamicCatalogOverrides();
  const isCustom = current.customCategories.some((c) => c.key === key);
  const nextCustom = isCustom
    ? current.customCategories.map((c) =>
        c.key === key ? { ...c, labelAr: labelAr.trim(), labelEn: labelEn.trim() } : c
      )
    : current.customCategories;
  const nextRenamed = {
    ...current.renamedCategories,
    [key]: { labelAr: labelAr.trim(), labelEn: labelEn.trim() },
  };
  saveDynamicCatalogOverrides({
    ...current,
    customCategories: nextCustom,
    renamedCategories: nextRenamed,
  });
}

export function deleteDynamicCategoryWithUndo(key: string, labelAr: string): void {
  const current = getDynamicCatalogOverrides();
  if (key === 'ALL') return;
  const snapshot = createSnapshotFromOverrides(current);
  const next: AegisDynamicCatalogOverrides = {
    ...current,
    deletedCategoryKeys: Array.from(new Set([...current.deletedCategoryKeys, key])),
    undoStack: [
      {
        id: `UNDO-CAT-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        descriptionAr: `حذف القسم: ${labelAr}`,
        snapshot,
      },
      ...current.undoStack,
    ].slice(0, 25),
  };
  saveDynamicCatalogOverrides(next);
}

export function deleteCatalogProductWithUndo(sku: string, productNameAr: string): void {
  const current = getDynamicCatalogOverrides();
  const snapshot = createSnapshotFromOverrides(current);
  const next: AegisDynamicCatalogOverrides = {
    ...current,
    deletedProductSkus: Array.from(new Set([...current.deletedProductSkus, sku])),
    undoStack: [
      {
        id: `UNDO-PRD-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        descriptionAr: `حذف المنتج: ${productNameAr} (${sku})`,
        snapshot,
      },
      ...current.undoStack,
    ].slice(0, 25),
  };
  saveDynamicCatalogOverrides(next);
}

export function updateCatalogProductOverride(
  sku: string,
  patch: AegisDynamicCatalogSnapshot['editedProducts'][string]
): void {
  const current = getDynamicCatalogOverrides();
  const existingPatch = current.editedProducts[sku] || {};
  const next: AegisDynamicCatalogOverrides = {
    ...current,
    editedProducts: {
      ...current.editedProducts,
      [sku]: {
        ...existingPatch,
        ...patch,
      },
    },
  };
  saveDynamicCatalogOverrides(next);
}

export function undoLastCatalogDeletion(): string | null {
  const current = getDynamicCatalogOverrides();
  if (current.undoStack.length === 0) return null;
  const [latestUndo, ...remainingUndo] = current.undoStack;
  const restored: AegisDynamicCatalogOverrides = {
    ...DEFAULT_DYNAMIC_CATALOG_OVERRIDES,
    ...latestUndo.snapshot,
    undoStack: remainingUndo,
  };
  saveDynamicCatalogOverrides(restored);
  return latestUndo.descriptionAr;
}



