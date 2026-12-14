# لوحة التحكم الإدارية المبنية على `appState` ونظام تصدير الأعلاف إلى الإمارات
**شركة بن كليلة العامري للتجارة والاستثمار ش.م.م**

---

## 1. مخطط الحالة الأساسي (`appState` — Single Source of Truth)
يُخزَّن الكائن في `localStorage` تحت المفتاح `bin-kalilah-app-state-v1` عبر المتجر الموحد `useAppState` (`src/store/useAppState.ts`):

```json
{
  "companyName": "BIN KALILAH ALAAMRI",
  "companyNameAr": "شركة بن كليلة العامري للتجارة والإستثمار ش.م.م ",
  "heroTitle": "Feed Product Catalogue – Integrated Distribution Solution in UAE ",
  "heroTitleAr": "كتالوج منتجات الأعلاف – الحل المتكامل للتوزيع في الإمارات العربية المتحدة ",
  "flourPrice": 0,
  "sugarPrice": 0,
  "orderStatus": 1,
  "aboutEn": "We are Bin Kalila Al Ameri Trading & Investment LLC...",
  "aboutAr": "نحن شركة بن كليلة العامري للتجارة والاستثمار ش.م.م..."
}
```

### الدوال الثلاث المكشوفة في `useAppState`:
1. `updateField(key, value)` — يتحقق من نوع وقيمة الحقل ثم يكتب في `localStorage` تلقائياً بمهلة `300ms` (Auto-Save).
2. `resetAll()` — يعيد الكائن بالكامل إلى القيم الافتراضية المعتمدة بعد تأكيد مزدوج (`RESET`).
3. `importState(json)` — يتحقق بصرامة من مخطط JSON الخارجي قبل اعتماده.

---

## 2. كيفية إضافة حقل جديد لاحقاً إلى `appState`
لإضافة حقل جديد (على سبيل المثال `logoUrl: string` أو `themeColor: string`):

1. **تحديث الواجهة والقيمة الافتراضية (`src/store/useAppState.ts`)**:
   - أضف المفتاح ونوعه في `interface AppStateSchema`.
   - أضف القيمة الافتراضية المقابلة في `DEFAULT_APP_STATE`.
2. **تحديث دالة التحقق (`validateAppStateObject` في `src/store/useAppState.ts`)**:
   - أضف اسم المفتاح ضمن مصفوفة `requiredKeys` ومصفوفة التحقق من النوع (`stringKeys` أو الفحص الرقمي).
3. **ربط الحقل في لوحة التحكم (`src/components/AdminAppStatePanel.tsx`)**:
   - أضف عنصر الإدخال (`<input>` أو `<textarea>` أو `<select>`) في التبويب المناسب، ومرّر `value={appState.newField}` و`onChange={(e) => handleFieldChange('newField', e.target.value, 'newField')}`.
4. **عرض الحقل في المعاينة الحية (`Live Preview`)**:
   - اعرض `appState.newField` داخل عمود المعاينة الجانبي ليتحدث فوراً مع كل حرف يُكتب.
