import React, { useState, useEffect, useRef } from 'react';
import { Printer, Upload, Sparkles, Trash2, X, Plus, FileText, RotateCcw } from 'lucide-react';

export interface BilingualInvoiceLineItem {
  id: string;
  itemNo: string;
  imageSrc: string;
  nameAr: string;
  nameEn: string;
  packAr: string;
  packEn: string;
  unitWeightKg: number;
  qtyBags: number;
  unitPriceOmr: number;
}

const DEFAULT_INVOICE_ITEMS: BilingualInvoiceLineItem[] = [
  {
    id: 'row-1',
    itemNo: '01',
    imageSrc: '/assets/bka_official/al_naamus_feed_30kg.jpg',
    nameAr: 'علف الناموس',
    nameEn: 'Al Naamus Animal Feed (30 kg)',
    packAr: 'كيس (30 كجم)',
    packEn: 'Bag (30 kg)',
    unitWeightKg: 30,
    qtyBags: 30,
    unitPriceOmr: 5.2,
  },
  {
    id: 'row-2',
    itemNo: '02',
    imageSrc: '/assets/bka_official/broiler_poultry_feed_25kg.jpg',
    nameAr: 'علف دجاج اللاحم',
    nameEn: 'Broiler Poultry Feed (25 kg)',
    packAr: 'كيس (25 كجم)',
    packEn: 'Bag (25 kg)',
    unitWeightKg: 25,
    qtyBags: 10,
    unitPriceOmr: 4.5,
  },
  {
    id: 'row-3',
    itemNo: '03',
    imageSrc: '/assets/bka_official/layer_poultry_feed_25kg.jpg',
    nameAr: 'علف دجاج البياض',
    nameEn: 'Layer Poultry Feed (25 kg)',
    packAr: 'كيس (25 كجم)',
    packEn: 'Bag (25 kg)',
    unitWeightKg: 25,
    qtyBags: 10,
    unitPriceOmr: 4.5,
  },
];

interface AegisBilingualSalesInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  logoUrl?: string;
}

export const AegisBilingualSalesInvoiceModal: React.FC<AegisBilingualSalesInvoiceModalProps> = ({
  isOpen,
  onClose,
  logoUrl,
}) => {
  const [headerLogoSrc, setHeaderLogoSrc] = useState<string>(
    logoUrl || '/assets/bka_official/official_logo_seal.jpg'
  );
  const [rawStampSrc, setRawStampSrc] = useState<string>(
    '/assets/bka_official/official_company_stamp.png'
  );
  const [processedStampSrc, setProcessedStampSrc] = useState<string>(
    '/assets/bka_official/official_company_stamp.png'
  );
  const [autoRemoveBgActive, setAutoRemoveBgActive] = useState<boolean>(false);
  const [stampSizePx, setStampSizePx] = useState<number>(145);
  const [stampOffsetYPx, setStampOffsetYPx] = useState<number>(-24);
  const [stampVisible, setStampVisible] = useState<boolean>(true);

  const [invoiceNo, setInvoiceNo] = useState<string>('BK-INV-2026/1202');
  const [invoiceDateEn, setInvoiceDateEn] = useState<string>('02 Dec 2026');
  const [invoiceDateAr, setInvoiceDateAr] = useState<string>('02 ديسمبر 2026');
  const [customerNameAr, setCustomerNameAr] = useState<string>('شركة بن جيدان العامري للأعلاف');
  const [customerNameEn, setCustomerNameEn] = useState<string>('BIN JAIDAN AL AAMRI FEEDS COMPANY');
  const [customerAttnAr, setCustomerAttnAr] = useState<string>('بخيت سالم ريحان العامري');
  const [customerAttnEn, setCustomerAttnEn] = useState<string>('Bakhit Salim Rihan Al-Aamri');
  const [customerPhone, setCustomerPhone] = useState<string>('+968 99495154');
  const [customerAddressAr, setCustomerAddressAr] = useState<string>('شارع سوق المواشي، صلالة');
  const [customerAddressEn, setCustomerAddressEn] = useState<string>('Livestock Market St., Salalah');
  const [discountOmr, setDiscountOmr] = useState<number>(0);
  const [amountInWordsAr, setAmountInWordsAr] = useState<string>(
    'مائتان وستة وأربعون ريالاً عمانياً فقط لا غير'
  );
  const [amountInWordsEn, setAmountInWordsEn] = useState<string>(
    'Two Hundred Forty-Six Omani Rials Only'
  );

  const [items, setItems] = useState<BilingualInvoiceLineItem[]>(DEFAULT_INVOICE_ITEMS);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const stampInputRef = useRef<HTMLInputElement | null>(null);
  const activeRowImgInputRef = useRef<HTMLInputElement | null>(null);
  const [editingRowIdForImg, setEditingRowIdForImg] = useState<string | null>(null);

  useEffect(() => {
    if (!rawStampSrc) {
      setProcessedStampSrc('');
      return;
    }
    if (!autoRemoveBgActive) {
      setProcessedStampSrc(rawStampSrc);
      return;
    }

    let cancelled = false;
    const tempImg = new Image();
    tempImg.crossOrigin = 'anonymous';
    tempImg.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = tempImg.naturalWidth || 400;
      canvas.height = tempImg.naturalHeight || 300;
      ctx.drawImage(tempImg, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const maxVal = Math.max(r, g, b);
        const minVal = Math.min(r, g, b);

        if (maxVal < 48 || minVal > 220) {
          data[i + 3] = 0;
        } else if (maxVal < 85) {
          data[i + 3] = Math.round(((maxVal - 48) / 37) * 255);
        }
      }

      ctx.putImageData(imgData, 0, 0);
      setProcessedStampSrc(canvas.toDataURL('image/png'));
    };
    tempImg.src = rawStampSrc;

    return () => {
      cancelled = true;
    };
  }, [rawStampSrc, autoRemoveBgActive]);

  if (!isOpen) return null;

  const totalBags = items.reduce((acc, row) => acc + (Number(row.qtyBags) || 0), 0);
  const totalWeightKg = items.reduce(
    (acc, row) => acc + (Number(row.qtyBags) || 0) * (Number(row.unitWeightKg) || 0),
    0
  );
  const totalWeightMt = (totalWeightKg / 1000).toFixed(2);
  const subtotalOmr = items.reduce(
    (acc, row) => acc + (Number(row.qtyBags) || 0) * (Number(row.unitPriceOmr) || 0),
    0
  );
  const netTotalOmr = Math.max(0, subtotalOmr - (Number(discountOmr) || 0));

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setHeaderLogoSrc(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleStampUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setRawStampSrc(ev.target.result);
        setStampVisible(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRowImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingRowIdForImg) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === 'string') {
        setItems((prev) =>
          prev.map((item) =>
            item.id === editingRowIdForImg ? { ...item, imageSrc: result } : item
          )
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const updateItemField = <K extends keyof BilingualInvoiceLineItem>(
    id: string,
    field: K,
    value: BilingualInvoiceLineItem[K]
  ) => {
    setItems((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const handleAddRow = () => {
    const nextIdx = items.length + 1;
    const nextNo = String(nextIdx).padStart(2, '0');
    setItems((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}`,
        itemNo: nextNo,
        imageSrc: '/assets/bka_official/al_naamus_feed_30kg.jpg',
        nameAr: 'صنف علفي إضافي',
        nameEn: 'Additional Animal Feed Item',
        packAr: 'كيس (50 كجم)',
        packEn: 'Bag (50 kg)',
        unitWeightKg: 50,
        qtyBags: 10,
        unitPriceOmr: 5.0,
      },
    ]);
  };

  const handleRemoveRow = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) =>
      prev
        .filter((r) => r.id !== id)
        .map((r, idx) => ({ ...r, itemNo: String(idx + 1).padStart(2, '0') }))
    );
  };

  const handleResetDefault = () => {
    setItems(DEFAULT_INVOICE_ITEMS);
    setHeaderLogoSrc(logoUrl || '/assets/bka_official/official_logo_seal.jpg');
    setRawStampSrc('/assets/bka_official/official_company_stamp.png');
    setAutoRemoveBgActive(false);
    setStampSizePx(145);
    setStampOffsetYPx(-24);
    setStampVisible(true);
    setDiscountOmr(0);
  };

  return (
    <div
      className="fixed inset-0 z-[150] flex flex-col bg-slate-950/90 backdrop-blur-md overflow-y-auto"
      dir="rtl"
    >
      {/* Hidden File Inputs */}
      <input
        ref={logoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleLogoUpload}
      />
      <input
        ref={stampInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleStampUpload}
      />
      <input
        ref={activeRowImgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleRowImageUpload}
      />

      {/* Top Interactive Studio Control Bar (Hidden during print) */}
      <div className="sticky top-0 z-30 bg-[#081426] border-b-2 border-[#D4AF37]/60 px-4 py-2.5 shadow-2xl print:hidden">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white p-0.5 border-2 border-[#D4AF37] shadow-md shrink-0">
              <img
                src={headerLogoSrc}
                alt="Seal"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <span className="text-xs font-extrabold text-[#D4AF37] block">
                استوديو فاتورة البيع الرسمية ثنائية اللغة (A4) والختم المعتمد
              </span>
              <span className="text-[11px] text-slate-300 font-semibold">
                Bilingual Sales Invoice (A4) & Official Stamp Studio — CR: 1111041 / 1349820
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Upload Logo Button */}
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>تغيير الشعار / Logo</span>
            </button>

            {/* Upload Stamp Button */}
            <button
              type="button"
              onClick={() => stampInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>تغيير الختم / Stamp</span>
            </button>

            {/* Auto BG Strip Toggle */}
            <button
              type="button"
              onClick={() => setAutoRemoveBgActive((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                autoRemoveBgActive
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>
                تفريغ الخلفية / BG Strip: {autoRemoveBgActive ? 'مفعل (On)' : 'إيقاف (Off)'}
              </span>
            </button>

            {/* Stamp Size & Y-Offset Sliders */}
            {stampVisible && (
              <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-700 px-2.5 py-1 rounded-lg">
                <span className="text-[10px] text-slate-300 font-bold">الحجم:</span>
                <input
                  type="range"
                  min={80}
                  max={220}
                  value={stampSizePx}
                  onChange={(e) => setStampSizePx(Number(e.target.value))}
                  className="w-16 accent-amber-500 h-1.5 bg-slate-700 rounded cursor-pointer"
                />
                <span className="text-[10px] text-slate-300 font-bold mr-1">الموضع Y:</span>
                <input
                  type="range"
                  min={-60}
                  max={15}
                  value={stampOffsetYPx}
                  onChange={(e) => setStampOffsetYPx(Number(e.target.value))}
                  className="w-14 accent-amber-500 h-1.5 bg-slate-700 rounded cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setStampVisible(false)}
                  title="إخفاء الختم / Remove Stamp"
                  className="text-red-400 hover:text-red-300 text-xs font-bold px-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Add Row Button */}
            <button
              type="button"
              onClick={handleAddRow}
              className="px-2.5 py-1.5 rounded-lg bg-blue-900/70 hover:bg-blue-800 text-blue-100 border border-blue-500/40 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة صنف</span>
            </button>

            {/* Reset Default Button */}
            <button
              type="button"
              onClick={handleResetDefault}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
              title="استعادة الفاتورة الافتراضية"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>الافتراضي</span>
            </button>

            {/* Print A4 Button */}
            <button
              type="button"
              onClick={() => window.print()}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs py-1.5 px-3.5 rounded-lg shadow transition flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة / PDF (A4)</span>
            </button>

            {/* Close Modal Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-red-950/80 hover:bg-red-900 text-red-200 border border-red-500/40 transition cursor-pointer"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Printable A4 Container */}
      <div className="flex-1 py-6 px-4 flex justify-center items-start print:p-0">
        <div
          id="documentPage"
          className="w-full max-w-[210mm] min-h-[297mm] bg-white text-slate-900 rounded-md shadow-2xl p-6 flex flex-col justify-between border border-slate-300 print:shadow-none print:border-none print:rounded-none print:p-4"
        >
          {/* TOP CONTENT */}
          <div>
            {/* Gold Top Bar */}
            <div className="h-1.5 w-full rounded-t-sm mb-2.5 bg-gradient-to-r from-[#9A7B1C] via-[#D4AF37] to-[#9A7B1C]" />

            {/* Header */}
            <div className="flex justify-between items-center border-b border-slate-300 pb-2.5 mb-2.5">
              <div className="text-right max-w-[78%]">
                <h1 className="text-lg md:text-xl font-black text-slate-900 leading-tight">
                  شركة بن كليلة العامري للتجارة والاستثمار{' '}
                  <span className="text-xs font-bold text-slate-500">ش.م.م</span>
                </h1>
                <h2 className="text-[11px] font-extrabold text-[#9A7B1C] uppercase tracking-wide mt-0.5 font-sans">
                  BIN KALILAH AL AAMRI TRADE &amp; INVESTMENT CO. LLC
                </h2>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-700 mt-1.5">
                  <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    المنطقة الصناعية الجديدة، صلالة - سلطنة عُمان | Salalah New Industrial Area, Oman
                  </span>
                  <span
                    className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 font-sans"
                    dir="ltr"
                  >
                    +968 99088000 / 96070609
                  </span>
                  <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 px-2 py-0.5 rounded border border-amber-200">
                    س.ت / CR:{' '}
                    <strong className="font-mono text-slate-900">1111041</strong>
                  </span>
                </div>
              </div>

              {/* Circular Official Corporate Logo */}
              <div className="flex flex-col items-center justify-center pl-1">
                <div
                  onClick={() => logoInputRef.current?.click()}
                  title="اضغط لتغيير الشعار / Click to change logo"
                  className="w-20 h-20 rounded-full bg-white p-1 border-2 border-[#D4AF37] shadow-md cursor-pointer group relative overflow-hidden flex items-center justify-center"
                >
                  <img
                    src={headerLogoSrc}
                    alt="Company Logo"
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
              </div>
            </div>

            {/* Invoice Title Banner */}
            <div className="flex justify-between items-center mb-2.5 bg-slate-200 border border-slate-300 text-slate-900 px-3 py-2 rounded-lg shadow-sm">
              <div>
                <span className="text-[9.5px] font-extrabold text-[#9A7B1C] uppercase tracking-wider block">
                  مستند تجاري رسمي | OFFICIAL COMMERCIAL DOCUMENT
                </span>
                <h2 className="text-base font-black text-slate-900 tracking-wide">
                  فاتورة مبيعات أعلاف{' '}
                  <span className="font-sans text-xs font-extrabold text-slate-700">
                    / FEED SALES INVOICE
                  </span>
                </h2>
              </div>
              <div className="text-left border-r border-slate-400 pr-3 space-y-0.5 text-[11px]">
                <div className="flex items-center justify-end gap-1.5">
                  <span className="text-slate-600 font-bold">رقم الفاتورة / Invoice No.:</span>
                  <input
                    type="text"
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    className="font-mono font-black text-slate-900 text-xs bg-transparent border-b border-dashed border-slate-400 focus:outline-none w-36 text-left"
                  />
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <span className="text-slate-600 font-bold">التاريخ / Date:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {invoiceDateEn} | {invoiceDateAr}
                  </span>
                </div>
              </div>
            </div>

            {/* Account & Invoice Details Grid */}
            <div className="grid grid-cols-2 gap-2.5 mb-2.5">
              {/* Customer Box */}
              <div className="bg-slate-50 border border-slate-300 rounded-lg p-2.5">
                <span className="text-[9.5px] font-extrabold text-[#9A7B1C] uppercase tracking-wider block mb-0.5">
                  المطلوب من السادة / Bill To (Account Name):
                </span>
                <input
                  type="text"
                  value={customerNameAr}
                  onChange={(e) => setCustomerNameAr(e.target.value)}
                  className="w-full text-sm font-black text-[#081426] leading-tight bg-transparent border-b border-transparent hover:border-slate-300 focus:border-amber-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={customerNameEn}
                  onChange={(e) => setCustomerNameEn(e.target.value)}
                  className="w-full text-[10px] font-bold text-slate-600 font-sans uppercase bg-transparent border-b border-transparent hover:border-slate-300 focus:border-amber-500 focus:outline-none"
                />
                <div className="mt-1.5 text-[10px] text-slate-700 space-y-0.5 border-t border-slate-200 pt-1">
                  <div className="flex items-center gap-1">
                    <strong className="text-slate-900 shrink-0">عناية / Attn:</strong>
                    <input
                      type="text"
                      value={`${customerAttnAr} | ${customerAttnEn}`}
                      onChange={(e) => {
                        const parts = e.target.value.split('|');
                        setCustomerAttnAr((parts[0] || '').trim());
                        setCustomerAttnEn((parts[1] || '').trim());
                      }}
                      className="w-full bg-transparent focus:outline-none font-semibold"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <strong className="text-slate-900 shrink-0">الهاتف / Phone:</strong>
                    <input
                      type="text"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      dir="ltr"
                      className="font-mono text-slate-800 bg-transparent focus:outline-none text-left"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <strong className="text-slate-900 shrink-0">العنوان / Address:</strong>
                    <input
                      type="text"
                      value={`${customerAddressAr} | ${customerAddressEn}`}
                      onChange={(e) => {
                        const parts = e.target.value.split('|');
                        setCustomerAddressAr((parts[0] || '').trim());
                        setCustomerAddressEn((parts[1] || '').trim());
                      }}
                      className="w-full bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Invoice Meta Box */}
              <div className="bg-slate-50 border border-slate-300 rounded-lg p-2.5 flex flex-col justify-between">
                <div>
                  <span className="text-[9.5px] font-extrabold text-[#9A7B1C] uppercase tracking-wider block mb-1">
                    تفاصيل الفاتورة والعملة / Invoice &amp; Currency Details
                  </span>
                  <div className="grid grid-cols-2 gap-y-1 gap-x-2 text-[10px] text-slate-700">
                    <div>
                      <strong className="text-slate-900">التاريخ / Date:</strong>
                      <br />
                      <span>
                        {invoiceDateAr} | {invoiceDateEn}
                      </span>
                    </div>
                    <div>
                      <strong className="text-slate-900">العملة / Currency:</strong>
                      <br />
                      <span className="font-bold text-slate-900">ريال عُماني (OMR)</span>
                    </div>
                    <div>
                      <strong className="text-slate-900">النوع / Type:</strong>
                      <br />
                      <span className="bg-amber-100 text-amber-900 font-bold px-1.5 py-0.5 rounded text-[9.5px] inline-block">
                        مبيعات أعلاف | Feed Sales
                      </span>
                    </div>
                    <div>
                      <strong className="text-slate-900">إجمالي الأكياس / Total Bags:</strong>
                      <br />
                      <span className="font-mono font-bold text-slate-900">
                        {totalBags} كيس | {totalBags} Bags
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-[9.5px] text-slate-600 border-t border-slate-200 pt-1 mt-1 font-semibold">
                  المصدر / Origin: المنطقة الصناعية الجديدة، صلالة | Salalah Industrial Area, Oman
                </div>
              </div>
            </div>

            {/* Bilingual Itemized Products Table with Product Images */}
            <div className="overflow-hidden rounded-lg border border-slate-300 shadow-sm mb-2.5">
              <table className="w-full text-right text-[11px]">
                <thead className="bg-slate-200 text-slate-900 font-bold border-b border-slate-300">
                  <tr>
                    <th className="py-1.5 px-2 border-l border-slate-300 w-8 text-center">
                      م
                      <br />
                      <span className="font-sans text-[9px] font-semibold text-slate-600">#</span>
                    </th>
                    <th className="py-1.5 px-2 border-l border-slate-300 w-16 text-center">
                      الصورة
                      <br />
                      <span className="font-sans text-[9px] font-semibold text-slate-600">
                        Image
                      </span>
                    </th>
                    <th className="py-1.5 px-2.5 border-l border-slate-300">
                      اسم الصنف والوصف التجاري
                      <br />
                      <span className="font-sans text-[9px] font-semibold text-slate-600">
                        Item Name / Commercial Description
                      </span>
                    </th>
                    <th className="py-1.5 px-2 border-l border-slate-300 w-24 text-center">
                      العبوة / الوزن
                      <br />
                      <span className="font-sans text-[9px] font-semibold text-slate-600">
                        Pack / Wt
                      </span>
                    </th>
                    <th className="py-1.5 px-2 border-l border-slate-300 w-16 text-center">
                      الكمية
                      <br />
                      <span className="font-sans text-[9px] font-semibold text-slate-600">
                        Qty (Bags)
                      </span>
                    </th>
                    <th className="py-1.5 px-2 border-l border-slate-300 w-24 text-center">
                      سعر الوحدة
                      <br />
                      <span className="font-sans text-[9px] font-semibold text-slate-600">
                        Unit Price
                      </span>
                    </th>
                    <th className="py-1.5 px-2.5 text-left pl-3 w-28">
                      الإجمالي
                      <br />
                      <span className="font-sans text-[9px] font-semibold text-slate-600">
                        Total (OMR)
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800 font-medium">
                  {items.map((row, idx) => {
                    const rowTotal = (Number(row.qtyBags) || 0) * (Number(row.unitPriceOmr) || 0);
                    return (
                      <tr
                        key={row.id}
                        className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}
                      >
                        <td className="py-1.5 px-2 text-center font-bold text-slate-900 bg-slate-50 border-l border-slate-200">
                          <div className="flex flex-col items-center gap-0.5">
                            <span>{row.itemNo}</span>
                            {items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(row.id)}
                                className="text-[9px] text-red-500 hover:text-red-700 print:hidden cursor-pointer"
                                title="حذف السطر"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-center border-l border-slate-200">
                          <div
                            onClick={() => {
                              setEditingRowIdForImg(row.id);
                              activeRowImgInputRef.current?.click();
                            }}
                            title="اضغط لتغيير صورة المنتج / Click to change product photo"
                            className="w-11 h-11 mx-auto rounded border border-slate-300 bg-white overflow-hidden shadow-sm cursor-pointer hover:border-[#D4AF37] transition flex items-center justify-center"
                          >
                            <img
                              src={row.imageSrc}
                              alt={row.nameEn}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </td>
                        <td className="py-1.5 px-2.5 border-l border-slate-200">
                          <input
                            type="text"
                            value={row.nameAr}
                            onChange={(e) => updateItemField(row.id, 'nameAr', e.target.value)}
                            className="font-black text-slate-900 text-xs block w-full bg-transparent focus:outline-none"
                          />
                          <input
                            type="text"
                            value={row.nameEn}
                            onChange={(e) => updateItemField(row.id, 'nameEn', e.target.value)}
                            className="text-[10.5px] text-slate-600 font-sans block w-full bg-transparent focus:outline-none"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-center font-semibold text-slate-700 border-l border-slate-200 text-[10px]">
                          <input
                            type="text"
                            value={row.packAr}
                            onChange={(e) => updateItemField(row.id, 'packAr', e.target.value)}
                            className="w-full text-center bg-transparent focus:outline-none font-bold"
                          />
                          <input
                            type="text"
                            value={row.packEn}
                            onChange={(e) => updateItemField(row.id, 'packEn', e.target.value)}
                            className="font-sans text-[9.5px] text-slate-500 w-full text-center bg-transparent focus:outline-none"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-center font-black font-mono text-slate-900 text-xs bg-slate-50 border-l border-slate-200">
                          <input
                            type="number"
                            min={1}
                            value={row.qtyBags}
                            onChange={(e) =>
                              updateItemField(row.id, 'qtyBags', Number(e.target.value) || 0)
                            }
                            className="w-14 text-center bg-transparent focus:outline-none font-mono font-black"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-center font-mono font-bold text-slate-800 border-l border-slate-200">
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              step="0.100"
                              value={row.unitPriceOmr}
                              onChange={(e) =>
                                updateItemField(
                                  row.id,
                                  'unitPriceOmr',
                                  Number(e.target.value) || 0
                                )
                              }
                              className="w-14 text-center bg-transparent focus:outline-none font-mono font-bold"
                            />
                            <span className="text-[9px] text-slate-500">ر.ع / OMR</span>
                          </div>
                        </td>
                        <td className="py-1.5 px-2.5 text-left pl-3 font-mono font-black text-slate-900 text-xs bg-amber-50/60">
                          {rowTotal.toFixed(3)}{' '}
                          <span className="text-[9px] text-slate-600">ر.ع / OMR</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bank Details & Totals Grid */}
            <div className="grid grid-cols-12 gap-2.5 mb-2">
              {/* Bank Transfer & Terms */}
              <div className="col-span-7 bg-slate-50 border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between">
                <div className="text-[10px] text-slate-800 leading-snug space-y-1">
                  <div>
                    <strong className="font-extrabold text-slate-900 block mb-0.5">
                      بيانات التحويل البنكي (بنك مسقط) | Bank Transfer Details (Bank Muscat)
                    </strong>
                    <span className="block text-slate-700">
                      <strong>اسم الحساب / Account Name:</strong> شركة بن كليلة العامري للتجارة
                      والاستثمار | Bin Kalilah Al Aamri Trade &amp; Investment
                    </span>
                    <span className="block text-slate-700 font-mono text-[10px]">
                      <strong>رقم الآيبان / IBAN:</strong> OM890270406077491750018
                    </span>
                  </div>
                  <div className="border-t border-slate-200 pt-1 text-[9.5px] text-slate-600 space-y-0.5">
                    <div>
                      • تم استلام البضاعة بحالة جيدة ومطابقة للمواصفات المعتمدة. |{' '}
                      <span className="font-sans">
                        Goods received in good condition as per approved specs.
                      </span>
                    </div>
                    <div>
                      • نقدر التزامكم بالسداد في الموعد المحدد، شكراً لتعاملكم معنا. |{' '}
                      <span className="font-sans">
                        Prompt payment is appreciated. Thank you for your business.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Totals Box */}
              <div className="col-span-5 bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-[10.5px] space-y-1 flex flex-col justify-between">
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>إجمالي الأكياس / Total Bags:</span>
                    <span className="font-mono font-bold text-slate-900">
                      {totalBags} كيس / {totalBags} Bags
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>إجمالي الوزن / Total Weight:</span>
                    <span className="font-mono font-bold text-slate-900">
                      {totalWeightKg.toLocaleString()} kg ({totalWeightMt} MT)
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>الخصم / Discount:</span>
                    <span className="font-mono font-bold text-slate-900">
                      {discountOmr.toFixed(3)} ر.ع / OMR
                    </span>
                  </div>
                </div>
                <div className="border-t-2 border-slate-400 pt-1.5 mt-0.5">
                  <div className="flex justify-between items-center bg-slate-200 px-2.5 py-1 rounded border border-slate-300">
                    <span className="font-black text-slate-900 text-[10.5px]">
                      الصافي المستحق / Total Due:
                    </span>
                    <span className="font-mono font-black text-slate-900 text-sm">
                      {netTotalOmr.toFixed(3)} OMR
                    </span>
                  </div>
                  <input
                    type="text"
                    value={`${amountInWordsAr} | ${amountInWordsEn}`}
                    onChange={(e) => {
                      const parts = e.target.value.split('|');
                      setAmountInWordsAr((parts[0] || '').trim());
                      setAmountInWordsEn((parts[1] || '').trim());
                    }}
                    className="w-full text-[9px] text-slate-700 font-bold text-center mt-0.5 bg-transparent focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* FOOTER & AUTHORIZED SIGNATURE */}
          <div className="pt-2 border-t border-slate-300 shrink-0 mt-auto">
            <div className="flex justify-between items-end mb-2 px-1">
              <div className="text-[9.5px] text-slate-600 space-y-0.5">
                <div className="font-bold text-slate-900">
                  شركة بن كليلة العامري للتجارة والاستثمار ش.م.م | Bin Kalilah Al Aamri Trade &amp;
                  Investment Co. LLC
                </div>
                <div>
                  س.ت: 1111041 - صلالة، سلطنة عُمان | CR: 1111041 - Salalah, Oman
                </div>
                <div>
                  للتواصل / Contact: +968 99088000 / 96070609 | فاتورة مبيعات رسمية / Official
                  Sales Invoice
                </div>
              </div>

              {/* Official Stamp & Signature Drop Zone */}
              <div className="text-center min-w-[230px] relative">
                <p className="text-[10px] font-bold text-slate-700 mb-0.5">
                  عن الشركة / الإدارة العامة | For Company / General Management
                </p>
                <div
                  onClick={() => stampInputRef.current?.click()}
                  title="اضغط لتغيير الختم والتوقيع / Click to change stamp & signature"
                  className="relative w-full h-14 flex items-center justify-center rounded border border-dashed border-transparent hover:border-amber-400 group my-0.5 cursor-pointer"
                >
                  {!stampVisible || !processedStampSrc ? (
                    <span className="text-[10px] font-medium text-slate-400 group-hover:text-amber-600 transition-colors print:hidden">
                      [ اضغط لإدراج الختم الرسمي / Click to insert stamp ]
                    </span>
                  ) : (
                    <img
                      src={processedStampSrc}
                      alt="Official Stamp & Signature"
                      className="absolute pointer-events-none transition-all duration-150 object-contain max-h-24"
                      style={{
                        width: `${stampSizePx}px`,
                        top: `${stampOffsetYPx}px`,
                      }}
                    />
                  )}
                </div>
                <div className="border-t border-slate-800/20 pt-0.5 mt-0.5">
                  <h4 className="text-xs font-black text-slate-900 tracking-wide">
                    بريك العامري | Brik Al-Aamri
                  </h4>
                  <p className="text-[9.5px] font-bold text-[#9A7B1C]">
                    المدير العام | General Manager
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-b-sm overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-[#9A7B1C] via-[#D4AF37] to-[#9A7B1C]" />
              <div className="bg-slate-800 text-white py-1 px-3 flex justify-between items-center text-[9px] font-semibold">
                <span>صلالة، سلطنة عُمان | Salalah, Oman</span>
                <span className="font-sans" dir="ltr">
                  Tel: +968 99088000 / +968 96070609
                </span>
                <span className="font-sans">Bin Kalilah Al Aamri Co. - CR: 1111041</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
