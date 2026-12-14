import React, { useEffect, useRef, useState } from 'react';
import { Package, Scissors, Upload, ZoomIn, ZoomOut, Trash2, RotateCcw } from 'lucide-react';
import {
  AegisCategoryFilterKey,
  AegisCustomCatalogProduct,
  AegisDynamicCatalogOverrides,
  AegisGlassAndBgSettings,
  DEFAULT_CATEGORY_BACKGROUNDS,
  DEFAULT_GLASS_AND_BG_SETTINGS,
  adjustProductImageScale,
  getAllCategoryBgsFromIndexedDB,
  getAllProductImagesFromIndexedDB,
  getBrandLogoFromIndexedDB,
  getCustomProductsFromIndexedDB,
  getDynamicCatalogOverrides,
  getGlassAndBgSettingsFromIndexedDB,
  readFileAsHighResDataUrl,
  removeProductImageWithAutoSave,
  restoreDefaultProductImageWithAutoSave,
  saveProductImageToIndexedDB,
} from '../utils/aegisIndexedDb';

export const DEFAULT_OFFICIAL_CORPORATE_SEAL_URL =
  '/assets/aistudio/Screenshot_20261205_034412_433c2481.jpg';
export const BARAKAT_OFFICIAL_LOGO_URL =
  '/assets/aistudio/9fb681d0f0224855a02cbf02ca3282ad5644c257b17b466cb59546b34075eb40_4d267edc.jpg';

// Backward-compatible export alias
export const OFFICIAL_CORPORATE_SEAL_URL = DEFAULT_OFFICIAL_CORPORATE_SEAL_URL;

const trimmedLogoCache = new Map<string, string>();

/**
 * Automatically trims any surrounding white/near-white margins around a circular corporate seal
 * so the golden circular ring always fills 100% of the circular container edge-to-edge.
 */
function autoTrimCircularLogoMargins(srcUrl: string): Promise<string> {
  const cached = trimmedLogoCache.get(srcUrl);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) {
          resolve(srcUrl);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(srcUrl);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const { data } = ctx.getImageData(0, 0, w, h);

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        let found = false;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];
            // Detect non-white seal pixels (gold/navy border of the seal)
            if (a > 40 && (r < 236 || g < 236 || b < 232)) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              found = true;
            }
          }
        }

        if (!found || maxX <= minX || maxY <= minY) {
          resolve(srcUrl);
          return;
        }

        const cropW = maxX - minX + 1;
        const cropH = maxY - minY + 1;
        const side = Math.max(cropW, cropH);
        const outCanvas = document.createElement('canvas');
        outCanvas.width = side;
        outCanvas.height = side;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve(srcUrl);
          return;
        }

        outCtx.fillStyle = '#FFFFFF';
        outCtx.fillRect(0, 0, side, side);
        outCtx.drawImage(img, minX, minY, cropW, cropH, 0, 0, side, side);

        const dataUrl = outCanvas.toDataURL('image/jpeg', 0.96);
        trimmedLogoCache.set(srcUrl, dataUrl);
        resolve(dataUrl);
      } catch {
        resolve(srcUrl);
      }
    };
    img.onerror = () => resolve(srcUrl);
    img.src = srcUrl;
  });
}

/**
 * React hook that returns the active high-res official corporate seal URL
 * (tightly trimmed 1:1 circular seal filling 100% of its circular frame).
 */
export function useOfficialBrandLogoUrl(): string {
  const [logoUrl, setLogoUrl] = useState<string>(DEFAULT_OFFICIAL_CORPORATE_SEAL_URL);

  useEffect(() => {
    let active = true;
    const syncLogo = () => {
      getBrandLogoFromIndexedDB().then((stored) => {
        const raw = stored || DEFAULT_OFFICIAL_CORPORATE_SEAL_URL;
        autoTrimCircularLogoMargins(raw).then((trimmed) => {
          if (active) {
            setLogoUrl(trimmed);
          }
        });
      });
    };
    syncLogo();
    window.addEventListener('aegis-indexeddb-updated', syncLogo);
    return () => {
      active = false;
      window.removeEventListener('aegis-indexeddb-updated', syncLogo);
    };
  }, []);

  return logoUrl;
}

/**
 * React hook that returns all custom product bag photos saved in IndexedDB keyed by SKU/ID.
 */
export function useIndexedDbProductImages(): Record<string, string> {
  const [imageMap, setImageMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const syncImages = () => {
      getAllProductImagesFromIndexedDB().then((map) => {
        if (active) setImageMap(map);
      });
    };
    syncImages();
    window.addEventListener('aegis-indexeddb-updated', syncImages);
    return () => {
      active = false;
      window.removeEventListener('aegis-indexeddb-updated', syncImages);
    };
  }, []);

  return imageMap;
}

const INITIAL_CATEGORY_BG_URL_MAP: Record<AegisCategoryFilterKey, string> = {
  ALL: DEFAULT_CATEGORY_BACKGROUNDS.ALL.defaultImgUrl,
  CATTLE: DEFAULT_CATEGORY_BACKGROUNDS.CATTLE.defaultImgUrl,
  CAMELS: DEFAULT_CATEGORY_BACKGROUNDS.CAMELS.defaultImgUrl,
  SHEEP_GOATS: DEFAULT_CATEGORY_BACKGROUNDS.SHEEP_GOATS.defaultImgUrl,
  POULTRY: DEFAULT_CATEGORY_BACKGROUNDS.POULTRY.defaultImgUrl,
  BIRDS: DEFAULT_CATEGORY_BACKGROUNDS.BIRDS.defaultImgUrl,
  AQUACULTURE: DEFAULT_CATEGORY_BACKGROUNDS.AQUACULTURE.defaultImgUrl,
  GRAINS_GENERAL: DEFAULT_CATEGORY_BACKGROUNDS.GRAINS_GENERAL.defaultImgUrl,
};

/**
 * React hook that returns all 8 category background URLs (merging defaults with IndexedDB overrides).
 */
export function useIndexedDbCategoryBgs(): Record<AegisCategoryFilterKey, string> {
  const [bgMap, setBgMap] = useState<Record<AegisCategoryFilterKey, string>>(
    INITIAL_CATEGORY_BG_URL_MAP
  );

  useEffect(() => {
    let active = true;
    const syncBgs = () => {
      getAllCategoryBgsFromIndexedDB().then((stored) => {
        if (active) {
          setBgMap({
            ...INITIAL_CATEGORY_BG_URL_MAP,
            ...stored,
          });
        }
      });
    };
    syncBgs();
    window.addEventListener('aegis-indexeddb-updated', syncBgs);
    return () => {
      active = false;
      window.removeEventListener('aegis-indexeddb-updated', syncBgs);
    };
  }, []);

  return bgMap;
}

/**
 * React hook that returns the owner's customizable 3D glass opacity & background dimming settings.
 */
export function useGlassAndBgSettings(): AegisGlassAndBgSettings {
  const [settings, setSettings] = useState<AegisGlassAndBgSettings>(DEFAULT_GLASS_AND_BG_SETTINGS);

  useEffect(() => {
    let active = true;
    const syncSettings = () => {
      getGlassAndBgSettingsFromIndexedDB().then((stored) => {
        if (active) setSettings(stored);
      });
    };
    syncSettings();
    window.addEventListener('aegis-indexeddb-updated', syncSettings);
    return () => {
      active = false;
      window.removeEventListener('aegis-indexeddb-updated', syncSettings);
    };
  }, []);

  return settings;
}

/**
 * React hook that returns custom products created via the Smart Bag Studio in IndexedDB.
 */
export function useIndexedDbCustomProducts(): AegisCustomCatalogProduct[] {
  const [customProducts, setCustomProducts] = useState<AegisCustomCatalogProduct[]>([]);

  useEffect(() => {
    let active = true;
    const syncCustomProducts = () => {
      getCustomProductsFromIndexedDB().then((list) => {
        if (active) setCustomProducts(list);
      });
    };
    syncCustomProducts();
    window.addEventListener('aegis-indexeddb-updated', syncCustomProducts);
    return () => {
      active = false;
      window.removeEventListener('aegis-indexeddb-updated', syncCustomProducts);
    };
  }, []);

  return customProducts;
}

/**
 * Normalizes product titles by stripping embedded weight parentheticals,
 * mixed-language parentheticals in Arabic titles, and internal SKU cross-references
 * such as "(50 كجم)", "(Animal Feed 50 kg)", "(Camel Feed — 30 كجم / 50 كجم)", "(DHF-001 / DCF-001)"
 * so the product title renders cleanly on one block and the weight badge
 * renders strictly once below it without broken RTL/LTR wrapping.
 */
export function cleanProductTitle(rawTitle: string): string {
  if (!rawTitle) return '';
  const hasArabic = /[\u0600-\u06FF]/.test(rawTitle);

  let cleaned = rawTitle
    // 1. Remove any parenthetical that contains weight units (Arabic or English, no \b after Arabic!)
    .replace(/\([^)]*(?:كجم|كغ|طن|kg|KG|Kg|Ton|g\b|لتر|مكعبات|كيس|بالة|Bale)[^)]*\)/gi, '')
    // 2. Remove any parenthetical that contains SKU cross-references like (DHF-001 / DCF-001) or (DCF-003)
    .replace(/\([^)]*[A-Z]{2,4}-\d{2,3}[^)]*\)/g, '');

  // 3. If the title is Arabic, remove trailing Latin parentheticals like (Zaad Al Khair) or (Broiler Finisher Feed)
  if (hasArabic) {
    cleaned = cleaned.replace(/\(\s*[A-Za-z0-9\s/'&-]+\s*\)/g, '');
  }

  return cleaned
    .replace(/\s*[-–—]\s*\d+(?:\.\d+)?\s*(?:كجم|كغ|kg|KG)(?:\s*\/\s*\d+\s*(?:كجم|كغ|kg|KG))?\s*$/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Normalizes weight strings into a single, razor-sharp tabular badge (e.g. "50 KG", "30 KG", "20 KG").
 */
export function formatNormalizedWeightBadge(rawWeight: string, _lang?: string): string {
  if (!rawWeight) return '50 KG';
  const allMatches = rawWeight.match(/\d+(?:\.\d+)?/g);
  if (allMatches && allMatches.length > 0) {
    if (/carton|كرتون/i.test(rawWeight)) {
      return `${allMatches[0]} KG`;
    }
    if (allMatches[0] === '18' && allMatches[1] === '22') {
      return '20 KG';
    }
    return `${allMatches[allMatches.length - 1]} KG`;
  }
  if (/bale|بالات/i.test(rawWeight)) {
    return '20 KG';
  }
  return '50 KG';
}

/**
 * Extracts all distinct weight options for a product (e.g. ["50 كجم", "10 كجم"])
 * so multi-weight items display all available bag sizes clearly.
 */
export function extractWeightBadgesList(rawWeight?: string, weightsArray?: string[]): string[] {
  if (Array.isArray(weightsArray) && weightsArray.length > 0) {
    return weightsArray;
  }
  if (!rawWeight) return ['50 كجم'];
  if (rawWeight.includes('/')) {
    const parts = rawWeight
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 1) return parts;
  }
  return [rawWeight];
}

interface TransparentBagCutoutProps {
  src: string;
  alt: string;
  sku?: string;
  manufacturer?: string;
  allowQuickUpload?: boolean;
  showImageControls?: boolean;
  onOpenSmartStudio?: (sku: string) => void;
  className?: string;
  containerClassName?: string;
}

/**
 * Renders a 100% transparent, borderless 3D product bag cutout standing vertically
 * with a realistic elliptical floor shadow underneath (.aegis-bag-floor-shadow),
 * plus built-in per-image Zoom In (+), Zoom Out (-), and Delete (حذف) controls that auto-save immediately.
 */
export const TransparentBagCutout: React.FC<TransparentBagCutoutProps> = ({
  src,
  alt,
  sku,
  manufacturer,
  allowQuickUpload = false,
  showImageControls = false,
  onOpenSmartStudio,
  className = 'h-44 sm:h-48 w-full object-contain transition-transform duration-300',
  containerClassName = 'bka-dimension-locked-image-stage p-1',
}) => {
  const customImages = useIndexedDbProductImages();
  const overrides = useDynamicCatalogOverrides();

  const isDeletedByOwner = Boolean(sku && overrides.hiddenImageSkus?.includes(sku));
  const imageScale = sku && typeof overrides.imageScales?.[sku] === 'number'
    ? overrides.imageScales[sku]
    : 1.0;

  const customOverride = sku ? customImages[sku] : undefined;
  const rawEffectiveSrc = customOverride || src;
  const effectiveSrc =
    rawEffectiveSrc &&
    rawEffectiveSrc.startsWith('/assets/cutouts/') &&
    !rawEffectiveSrc.includes('?')
      ? `${rawEffectiveSrc}?v=20261210`
      : rawEffectiveSrc;

  const isPlaceholderPath =
    isDeletedByOwner ||
    !effectiveSrc ||
    effectiveSrc.startsWith('/images/') ||
    effectiveSrc === 'placeholder';

  const [imageError, setImageError] = useState<boolean>(isPlaceholderPath);
  const [autoSaveFlash, setAutoSaveFlash] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const nextIsPlaceholder =
      isDeletedByOwner ||
      !effectiveSrc ||
      effectiveSrc.startsWith('/images/') ||
      effectiveSrc === 'placeholder';
    setImageError(nextIsPlaceholder);
  }, [effectiveSrc, isDeletedByOwner]);

  const triggerAutoSaveBadge = (msg: string) => {
    setAutoSaveFlash(msg);
    window.setTimeout(() => setAutoSaveFlash(null), 1600);
  };

  const handleUploadRealBag = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const file = e.target.files?.[0];
    if (!file || !sku) return;
    try {
      const dataUrl = await readFileAsHighResDataUrl(file);
      restoreDefaultProductImageWithAutoSave(sku);
      await saveProductImageToIndexedDB(sku, dataUrl);
      triggerAutoSaveBadge('تم الحفظ تلقائياً ✓');
    } catch {
      // ignore read cancellation
    }
  };

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!sku) return;
    const nextScale = adjustProductImageScale(sku, 0.1);
    triggerAutoSaveBadge(`${Math.round(nextScale * 100)}% • تم الحفظ ✓`);
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!sku) return;
    const nextScale = adjustProductImageScale(sku, -0.1);
    triggerAutoSaveBadge(`${Math.round(nextScale * 100)}% • تم الحفظ ✓`);
  };

  const handleDeleteImage = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!sku) return;
    await removeProductImageWithAutoSave(sku);
    triggerAutoSaveBadge('تم حذف الصورة وحفظ التعديل ✓');
  };

  const handleRestoreImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!sku) return;
    restoreDefaultProductImageWithAutoSave(sku);
    triggerAutoSaveBadge('تم استعادة الصورة وحفظها ✓');
  };

  const isBarakat =
    (manufacturer && /بركات|Barakat|المطاحن العمانية/i.test(manufacturer)) ||
    (sku && /^(BRK|OFM)/i.test(sku));

  if (imageError || isPlaceholderPath) {
    return (
      <div className={`${containerClassName} relative`}>
        <div className="w-full h-full rounded-2xl border border-dashed border-[#D4AF37]/45 bg-[#081426]/40 flex flex-col items-center justify-center p-2.5 text-center gap-1.5 transition-colors hover:border-[#D4AF37]">
          {isBarakat ? (
            <div className="w-10 h-10 rounded-xl bg-white p-1 border border-[#D4AF37]/70 shadow-md flex items-center justify-center shrink-0">
              <img
                src={BARAKAT_OFFICIAL_LOGO_URL}
                alt="Barakat Feeds"
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37] shrink-0">
              <Package className="w-5 h-5" />
            </div>
          )}

          <div className="text-[11px] font-bold text-white/90 leading-snug line-clamp-2 px-1">
            {alt}
          </div>

          {sku && showImageControls && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-0.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadRealBag}
                onClick={(e) => e.stopPropagation()}
                className="hidden"
              />
              {isDeletedByOwner && (
                <button
                  type="button"
                  onClick={handleRestoreImage}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-700/90 hover:bg-emerald-600 text-white border border-white/50 text-[10px] font-extrabold transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>استعادة الصورة</span>
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#D4AF37]/25 hover:bg-[#D4AF37] text-[#F5D061] hover:text-[#081426] border border-[#D4AF37]/65 text-[10px] font-extrabold transition-all cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>رفع صورة جديدة</span>
              </button>
            </div>
          )}
        </div>
        <div className="aegis-bag-floor-shadow shrink-0" />
      </div>
    );
  }

  return (
    <div className={`${containerClassName} relative`}>
      <img
        src={effectiveSrc}
        alt={alt}
        loading="eager"
        decoding="sync"
        onError={() => setImageError(true)}
        style={{ transform: `scale(${imageScale})` }}
        className={`${className} aegis-3d-bag-drop select-none relative z-10 shrink-0`}
      />
      {/* Realistic Elliptical 3D Floor Shadow underneath the vertical bag */}
      <div className="aegis-bag-floor-shadow shrink-0" />

      {/* Live Auto-Save Feedback Pill */}
      {autoSaveFlash && (
        <div className="absolute top-1.5 right-1.5 z-30 px-2 py-0.5 rounded-lg bg-emerald-800/95 border border-white/75 text-white text-[9.5px] font-black shadow-md pointer-events-none">
          {autoSaveFlash}
        </div>
      )}

      {/* Per-Image Controls: Zoom In (+), Zoom Out (-), Delete Image (حذف), Upload/Replace (رفع) */}
      {sku && showImageControls && (
        <div
          className="absolute bottom-1.5 left-1.5 right-1.5 z-20 flex items-center justify-between gap-1 pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1 bg-[#081C14]/85 border border-white/40 rounded-lg px-1 py-0.5 shadow-md">
            <button
              type="button"
              title="تكبير الصورة (+ حفظ تلقائي)"
              onClick={handleZoomIn}
              className="p-1 rounded hover:bg-emerald-600/70 text-white transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="تصغير الصورة (- حفظ تلقائي)"
              onClick={handleZoomOut}
              className="p-1 rounded hover:bg-emerald-600/70 text-white transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="حذف الصورة (حفظ تلقائي)"
              onClick={handleDeleteImage}
              className="p-1 rounded hover:bg-rose-600/80 text-rose-200 hover:text-white transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {allowQuickUpload && (
            <div className="flex items-center gap-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadRealBag}
                onClick={(e) => e.stopPropagation()}
                className="hidden"
              />
              {onOpenSmartStudio && (
                <button
                  type="button"
                  title="فتح استوديو قص وتفريغ الكيس الذكي"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenSmartStudio(sku);
                  }}
                  className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-[#081C14]/85 hover:bg-emerald-700 text-white border border-white/40 text-[9.5px] font-extrabold transition-all cursor-pointer shadow-md"
                >
                  <Scissors className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                title="استبدال / رفع صورة الكيس (حفظ تلقائي)"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-[#081C14]/85 hover:bg-emerald-700 text-white border border-white/40 text-[9.5px] font-extrabold transition-all cursor-pointer shadow-md"
              >
                <Upload className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const UniformCardTopLogoBadge: React.FC<{ label?: string }> = ({ label }) => {
  if (!label) return null;
  return (
    <div className="relative flex items-center justify-end w-full pb-1 z-20" dir="rtl">
      <span className="text-[11px] aegis-gold-kicker leading-tight text-left line-clamp-1 max-w-full px-2 py-0.5 rounded-md bg-[#081426]/55 border border-[#D4AF37]/30">
        {label}
      </span>
    </div>
  );
};

export function useDynamicCatalogOverrides(): AegisDynamicCatalogOverrides {
  const [overrides, setOverrides] = useState<AegisDynamicCatalogOverrides>(() =>
    getDynamicCatalogOverrides()
  );

  useEffect(() => {
    const refresh = () => {
      setOverrides(getDynamicCatalogOverrides());
    };
    window.addEventListener('aegis-indexeddb-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('aegis-indexeddb-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return overrides;
}

