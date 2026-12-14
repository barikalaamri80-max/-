import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Sparkles,
  Scissors,
  Wand2,
  Eraser,
  Paintbrush,
  Undo2,
  RotateCcw,
  CheckCircle2,
  Upload,
  X,
  Plus,
  Layers,
} from 'lucide-react';
import {
  AegisStagingProduct,
  AegisManufacturerGroupId,
  AegisOfficialCategoryKey,
} from '../data/aegisErpData';
import {
  AegisCategoryFilterKey,
  DEFAULT_CATEGORY_BACKGROUNDS,
  readFileAsHighResDataUrl,
  saveCustomProductToIndexedDB,
  saveProductImageToIndexedDB,
} from '../utils/aegisIndexedDb';

interface Point2D {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

type StudioToolMode = 'NONE' | 'CROP_8_POINT' | 'MAGIC_WAND' | 'ERASER' | 'RESTORE';

interface QueuedBagImageItem {
  id: string;
  fileName: string;
  originalDataUrl: string;
  processedDataUrl: string;
  targetMode: 'EXISTING_SKU' | 'NEW_PRODUCT';
  targetSku: string;
  newNameAr: string;
  newNameEn: string;
  newManufacturerGroupId: AegisManufacturerGroupId;
  newManufacturerAr: string;
  newWeight: string;
  newCategoryKey: AegisCategoryFilterKey;
  newCrudeProtein: string;
  approved: boolean;
}

export interface AegisSmartStudioSimpleProduct {
  sku: string;
  productNameAr: string;
  companyAr: string;
  imgUrl: string;
}

interface AegisSmartBagStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTargetSku?: string;
  existingProducts?: AegisSmartStudioSimpleProduct[];
  initialProduct?: AegisStagingProduct | null;
  catalogProducts?: AegisStagingProduct[];
  onProductImageApproved?: (
    sku: string,
    dataUrl: string,
    newProduct?: AegisStagingProduct
  ) => void;
}

const MANUFACTURER_OPTIONS: Array<{
  groupId: AegisManufacturerGroupId;
  nameAr: string;
  nameEn: string;
}> = [
  {
    groupId: 'MFG-ATYAB',
    nameAr: 'مجموعة أطياب (المطاحن العُمانية — أعلاف بركات)',
    nameEn: 'Oman Flour Mills (Barakat Feeds)',
  },
  {
    groupId: 'MFG-SALALAH',
    nameAr: 'شركة صلالة للأعلاف (التابعة لشركة مطاحن صلالة)',
    nameEn: 'Salalah Feed Co. (Subsidiary of Salalah Mills Co.)',
  },
  {
    groupId: 'MFG-NATIONAL',
    nameAr: 'الشركة الوطنية للأعلاف (National Feed — صلالة)',
    nameEn: 'National Livestock Development Co. (National Feed)',
  },
  {
    groupId: 'MFG-NAJD',
    nameAr: 'أعلاف النجد — شركة النجد للتنمية الزراعية',
    nameEn: 'Al-Najd Agricultural Development Co.',
  },
  {
    groupId: 'MFG-DHOFAR',
    nameAr: 'شركة أعلاف ظفار (السنابل — A\'Sanabil)',
    nameEn: 'Dhofar Cattle Feed Co. (Al-Sanabil)',
  },
  {
    groupId: 'MFG-REEM',
    nameAr: 'مصنع ريم الأوطان للأعلاف (السويق)',
    nameEn: 'Reem Al-Awtan Feed Factory',
  },
  {
    groupId: 'MFG-RASEED',
    nameAr: 'شركة الرصيد للأعلاف الحيوانية',
    nameEn: 'Al-Raseed Animal Feed',
  },
  {
    groupId: 'MFG-RAW-IMPORT',
    nameAr: 'شركة بن كليلة العامري للتجارة والاستثمار',
    nameEn: 'Bin Kalilah Al-Amri Trading & Investment LLC',
  },
];

function createDefault8Points(): Point2D[] {
  // 8 points clockwise:
  // 0: Top-Left, 1: Top-Mid, 2: Top-Right, 3: Right-Mid,
  // 4: Bottom-Right, 5: Bottom-Mid, 6: Bottom-Left, 7: Left-Mid
  return [
    { x: 0.14, y: 0.06 }, // 0: TL
    { x: 0.50, y: 0.05 }, // 1: TM
    { x: 0.86, y: 0.06 }, // 2: TR
    { x: 0.88, y: 0.50 }, // 3: RM
    { x: 0.86, y: 0.94 }, // 4: BR
    { x: 0.50, y: 0.95 }, // 5: BM
    { x: 0.14, y: 0.94 }, // 6: BL
    { x: 0.12, y: 0.50 }, // 7: LM
  ];
}

/**
 * Helper: given 3 points (cornerA, midPoint, cornerB), computes a quadratic Bezier control point
 * so the curve passes directly THROUGH midPoint at t = 0.5.
 */
function controlPointThroughMid(a: Point2D, mid: Point2D, b: Point2D, w: number, h: number) {
  const ax = a.x * w;
  const ay = a.y * h;
  const mx = mid.x * w;
  const my = mid.y * h;
  const bx = b.x * w;
  const by = b.y * h;
  return {
    cx: 2 * mx - 0.5 * (ax + bx),
    cy: 2 * my - 0.5 * (ay + by),
  };
}

/**
 * Auto-trims transparent empty padding around the opaque bag pixels
 * and returns a clean high-resolution PNG DataURL.
 */
function autoTrimCanvasToDataUrl(sourceCanvas: HTMLCanvasElement): string {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !w || !h) return sourceCanvas.toDataURL('image/png');

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 25) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found || maxX <= minX || maxY <= minY) {
    return sourceCanvas.toDataURL('image/png');
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const padX = Math.round(cropW * 0.025);
  const padY = Math.round(cropH * 0.025);

  const out = document.createElement('canvas');
  out.width = cropW + padX * 2;
  out.height = cropH + padY * 2;
  const outCtx = out.getContext('2d');
  if (!outCtx) return sourceCanvas.toDataURL('image/png');

  outCtx.drawImage(
    sourceCanvas,
    minX,
    minY,
    cropW,
    cropH,
    padX,
    padY,
    cropW,
    cropH
  );
  return out.toDataURL('image/png');
}

export const AegisSmartBagStudioModal: React.FC<AegisSmartBagStudioModalProps> = ({
  isOpen,
  onClose,
  initialTargetSku,
  existingProducts,
  initialProduct,
  catalogProducts,
  onProductImageApproved,
}) => {
  const [queue, setQueue] = useState<QueuedBagImageItem[]>([]);
  const [activeQueueIdx, setActiveQueueIdx] = useState<number>(0);
  const [toolMode, setToolMode] = useState<StudioToolMode>('CROP_8_POINT');
  const [points8, setPoints8] = useState<Point2D[]>(createDefault8Points);
  const [draggingPointIdx, setDraggingPointIdx] = useState<number | null>(null);
  const [brushRadius, setBrushRadius] = useState<number>(24);
  const [wandTolerance, setWandTolerance] = useState<number>(36);
  const [isPainting, setIsPainting] = useState<boolean>(false);
  const [historyStack, setHistoryStack] = useState<ImageData[]>([]);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeItem = queue[activeQueueIdx] || null;
  const resolvedProductList: AegisSmartStudioSimpleProduct[] =
    existingProducts ||
    (catalogProducts || []).map((p) => ({
      sku: p.sku,
      productNameAr: p.productNameAr,
      companyAr: p.companyAr,
      imgUrl: p.imgUrl,
    }));

  // Load initialProduct or initialTargetSku into the queue when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const matchedTarget = initialTargetSku
      ? resolvedProductList.find((p) => p.sku === initialTargetSku)
      : null;

    if (initialProduct) {
      const initialItem: QueuedBagImageItem = {
        id: `INIT-${initialProduct.sku}-${Date.now()}`,
        fileName: `${initialProduct.sku}.png`,
        originalDataUrl: initialProduct.imgUrl,
        processedDataUrl: initialProduct.imgUrl,
        targetMode: 'EXISTING_SKU',
        targetSku: initialProduct.sku,
        newNameAr: initialProduct.productNameAr,
        newNameEn: initialProduct.productNameEn,
        newManufacturerGroupId: initialProduct.sourceGroupId,
        newManufacturerAr: initialProduct.companyAr,
        newWeight: initialProduct.weightSize || '50 كجم',
        newCategoryKey:
          initialProduct.officialCategory === 'POULTRY'
            ? 'POULTRY'
            : initialProduct.officialCategory === 'AQUACULTURE'
            ? 'AQUACULTURE'
            : initialProduct.officialCategory === 'GRAIN_AND_RAW_FEED'
            ? 'GRAINS_GENERAL'
            : 'CATTLE',
        newCrudeProtein: initialProduct.crudeProtein || '14% - 18%',
        approved: false,
      };
      setQueue([initialItem]);
      setActiveQueueIdx(0);
      setPoints8(createDefault8Points());
    } else if (matchedTarget) {
      setQueue([
        {
          id: `TARGET-${matchedTarget.sku}-${Date.now()}`,
          fileName: `${matchedTarget.sku}.png`,
          originalDataUrl: matchedTarget.imgUrl,
          processedDataUrl: matchedTarget.imgUrl,
          targetMode: 'EXISTING_SKU',
          targetSku: matchedTarget.sku,
          newNameAr: matchedTarget.productNameAr,
          newNameEn: '',
          newManufacturerGroupId: 'MFG-ATYAB',
          newManufacturerAr: matchedTarget.companyAr,
          newWeight: '50 كجم',
          newCategoryKey: 'CATTLE',
          newCrudeProtein: '16%',
          approved: false,
        },
      ]);
      setActiveQueueIdx(0);
      setPoints8(createDefault8Points());
    } else if (queue.length === 0 && resolvedProductList.length > 0) {
      const first = resolvedProductList[0];
      setQueue([
        {
          id: `DEFAULT-${first.sku}`,
          fileName: `${first.sku}.png`,
          originalDataUrl: first.imgUrl,
          processedDataUrl: first.imgUrl,
          targetMode: 'EXISTING_SKU',
          targetSku: first.sku,
          newNameAr: '',
          newNameEn: '',
          newManufacturerGroupId: 'MFG-ATYAB',
          newManufacturerAr: MANUFACTURER_OPTIONS[0].nameAr,
          newWeight: '50 كجم',
          newCategoryKey: 'CATTLE',
          newCrudeProtein: '16%',
          approved: false,
        },
      ]);
      setActiveQueueIdx(0);
    }
  }, [isOpen, initialProduct, initialTargetSku]);

  // Draw activeItem image onto workCanvas & origCanvas
  const loadImageToCanvases = useCallback((srcUrl: string) => {
    if (!srcUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth || img.width || 600;
      const h = img.naturalHeight || img.height || 800;

      const workCanvas = workCanvasRef.current;
      if (!workCanvas) return;
      workCanvas.width = w;
      workCanvas.height = h;
      const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
      if (workCtx) {
        workCtx.clearRect(0, 0, w, h);
        workCtx.drawImage(img, 0, 0, w, h);
      }

      if (!origCanvasRef.current) {
        origCanvasRef.current = document.createElement('canvas');
      }
      origCanvasRef.current.width = w;
      origCanvasRef.current.height = h;
      const origCtx = origCanvasRef.current.getContext('2d', { willReadFrequently: true });
      if (origCtx) {
        origCtx.clearRect(0, 0, w, h);
        origCtx.drawImage(img, 0, 0, w, h);
      }

      if (workCtx) {
        setHistoryStack([workCtx.getImageData(0, 0, w, h)]);
      }
    };
    img.src = srcUrl;
  }, []);

  useEffect(() => {
    if (activeItem) {
      loadImageToCanvases(activeItem.processedDataUrl || activeItem.originalDataUrl);
      setPoints8(createDefault8Points());
    }
  }, [activeItem?.id, loadImageToCanvases]);

  const pushUndoSnapshot = () => {
    const canvas = workCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistoryStack((prev) => [...prev.slice(-12), snap]);
  };

  const handleUndo = () => {
    const canvas = workCanvasRef.current;
    if (!canvas || historyStack.length <= 1) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const nextStack = historyStack.slice(0, -1);
    const prevImgData = nextStack[nextStack.length - 1];
    ctx.putImageData(prevImgData, 0, 0);
    setHistoryStack(nextStack);
    setStatusBanner('تم التراجع عن الخطوة السابقة ↩️');
  };

  const handleResetToOriginal = () => {
    if (!activeItem) return;
    loadImageToCanvases(activeItem.originalDataUrl);
    setPoints8(createDefault8Points());
    setStatusBanner('تمت استعادة الصورة الأصلية بنجاح 🔄');
  };

  // ============================================================================
  // 1. ✨ AUTO BACKGROUND REMOVAL (4-Corner Sampling + Bag Edge Protection)
  // ============================================================================
  const handleAutoRemoveBackground = () => {
    const canvas = workCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    pushUndoSnapshot();

    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Sample RGB colors strictly from the 4 corners (5x5 patch in each corner)
    const cornerSamples: Array<{ r: number; g: number; b: number }> = [];
    const samplePatch = (startX: number, startY: number) => {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;
      for (let dy = 0; dy < 5; dy++) {
        for (let dx = 0; dx < 5; dx++) {
          const x = Math.min(w - 1, Math.max(0, startX + dx));
          const y = Math.min(h - 1, Math.max(0, startY + dy));
          const idx = (y * w + x) * 4;
          rSum += data[idx];
          gSum += data[idx + 1];
          bSum += data[idx + 2];
          count++;
        }
      }
      if (count > 0) {
        cornerSamples.push({
          r: rSum / count,
          g: gSum / count,
          b: bSum / count,
        });
      }
    };

    samplePatch(0, 0);
    samplePatch(w - 6, 0);
    samplePatch(0, h - 6);
    samplePatch(w - 6, h - 6);

    const matchesCornerColor = (r: number, g: number, b: number, tol: number): boolean => {
      for (const c of cornerSamples) {
        const dist = Math.hypot(r - c.r, g - c.g, b - c.b);
        if (dist <= tol) return true;
      }
      return false;
    };

    // Edge-protected BFS flood fill from the 4 borders
    const visited = new Uint8Array(w * h);
    const queueBfs = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    // Protect inner bag area (central 50% width x 70% height) from aggressive tolerance
    const tryEnqueue = (x: number, y: number, parentPos?: number) => {
      const pos = y * w + x;
      if (visited[pos]) return;
      const idx = pos * 4;
      if (data[idx + 3] === 0) {
        visited[pos] = 1;
        queueBfs[tail++] = pos;
        return;
      }

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Bag edge gradient protection: if there is a sharp contrast step from parent pixel, STOP!
      if (parentPos !== undefined) {
        const pIdx = parentPos * 4;
        const stepDist = Math.hypot(
          r - data[pIdx],
          g - data[pIdx + 1],
          b - data[pIdx + 2]
        );
        if (stepDist > 22) {
          return;
        }
      }

      // Tighter tolerance near center so white/beige sacks are protected
      const normX = x / w;
      const normY = y / h;
      const isNearBagCore =
        normX > 0.16 && normX < 0.84 && normY > 0.08 && normY < 0.92;
      const effectiveTol = isNearBagCore ? 26 : 46;

      if (matchesCornerColor(r, g, b, effectiveTol)) {
        visited[pos] = 1;
        queueBfs[tail++] = pos;
      }
    };

    for (let x = 0; x < w; x++) {
      tryEnqueue(x, 0);
      tryEnqueue(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      tryEnqueue(0, y);
      tryEnqueue(w - 1, y);
    }

    while (head < tail) {
      const pos = queueBfs[head++];
      const idx = pos * 4;
      data[idx + 3] = 0;

      const x = pos % w;
      const y = (pos - x) / w;

      if (x > 0) tryEnqueue(x - 1, y, pos);
      if (x < w - 1) tryEnqueue(x + 1, y, pos);
      if (y > 0) tryEnqueue(x, y - 1, pos);
      if (y < h - 1) tryEnqueue(x, y + 1, pos);
    }

    // Soft anti-alias feather on 1px boundary
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const pos = y * w + x;
        if (visited[pos]) continue;
        const idx = pos * 4;
        if (data[idx + 3] === 0) continue;
        if (
          visited[pos - 1] ||
          visited[pos + 1] ||
          visited[pos - w] ||
          visited[pos + w]
        ) {
          data[idx + 3] = Math.round(data[idx + 3] * 0.72);
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    setStatusBanner('✨ تمت إزالة الخلفية تلقائياً مع حماية حواف الكيس بنجاح');
  };

  // ============================================================================
  // 2. ✂️ 8-POINT FLEXIBLE CONTOUR CROP (4 Corners + 4 Curved Midpoints)
  // ============================================================================
  const handleExecute8PointCrop = () => {
    const canvas = workCanvasRef.current;
    if (!canvas || points8.length < 8) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    pushUndoSnapshot();

    const w = canvas.width;
    const h = canvas.height;

    // Create offscreen mask canvas with quadratic curves passing through the 4 midpoints
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = w;
    maskCanvas.height = h;
    const mCtx = maskCanvas.getContext('2d');
    if (!mCtx) return;

    const p = points8;
    const topCtrl = controlPointThroughMid(p[0], p[1], p[2], w, h);
    const rightCtrl = controlPointThroughMid(p[2], p[3], p[4], w, h);
    const bottomCtrl = controlPointThroughMid(p[4], p[5], p[6], w, h);
    const leftCtrl = controlPointThroughMid(p[6], p[7], p[0], w, h);

    mCtx.beginPath();
    mCtx.moveTo(p[0].x * w, p[0].y * h);
    mCtx.quadraticCurveTo(topCtrl.cx, topCtrl.cy, p[2].x * w, p[2].y * h);
    mCtx.quadraticCurveTo(rightCtrl.cx, rightCtrl.cy, p[4].x * w, p[4].y * h);
    mCtx.quadraticCurveTo(bottomCtrl.cx, bottomCtrl.cy, p[6].x * w, p[6].y * h);
    mCtx.quadraticCurveTo(leftCtrl.cx, leftCtrl.cy, p[0].x * w, p[0].y * h);
    mCtx.closePath();

    mCtx.fillStyle = '#FFFFFF';
    mCtx.fill();

    // Apply destination-in composite so everything outside the 8-point contour is 100% removed
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(maskCanvas, 0, 0);
    ctx.restore();

    setStatusBanner('✂️ تم تنفيذ القص الدقيق حول حدود الكيس وإزالة الخلفية المحيطة 100%');
  };

  // ============================================================================
  // 3. 🪄 TOUCH/CLICK MAGIC WAND, 🧹 ERASER & 🖌️ RESTORE BRUSH
  // ============================================================================
  const getCanvasPixelCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = workCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: Math.round((e.clientX - rect.left) * scaleX),
      y: Math.round((e.clientY - rect.top) * scaleY),
    };
  };

  const applyMagicWandAt = (startX: number, startY: number) => {
    const canvas = workCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    if (startX < 0 || startX >= w || startY < 0 || startY >= h) return;

    pushUndoSnapshot();

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const startIdx = (startY * w + startX) * 4;
    const targetR = data[startIdx];
    const targetG = data[startIdx + 1];
    const targetB = data[startIdx + 2];

    const visited = new Uint8Array(w * h);
    const q = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const startPos = startY * w + startX;
    visited[startPos] = 1;
    q[tail++] = startPos;

    while (head < tail) {
      const pos = q[head++];
      const idx = pos * 4;
      data[idx + 3] = 0;

      const x = pos % w;
      const y = (pos - x) / w;

      const neighbors = [
        x > 0 ? pos - 1 : -1,
        x < w - 1 ? pos + 1 : -1,
        y > 0 ? pos - w : -1,
        y < h - 1 ? pos + w : -1,
      ];

      for (const nPos of neighbors) {
        if (nPos < 0 || visited[nPos]) continue;
        const nIdx = nPos * 4;
        const dist = Math.hypot(
          data[nIdx] - targetR,
          data[nIdx + 1] - targetG,
          data[nIdx + 2] - targetB
        );
        if (dist <= wandTolerance) {
          visited[nPos] = 1;
          q[tail++] = nPos;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    setStatusBanner('🪄 تمت إزالة المنطقة المحددة باللمس');
  };

  const applyBrushAt = (cx: number, cy: number, mode: 'ERASER' | 'RESTORE') => {
    const canvas = workCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const scaledRadius = Math.max(
      4,
      Math.round((brushRadius * canvas.width) / 550)
    );

    if (mode === 'ERASER') {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(cx, cy, scaledRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (mode === 'RESTORE' && origCanvasRef.current) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, scaledRadius, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(origCanvasRef.current, 0, 0);
      ctx.restore();
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasPixelCoords(e);
    if (toolMode === 'MAGIC_WAND') {
      applyMagicWandAt(x, y);
    } else if (toolMode === 'ERASER' || toolMode === 'RESTORE') {
      pushUndoSnapshot();
      setIsPainting(true);
      applyBrushAt(x, y, toolMode);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPainting) return;
    if (toolMode === 'ERASER' || toolMode === 'RESTORE') {
      const { x, y } = getCanvasPixelCoords(e);
      applyBrushAt(x, y, toolMode);
    }
  };

  const handleCanvasPointerUp = () => {
    setIsPainting(false);
  };

  // Handle batch file upload (1 or multiple bag images at once)
  const handleBatchFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newItems: QueuedBagImageItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const dataUrl = await readFileAsHighResDataUrl(file);
        const cleanFileName = file.name.replace(/\.[^.]+$/, '');
        const defaultTargetSku =
          initialTargetSku ||
          initialProduct?.sku ||
          resolvedProductList[i % Math.max(1, resolvedProductList.length)]?.sku ||
          `BKA-NEW-${Date.now().toString().slice(-4)}`;

        newItems.push({
          id: `UPLOAD-${Date.now()}-${i}`,
          fileName: file.name,
          originalDataUrl: dataUrl,
          processedDataUrl: dataUrl,
          targetMode: initialTargetSku || initialProduct ? 'EXISTING_SKU' : 'NEW_PRODUCT',
          targetSku: defaultTargetSku,
          newNameAr: cleanFileName,
          newNameEn: cleanFileName,
          newManufacturerGroupId: 'MFG-ATYAB',
          newManufacturerAr: MANUFACTURER_OPTIONS[0].nameAr,
          newWeight: '50 كجم',
          newCategoryKey: 'CATTLE',
          newCrudeProtein: '16% - 18%',
          approved: false,
        });
      } catch {
        // skip unreadable file
      }
    }

    if (newItems.length > 0) {
      setQueue((prev) => {
        const combined = initialTargetSku || initialProduct ? newItems : [...prev, ...newItems];
        return combined;
      });
      setActiveQueueIdx(initialTargetSku || initialProduct ? 0 : queue.length);
      setStatusBanner(`تم رفع ${newItems.length} صورة بنجاح — جاهزة للمعالجة والقص`);
    }
  };

  // ============================================================================
  // 4. ✅ APPROVE BAG & SAVE DIRECTLY TO STOREFRONT (IndexedDB + Catalog)
  // ============================================================================
  const handleApproveCurrentBag = async () => {
    const canvas = workCanvasRef.current;
    if (!canvas || !activeItem) return;

    const trimmedDataUrl = autoTrimCanvasToDataUrl(canvas);
    const isCreatingNew = activeItem.targetMode === 'NEW_PRODUCT';
    const finalSku = isCreatingNew
      ? `BKA-${Date.now().toString().slice(-5)}`
      : activeItem.targetSku;

    await saveProductImageToIndexedDB(finalSku, trimmedDataUrl);

    let createdProduct: AegisStagingProduct | undefined;
    if (isCreatingNew) {
      const catMeta = DEFAULT_CATEGORY_BACKGROUNDS[activeItem.newCategoryKey];
      const officialCategoryMap: Record<AegisCategoryFilterKey, AegisOfficialCategoryKey> = {
        ALL: 'LIVESTOCK',
        CATTLE: 'LIVESTOCK',
        CAMELS: 'LIVESTOCK',
        SHEEP_GOATS: 'LIVESTOCK',
        POULTRY: 'POULTRY',
        BIRDS: 'POULTRY',
        AQUACULTURE: 'AQUACULTURE',
        GRAINS_GENERAL: 'GRAIN_AND_RAW_FEED',
      };
      const mfgOption =
        MANUFACTURER_OPTIONS.find((m) => m.groupId === activeItem.newManufacturerGroupId) ||
        MANUFACTURER_OPTIONS[0];

      const cleanNameAr = activeItem.newNameAr.trim() || 'منتج علف جديد معتمد';
      const cleanNameEn =
        activeItem.newNameEn.trim() || activeItem.newNameAr.trim() || 'Approved Feed Product';

      await saveCustomProductToIndexedDB({
        sku: finalSku,
        sourceGroupId: mfgOption.groupId,
        productNameAr: cleanNameAr,
        productNameEn: cleanNameEn,
        companyAr: activeItem.newManufacturerAr || mfgOption.nameAr,
        companyEn: mfgOption.nameEn,
        categoryAr: catMeta.labelAr,
        categoryEn: catMeta.labelEn,
        weightSize: activeItem.newWeight || '50 كجم',
        categoryKey: activeItem.newCategoryKey,
        crudeProtein: activeItem.newCrudeProtein || '16%',
        form: 'حبيبات / كيس معتمد (Pellet / Bag)',
        marketingDescriptionAr: `${cleanNameAr} — متوفر للتوريد البري المباشر والجملة لدى شركة بن كليلة العامري للتجارة والاستثمار.`,
        marketingDescriptionEn: `${cleanNameEn} — Available for direct overland supply and wholesale.`,
        imgUrl: trimmedDataUrl,
        createdAt: new Date().toISOString(),
      });

      createdProduct = {
        sku: finalSku,
        sourceGroupId: mfgOption.groupId,
        compositeImportKey: `${mfgOption.groupId}::${finalSku}`,
        productVariantId: `PV-CUSTOM-${finalSku}`,
        companyAr: activeItem.newManufacturerAr || mfgOption.nameAr,
        companyEn: mfgOption.nameEn,
        productNameAr: cleanNameAr,
        productNameEn: cleanNameEn,
        categoryAr: catMeta.labelAr,
        categoryEn: catMeta.labelEn,
        officialCategory: officialCategoryMap[activeItem.newCategoryKey],
        crudeProtein: activeItem.newCrudeProtein || '16%',
        weightSize: activeItem.newWeight || '50 كجم',
        form: 'حبيبات / كيس معتمد (Pellet / Bag)',
        marketingDescriptionAr: `${cleanNameAr} — متوفر للتوريد البري المباشر والجملة لدى شركة بن كليلة العامري للتجارة والاستثمار.`,
        marketingDescriptionEn: `${cleanNameEn} — Available for direct overland supply and wholesale.`,
        feedingGuidelinesAr: 'يُقدم وفق برنامج التغذية اليومي المعتمد مع توفير المياه النظيفة.',
        feedingGuidelinesEn: 'Feed according to daily nutrition schedule alongside clean water.',
        storeImageTag: `${finalSku}.png`,
        imgUrl: trimmedDataUrl,
        verificationStatus: 'Approved via Owner Smart Bag Studio',
        salalahAvailability: 'Available',
        uaeAvailability: 'Direct Overland Truck to UAE Address',
        seiyunAvailability: 'Upon Export Request',
        sourceNote: `Smart Bag Studio — Category: ${activeItem.newCategoryKey}`,
        stagingDecision: 'APPROVED_FOR_STOREFRONT',
        conflictFlag: 'NONE',
        authorizedDistributorBadgeEnabled: true,
      };
    }

    onProductImageApproved?.(finalSku, trimmedDataUrl, createdProduct);

    setQueue((prev) =>
      prev.map((qItem, idx) =>
        idx === activeQueueIdx
          ? { ...qItem, processedDataUrl: trimmedDataUrl, approved: true }
          : qItem
      )
    );

    setStatusBanner('✅ تم اعتماد الكيس وقص الفراغ الشفاف وحفظه مباشرة في بطاقة المنتج بالموقع!');

    // If there are more unapproved images in the batch queue, advance automatically after a short pause
    if (activeQueueIdx < queue.length - 1) {
      setTimeout(() => {
        setActiveQueueIdx((prev) => Math.min(queue.length - 1, prev + 1));
      }, 500);
    }
  };

  const updateActiveQueueField = (patch: Partial<QueuedBagImageItem>) => {
    setQueue((prev) =>
      prev.map((item, idx) => (idx === activeQueueIdx ? { ...item, ...patch } : item))
    );
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[260] bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto no-print"
      dir="rtl"
    >
      <div className="w-full max-w-6xl rounded-3xl bg-[#081426] border-2 border-[#D4AF37] text-white shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-[#081426] via-[#102442] to-[#081426] border-b border-[#D4AF37]/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center text-[#D4AF37]">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white">
                محرك تجهيز وقص صور أكياس المنتجات الذكي (تلقائي + يدوي 8 نقاط لصور السوق)
              </h3>
              <p className="text-xs text-[#F5D061] font-semibold">
                رفع صورة مفردة أو دفعة صور متعددة • إزالة خلفية ذكية بحماية الحواف • قص 8 نقاط مرنة • حفظ مباشر بأعلى دقة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleBatchFilesUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#081426] font-black text-xs flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Upload className="w-4 h-4" />
              <span>رفع صورة أو عدة صور دفعة واحدة</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Batch Queue Thumbnail Strip (when multiple images are uploaded) */}
        {queue.length > 0 && (
          <div className="px-4 sm:px-6 py-2.5 bg-[#050D1A] border-b border-[#D4AF37]/25 flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-extrabold text-[#D4AF37] shrink-0 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" />
              قائمة الصور ({queue.length}):
            </span>
            {queue.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveQueueIdx(idx)}
                className={`relative px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 shrink-0 cursor-pointer transition-all ${
                  idx === activeQueueIdx
                    ? 'bg-[#D4AF37]/25 border-[#D4AF37] text-white shadow'
                    : 'bg-[#081426] border-white/15 text-slate-300 hover:border-[#D4AF37]/50'
                }`}
              >
                <img
                  src={item.processedDataUrl}
                  alt={item.fileName}
                  className="w-7 h-7 object-contain rounded bg-black/40"
                />
                <span className="max-w-[110px] truncate">{item.fileName}</span>
                {item.approved && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* Main Studio Body: Left Interactive Canvas Stage + Right Controls & Metadata */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Interactive Canvas & 8-Point Overlay Stage (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {/* Primary Smart Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-[#102442]/80 border border-[#D4AF37]/35">
              <button
                type="button"
                onClick={handleAutoRemoveBackground}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] hover:brightness-110 text-[#081426] font-black text-xs flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Sparkles className="w-4 h-4" />
                <span>✨ إزالة الخلفية تلقائياً</span>
              </button>

              <button
                type="button"
                onClick={() => setToolMode('CROP_8_POINT')}
                className={`px-3 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 cursor-pointer border transition-all ${
                  toolMode === 'CROP_8_POINT'
                    ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                    : 'bg-[#081426] text-white border-[#D4AF37]/40 hover:border-[#D4AF37]'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>✂️ قص الكيس بدقة (8 نقاط)</span>
              </button>

              <button
                type="button"
                onClick={() => setToolMode('MAGIC_WAND')}
                className={`px-3 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 cursor-pointer border transition-all ${
                  toolMode === 'MAGIC_WAND'
                    ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                    : 'bg-[#081426] text-white border-[#D4AF37]/40 hover:border-[#D4AF37]'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>🪄 لمس لإزالة الخلفية</span>
              </button>

              <button
                type="button"
                onClick={() => setToolMode('ERASER')}
                className={`px-3 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 cursor-pointer border transition-all ${
                  toolMode === 'ERASER'
                    ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                    : 'bg-[#081426] text-white border-[#D4AF37]/40 hover:border-[#D4AF37]'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>🧹 ممحاة</span>
              </button>

              <button
                type="button"
                onClick={() => setToolMode('RESTORE')}
                className={`px-3 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 cursor-pointer border transition-all ${
                  toolMode === 'RESTORE'
                    ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                    : 'bg-[#081426] text-white border-[#D4AF37]/40 hover:border-[#D4AF37]'
                }`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                <span>🖌️ استعادة</span>
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={historyStack.length <= 1}
                className="px-2.5 py-2 rounded-xl bg-[#081426] hover:bg-white/10 text-white border border-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>↩️ تراجع</span>
              </button>

              <button
                type="button"
                onClick={handleResetToOriginal}
                className="px-2.5 py-2 rounded-xl bg-[#081426] hover:bg-rose-950/70 text-rose-200 border border-rose-500/40 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>🔄 استعادة الصورة الأصلية</span>
              </button>
            </div>

            {/*Contextual Sub-Toolbar for 8-Point Crop / Brush / Magic Wand */}
            {toolMode === 'CROP_8_POINT' && (
              <div className="px-3.5 py-2 rounded-xl bg-[#102442]/60 border border-[#D4AF37]/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#F5D061] font-bold">
                  اسحب النقاط الـ 8 الذهبية (4 زوايا + 4 منتصفات قابلة للانحناء) حول حدود الكيس ثم اضغط «تنفيذ القص الآن»:
                </span>
                <button
                  type="button"
                  onClick={handleExecute8PointCrop}
                  className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#081426] font-black text-xs cursor-pointer shadow"
                >
                  ✂️ تنفيذ القص الآن
                </button>
              </div>
            )}

            {(toolMode === 'ERASER' || toolMode === 'RESTORE') && (
              <div className="px-3.5 py-2 rounded-xl bg-[#102442]/60 border border-[#D4AF37]/40 flex items-center gap-4 text-xs">
                <span className="font-bold text-[#F5D061]">
                  حجم الفرشاة ({brushRadius}px):
                </span>
                <input
                  type="range"
                  min={6}
                  max={65}
                  value={brushRadius}
                  onChange={(e) => setBrushRadius(Number(e.target.value))}
                  className="w-44 accent-[#D4AF37]"
                />
              </div>
            )}

            {toolMode === 'MAGIC_WAND' && (
              <div className="px-3.5 py-2 rounded-xl bg-[#102442]/60 border border-[#D4AF37]/40 flex items-center gap-4 text-xs">
                <span className="font-bold text-[#F5D061]">
                  حساسية اللمس لإزالة الخلفية ({wandTolerance}):
                </span>
                <input
                  type="range"
                  min={12}
                  max={85}
                  value={wandTolerance}
                  onChange={(e) => setWandTolerance(Number(e.target.value))}
                  className="w-44 accent-[#D4AF37]"
                />
              </div>
            )}

            {/* Interactive Transparency Checkerboard Stage */}
            <div
              className="relative w-full min-h-[380px] sm:min-h-[440px] rounded-2xl border-2 border-[#D4AF37]/45 overflow-hidden flex items-center justify-center select-none touch-none"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #102442 25%, transparent 25%), linear-gradient(-45deg, #102442 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #102442 75%), linear-gradient(-45deg, transparent 75%, #102442 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                backgroundColor: '#081426',
              }}
              onPointerMove={(e) => {
                if (draggingPointIdx === null) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const nx = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width));
                const ny = Math.max(0.02, Math.min(0.98, (e.clientY - rect.top) / rect.height));
                setPoints8((prev) =>
                  prev.map((pt, idx) => (idx === draggingPointIdx ? { x: nx, y: ny } : pt))
                );
              }}
              onPointerUp={() => setDraggingPointIdx(null)}
              onPointerLeave={() => setDraggingPointIdx(null)}
            >
              <canvas
                ref={workCanvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                className={`max-w-full max-h-[420px] object-contain ${
                  toolMode === 'MAGIC_WAND' || toolMode === 'ERASER' || toolMode === 'RESTORE'
                    ? 'cursor-crosshair'
                    : 'cursor-default'
                }`}
              />

              {/* 8-Point Interactive Curved Contour Overlay */}
              {toolMode === 'CROP_8_POINT' && points8.length === 8 && (
                <div className="absolute inset-0 pointer-events-none">
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="w-full h-full overflow-visible"
                  >
                    {(() => {
                      const p = points8;
                      const topC = controlPointThroughMid(p[0], p[1], p[2], 100, 100);
                      const rightC = controlPointThroughMid(p[2], p[3], p[4], 100, 100);
                      const botC = controlPointThroughMid(p[4], p[5], p[6], 100, 100);
                      const leftC = controlPointThroughMid(p[6], p[7], p[0], 100, 100);
                      const pathD = `M ${p[0].x * 100} ${p[0].y * 100} Q ${topC.cx} ${topC.cy} ${p[2].x * 100} ${p[2].y * 100} Q ${rightC.cx} ${rightC.cy} ${p[4].x * 100} ${p[4].y * 100} Q ${botC.cx} ${botC.cy} ${p[6].x * 100} ${p[6].y * 100} Q ${leftC.cx} ${leftC.cy} ${p[0].x * 100} ${p[0].y * 100} Z`;
                      return (
                        <path
                          d={pathD}
                          fill="rgba(212, 175, 55, 0.12)"
                          stroke="#D4AF37"
                          strokeWidth="0.7"
                          strokeDasharray="2 1"
                        />
                      );
                    })()}
                  </svg>

                  {points8.map((pt, idx) => {
                    const isCorner = idx % 2 === 0;
                    return (
                      <div
                        key={idx}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDraggingPointIdx(idx);
                        }}
                        style={{
                          left: `${pt.x * 100}%`,
                          top: `${pt.y * 100}%`,
                        }}
                        title={isCorner ? `زاوية ${idx / 2 + 1}` : `نقطة انحناء وسطية`}
                        className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing flex items-center justify-center shadow-lg transition-transform hover:scale-125 ${
                          isCorner
                            ? 'w-5 h-5 rounded-full bg-[#D4AF37] border-2 border-white text-[#081426]'
                            : 'w-4 h-4 rounded-md bg-emerald-400 border-2 border-[#081426]'
                        }`}
                      >
                        <span className="text-[9px] font-black">{idx + 1}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {statusBanner && (
              <div className="px-4 py-2 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{statusBanner}</span>
              </div>
            )}
          </div>

          {/* Right Panel: Product Assignment / New Product Details + Live 3D Luxury Glass Card Preview (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4 bg-[#102442]/50 rounded-2xl p-4 border border-[#D4AF37]/30">
            {activeItem && (
              <div className="space-y-3.5">
                <h4 className="text-sm font-black text-[#F5D061] border-b border-[#D4AF37]/25 pb-2">
                  ربط صورة الكيس بالمنتج والفئة التفاعلية
                </h4>

                {/* Toggle Existing SKU vs New Product */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateActiveQueueField({ targetMode: 'EXISTING_SKU' })}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                      activeItem.targetMode === 'EXISTING_SKU'
                        ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                        : 'bg-[#081426] text-white border-white/20'
                    }`}
                  >
                    تحديث منتج موجود بالكتالوج
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveQueueField({ targetMode: 'NEW_PRODUCT' })}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold border cursor-pointer transition-all flex items-center justify-center gap-1 ${
                      activeItem.targetMode === 'NEW_PRODUCT'
                        ? 'bg-[#D4AF37] text-[#081426] border-[#F5D061]'
                        : 'bg-[#081426] text-white border-white/20'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة كمنتج جديد</span>
                  </button>
                </div>

                {activeItem.targetMode === 'EXISTING_SKU' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      اختر المنتج من الكتالوج لتحديث صورته:
                    </label>
                    <select
                      value={activeItem.targetSku}
                      onChange={(e) => updateActiveQueueField({ targetSku: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#081426] border border-[#D4AF37]/45 text-xs font-bold text-white"
                    >
                      {resolvedProductList.map((p) => (
                        <option key={p.sku} value={p.sku}>
                          [{p.sku}] {p.productNameAr} — ({p.companyAr})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        اسم المنتج (بالعربي) *
                      </label>
                      <input
                        type="text"
                        value={activeItem.newNameAr}
                        onChange={(e) => updateActiveQueueField({ newNameAr: e.target.value })}
                        placeholder="مثال: علف أبقار حلوب 18% بروتين"
                        className="w-full px-3 py-2 rounded-xl bg-[#081426] border border-[#D4AF37]/40 text-xs font-bold text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        اسم المنتج (بالإنجليزي - اختياري)
                      </label>
                      <input
                        type="text"
                        value={activeItem.newNameEn}
                        onChange={(e) => updateActiveQueueField({ newNameEn: e.target.value })}
                        placeholder="e.g. Dairy Cattle 18% Protein Feed"
                        className="w-full px-3 py-2 rounded-xl bg-[#081426] border border-[#D4AF37]/40 text-xs font-bold text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1">
                          الشركة المصنعة *
                        </label>
                        <select
                          value={activeItem.newManufacturerGroupId}
                          onChange={(e) => {
                            const gId = e.target.value as AegisManufacturerGroupId;
                            const found = MANUFACTURER_OPTIONS.find((m) => m.groupId === gId);
                            updateActiveQueueField({
                              newManufacturerGroupId: gId,
                              newManufacturerAr: found?.nameAr || '',
                            });
                          }}
                          className="w-full px-2.5 py-2 rounded-xl bg-[#081426] border border-[#D4AF37]/40 text-xs font-bold text-white"
                        >
                          {MANUFACTURER_OPTIONS.map((m) => (
                            <option key={m.groupId} value={m.groupId}>
                              {m.nameAr}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1">
                          فئة الخلفية التفاعلية *
                        </label>
                        <select
                          value={activeItem.newCategoryKey}
                          onChange={(e) =>
                            updateActiveQueueField({
                              newCategoryKey: e.target.value as AegisCategoryFilterKey,
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-xl bg-[#081426] border border-[#D4AF37]/40 text-xs font-bold text-white"
                        >
                          {(Object.keys(DEFAULT_CATEGORY_BACKGROUNDS) as AegisCategoryFilterKey[])
                            .filter((k) => k !== 'ALL')
                            .map((k) => (
                              <option key={k} value={k}>
                                {DEFAULT_CATEGORY_BACKGROUNDS[k].labelAr}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1">
                          الوزن (شارة ذهبية) *
                        </label>
                        <input
                          type="text"
                          value={activeItem.newWeight}
                          onChange={(e) => updateActiveQueueField({ newWeight: e.target.value })}
                          placeholder="50 كجم / 40 كجم / 25 كجم"
                          className="w-full px-3 py-2 rounded-xl bg-[#081426] border border-[#D4AF37]/40 text-xs font-bold text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1">
                          نسبة البروتين
                        </label>
                        <input
                          type="text"
                          value={activeItem.newCrudeProtein}
                          onChange={(e) =>
                            updateActiveQueueField({ newCrudeProtein: e.target.value })
                          }
                          placeholder="18%"
                          className="w-full px-3 py-2 rounded-xl bg-[#081426] border border-[#D4AF37]/40 text-xs font-bold text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Primary Approve & Save Bag Button */}
            <div className="pt-3 border-t border-[#D4AF37]/30 space-y-2">
              <button
                type="button"
                onClick={handleApproveCurrentBag}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#D4AF37] via-[#F5D061] to-[#D4AF37] hover:brightness-110 text-[#081426] font-black text-sm flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_25px_rgba(212,175,55,0.45)] transition-transform active:scale-98"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>✅ اعتماد الكيس وحفظه في بطاقة المنتج</span>
              </button>
              <p className="text-[11px] text-center text-slate-300">
                يتم تلقائياً قص الفراغ الشفاف حول الكيس وحفظه بأعلى دقة مع القالب الزجاجي ثلاثي الأبعاد والشعار الثابت في الزاوية العلوية اليمنى.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
