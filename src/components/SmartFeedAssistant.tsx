import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  X,
  RotateCcw,
  User,
  Bot,
  HelpCircle,
  MessageSquare,
  Globe,
  Truck,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Radio,
} from 'lucide-react';
import { Lang, TranslationStrings } from '../data/feedCatalogData';
import {
  loadClonedVoiceProfile,
  ClonedVoiceProfile,
} from '../data/aegisEngineeringSpecification';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface SmartFeedAssistantProps {
  lang: Lang;
  t: TranslationStrings;
  isModalOpen: boolean;
  onOpenModal: () => void;
  onCloseModal: () => void;
  externalPrompt?: string | null;
  onConsumeExternalPrompt?: () => void;
}

export const SmartFeedAssistant: React.FC<SmartFeedAssistantProps> = ({
  lang,
  isModalOpen,
  onOpenModal,
  onCloseModal,
  externalPrompt,
  onConsumeExternalPrompt,
}) => {
  const [assistantLang, setAssistantLang] = useState<Lang>(lang);
  const [voiceProfile, setVoiceProfile] = useState<ClonedVoiceProfile>(() =>
    loadClonedVoiceProfile()
  );
  const [autoSpeakReplies, setAutoSpeakReplies] = useState<boolean>(false);
  const [isListeningMic, setIsListeningMic] = useState<boolean>(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    setAssistantLang(lang);
  }, [lang]);

  useEffect(() => {
    const syncVoiceProfile = () => {
      setVoiceProfile(loadClonedVoiceProfile());
    };
    window.addEventListener('aegis-voice-profile-updated', syncVoiceProfile);
    window.addEventListener('storage', syncVoiceProfile);
    return () => {
      window.removeEventListener('aegis-voice-profile-updated', syncVoiceProfile);
      window.removeEventListener('storage', syncVoiceProfile);
    };
  }, []);

  /**
   * Anti-Clipping Calibrated Bilingual Text-to-Speech (Web Speech API + Cloned Voice Profile Parameters)
   */
  const speakBilingualText = (textToSpeak: string, msgId?: string, targetLang?: Lang) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const cleanSpeechText = textToSpeak
      .replace(/[*#_~`>•]/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (!cleanSpeechText) return;

    const utterance = new SpeechSynthesisUtterance(cleanSpeechText);
    const effectiveLang = targetLang || (detectInputLanguage(cleanSpeechText));
    utterance.lang = effectiveLang === 'ar' ? 'ar-OM' : 'en-US';

    // Apply Cloned Voice calibration & anti-clipping headroom (-1.5 dB -> ~0.85 linear volume)
    utterance.pitch = Math.min(1.2, Math.max(0.8, voiceProfile.pitchParameter || 0.96));
    utterance.rate = Math.min(1.15, Math.max(0.85, voiceProfile.rateParameter || 0.98));
    utterance.volume = 0.85; // Calibrated anti-clipping gain

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice = voices.find((v) =>
      effectiveLang === 'ar'
        ? v.lang.toLowerCase().startsWith('ar')
        : v.lang.toLowerCase().startsWith('en')
    );
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    if (msgId) setSpeakingMessageId(msgId);
    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  };

  /**
   * Standardized Voice Command Input (Speech-to-Text in Arabic & English)
   */
  const toggleVoiceCommandListening = () => {
    if (isListeningMic) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListeningMic(false);
      return;
    }

    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = assistantLang === 'ar' ? 'ar-OM' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setIsListeningMic(true);
      recognition.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript;
        if (transcript && typeof transcript === 'string') {
          setInput(transcript);
          sendMessage(transcript);
        }
      };
      recognition.onerror = () => setIsListeningMic(false);
      recognition.onend = () => setIsListeningMic(false);

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListeningMic(false);
    }
  };

  const getInitialMessage = (currentLang: Lang): ChatMessage => ({
    id: `welcome-${currentLang}`,
    role: 'assistant',
    text:
      currentLang === 'ar'
        ? 'مرحباً بك في المساعد الذكي لشركة بن كليلة العامري للتجارة والاستثمار ش.م.م 🇴🇲🇦🇪\n\n• **المصانع الـ 8 المعتمدة والاستيراد المباشر بالترتيب**:\n1. شركة المطاحن العُمانية (أعلاف بركات)\n2. الشركة الوطنية للأعلاف (National Feed)\n3. شركة صلالة للأعلاف (التابعة لشركة مطاحن صلالة)\n4. شركة الرصيد للأعلاف\n5. مصنع ريم الأوطان (فرع السويق)\n6. مصنع النجد (أعلاف النجد)\n7. مصنع أعلاف ظفار (السنابل)\n8. الاستيراد المباشر — شركة بن كليلة العامري (نخالة القمح من اليمن وكينيا والحبوب)\n• **التفاعل الصوتي ثنائي اللغة**: يمكنك التحدث صوتياً أو الاستماع للردود بالبصمة الصوتية الرسمية المعتمدة.'
        : 'Welcome to the Smart Feed Assistant — Bin Kalilah Al-Amri Trading & Investment LLC 🇴🇲🇦🇪\n\n• **Our 8 Approved Factories & Direct Import**:\n1. Oman Flour Mills (Barakat Feeds)\n2. National Feed\n3. Salalah Feed Co. (Subsidiary of Salalah Mills Co.)\n4. Al-Raseed Feed\n5. Reem Al-Awtan Factory (Al Suwaiq)\n6. Al-Najd Factory\n7. Dhofar Cattle Feed (A\'Sanabil)\n8. Direct Import — Bin Kalilah Al-Amri (Wheat Bran from Yemen & Kenya)\n• **Bilingual Voice Interaction**: Use the microphone button for voice commands or listen to replies in our calibrated official voice.',
  });

  const [messages, setMessages] = useState<ChatMessage[]>([
    getInitialMessage(assistantLang),
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const modalEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id.startsWith('welcome-')) {
        return [getInitialMessage(assistantLang)];
      }
      return prev;
    });
  }, [assistantLang]);

  const toggleAssistantLang = () => {
    setAssistantLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
  };

  const detectInputLanguage = (text: string): Lang => {
    const arabicPattern = /[\u0600-\u06FF]/;
    if (arabicPattern.test(text)) return 'ar';
    if (/[A-Za-z]/.test(text)) return 'en';
    return assistantLang;
  };

  const quickPrompts =
    assistantLang === 'ar'
      ? [
          'ترتيب المصانع الـ 8 المعتمدة والاستيراد المباشر (نخالة اليمن وكينيا)',
          'أعلاف بركات (شركة المطاحن العُمانية) للدواجن والمواشي والإبل',
          'أعلاف الأبقار الحلوب (18% بروتين) والإبل والأغنام والدواجن',
          'أعلاف الأسماك والروبيان البحرية والمياه العذبة',
          'كيفية طلب عرض سعر والكميات المتاحة للتوريد إلى الإمارات',
        ]
      : [
          'Our 8 Approved Factories & Direct Import (Yemen & Kenya Wheat Bran)',
          'Barakat Feeds (Oman Flour Mills) for Poultry, Livestock & Camels',
          'Dairy Cattle (18% Protein), Camel, Sheep & Poultry Feeds',
          'Marine Fish, Tilapia & Shrimp Aquaculture Feeds',
          'How to Request a Quantity Quote for UAE Delivery',
        ];

  const buildClientExpertReply = (userMessage: string, replyLang: Lang): string => {
    const q = userMessage.toLowerCase();

    if (
      q.includes('stock') ||
      q.includes('inventory') ||
      q.includes('invoice') ||
      q.includes('gps') ||
      q.includes('driver') ||
      q.includes('admin') ||
      q.includes('password') ||
      q.includes('مخزون') ||
      q.includes('أرصدة') ||
      q.includes('فاتورة') ||
      q.includes('فواتير') ||
      q.includes('مسار السائق') ||
      q.includes('لوحة المالك')
    ) {
      return replyLang === 'en'
        ? '**Catalog Assistant Scope:** I provide approved product specifications and overland RFQ guidance only. Internal inventory, purchase prices, financial records, and driver GPS data are strictly isolated. Click **"Request Quantity Quote"** on any product card to request an official quote.'
        : '**نطاق المساعد الذكي:** أجيب فقط عن مواصفات الكتالوج المعتمد والمصانع الـ 8 وإجراءات التوريد البري. بيانات المخزون وأسعار الشراء والفواتير معزولة تماماً. لطلب تسعيرة رسمية حسب الكمية، اضغط على **"طلب عرض كمية"** في بطاقة المنتج.';
    }

    if (replyLang === 'en') {
      if (
        q.includes('factory') ||
        q.includes('factories') ||
        q.includes('yemen') ||
        q.includes('kenya') ||
        q.includes('bran') ||
        q.includes('raseed') ||
        q.includes('reem') ||
        q.includes('najd') ||
        q.includes('dhofar')
      ) {
        return '**Our 8 Approved Factories & Direct Import Division (Bin Kalilah Al-Amri):**\n1. **Oman Flour Mills (Barakat Feeds)**: Complete range of livestock, dairy, camel, Zaad Al-Khair & poultry feeds.\n2. **National Feed**: High-yield dairy premix, rapid fattening, Shamil camel, and poultry feeds.\n3. **Salalah Mills (A\'ALAAF)**: Pure wheat bran, dairy 18%–20%, fattening, and poultry feeds.\n4. **Al-Raseed Feed Factory**: Balanced livestock mix, wheat bran 30 kg, cleaned barley, and Dhofar pasture feed.\n5. **Reem Al-Awtan Factory (Al Suwaiq)**: Layer & broiler feeds, Al-Namoos 30 kg, grain mixes, and Italian alfalfa.\n6. **Al-Najd Factory (Al Najd Feeds)**: Sun-cured Omani alfalfa bales, Rhodes grass bales, and ruminant pellets.\n7. **Dhofar Cattle Feed (A\'Sanabil)**: General 14%, Dairy Milk-18, Mash 12%–13%, and poultry feeds.\n8. **Direct Import — Bin Kalilah Al-Amri Trading & Investment LLC**: Imported Wheat Bran from **Yemen and Kenya**, yellow corn, soybean meal, barley, and mineral salts.';
      }
      if (q.includes('starter') || q.includes('barakat')) {
        return '**Barakat Feeds (Oman Flour Mills):**\n• **Complete Livestock & Poultry Range**: Includes Zaad Al-Khair (45 kg), Ruminant General, Dairy 18%, Camel Feed, Sheep & Goat pellets, and 3-stage Poultry rations.\n• **0-Day Withdrawal Period (Broiler Starter)**: Barakat Broiler Starter (22%–23% crude protein, crumble form, 50 kg) features a **0-day withdrawal period**.';
      }
      if (
        q.includes('fish') ||
        q.includes('shrimp') ||
        q.includes('aqua') ||
        q.includes('marine') ||
        q.includes('freshwater') ||
        q.includes('tilapia') ||
        q.includes('alp-aqu')
      ) {
        return '**Aquaculture & Marine Feed Specifications:**\n• **ALP-AQU-001 Marine Fish Feed (25 kg)**: High-energy extruded marine pellets, **40.0%–46.0% crude protein** and up to **14.0% crude fat**.\n• **ALP-AQU-002 Freshwater Fish Feed — Tilapia (25 kg / 40 kg)**: Extruded **floating pellets (2–6 mm)**, **28.0%–36.0% crude protein**.\n• **ALP-AQU-003 Shrimp Feed (25 kg)**: Crumble & micro-pellet form, **35.0%–40.0% crude protein**, engineered for **over 2 hours of underwater stability**.';
      }
      if (
        q.includes('price') ||
        q.includes('quote') ||
        q.includes('rfq') ||
        q.includes('overland') ||
        q.includes('uae') ||
        q.includes('sweihan') ||
        q.includes('al ain') ||
        q.includes('abu dhabi')
      ) {
        return '**Direct Overland Supply & Quantity Quotes (Oman ⇄ UAE):**\n• **Fast Overland Delivery**: We supply wholesale and retail orders across Salalah, Suwaiq, Sweihan, Al Ain, and Abu Dhabi with full customs and veterinary clearance.\n• **Quantity-Based Quotation**: Click **"Request Quantity Quote"** on any product card or contact us directly at **+968 99088000 | +968 96070609**.';
      }
      if (q.includes('dairy') || q.includes('cattle') || q.includes('milk') || q.includes('18%')) {
        return '**Dairy Cattle Feeds (18% – 21% Protein):**\n• **Barakat Dairy Cattle 18% (50 kg)**: High-energy plant-protein pellets.\n• **National Feed Dairy Premix / Concentrate (25 kg / 50 kg)**: High-yield milk production formula.\n• **Salalah Mills A\'ALAAF Dairy (50 kg)**: Heat-treated 18%–20% protein pellets.\n• **A\'Sanabil Dairy Milk-18 (50 kg)**: 4mm/8mm fortified lactation pellets.';
      }
      if (q.includes('camel') || q.includes('sheep') || q.includes('goat') || q.includes('fattening') || q.includes('livestock')) {
        return '**Camel, Sheep & Livestock Feeds:**\n• **Camel Feeds (30/40/50 kg)**: Barakat Camel Feed, National Feed Shamil Camel (12%–14%), and Al-Raseed / Al-Najd rations.\n• **Fattening & General Ruminant (40/45/50 kg)**: Barakat General Ruminant, Zaad Al-Khair (45 kg), National Feed High Fattening, Salalah Mills Fattening, Al-Raseed Balanced Mix, and A\'Sanabil General 14%.\n• **Direct Import & Roughages**: Yemen & Kenya Imported Wheat Bran under Bin Kalilah Al-Amri, plus Al-Najd Alfalfa & Rhodes Grass Bales.';
      }
      if (q.includes('poultry') || q.includes('broiler') || q.includes('finisher') || q.includes('layer') || q.includes('bird')) {
        return '**Poultry & Specialty Bird Feeds:**\n• **Broiler Starter / Grower / Finisher (25/50 kg)**: 19%–23% crude protein across Barakat, National Feed, Salalah Mills, Reem Al-Awtan, and A\'Sanabil.\n• **Layer Production Feed (25/50 kg)**: 17%–18% protein with balanced calcium.\n• **Reem Al-Awtan Grain Blends**: Al-Namoos 30 kg, Sunflower seeds, Love Birds mix, and Bajri.';
      }
      return '**Bin Kalilah Al-Amri Bilingual Smart Assistant:**\nAsk me about our **8 ordered factories & Bin Kalilah Direct Import (Yemen & Kenya Wheat Bran)**, **Barakat Feeds (Zaad Al-Khair, Dairy, Camel, Poultry)**, **National Feed Dairy Premix**, or **wholesale overland delivery to the UAE**.';
    }

    if (
      q.includes('مصانع') ||
      q.includes('مصنع') ||
      q.includes('ترتيب') ||
      q.includes('يمن') ||
      q.includes('كينيا') ||
      q.includes('نخالة') ||
      q.includes('سبوس') ||
      q.includes('استيراد') ||
      q.includes('رصيد') ||
      q.includes('ريم الأوطان') ||
      q.includes('نجد') ||
      q.includes('ظفار') ||
      q.includes('سنابل')
    ) {
      return '**المصانع الـ 8 المعتمدة وقسم الاستيراد المباشر (مرتبة حسب الأولوية المعتمدة):**\n1. **شركة المطاحن العُمانية (أعلاف بركات)**: أعلاف الدواجن والمواشي والأبقار الحلوب والإبل وعلف زاد الخير.\n2. **الشركة الوطنية للأعلاف (National Feed)**: مركز إدرار الحليب، التسمين السريع، شامل للإبل، والدواجن.\n3. **شركة مطاحن صلالة (أعلاف الخريف — A\'ALAAF)**: سبوس ونخالة القمح النقية، أبقار حلوب، تسمين، ودواجن.\n4. **شركة الرصيد للأعلاف الحيوانية**: نخالة قمح الرصيد، علف الرصيد الاقتصادي، شعير الرصيد المنظف، وعلف مراعي ظفار.\n5. **مصنع ريم الأوطان للأعلاف (السويق)**: أعلاف الدواجن البياض واللاحم، علف الناموس، خلطات الحبوب، والبرسيم الإيطالي.\n6. **مصنع النجد (أعلاف النجد)**: بالات برسيم النجد المجفف (قت عُماني)، حشيشة الرودس، وعلف النجد للمجترات.\n7. **مصنع أعلاف ظفار (أعلاف السنابل — A\'Sanabil)**: علف السنابل العام 14%، إدرار الحليب 18%، المجروش، والدواجن.\n8. **شركة بن كليلة العامري للتجارة والاستثمار — الاستيراد المباشر**: **نخالة القمح المستوردة من اليمن وكينيا**، الذرة الصفراء، كسب فول الصويا، الشعير، والأملاح المعدنية.';
    }

    if (
      q.includes('سويحان') ||
      q.includes('خطم الشكلة') ||
      q.includes('نقل') ||
      q.includes('شحن') ||
      q.includes('بري') ||
      q.includes('تريلة') ||
      q.includes('قاطرة') ||
      q.includes('إمارات') ||
      q.includes('امارات') ||
      q.includes('العين') ||
      q.includes('أبوظبي') ||
      q.includes('ابوظبي') ||
      q.includes('سعر') ||
      q.includes('تسعير') ||
      q.includes('بكم') ||
      q.includes('48') ||
      q.includes('توريد')
    ) {
      return '**التوريد والشحن البري المعتمد (سلطنة عُمان ⇄ الإمارات):**\n• **تغطية شاملة للجملة والتجزئة**: نوفر شحنات الأعلاف المباشرة بالطن وبالكيس لعملائنا ومزارع الثروة الحيوانية في **صلالة والسويق وسويحان والوثبة والعين وأبوظبي** مع كامل شهادات التحليل والتصاريح الجمركية.\n• **طلب عرض كمية**: اضغط على زر **"طلب عرض كمية"** تحت أي منتج أو تواصل مباشرة عبر الهاتف/واتساب (**+968 99088000 | +968 96070609**).';
    }

    if (
      q.includes('سحب') ||
      q.includes('0 يوم') ||
      q.includes('صفر يوم') ||
      q.includes('بادي لاحم') ||
      q.includes('بركات') ||
      q.includes('زاد الخير')
    ) {
      return '**مميزات أعلاف بركات (شركة المطاحن العُمانية):**\n• **تشكيلة متكاملة للمواشي والدواجن**: تشمل علف **زاد الخير (45 كجم)**، علف المجترات العام، إدرار الحليب 18%، علف الإبل، وعلف الأغنام والماعز.\n• **فترة السحب (0 يوم) لبادي لاحم**: يتميز علف **بادي دجاج لاحم (Broiler Starter 22%–23% بروتين)** بفترة سحب **(0 يوم)**.';
    }

    if (
      q.includes('alp-aqu') ||
      q.includes('بلطي') ||
      q.includes('عذبة') ||
      q.includes('سمك') ||
      q.includes('أسماك') ||
      q.includes('اسماك') ||
      q.includes('روبيان') ||
      q.includes('بحرية')
    ) {
      return '**مواصفات أعلاف الأسماك والروبيان والأحياء المائية:**\n• **ALP-AQU-001 أعلاف الأسماك البحرية (25 kg)**: حبيبات بحرية مبثوقة عالية الطاقة، بروتين خام **40.0%–46.0%** ودهون حتى **14.0%**.\n• **ALP-AQU-002 أعلاف أسماك المياه العذبة — البلطي (25 kg، 40 kg)**: **حبيبات عائمة بقياس (2–6 ملم)**، بروتين خام **28.0%–36.0%**.\n• **ALP-AQU-003 أعلاف الروبيان — Shrimp Feed (25 kg)**: **مفتت وحبيبات دقيقة**، بروتين خام **35.0%–40.0%**، مع **ثبات مائي أكثر من ساعتين**.';
    }

    if (q.includes('أبقار') || q.includes('ابقار') || q.includes('حلوب') || q.includes('حليب') || q.includes('18')) {
      return '**أعلاف الأبقار الحلوب وإدرار الحليب:**\n• **1. شركة المطاحن العُمانية (أعلاف بركات)**: علف أبقار حلوب 18% بروتين (50 كجم / 10 كجم).\n• **2. الشركة الوطنية للأعلاف (National Feed)**: مركز إدرار الحليب (Dairy Premix 25 كجم / 50 كجم — 18%–21% بروتين).\n• **3. شركة مطاحن صلالة (A\'ALAAF)**: علف أبقار حلوب معالج حرارياً (18%–20% بروتين — 50 كجم).\n• **7. مصنع أعلاف ظفار (السنابل)**: علف السنابل إدرار الحليب 18% (حبيبات 4 ملم و8 ملم — 50 كجم).';
    }

    if (
      q.includes('إبل') ||
      q.includes('ابل') ||
      q.includes('أغنام') ||
      q.includes('اغنام') ||
      q.includes('ماشية') ||
      q.includes('مواشي') ||
      q.includes('تسمين')
    ) {
      return '**أعلاف الإبل والأغنام والتسمين عبر المصانع الـ 8 المعتمدة:**\n• **أعلاف الإبل والمواشي**: علف بركات للإبل والمجترات وعلف زاد الخير 45 كجم (المطاحن العُمانية)، علف شامل للإبل والتسمين السريع (الوطنية للأعلاف)، علف التسمين ومجترات 13% (مطاحن صلالة)، خلطة الرصيد الاقتصادية وشعير الرصيد (الرصيد للأعلاف)، وعلف السنابل العام 14% (مصنع أعلاف ظفار).\n• **الأعلاف الخضراء والاستيراد المباشر**: بالات برسيم ورودس النجد وعلف النجد المكبوس (مصنع النجد)، بالإضافة إلى **نخالة القمح المستوردة من اليمن وكينيا** تحت قسم الاستيراد المباشر لشركة بن كليلة العامري.';
    }

    if (
      q.includes('دواجن') ||
      q.includes('بادي') ||
      q.includes('نامي') ||
      q.includes('ناهي') ||
      q.includes('بياض') ||
      q.includes('طيور') ||
      q.includes('حمام')
    ) {
      return '**أعلاف الدواجن والطيور عبر المصانع المعتمدة:**\n• **1. المطاحن العُمانية (أعلاف بركات)**: دواجن بادي (فترة سحب 0 يوم)، نامي، ناهي، وبياض 17% (عبوات 10 كجم / 50 كجم).\n• **2. الوطنية للأعلاف و3. مطاحن صلالة و7. أعلاف ظفار**: أعلاف دجاج لاحم وبياض متكاملة.\n• **5. مصنع ريم الأوطان**: علف الدواجن البياض واللاحم، علف الناموس (30 كجم)، حب الشمس، وحب الطيور المشكل.';
    }

    return '**المساعد الذكي التفاعلي — شركة بن كليلة العامري للتجارة والاستثمار ش.م.م:**\nأجيبك فوراً (نصياً وصوتياً بالعربية والإنجليزية) عن:\n• **المصانع الـ 8 المعتمدة بالترتيب**: (1. المطاحن العُمانية — أعلاف بركات، 2. الوطنية للأعلاف، 3. مطاحن صلالة، 4. الرصيد للأعلاف، 5. مصنع ريم الأوطان، 6. مصنع النجد، 7. مصنع أعلاف ظفار — السنابل، 8. الاستيراد المباشر لشركة بن كليلة العامري لنخالة القمح من اليمن وكينيا).\n• **لطلب تسعيرة أو التواصل المباشر**: +968 99088000 | +968 96070609.';
  };

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || isLoading) return;

    const detectedLang = detectInputLanguage(query);
    if (detectedLang !== assistantLang) {
      setAssistantLang(detectedLang);
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setIsLoading(true);

    try {
      const payload = [...messages, userMsg].map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text,
      }));

      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: payload, preferredLang: detectedLang }),
      });

      const contentType = res.headers.get('content-type') || '';
      let replyText = '';

      if (res.ok && contentType.includes('application/json')) {
        const rawText = await res.text();
        try {
          const data = JSON.parse(rawText);
          if (data && typeof data.text === 'string' && data.text.trim()) {
            replyText = data.text.trim();
          }
        } catch {
          replyText = '';
        }
      }

      if (!replyText) {
        replyText = buildClientExpertReply(query, detectedLang);
      }

      const replyId = `a-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: 'assistant',
          text: replyText,
        },
      ]);
      if (autoSpeakReplies) {
        speakBilingualText(replyText, replyId, detectedLang);
      }
    } catch {
      const fallbackText = buildClientExpertReply(query, detectedLang);
      const replyId = `a-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: 'assistant',
          text: fallbackText,
        },
      ]);
      if (autoSpeakReplies) {
        speakBilingualText(fallbackText, replyId, detectedLang);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (externalPrompt) {
      sendMessage(externalPrompt);
      if (onConsumeExternalPrompt) onConsumeExternalPrompt();
    }
  }, [externalPrompt]);

  useEffect(() => {
    modalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isModalOpen]);

  const handleReset = () => {
    stopSpeaking();
    setMessages([getInitialMessage(assistantLang)]);
  };

  return (
    <>
      {/* Compact Floating Smart Assistant Button on Bottom-Right */}
      <button
        type="button"
        onClick={onOpenModal}
        className="fixed bottom-4 right-4 z-[90] px-3.5 py-2 bg-[#1B543F]/95 hover:bg-[#143F2F] text-white backdrop-blur-md rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.38)] transition-all hover:scale-105 no-print flex items-center gap-2 cursor-pointer border border-[#D4AF37]/80 group"
        title={assistantLang === 'ar' ? 'المساعد الذكي للكتالوج (نص + صوت)' : 'Smart Catalog Assistant (Text + Voice)'}
      >
        <Sparkles className="w-4 h-4 text-[#F3E1A0]" />
        <span className="text-xs font-black">
          {assistantLang === 'ar' ? 'المساعد الذكي' : 'Smart Assistant'}
        </span>
      </button>

      {/* Clean Compact Glassmorphic Assistant Modal (Tab 9 Dark Emerald & Gold Standard) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[170] flex items-center justify-center p-3 sm:p-5 no-print">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
            onClick={() => {
              stopSpeaking();
              onCloseModal();
            }}
          />
          <div
            className="relative aegis-tab9-glass w-full max-w-xl h-[80vh] rounded-3xl z-10 shadow-2xl flex flex-col overflow-hidden"
            dir={assistantLang === 'ar' ? 'rtl' : 'ltr'}
          >
            {/* Modal Header */}
            <div className="bg-[#062E24]/90 text-white px-4 py-3.5 flex items-center justify-between border-b border-[#D4AF37]/45">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#041A13]/85 border border-[#D4AF37]/60 flex items-center justify-center text-[#FBBF24]">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="aegis-3d-heading text-sm sm:text-base">
                    {assistantLang === 'ar'
                      ? 'المساعد الذكي — كتالوج الأعلاف والتفاعل الصوتي'
                      : 'Smart Assistant — Feed Catalog & Voice Integration'}
                  </h3>
                  <p className="text-[11px] aegis-gold-kicker flex items-center gap-1.5">
                    <Radio className="w-3 h-3 text-emerald-300" />
                    <span>
                      {assistantLang === 'ar'
                        ? `البصمة الصوتية الرسمية نشطة (${voiceProfile.gainAntiClippingDb} dB Anti-Clipping)`
                        : `Cloned Executive Voice Active (${voiceProfile.gainAntiClippingDb} dB Anti-Clipping)`}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = !autoSpeakReplies;
                    setAutoSpeakReplies(next);
                    if (!next) stopSpeaking();
                  }}
                  title={
                    assistantLang === 'ar'
                      ? 'تفعيل/إيقاف النطق الصوتي التلقائي للردود'
                      : 'Toggle automatic voice response'
                  }
                  className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold flex items-center gap-1 cursor-pointer transition-all ${
                    autoSpeakReplies
                      ? 'bg-emerald-700 text-white border-emerald-400'
                      : 'bg-[#041A13]/80 text-white/85 border-[#D4AF37]/40 hover:bg-[#0B3D2E]'
                  }`}
                >
                  {autoSpeakReplies ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#FBBF24]" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  <span className="text-[11px]">
                    {assistantLang === 'ar'
                      ? autoSpeakReplies
                        ? 'نطق تلقائي ✓'
                        : 'صامت'
                      : autoSpeakReplies
                      ? 'Auto-Voice ✓'
                      : 'Muted'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleAssistantLang}
                  className="px-2.5 py-1 rounded-lg bg-[#041A13]/80 hover:bg-[#D4AF37] text-white hover:text-[#041A13] border border-[#D4AF37]/50 text-xs font-extrabold flex items-center gap-1 cursor-pointer transition-all"
                >
                  <Globe className="w-3 h-3" />
                  <span>{assistantLang === 'ar' ? 'EN' : 'عربي'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="p-1.5 rounded-lg hover:bg-black/30 text-white/80 hover:text-white transition-colors cursor-pointer"
                  title={assistantLang === 'ar' ? 'محادثة جديدة' : 'Reset'}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    onCloseModal();
                  }}
                  className="p-1.5 rounded-lg hover:bg-black/30 text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-3 py-2.5 bg-[#041A13]/75 border-b border-[#D4AF37]/25 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <HelpCircle className="w-4 h-4 text-[#FBBF24] shrink-0" />
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                {quickPrompts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isLoading}
                    onClick={() => sendMessage(q)}
                    className="aegis-tab9-card hover:bg-[#0B3D2E] px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#F8FAFC] transition-all cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#041A13]/55">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 max-w-[88%] ${
                    msg.role === 'user' ? 'ms-auto flex-row-reverse' : 'me-auto'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-[#D4AF37]/40 ${
                      msg.role === 'user'
                        ? 'bg-[#0F294A] text-white'
                        : 'bg-[#062E24] text-[#FBBF24]'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <User className="w-3.5 h-3.5" />
                    ) : (
                      <Bot className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div
                    className={`p-3 rounded-2xl text-xs aegis-3d-body space-y-2 ${
                      msg.role === 'user'
                        ? 'bg-[#0F294A]/90 text-white font-semibold border border-[#D4AF37]/30'
                        : 'aegis-tab9-card text-[#F8FAFC] font-medium'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    {msg.role === 'assistant' && (
                      <div className="pt-1 border-t border-white/10 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            speakingMessageId === msg.id
                              ? stopSpeaking()
                              : speakBilingualText(msg.text, msg.id)
                          }
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#041A13]/85 hover:bg-emerald-800 text-[10px] font-black text-emerald-200 border border-[#D4AF37]/35 cursor-pointer"
                        >
                          {speakingMessageId === msg.id ? (
                            <>
                              <VolumeX className="w-3 h-3 text-rose-300" />
                              <span>{assistantLang === 'ar' ? 'إيقاف الصوت' : 'Stop Voice'}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3 text-[#FBBF24]" />
                              <span>
                                {assistantLang === 'ar'
                                  ? 'استمع بالبصمة الصوتية'
                                  : 'Listen (Cloned Voice)'}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="text-xs aegis-gold-kicker px-2 animate-pulse">
                  {assistantLang === 'ar' ? 'جاري التحقق من قاعدة البيانات المركزية...' : 'Checking centralized real-time database...'}
                </div>
              )}
              <div ref={modalEndRef} />
            </div>

            {/* Input Form with Standardized Voice Command Mic Button */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 bg-[#041A13]/85 border-t border-[#D4AF37]/30 flex items-center gap-2"
            >
              <button
                type="button"
                onClick={toggleVoiceCommandListening}
                title={
                  assistantLang === 'ar'
                    ? 'إدخال صوتي مباشر (Web Speech API — عربي / إنجليزي)'
                    : 'Voice Command Input (Web Speech API — AR / EN)'
                }
                className={`p-2.5 rounded-xl border transition-all cursor-pointer shrink-0 flex items-center justify-center ${
                  isListeningMic
                    ? 'bg-rose-600 text-white border-rose-300 animate-pulse'
                    : 'bg-[#062E24]/90 hover:bg-[#0B3D2E] text-[#FBBF24] border-[#D4AF37]/50'
                }`}
              >
                {isListeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
                placeholder={
                  isListeningMic
                    ? assistantLang === 'ar'
                      ? 'تحدث الآن... جاري الاستماع الصوتي ثنائي اللغة'
                      : 'Speak now... Bilingual voice recognition active'
                    : assistantLang === 'ar'
                    ? 'اسأل نصياً أو صوتياً عن المنتجات والتوريد...'
                    : 'Ask by text or voice about products & supply...'
                }
                className="flex-1 bg-[#062E24]/80 border border-[#D4AF37]/35 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#F8FAFC] placeholder:text-emerald-200/50 outline-none focus:border-[#FBBF24]"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="px-4 py-2.5 bg-[#0B3D2E] text-white hover:bg-[#115E46] border border-[#D4AF37]/60 disabled:opacity-40 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-extrabold shrink-0"
              >
                <Send className="w-3.5 h-3.5 text-[#FBBF24]" />
                <span>{assistantLang === 'ar' ? 'إرسال' : 'Send'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
