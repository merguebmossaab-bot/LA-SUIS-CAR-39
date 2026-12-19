import type {
  AdvisorPriority,
  AdvisorUseCase,
  BudgetTier,
  DocumentStatus,
  FuelType,
  Language,
  SortOption,
  TransmissionType,
  VehicleOrigin,
  VehicleStatus,
  VehicleType,
} from '../types/vehicle';

export interface Translations {
  metaTitle: string;
  brand: {
    namePrimary: string;
    nameSecondary: string;
    fullName: string;
    category: string;
    address: string;
    city: string;
  };
  nav: {
    home: string;
    catalog: string;
    advisor: string;
    location: string;
    callNow: string;
    favoritesAria: string;
    adminAria: string;
    toggleThemeLight: string;
    toggleThemeDark: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    badge: string;
    deliveryBadge: string;
    headlineLead: string;
    headlineAccent: string;
    subheadline: string;
    browseCta: string;
    advisorCta: string;
    scrollCue: string;
    searchPlaceholder: string;
    searchBtn: string;
    trustPoints: [string, string, string];
  };
  filters: {
    title: string;
    resultsCount: (shown: number, total: number) => string;
    reset: string;
    vehicleTypeLabel: string;
    budgetLabel: string;
    originLabel: string;
    transmissionLabel: string;
    fuelLabel: string;
    sortLabel: string;
    customPriceLabel: string;
    customPriceUpTo: string;
    customPriceInputLabel: string;
    vehicleTypes: Record<VehicleType | 'all', string>;
    budgetTiers: Record<BudgetTier, string>;
    origins: Record<VehicleOrigin | 'all', string>;
    transmissions: Record<TransmissionType | 'all', string>;
    fuels: Record<FuelType | 'all', string>;
    sorts: Record<SortOption, string>;
    emptyTitle: string;
    emptyDesc: string;
    emptyReset: string;
    emptyWhatsapp: string;
    emptyWhatsappMessage: (query: string) => string;
  };
  card: {
    details: string;
    videoBadge: string;
    favoriteAdd: string;
    favoriteRemove: string;
    compareAdd: string;
    compareRemove: string;
    compareMaxReached: string;
    statuses: Record<VehicleStatus, string>;
    documentStatuses: Record<DocumentStatus, string>;
    specs: {
      year: string;
      mileage: string;
      transmission: string;
      fuel: string;
      engine: string;
      color: string;
      type: string;
      origin: string;
      stockCode: string;
      documents: string;
    };
  };
  detailsModal: {
    close: string;
    watchVideo: string;
    deliveryBadge: string;
    wilayaSelectLabel: string;
    wilayaSearchPlaceholder: string;
    wilayaNone: string;
    notesTitle: string;
    specsTitle: string;
    tradeInTitle: string;
    tradeInSubtitle: string;
    tradeInInputLabel: string;
    tradeInPlaceholder: string;
    tradeInRemainingLabel: string;
    tradeInOverLabel: string;
    sendTradeInWhatsapp: string;
    callDirect: string;
    inquireWhatsapp: string;
    whatsappInquiry: (
      name: string,
      year: number,
      price: string,
      wilayaName?: string
    ) => string;
    whatsappTradeIn: (
      name: string,
      year: number,
      price: string,
      tradeInValue: string,
      remaining: string,
      wilayaName?: string
    ) => string;
  };
  advisor: {
    title: string;
    subtitle: string;
    close: string;
    stepOf: (step: number, total: number) => string;
    next: string;
    prev: string;
    findMatches: string;
    restart: string;
    step1Title: string;
    desiredCarLabel: string;
    desiredCarPlaceholder: string;
    wilayaLabel: string;
    step2Title: string;
    step3Title: string;
    budgets: Record<'under150' | '150to300' | '300to500' | 'open', string>;
    uses: Record<AdvisorUseCase, { title: string; desc: string }>;
    priorities: Record<AdvisorPriority, { title: string; desc: string }>;
    resultsTitle: string;
    resultsSubtitle: string;
    matchLabel: string;
    viewDetails: string;
    noMatches: string;
    notFoundBanner: (carName: string) => string;
    orderExactCta: (carName: string) => string;
    orderExactWhatsapp: (
      carName: string,
      budget: string,
      wilayaName?: string
    ) => string;
    reasons: {
      nameMatch: string;
      budgetFit: string;
      useFit: string;
      fuelEconomy: string;
      lowMileage: string;
      luxuryComfort: string;
      affordableChoice: string;
    };
  };
  compare: {
    barText: (count: number) => string;
    openModal: string;
    clearAll: string;
    modalTitle: string;
    close: string;
    attribute: string;
    price: string;
    inquire: string;
  };
  favorites: {
    title: string;
    subtitle: string;
    close: string;
    emptyTitle: string;
    emptyDesc: string;
    viewDetails: string;
    remove: string;
  };
  trust: {
    badge: string;
    title: string;
    subtitle: string;
    cards: Array<{ title: string; desc: string }>;
  };
  contact: {
    eyebrow: string;
    title: string;
    subtitle: string;
    addressLabel: string;
    phoneLabel: string;
    hoursLabel: string;
    hoursValue: string;
    openMaps: string;
    callBtn: string;
    whatsappBtn: string;
    requestFormTitle: string;
    requestFormSubtitle: string;
    requestModelLabel: string;
    requestModelPlaceholder: string;
    requestBudgetLabel: string;
    requestBudgetPlaceholder: string;
    requestWilayaLabel: string;
    requestNotesLabel: string;
    requestNotesPlaceholder: string;
    requestSubmit: string;
    requestWhatsappTemplate: (
      model: string,
      budget: string,
      wilaya: string,
      notes: string
    ) => string;
  };
  admin: {
    pinTitle: string;
    pinSubtitle: string;
    pinPlaceholder: string;
    pinError: string;
    pinAttemptsRemaining: (remaining: number) => string;
    pinLockedOut: (countdown: string) => string;
    pinSessionTimeout: string;
    pinDecryptError: string;
    pinSubmit: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    totpLabel: string;
    totpPlaceholder: string;
    totpSubtitle: string;
    verify2faBtn: string;
    forgotLink: string;
    forgotTitle: string;
    forgotSubmit: string;
    forgotSent: string;
    resetTokenLabel: string;
    resetNewPasswordLabel: string;
    resetSubmit: string;
    resetSuccess: string;
    backToLogin: string;
    humanCheckNotice: string;
    safeLogout: string;
    encryptedBadge: string;
    panelTitle: string;
    panelSubtitle: string;
    close: string;
    tabs: {
      dashboard: string;
      inventory: string;
      formAdd: string;
      formEdit: string;
      reports: string;
    };
    dashboard: {
      totalInStock: string;
      unitsLabel: string;
      stockCostValue: string;
      expectedMarketValue: string;
      soldVehicles: string;
      soldRevenueLabel: string;
      realizedProfit: string;
      alertsTitle: string;
      noAlerts: string;
      pendingDocsAlert: string;
      agedStockAlert: (days: number) => string;
      daysUnit: string;
      quickEdit: string;
    };
    inventory: {
      searchPlaceholder: string;
      allStatuses: string;
      allTypes: string;
      allOrigins: string;
      allDocs: string;
      showSoldPublic: string;
      showMaintenancePublic: string;
      cols: {
        vehicle: string;
        sku: string;
        status: string;
        listedPrice: string;
        totalCost: string;
        profit: string;
        documents: string;
        days: string;
        actions: string;
      };
      daysSuffix: string;
      actions: {
        edit: string;
        markSold: string;
        duplicate: string;
        print: string;
        delete: string;
      };
      empty: string;
    };
    markSold: {
      title: string;
      subtitle: string;
      salePriceLabel: string;
      buyerNameLabel: string;
      buyerNamePlaceholder: string;
      buyerPhoneLabel: string;
      buyerPhonePlaceholder: string;
      saleDateLabel: string;
      totalCostPreview: string;
      netProfitPreview: string;
      cancel: string;
      confirm: string;
    };
    form: {
      sectionGeneral: string;
      sectionFinancials: string;
      sectionDocs: string;
      liveMarginLabel: string;
      totalCostLabel: string;
      autoSkuBadge: string;
      cancel: string;
      saveAdd: string;
      saveEdit: string;
      uploadImage: string;
      uploadHint: string;
      invalidImageUrlError: string;
      invalidVideoUrlError: string;
      fields: {
        name: string;
        year: string;
        price: string;
        vehicleType: string;
        origin: string;
        transmission: string;
        fuel: string;
        mileage: string;
        engine: string;
        color: string;
        status: string;
        imageUrl: string;
        videoUrl: string;
        videoPlaceholder: string;
        notesAr: string;
        notesFr: string;
        stockCode: string;
        vin: string;
        vinPlaceholder: string;
        purchasePrice: string;
        extraCosts: string;
        supplierName: string;
        supplierPlaceholder: string;
        dateAdded: string;
        documentStatus: string;
        internalNotes: string;
        internalNotesPlaceholder: string;
      };
    };
    reports: {
      exportTitle: string;
      exportDesc: string;
      exportCsvBtn: string;
      exportJsonBtn: string;
      importTitle: string;
      importDesc: string;
      importJsonBtn: string;
      importSuccess: (count: number) => string;
      importError: string;
      socialTitle: string;
      socialSubtitle: string;
      socialSaved: string;
      socialUrlError: string;
      socialSaveBtn: string;
      socialResetBtn: string;
      pinSecurityTitle: string;
      pinSecuritySubtitle: string;
      currentPinLabel: string;
      newPinLabel: string;
      confirmPinLabel: string;
      changePinBtn: string;
      changePinSuccess: string;
      changePinMismatch: string;
      changePinWrongCurrent: string;
      twoFactorTitle: string;
      twoFactorSubtitle: string;
      twoFactorEnabledBadge: string;
      twoFactorDisabledBadge: string;
      twoFactorSetupBtn: string;
      twoFactorConfirmBtn: string;
      twoFactorDisableBtn: string;
      twoFactorScanHint: string;
      twoFactorCodePlaceholder: string;
      backupServerBtn: string;
      backupServerDone: (name: string) => string;
      securityAlertsTitle: string;
      securityAlertsEmpty: string;
      phonesTitle: string;
      phonesSubtitle: string;
      phoneLabelArPlaceholder: string;
      phoneLabelFrPlaceholder: string;
      phoneDisplayPlaceholder: string;
      addPhoneBtn: string;
      primaryBadge: string;
      dangerTitle: string;
      dangerDesc: string;
      resetDefaultsBtn: string;
      confirmResetTitle: string;
      confirmResetDesc: string;
      confirmResetCancel: string;
      confirmResetProceed: string;
    };
    printSheet: {
      title: string;
      printBtn: string;
      close: string;
      showroomTag: string;
      priceLabel: string;
      specsHeading: string;
      notesHeading: string;
      footerNotice: string;
    };
  };
  footer: {
    desc: string;
    quickLinks: string;
    contactTitle: string;
    followUs: string;
    rights: string;
  };
  floatingWhatsapp: {
    label: string;
    defaultMessage: string;
  };
  antiBot: {
    humanVerifyTitle: string;
    sliderAria: string;
    slidePrompt: string;
    verifiedBadge: string;
    switchToMath: string;
    switchToSlider: string;
    mathPrompt: string;
    mathWrong: string;
    verifyRequired: string;
    fillTooFast: string;
    rateLimited: (seconds: number) => string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ar: {
    metaTitle: 'معرض لاسويس للسيارات | La Suisse Automobiles — الوادي، الجزائر',
    brand: {
      namePrimary: 'معرض لاسويس',
      nameSecondary: 'للسيارات',
      fullName: 'معرض لاسويس للسيارات',
      category: 'تاجر سيارات وشاحنات',
      address: '9V36+FX4، الوادي، الجزائر',
      city: 'الوادي، الجزائر',
    },
    nav: {
      home: 'الرئيسية',
      catalog: 'المعرض',
      advisor: 'ساعدني أختار',
      location: 'موقعنا',
      callNow: 'اتصل الآن',
      favoritesAria: 'المفضلة',
      adminAria: 'نظام إدارة المعرض',
      toggleThemeLight: 'تفعيل الوضع الفاتح',
      toggleThemeDark: 'تفعيل الوضع الليلي',
      openMenu: 'فتح القائمة',
      closeMenu: 'إغلاق القائمة',
    },
    hero: {
      badge: 'معرض لاسويس للسيارات • الوادي',
      deliveryBadge: 'التوصيل متوفر لجميع الـ 69 ولاية',
      headlineLead: 'اختيارك الذكي لسيارة',
      headlineAccent: 'أو شاحنة مضمونة',
      subheadline:
        'في معرض لاسويس للسيارات بالوادي، نوفر لك السيارات السياحية، النفعية، الشاحنات، وسيارات الدفع الرباعي بمختلف الميزانيات، مع فحص شفاف ووثائق جاهزة.',
      browseCta: 'تصفح المركبات',
      advisorCta: 'ساعدني أختار السيارة الأنسب',
      scrollCue: 'اكتشف المعرض',
      searchPlaceholder: 'ابحث بالاسم أو الموديل (مثال: Symbol، Hilux، Tiggo، DFSK...)',
      searchBtn: 'بحث',
      trustPoints: [
        'تشكيلة شاملة لجميع الميزانيات',
        'فحص تقني ووثائق صافية 100%',
        'التوصيل متوفر لجميع الـ 69 ولاية',
      ],
    },
    filters: {
      title: 'التصنيف الذكي للمركبات',
      resultsCount: (shown, total) => `عرض ${shown} من أصل ${total} مركبة`,
      reset: 'إعادة تعيين',
      vehicleTypeLabel: 'نوع المركبة',
      budgetLabel: 'الميزانية',
      originLabel: 'المنشأ',
      transmissionLabel: 'ناقل الحركة',
      fuelLabel: 'الوقود',
      sortLabel: 'ترتيب حسب',
      customPriceLabel: 'سقف الميزانية المخصص (ابتداءً من 1,500,000 دج)',
      customPriceUpTo: 'حتى:',
      customPriceInputLabel: 'أدخل الميزانية (دج)',
      vehicleTypes: {
        all: 'الكل',
        car: 'سيارات سياحية',
        utility: 'سيارات نفعية',
        truck: 'شاحنات',
        suv: 'SUV / 4x4',
      },
      budgetTiers: {
        all: 'الكل',
        under150: 'أقل من أو يساوي 1,500,000 دج (≤ 150 مليون)',
        '150to300': 'من 1,500,000 إلى 3,000,000 دج (150 – 300 مليون)',
        '300to500': 'من 3,000,000 إلى 5,000,000 دج (300 – 500 مليون)',
        over500: 'أكثر من 5,000,000 دج (> 500 مليون)',
      },
      origins: {
        all: 'الكل',
        chinese: 'صينية',
        european: 'أوروبية',
        asian: 'آسيوية (كورية / يابانية)',
      },
      transmissions: {
        all: 'الكل',
        automatic: 'أوتوماتيك',
        manual: 'يدوي',
      },
      fuels: {
        all: 'الكل',
        petrol: 'بنزين',
        diesel: 'ديزل',
        hybrid: 'هجين',
      },
      sorts: {
        newest: 'الأحدث موديلاً',
        priceAsc: 'الأقل سعراً',
        priceDesc: 'الأعلى سعراً',
        mileageAsc: 'أقل كيلومتراج',
      },
      emptyTitle: 'لا توجد مركبات مطابقة لهذه الفلاتر حالياً',
      emptyDesc:
        'يمكنك إعادة ضبط الفلاتر لعرض جميع المركبات، أو طلب هذه المواصفات مباشرة عبر واتساب وسنوفرها لك.',
      emptyReset: 'إعادة تعيين الفلاتر',
      emptyWhatsapp: 'اطلب هذه المركبة عبر واتساب',
      emptyWhatsappMessage: (query) =>
        `السلام عليكم معرض لاسويس للسيارات (الوادي)، أبحث عن مركبة بالمواصفات التالية${
          query ? ` (${query})` : ''
        }، هل يمكن توفيرها؟`,
    },
    card: {
      details: 'التفاصيل والحاسبة',
      videoBadge: 'فيديو',
      favoriteAdd: 'إضافة للمفضلة',
      favoriteRemove: 'إزالة من المفضلة',
      compareAdd: 'مقارنة',
      compareRemove: 'في المقارنة',
      compareMaxReached: 'الحد الأقصى 3 مركبات للمقارنة',
      statuses: {
        available: 'متوفرة',
        reserved: 'محجوزة',
        maintenance: 'قيد التجهيز',
        sold: 'مباعة',
        new: 'وصل حديثاً',
      },
      documentStatuses: {
        carte_grise_ready: 'بطاقة رمادية جاهزة',
        grey_card_pending: 'قيد التحويل',
        customs_cleared: 'جمركة صافية',
        new_registration: 'تسجيل جديد',
      },
      specs: {
        year: 'السنة',
        mileage: 'الكيلومتراج',
        transmission: 'الناقل',
        fuel: 'الوقود',
        engine: 'المحرك',
        color: 'اللون',
        type: 'النوع',
        origin: 'المنشأ',
        stockCode: 'كود المخزون',
        documents: 'حالة الوثائق',
      },
    },
    detailsModal: {
      close: 'إغلاق',
      watchVideo: 'شاهد فيديو السيارة',
      deliveryBadge: 'التوصيل متوفر لجميع الـ 69 ولاية',
      wilayaSelectLabel: 'اختر ولاية التوصيل (69 ولاية)',
      wilayaSearchPlaceholder: 'ابحث بالرقم أو اسم الولاية (مثال: 16، وهران، الوادي...)',
      wilayaNone: 'الاستلام من المعرض (الوادي)',
      notesTitle: 'ملاحظات وحالة المركبة',
      specsTitle: 'المواصفات التقنية الكاملة',
      tradeInTitle: 'حاسبة التبديل والتمويل (Reprise)',
      tradeInSubtitle:
        'أدخل قيمة سيارتك الحالية أو الدفعة الأولى لمعرفة المبلغ المتبقي وإرساله مباشرة للمعرض.',
      tradeInInputLabel: 'قيمة سيارتك الحالية / الدفعة (دج)',
      tradeInPlaceholder: 'مثال: 1200000',
      tradeInRemainingLabel: 'المبلغ المتبقي للدفع:',
      tradeInOverLabel: 'فائض لصالحك:',
      sendTradeInWhatsapp: 'إرسال عرض التبديل عبر واتساب',
      callDirect: 'اتصل الآن',
      inquireWhatsapp: 'استفسار عبر واتساب',
      whatsappInquiry: (name, year, price, wilayaName) =>
        wilayaName
          ? `السلام عليكم معرض لاسويس للسيارات، أرغب في الاستفسار عن ${name} (${year}) بسعر ${price} مع التوصيل إلى ولاية ${wilayaName}.`
          : `السلام عليكم معرض لاسويس للسيارات (الوادي)، أود الاستفسار عن ${name} (${year}) بسعر ${price}.`,
      whatsappTradeIn: (name, year, price, tradeInValue, remaining, wilayaName) =>
        `السلام عليكم معرض لاسويس للسيارات، أرغب في استبدال سيارتي مقابل ${name} (${year}) بسعر ${price}. قيمة سيارتي المقدرة: ${tradeInValue}، والباقي المتوقع: ${remaining}${
          wilayaName ? `، مع التوصيل إلى ولاية ${wilayaName}` : ''
        }.`,
    },
    advisor: {
      title: 'مستشار الاختيار الذكي',
      subtitle: 'أجب عن 3 أسئلة بسيطة لنرشح لك أفضل المركبات المناسبة من مخزون المعرض.',
      close: 'إغلاق',
      stepOf: (step, total) => `الخطوة ${step} من ${total}`,
      next: 'التالي',
      prev: 'السابق',
      findMatches: 'اعرض الترشيحات',
      restart: 'إعادة الاختبار',
      step1Title: 'ما هي ميزانيتك التقريبية وما المركبة المطلوبة؟',
      desiredCarLabel: 'ما اسم السيارة أو الشاحنة التي ترغب في اقتنائها؟ (اختياري)',
      desiredCarPlaceholder: 'مثال: Golf 8, Tucson, Hilux, DFSK...',
      wilayaLabel: 'ولاية التوصيل (69 ولاية — اختياري)',
      step2Title: 'ما هو الاستخدام الرئيسي للمركبة؟',
      step3Title: 'ما هي أولويتك القصوى؟',
      budgets: {
        under150: 'أقل من أو يساوي 1,500,000 دج (≤ 150 مليون)',
        '150to300': 'من 1,500,000 إلى 3,000,000 دج (150 – 300 مليون)',
        '300to500': 'من 3,000,000 إلى 5,000,000 دج (300 – 500 مليون)',
        open: 'ميزانية مفتوحة (أكثر من 5,000,000 دج / الكل)',
      },
      uses: {
        city: { title: 'المدينة والتنقل اليومي', desc: 'سيارة عملية واقتصادية للمشاوير اليومية' },
        family: { title: 'العائلة والسفر', desc: 'مساحة مريحة وأمان للرحلات الطويلة' },
        cargo: { title: 'التجارة ونقل البضائع', desc: 'شاحنة أو سيارة نفعية للعمل والمشاريع' },
        offroad: { title: 'الطرق الوعرة والصحراء', desc: 'دفع رباعي وقوة تحمل في المسالك الصعبة' },
      },
      priorities: {
        lowestPrice: { title: 'أفضل سعر اقتصادي', desc: 'التركيز على أقل تكلفة شراء ممكنة' },
        economy: { title: 'اقتصاد الوقود والمتانة', desc: 'تكاليف تشغيل وصيانة منخفضة' },
        comfort: { title: 'الرفاهية والراحة', desc: 'ناقل أوتوماتيك وتجهيزات عالية' },
        newestLowKm: { title: 'الأحدث والأقل كيلومتراج', desc: 'أحدث سنة صنع وأقل مسافة مقطوعة' },
      },
      resultsTitle: 'أفضل الترشيحات لك من معرض لاسويس',
      resultsSubtitle: 'تم ترتيب النتائج حسب درجة التطابق مع احتياجاتك وميزانيتك.',
      matchLabel: 'تطابق',
      viewDetails: 'معاينة التفاصيل',
      noMatches: 'لا توجد مركبات متوفرة حالياً في المخزون.',
      notFoundBanner: (carName) =>
        `لم نجد «${carName}» مطابقة بالضبط في المخزون الحالي. إليك أقرب البدائل أو يمكنك طلبها مباشرة:`,
      orderExactCta: (carName) => `اطلب ${carName} عبر واتساب`,
      orderExactWhatsapp: (carName, budget, wilayaName) =>
        `السلام عليكم معرض لاسويس للسيارات (الوادي)، أبحث عن اقتناء (${carName}) بميزانية (${budget})${
          wilayaName ? ` مع التوصيل إلى ولاية ${wilayaName}` : ''
        }. هل يمكن توفيرها لي؟`,
      reasons: {
        nameMatch: 'تطابق مباشر مع المركبة التي تبحث عنها',
        budgetFit: 'تناسب ميزانيتك المحددة بدقة',
        useFit: 'مصممة خصيصاً لطبيعة استخدامك',
        fuelEconomy: 'محرك اقتصادي وموثوق في الاستهلاك',
        lowMileage: 'موديل حديث ومسافة مقطوعة قليلة',
        luxuryComfort: 'تجهيزات راقية وقيادة مريحة',
        affordableChoice: 'سعر تنافسي للغاية في فئتها',
      },
    },
    compare: {
      barText: (count) => `مقارنة ${count} مركبات`,
      openModal: 'ابدأ المقارنة',
      clearAll: 'إلغاء التحديد',
      modalTitle: 'مقارنة المركبات جنباً إلى جنب',
      close: 'إغلاق',
      attribute: 'المواصفة',
      price: 'السعر',
      inquire: 'واتساب',
    },
    favorites: {
      title: 'قائمة المفضلة',
      subtitle: 'المركبات التي قمت بحفظها للمراجعة لاحقاً',
      close: 'إغلاق',
      emptyTitle: 'قائمة المفضلة فارغة',
      emptyDesc: 'اضغط على أيقونة القلب في أي مركبة لحفظها هنا ومقارنتها لاحقاً.',
      viewDetails: 'التفاصيل',
      remove: 'حذف',
    },
    trust: {
      badge: 'لماذا معرض لاسويس للسيارات؟',
      title: 'ثقة ومصداقية في كل صفقة',
      subtitle:
        'نخدم عملاء ولاية الوادي ومختلف ولايات الوطن بمعايير واضحة في الفحص والوثائق وخدمة ما بعد البيع.',
      cards: [
        {
          title: 'فحص شامل وموثق',
          desc: 'تقييم دقيق للمحرك والهيكل والطلاء والعداد قبل عرض أي سيارة أو شاحنة.',
        },
        {
          title: 'وثائق صافية وجاهزة',
          desc: 'ضمان سلامة البطاقة الرمادية والجمركة وتسهيل إجراءات التنازل.',
        },
        {
          title: 'تنوع يغطي كل الاحتياجات',
          desc: 'من السيارات الاقتصادية والشاحنات الخفيفة إلى الدفع الرباعي والسيارات الفاخرة.',
        },
        {
          title: 'التوصيل متوفر لجميع الـ 69 ولاية',
          desc: 'شحن وتوصيل آمن وموثوق لسيارتك أو شاحنتك إلى كافة ولايات الجزائر الـ 69 مع إمكانية التبديل.',
        },
      ],
    },
    contact: {
      eyebrow: 'موقعنا وطلب مركبة',
      title: 'زر معرضنا في الوادي أو اطلب سيارتك الخاصة',
      subtitle:
        'يسعدنا استقبالكم يومياً في صالة العرض، كما يمكنكم إرسال طلب بمواصفات المركبة التي تبحثون عنها مباشرة.',
      addressLabel: 'العنوان في الوادي',
      phoneLabel: 'الهاتف والواتساب',
      hoursLabel: 'أوقات العمل',
      hoursValue: 'السبت – الخميس: 08:30 – 20:00',
      openMaps: 'فتح الموقع في خرائط Google',
      callBtn: 'اتصال هاتفي مباشر',
      whatsappBtn: 'محادثة واتساب',
      requestFormTitle: 'اطلب سيارة أو شاحنة معينة',
      requestFormSubtitle:
        'لم تجد الموديل المطلوب؟ اكتب المواصفات وسنتواصل معك فور توفرها.',
      requestModelLabel: 'المركبة أو الموديل المطلوب *',
      requestModelPlaceholder: 'مثال: Toyota Hilux 2023 أو شاحنة JAC',
      requestBudgetLabel: 'الميزانية التقريبية',
      requestBudgetPlaceholder: 'مثال: 350 مليون',
      requestWilayaLabel: 'ولاية التوصيل (69 ولاية)',
      requestNotesLabel: 'ملاحظات إضافية (اللون، الناقل، الوقود)',
      requestNotesPlaceholder: 'أوتوماتيك، ديزل، حالة ممتازة...',
      requestSubmit: 'إرسال الطلب عبر واتساب',
      requestWhatsappTemplate: (model, budget, wilaya, notes) =>
        `السلام عليكم معرض لاسويس للسيارات (الوادي)، أرغب في طلب مركبة بالمواصفات التالية:\n- الموديل: ${model}\n- الميزانية: ${budget || 'غير محددة'}\n- ولاية التوصيل: ${wilaya || 'الوادي / الاستلام من المعرض'}\n- ملاحظات: ${notes || 'لا توجد'}`,
    },
    admin: {
      pinTitle: 'دخول إدارة المعرض (DMS)',
      pinSubtitle: 'أدخل البريد الإلكتروني وكلمة المرور للوصول الآمن إلى نظام إدارة المخزون',
      pinPlaceholder: 'أدخل رمز الحماية (PIN)',
      pinError: 'بيانات الدخول أو رمز التحقق غير صحيحة.',
      pinAttemptsRemaining: (remaining) =>
        `المحاولات المتبقية قبل القفل المؤقت: ${remaining}`,
      pinLockedOut: (countdown) =>
        `تم قفل الدخول مؤقتاً لمدة 5 دقائق بسبب 5 محاولات خاطئة. يرجى الانتظار: ${countdown}`,
      pinSessionTimeout:
        'تم قفل الجلسة تلقائياً بعد 15 دقيقة من عدم النشاط لحماية البيانات.',
      pinDecryptError: 'تعذر التحقق من الخادم أو فك تشفير المخزون.',
      pinSubmit: 'تسجيل الدخول للنظام',
      emailLabel: 'البريد الإلكتروني للإدارة',
      emailPlaceholder: 'example@domain.com',
      passwordLabel: 'كلمة المرور',
      passwordPlaceholder: '••••••••',
      totpLabel: 'رمز التحقق الثنائي (Google Authenticator / Authy)',
      totpPlaceholder: '000000',
      totpSubtitle: 'أدخل الرمز المكون من 6 أرقام من تطبيق المصادقة الخاص بك.',
      verify2faBtn: 'تأكيد الرمز والدخول',
      forgotLink: 'نسيت كلمة المرور؟',
      forgotTitle: 'استعادة كلمة المرور (تنتهي خلال 15 دقيقة)',
      forgotSubmit: 'إرسال رابط/رمز الاستعادة',
      forgotSent: 'تم إنشاء رمز الاستعادة الصالح لمرة واحدة لمدة 15 دقيقة.',
      resetTokenLabel: 'رمز الاستعادة الآمن (Token)',
      resetNewPasswordLabel: 'كلمة المرور الجديدة (8 خانات على الأقل)',
      resetSubmit: 'تعيين كلمة المرور الجديدة',
      resetSuccess: 'تم تحديث كلمة المرور بنجاح؛ يمكنك تسجيل الدخول الآن.',
      backToLogin: 'العودة لتسجيل الدخول',
      humanCheckNotice: 'يرجى إتمام التحقق البشري بعد محاولات الدخول الخاطئة.',
      safeLogout: 'تسجيل الخروج الآمن',
      encryptedBadge: 'مشفر AES-GCM',
      panelTitle: 'نظام إدارة مخزون لاسويس (DMS)',
      panelSubtitle: 'مؤشرات الأداء، الحسابات السرية، إدارة الوثائق، والتقارير الفورية',
      close: 'إغلاق',
      tabs: {
        dashboard: 'نظرة عامة',
        inventory: 'جدول المخزون',
        formAdd: 'إضافة مركبة',
        formEdit: 'تعديل مركبة',
        reports: 'التقارير والنسخ الاحتياطي',
      },
      dashboard: {
        totalInStock: 'إجمالي المركبات في المخزون',
        unitsLabel: 'وحدة غير مباعة',
        stockCostValue: 'قيمة المخزون الحالية (بالتكلفة)',
        expectedMarketValue: 'القيمة السوقية المتوقعة (بالمبيع)',
        soldVehicles: 'السيارات المباعة',
        soldRevenueLabel: 'إجمالي المبيعات:',
        realizedProfit: 'صافي الأرباح المحققة',
        alertsTitle: 'تنبيهات المتابعة والمخزون',
        noAlerts: 'جميع الملفات مكتملة ولا يوجد مخزون متأخر حالياً.',
        pendingDocsAlert: 'وثائق قيد التحويل',
        agedStockAlert: (days) => `مخزون راكد (${days} يوم)`,
        daysUnit: 'يوم',
        quickEdit: 'تحديث',
      },
      inventory: {
        searchPlaceholder: 'بحث بالاسم، كود المخزون، رقم الشاسيه، المورد...',
        allStatuses: 'كل الحالات',
        allTypes: 'كل الأنواع',
        allOrigins: 'كل المناشئ',
        allDocs: 'كل الوثائق',
        showSoldPublic: 'إظهار المباعة للعملاء',
        showMaintenancePublic: 'إظهار قيد التجهيز للعملاء',
        cols: {
          vehicle: 'المركبة',
          sku: 'الكود (SKU)',
          status: 'الحالة',
          listedPrice: 'سعر العرض / البيع',
          totalCost: 'التكلفة الإجمالية',
          profit: 'الربح المتوقع / المحقق',
          documents: 'الوثائق',
          days: 'الأيام',
          actions: 'إجراءات سريعة',
        },
        daysSuffix: 'ي',
        actions: {
          edit: 'تعديل',
          markSold: 'تم البيع',
          duplicate: 'نسخ',
          print: 'طباعة البطاقة',
          delete: 'حذف',
        },
        empty: 'لا توجد مركبات مطابقة لفلاتر الإدارة الحالية.',
      },
      markSold: {
        title: 'إتمام عملية البيع وتسجيل الأرباح',
        subtitle: 'سجل السعر الفعلي وبيانات المشتري لتحديث لوحة القيادة والأرباح المحققة',
        salePriceLabel: 'سعر البيع الفعلي (دج) *',
        buyerNameLabel: 'اسم المشتري *',
        buyerNamePlaceholder: 'الاسم الكامل للمشتري',
        buyerPhoneLabel: 'رقم هاتف المشتري',
        buyerPhonePlaceholder: '05XX XX XX XX',
        saleDateLabel: 'تاريخ البيع',
        totalCostPreview: 'إجمالي التكلفة (شراء + مصاريف):',
        netProfitPreview: 'صافي الربح المحقق:',
        cancel: 'إلغاء',
        confirm: 'تأكيد إتمام البيع',
      },
      form: {
        sectionGeneral: '1. المعلومات العامة والمواصفات (تظهر للعميل)',
        sectionFinancials: '2. البيانات المالية والمخزون (سرية للإدارة فقط)',
        sectionDocs: '3. الوثائق والملاحظات الداخلية (سرية)',
        liveMarginLabel: 'الهامش المتوقع:',
        totalCostLabel: 'التكلفة الإجمالية:',
        autoSkuBadge: 'كود تلقائي',
        cancel: 'إلغاء',
        saveAdd: 'حفظ وإضافة للمخزون',
        saveEdit: 'حفظ التعديلات',
        uploadImage: 'رفع صورة من الجهاز',
        uploadHint: 'أو أدخل رابط الصورة مباشرة',
        invalidImageUrlError:
          'رابط الصورة غير صالح: يُسمح فقط بـ https:// أو المسارات المحلية /... أو صور Base64 (PNG/JPEG/WebP).',
        invalidVideoUrlError:
          'رابط الفيديو غير صالح: يُسمح فقط بروابط https:// أو مسار محلي آمن.',
        fields: {
          name: 'اسم المركبة *',
          year: 'السنة *',
          price: 'سعر البيع المعلن (دج) *',
          vehicleType: 'النوع',
          origin: 'المنشأ',
          transmission: 'ناقل الحركة',
          fuel: 'الوقود',
          mileage: 'الكيلومتراج (كم)',
          engine: 'المحرك',
          color: 'اللون',
          status: 'الحالة',
          imageUrl: 'رابط الصورة',
          videoUrl: 'رابط فيديو السيارة على مواقع التواصل (اختياري)',
          videoPlaceholder: 'https://www.instagram.com/reel/... أو TikTok / Facebook / YouTube',
          notesAr: 'ملاحظات عامة للعميل (عربية)',
          notesFr: 'ملاحظات عامة للعميل (فرنسية)',
          stockCode: 'كود المخزون (SKU) *',
          vin: 'رقم الهيكل / الشاسيه (VIN)',
          vinPlaceholder: 'مثال: WVWZZZCDZPW091427',
          purchasePrice: 'سعر الشراء (دج)',
          extraCosts: 'المصاريف الإضافية (دج)',
          supplierName: 'اسم المورد / البائع السابق',
          supplierPlaceholder: 'مثال: شركة استيراد أو عميل مباشر',
          dateAdded: 'تاريخ الدخول للمعرض',
          documentStatus: 'حالة الوثائق',
          internalNotes: 'ملاحظات داخلية سرية (لا تظهر للعميل)',
          internalNotesPlaceholder: 'أدنى سعر مقبول، تفاصيل الصيانة، مصاريف الديوانة...',
        },
      },
      reports: {
        exportTitle: 'تصدير بيانات المعرض والتقارير',
        exportDesc: 'قم بتحميل جدول المخزون كاملاً بصيغة Excel CSV أو نسخة JSON احتياطية شاملة.',
        exportCsvBtn: 'تصدير Excel / CSV',
        exportJsonBtn: 'تصدير نسخة احتياطية JSON',
        importTitle: 'استيراد نسخة احتياطية (Restore JSON)',
        importDesc: 'استعد جميع المركبات والبيانات المالية وروابط التواصل من ملف JSON محفوظ مسبقاً.',
        importJsonBtn: 'اختيار ملف JSON للاستعادة',
        importSuccess: (count) => `تمت استعادة ${count} مركبة بنجاح.`,
        importError: 'تعذر قراءة الملف؛ يرجى التأكد من أنه ملف JSON صالح للنسخة الاحتياطية.',
        socialTitle: 'حسابات المعرض على مواقع التواصل',
        socialSubtitle: 'تحديث روابط Facebook وInstagram وTikTok وYouTube في التذييل.',
        socialSaved: 'تم حفظ روابط التواصل بنجاح',
        socialUrlError: 'أحد الروابط غير صالح؛ يُسمح فقط بروابط https:// الآمنة.',
        socialSaveBtn: 'حفظ الروابط',
        socialResetBtn: 'استعادة الافتراضي',
        pinSecurityTitle: 'تغيير رمز الحماية (PIN) وإعادة التشفير',
        pinSecuritySubtitle:
          'يتم حفظ الرمز بتجزئة SHA-256 مملحة، مع إعادة تشفير سجل العملاء والمالية بـ AES-GCM.',
        currentPinLabel: 'رمز الحماية الحالي *',
        newPinLabel: 'رمز الحماية الجديد (4+ خانات) *',
        confirmPinLabel: 'تأكيد رمز الحماية الجديد *',
        changePinBtn: 'تحديث الرمز وإعادة التشفير',
        changePinSuccess: 'تم تحديث كلمة المرور بنجاح.',
        changePinMismatch:
          'كلمة المرور الجديدة وتأكيدها غير متطابقتين أو أقل من 8 خانات.',
        changePinWrongCurrent: 'كلمة المرور الحالية غير صحيحة.',
        twoFactorTitle: 'المصادقة الثنائية (2FA / TOTP)',
        twoFactorSubtitle: 'اربط حساب الإدارة بتطبيق Google Authenticator أو Authy عبر رمز QR.',
        twoFactorEnabledBadge: 'مفعّلة (2FA)',
        twoFactorDisabledBadge: 'غير مفعّلة',
        twoFactorSetupBtn: 'إنشاء رمز QR للمصادقة الثنائية',
        twoFactorConfirmBtn: 'تفعيل 2FA الآن',
        twoFactorDisableBtn: 'إيقاف المصادقة الثنائية',
        twoFactorScanHint: 'امسح رمز QR بتطبيق المصادقة أو أدخل المفتاح السري ثم اكتب الرمز من 6 أرقام:',
        twoFactorCodePlaceholder: 'رمز من 6 أرقام',
        backupServerBtn: 'نسخ احتياطي مشفّر لقاعدة البيانات الآن',
        backupServerDone: (name) => `تم حفظ نسخة احتياطية مشفّرة: ${name}`,
        securityAlertsTitle: 'سجل التنبيهات الأمنية المباشر',
        securityAlertsEmpty: 'لا توجد تنبيهات أمنية مسجلة حالياً.',
        phonesTitle: 'أرقام الهاتف والواتساب المتعددة',
        phonesSubtitle: 'إضافة أو تعديل أو حذف أرقام الهاتف والواتساب الظاهرة للعملاء.',
        phoneLabelArPlaceholder: 'الوصف بالعربية (مثال: المبيعات)',
        phoneLabelFrPlaceholder: 'الوصف بالفرنسية (ex: Ventes)',
        phoneDisplayPlaceholder: '05XX XX XX XX',
        addPhoneBtn: 'إضافة رقم جديد',
        primaryBadge: 'أساسي',
        dangerTitle: 'إعادة ضبط المصنع',
        dangerDesc: 'استرجاع المركبات الثماني الافتراضية وحذف أي تعديلات أو مبيعات مسجلة محلياً.',
        resetDefaultsBtn: 'استعادة البيانات الافتراضية',
        confirmResetTitle: 'تأكيد استعادة البيانات الافتراضية؟',
        confirmResetDesc: 'سيتم استبدال المخزون الحالي والبيانات المالية بالبيانات الافتراضية الأولية للمعرض.',
        confirmResetCancel: 'إلغاء',
        confirmResetProceed: 'نعم، استعادة الافتراضي',
      },
      printSheet: {
        title: 'معاينة بطاقة العرض للطباعة (A4)',
        printBtn: 'طباعة البطاقة',
        close: 'إغلاق',
        showroomTag: 'بطاقة مواصفات رسمية للعرض',
        priceLabel: 'السعر المعلن',
        specsHeading: 'المواصفات والوثائق',
        notesHeading: 'ملاحظات المعرض',
        footerNotice: 'معاينة فورية في معرض لاسويس للسيارات — 9V36+FX4، الوادي • 0540 40 07 21',
      },
    },
    footer: {
      desc: 'معرض لاسويس للسيارات — تاجر سيارات وشاحنات في الوادي، الجزائر. شفافية، فحص دقيق، وتشكيلة تلبي كل الاحتياجات.',
      quickLinks: 'روابط سريعة',
      contactTitle: 'بيانات التواصل',
      followUs: 'تابعنا على مواقع التواصل',
      rights: 'جميع الحقوق محفوظة.',
    },
    floatingWhatsapp: {
      label: 'واتساب المعرض',
      defaultMessage:
        'السلام عليكم معرض لاسويس للسيارات (الوادي)، أود الاستفسار عن المركبات المتوفرة لديكم.',
    },
    antiBot: {
      humanVerifyTitle: 'حماية من الإرسال الآلي',
      sliderAria: 'اسحب للتأكيد أنك إنسان',
      slidePrompt: 'اسحب للتأكيد أنك إنسان',
      verifiedBadge: 'تم التحقق بنجاح',
      switchToMath: 'أو سؤال بسيط',
      switchToSlider: 'العودة للسحب',
      mathPrompt: 'اختر الناتج الصحيح:',
      mathWrong: 'إجابة غير صحيحة، حاول مرة أخرى.',
      verifyRequired: 'يرجى إتمام التحقق البشري (اسحب للتأكيد) قبل الإرسال.',
      fillTooFast: 'يرجى التأكد من ملء النموذج بتأنٍّ قبل الإرسال.',
      rateLimited: (seconds) =>
        `يرجى الانتظار ${seconds} ثانية قبل إرسال طلب جديد.`,
    },
  },
  fr: {
    metaTitle: 'La Suisse Automobiles | El Oued, Algérie — Concessionnaire Automobile & Poids Lourds',
    brand: {
      namePrimary: 'La Suisse',
      nameSecondary: 'Automobiles',
      fullName: 'La Suisse Automobiles',
      category: 'Concessionnaire Automobile & Poids Lourds',
      address: '9V36+FX4, El Oued, Algérie',
      city: 'El Oued, Algérie',
    },
    nav: {
      home: 'Accueil',
      catalog: 'Catalogue',
      advisor: 'Aidez-moi à choisir',
      location: 'Localisation',
      callNow: 'Appeler',
      favoritesAria: 'Favoris',
      adminAria: 'Système DMS du showroom',
      toggleThemeLight: 'Passer en mode clair',
      toggleThemeDark: 'Passer en mode sombre',
      openMenu: 'Ouvrir le menu',
      closeMenu: 'Fermer le menu',
    },
    hero: {
      badge: 'La Suisse Automobiles • El Oued',
      deliveryBadge: 'Livraison disponible vers les 69 wilayas',
      headlineLead: 'Votre choix fiable pour une voiture',
      headlineAccent: 'ou un utilitaire certifié',
      subheadline:
        'Chez La Suisse Automobiles à El Oued, découvrez des berlines, utilitaires, camions et SUV 4x4 adaptés à tous les budgets, avec contrôle rigoureux et dossiers conformes.',
      browseCta: 'Parcourir les véhicules',
      advisorCta: 'Aidez-moi à choisir le véhicule idéal',
      scrollCue: 'Découvrir le parc',
      searchPlaceholder: 'Rechercher par modèle (ex : Symbol, Hilux, Tiggo, DFSK...)',
      searchBtn: 'Rechercher',
      trustPoints: [
        'Gamme complète pour tous les budgets',
        'Contrôle technique & papiers 100% clairs',
        'Livraison disponible vers les 69 wilayas',
      ],
    },
    filters: {
      title: 'Filtrage intelligent du parc',
      resultsCount: (shown, total) => `${shown} sur ${total} véhicules affichés`,
      reset: 'Réinitialiser',
      vehicleTypeLabel: 'Catégorie',
      budgetLabel: 'Budget',
      originLabel: 'Origine',
      transmissionLabel: 'Boîte',
      fuelLabel: 'Carburant',
      sortLabel: 'Trier par',
      customPriceLabel: 'Budget maximum personnalisé (à partir de 1 500 000 DZD)',
      customPriceUpTo: 'Jusqu’à :',
      customPriceInputLabel: 'Saisir le budget (DZD)',
      vehicleTypes: {
        all: 'Tout',
        car: 'Tourisme',
        utility: 'Utilitaires',
        truck: 'Camions',
        suv: 'SUV / 4x4',
      },
      budgetTiers: {
        all: 'Tous',
        under150: '≤ 1 500 000 DZD (≤ 150 M)',
        '150to300': '1 500 000 – 3 000 000 DZD (150 – 300 M)',
        '300to500': '3 000 000 – 5 000 000 DZD (300 – 500 M)',
        over500: '> 5 000 000 DZD (> 500 M)',
      },
      origins: {
        all: 'Toutes',
        chinese: 'Chinoises',
        european: 'Européennes',
        asian: 'Asiatiques (Coréennes / Japonaises)',
      },
      transmissions: {
        all: 'Toutes',
        automatic: 'Automatique',
        manual: 'Manuelle',
      },
      fuels: {
        all: 'Tous',
        petrol: 'Essence',
        diesel: 'Diesel',
        hybrid: 'Hybride',
      },
      sorts: {
        newest: 'Plus récents',
        priceAsc: 'Prix croissant',
        priceDesc: 'Prix décroissant',
        mileageAsc: 'Kilométrage minimum',
      },
      emptyTitle: 'Aucun véhicule ne correspond à ces filtres',
      emptyDesc:
        'Réinitialisez les filtres pour afficher tout le parc, ou demandez ce modèle précis directement sur WhatsApp.',
      emptyReset: 'Réinitialiser les filtres',
      emptyWhatsapp: 'Demander ce véhicule sur WhatsApp',
      emptyWhatsappMessage: (query) =>
        `Bonjour La Suisse Automobiles (El Oued), je recherche un véhicule correspondant à ces critères${
          query ? ` (${query})` : ''
        }. Est-il disponible sur commande ?`,
    },
    card: {
      details: 'Détails & Reprise',
      videoBadge: 'Vidéo',
      favoriteAdd: 'Ajouter aux favoris',
      favoriteRemove: 'Retirer des favoris',
      compareAdd: 'Comparer',
      compareRemove: 'Comparé',
      compareMaxReached: 'Maximum 3 véhicules à comparer',
      statuses: {
        available: 'Disponible',
        reserved: 'Réservée',
        maintenance: 'En préparation',
        sold: 'Vendue',
        new: 'Nouvel Arrivage',
      },
      documentStatuses: {
        carte_grise_ready: 'Carte grise prête',
        grey_card_pending: 'Mutation en cours',
        customs_cleared: 'Dédouanée (D10)',
        new_registration: 'Immatriculation neuve',
      },
      specs: {
        year: 'Année',
        mileage: 'Kilométrage',
        transmission: 'Boîte',
        fuel: 'Carburant',
        engine: 'Moteur',
        color: 'Couleur',
        type: 'Type',
        origin: 'Origine',
        stockCode: 'Code Stock',
        documents: 'Documents',
      },
    },
    detailsModal: {
      close: 'Fermer',
      watchVideo: 'Voir la vidéo',
      deliveryBadge: 'Livraison disponible vers les 69 wilayas',
      wilayaSelectLabel: 'Choisissez la wilaya de livraison (69 wilayas)',
      wilayaSearchPlaceholder: 'Filtrer par code ou nom (ex : 16, Oran, El Oued...)',
      wilayaNone: 'Retrait au showroom (El Oued)',
      notesTitle: 'Notes & État du véhicule',
      specsTitle: 'Fiche technique complète',
      tradeInTitle: 'Simulateur de Reprise / Financement',
      tradeInSubtitle:
        'Indiquez la valeur estimée de votre véhicule actuel ou votre apport pour calculer le solde restant.',
      tradeInInputLabel: 'Valeur de votre véhicule / Apport (DZD)',
      tradeInPlaceholder: 'Ex : 1200000',
      tradeInRemainingLabel: 'Solde restant estimé :',
      tradeInOverLabel: 'Excédent en votre faveur :',
      sendTradeInWhatsapp: 'Envoyer l’offre de reprise sur WhatsApp',
      callDirect: 'Appeler maintenant',
      inquireWhatsapp: 'Contacter sur WhatsApp',
      whatsappInquiry: (name, year, price, wilayaName) =>
        wilayaName
          ? `Bonjour La Suisse Automobiles, je souhaite des informations sur la ${name} (${year}) au prix de ${price} avec livraison vers la wilaya de ${wilayaName}.`
          : `Bonjour La Suisse Automobiles (El Oued), je souhaite des informations sur la ${name} (${year}) affichée à ${price}.`,
      whatsappTradeIn: (name, year, price, tradeInValue, remaining, wilayaName) =>
        `Bonjour La Suisse Automobiles, je souhaite faire une reprise contre la ${name} (${year}) à ${price}. Valeur estimée de mon véhicule : ${tradeInValue}, solde estimé : ${remaining}${
          wilayaName ? `, avec livraison vers la wilaya de ${wilayaName}` : ''
        }.`,
    },
    advisor: {
      title: 'Assistant de Choix Intelligent',
      subtitle: 'Répondez à 3 questions simples pour trouver les meilleurs véhicules du parc.',
      close: 'Fermer',
      stepOf: (step, total) => `Étape ${step} sur ${total}`,
      next: 'Suivant',
      prev: 'Précédent',
      findMatches: 'Voir les recommandations',
      restart: 'Recommencer',
      step1Title: 'Quel est votre budget et quel modèle cherchez-vous ?',
      desiredCarLabel: 'Quel modèle de voiture ou camion recherchez-vous ? (Optionnel)',
      desiredCarPlaceholder: 'Ex : Golf 8, Tucson, Hilux, DFSK...',
      wilayaLabel: 'Wilaya de livraison (69 wilayas — optionnel)',
      step2Title: 'Quel sera votre usage principal ?',
      step3Title: 'Quelle est votre priorité principale ?',
      budgets: {
        under150: '≤ 1 500 000 DZD (≤ 150 M)',
        '150to300': '1 500 000 – 3 000 000 DZD (150 – 300 M)',
        '300to500': '3 000 000 – 5 000 000 DZD (300 – 500 M)',
        open: 'Budget libre (> 5 000 000 DZD / Tout)',
      },
      uses: {
        city: { title: 'Ville & Trajets quotidiens', desc: 'Compacte maniable et économique' },
        family: { title: 'Famille & Voyages', desc: 'Confort, espace et sécurité routière' },
        cargo: { title: 'Commerce, Transport & Pro', desc: 'Camion ou utilitaire pour votre activité' },
        offroad: { title: 'Tout-terrain & Pistes', desc: '4x4 robuste adapté au Sahara' },
      },
      priorities: {
        lowestPrice: { title: 'Meilleur prix', desc: 'Budget d’achat le plus accessible' },
        economy: { title: 'Économie & Fiabilité', desc: 'Faible consommation et entretien réduit' },
        comfort: { title: 'Confort & Finition', desc: 'Boîte automatique et équipements premium' },
        newestLowKm: { title: 'Plus récent / Faible km', desc: 'Année récente et très peu kilométré' },
      },
      resultsTitle: 'Nos meilleures recommandations pour vous',
      resultsSubtitle: 'Classées selon le taux de correspondance avec vos critères.',
      matchLabel: 'Compatibilité',
      viewDetails: 'Voir la fiche',
      noMatches: 'Aucun véhicule disponible actuellement dans le stock.',
      notFoundBanner: (carName) =>
        `« ${carName} » ne correspond pas exactement au stock actuel. Voici les alternatives les plus proches ou commandez directement :`,
      orderExactCta: (carName) => `Commander ${carName} sur WhatsApp`,
      orderExactWhatsapp: (carName, budget, wilayaName) =>
        `Bonjour La Suisse Automobiles (El Oued), je recherche une (${carName}) avec un budget (${budget})${
          wilayaName ? ` et livraison vers la wilaya de ${wilayaName}` : ''
        }. Est-elle disponible sur commande ?`,
      reasons: {
        nameMatch: 'Correspond directement au modèle recherché',
        budgetFit: 'Correspond parfaitement à votre budget',
        useFit: 'Parfaitement adaptée à votre usage principal',
        fuelEconomy: 'Motorisation sobre et économique',
        lowMileage: 'Millésime récent avec faible kilométrage',
        luxuryComfort: 'Équipement soigné et confort de conduite',
        affordableChoice: 'Excellent rapport qualité/prix dans sa catégorie',
      },
    },
    compare: {
      barText: (count) => `Comparer ${count} véhicules`,
      openModal: 'Comparer maintenant',
      clearAll: 'Tout effacer',
      modalTitle: 'Comparatif détaillé côte à côte',
      close: 'Fermer',
      attribute: 'Caractéristique',
      price: 'Prix',
      inquire: 'WhatsApp',
    },
    favorites: {
      title: 'Mes Favoris',
      subtitle: 'Véhicules enregistrés pour consultation ultérieure',
      close: 'Fermer',
      emptyTitle: 'Aucun véhicule en favori',
      emptyDesc: 'Cliquez sur le cœur d’une fiche véhicule pour l’ajouter ici.',
      viewDetails: 'Détails',
      remove: 'Retirer',
    },
    trust: {
      badge: 'Pourquoi La Suisse Automobiles ?',
      title: 'Transparence et fiabilité à chaque étape',
      subtitle:
        'Nous accompagnons nos clients à El Oued et partout en Algérie avec des engagements clairs sur le contrôle et les documents.',
      cards: [
        {
          title: 'Contrôle rigoureux',
          desc: 'Vérification approfondie mécanique, carrosserie et kilométrage avant mise en vente.',
        },
        {
          title: 'Dossiers 100% conformes',
          desc: 'Carte grise nette, dédouanement vérifié et accompagnement administratif rapide.',
        },
        {
          title: 'Offre multi-segments',
          desc: 'De la citadine économique aux camions commerciaux et 4x4 robustes.',
        },
        {
          title: 'Livraison vers les 69 wilayas',
          desc: 'Livraison sécurisée et rapide partout dans les 69 wilayas d’Algérie avec option de reprise.',
        },
      ],
    },
    contact: {
      eyebrow: 'Localisation & Commande',
      title: 'Visitez notre showroom à El Oued ou commandez sur mesure',
      subtitle:
        'Passez nous voir pour inspecter nos véhicules sur place ou envoyez-nous votre recherche personnalisée.',
      addressLabel: 'Adresse à El Oued',
      phoneLabel: 'Téléphone & WhatsApp',
      hoursLabel: 'Horaires d’ouverture',
      hoursValue: 'Samedi – Jeudi : 08h30 – 20h00',
      openMaps: 'Ouvrir dans Google Maps',
      callBtn: 'Appel direct',
      whatsappBtn: 'Discussion WhatsApp',
      requestFormTitle: 'Commander un véhicule ou camion spécifique',
      requestFormSubtitle:
        'Vous cherchez un modèle précis ? Décrivez votre besoin pour recevoir notre proposition.',
      requestModelLabel: 'Modèle ou type recherché *',
      requestModelPlaceholder: 'Ex : Toyota Hilux 2023 ou Camion JAC',
      requestBudgetLabel: 'Budget approximatif',
      requestBudgetPlaceholder: 'Ex : 350 Millions',
      requestWilayaLabel: 'Wilaya de livraison (69 wilayas)',
      requestNotesLabel: 'Précisions (boîte, carburant, couleur)',
      requestNotesPlaceholder: 'Automatique, Diesel, très bon état...',
      requestSubmit: 'Envoyer la demande sur WhatsApp',
      requestWhatsappTemplate: (model, budget, wilaya, notes) =>
        `Bonjour La Suisse Automobiles (El Oued), je souhaite commander un véhicule avec ces critères :\n- Modèle : ${model}\n- Budget : ${budget || 'Non précisé'}\n- Wilaya de livraison : ${wilaya || 'El Oued / Retrait showroom'}\n- Précisions : ${notes || 'Aucune'}`,
    },
    admin: {
      pinTitle: 'Accès DMS Administration',
      pinSubtitle: 'Connectez-vous avec votre e-mail et mot de passe pour accéder au DMS',
      pinPlaceholder: 'Saisissez votre code PIN',
      pinError: 'Identifiants ou code 2FA incorrects.',
      pinAttemptsRemaining: (remaining) =>
        `Tentatives restantes avant verrouillage : ${remaining}`,
      pinLockedOut: (countdown) =>
        `Accès verrouillé 5 min suite à 5 échecs consécutifs. Patientez : ${countdown}`,
      pinSessionTimeout:
        'Session verrouillée automatiquement après 15 minutes d’inactivité.',
      pinDecryptError: 'Impossible de vérifier la session sur le serveur.',
      pinSubmit: 'Connexion sécurisée',
      emailLabel: 'E-mail administrateur',
      emailPlaceholder: 'exemple@domaine.com',
      passwordLabel: 'Mot de passe',
      passwordPlaceholder: '••••••••',
      totpLabel: 'Code 2FA (Google Authenticator / Authy)',
      totpPlaceholder: '000000',
      totpSubtitle: 'Saisissez le code à 6 chiffres affiché dans votre application.',
      verify2faBtn: 'Valider le code 2FA',
      forgotLink: 'Mot de passe oublié ?',
      forgotTitle: 'Réinitialisation sécurisée (expire après 15 min)',
      forgotSubmit: 'Demander un jeton de réinitialisation',
      forgotSent: 'Jeton à usage unique généré (valide 15 minutes).',
      resetTokenLabel: 'Jeton de réinitialisation (Token)',
      resetNewPasswordLabel: 'Nouveau mot de passe (8 caractères min.)',
      resetSubmit: 'Réinitialiser le mot de passe',
      resetSuccess: 'Mot de passe mis à jour. Vous pouvez vous connecter.',
      backToLogin: 'Retour à la connexion',
      humanCheckNotice: 'Veuillez compléter la vérification humaine après ces échecs.',
      safeLogout: 'Déconnexion sécurisée',
      encryptedBadge: 'Chiffré AES-GCM',
      panelTitle: 'Système DMS La Suisse Automobiles',
      panelSubtitle: 'KPI financiers privés, gestion des documents, ventes et sauvegardes',
      close: 'Fermer',
      tabs: {
        dashboard: 'Tableau de bord',
        inventory: 'Gestion du Stock',
        formAdd: 'Ajouter un véhicule',
        formEdit: 'Modifier le véhicule',
        reports: 'Rapports & Sauvegarde',
      },
      dashboard: {
        totalInStock: 'Véhicules en stock',
        unitsLabel: 'unités non vendues',
        stockCostValue: 'Valeur stock (Coût total)',
        expectedMarketValue: 'Valeur estimée (Vente)',
        soldVehicles: 'Véhicules vendus',
        soldRevenueLabel: 'Chiffre d’affaires :',
        realizedProfit: 'Bénéfice net réalisé',
        alertsTitle: 'Alertes & Suivi du parc',
        noAlerts: 'Tous les dossiers sont à jour et aucune rotation lente détectée.',
        pendingDocsAlert: 'Carte grise en cours',
        agedStockAlert: (days) => `Stock dormant (${days} j)`,
        daysUnit: 'jours',
        quickEdit: 'Gérer',
      },
      inventory: {
        searchPlaceholder: 'Rechercher nom, SKU, châssis VIN, fournisseur...',
        allStatuses: 'Tous statuts',
        allTypes: 'Toutes catégories',
        allOrigins: 'Toutes origines',
        allDocs: 'Tous documents',
        showSoldPublic: 'Afficher vendues en vitrine',
        showMaintenancePublic: 'Afficher en préparation',
        cols: {
          vehicle: 'Véhicule',
          sku: 'Code SKU',
          status: 'Statut',
          listedPrice: 'Prix affiché / Vente',
          totalCost: 'Coût total',
          profit: 'Marge / Bénéfice',
          documents: 'Documents',
          days: 'Jours',
          actions: 'Actions',
        },
        daysSuffix: 'j',
        actions: {
          edit: 'Modifier',
          markSold: 'Vendue',
          duplicate: 'Dupliquer',
          print: 'Imprimer la fiche',
          delete: 'Supprimer',
        },
        empty: 'Aucun véhicule ne correspond aux filtres DMS actuels.',
      },
      markSold: {
        title: 'Finaliser la vente & Calculer le profit',
        subtitle: 'Enregistrez le prix final et les coordonnées de l’acheteur pour actualiser les KPI',
        salePriceLabel: 'Prix de vente final (DZD) *',
        buyerNameLabel: 'Nom de l’acheteur *',
        buyerNamePlaceholder: 'Nom complet du client',
        buyerPhoneLabel: 'Téléphone acheteur',
        buyerPhonePlaceholder: '05XX XX XX XX',
        saleDateLabel: 'Date de vente',
        totalCostPreview: 'Coût total (achat + frais) :',
        netProfitPreview: 'Bénéfice net réalisé :',
        cancel: 'Annuler',
        confirm: 'Confirmer la vente',
      },
      form: {
        sectionGeneral: '1. Informations publiques & Caractéristiques',
        sectionFinancials: '2. Données financières & Stock (Privé)',
        sectionDocs: '3. Documents & Notes internes (Confidentiel)',
        liveMarginLabel: 'Marge estimée :',
        totalCostLabel: 'Coût total :',
        autoSkuBadge: 'Auto SKU',
        cancel: 'Annuler',
        saveAdd: 'Enregistrer au stock',
        saveEdit: 'Mettre à jour',
        uploadImage: 'Importer image locale',
        uploadHint: 'Ou collez une URL directe',
        invalidImageUrlError:
          'URL image invalide : seuls https://, /... ou images Base64 (PNG/JPEG/WebP) sont autorisés.',
        invalidVideoUrlError:
          'Lien vidéo invalide : seules les URL https:// sécurisées ou /... sont autorisées.',
        fields: {
          name: 'Nom du véhicule *',
          year: 'Année *',
          price: 'Prix affiché (DZD) *',
          vehicleType: 'Catégorie',
          origin: 'Origine',
          transmission: 'Boîte',
          fuel: 'Carburant',
          mileage: 'Kilométrage (km)',
          engine: 'Moteur',
          color: 'Couleur',
          status: 'Statut',
          imageUrl: 'URL de l’image',
          videoUrl: 'Lien vidéo du véhicule (optionnel)',
          videoPlaceholder: 'https://www.instagram.com/reel/... ou TikTok / Facebook / YouTube',
          notesAr: 'Notes publiques (Arabe)',
          notesFr: 'Notes publiques (Français)',
          stockCode: 'Code Stock (SKU) *',
          vin: 'Numéro de châssis (VIN)',
          vinPlaceholder: 'Ex : WVWZZZCDZPW091427',
          purchasePrice: 'Prix d’achat (DZD)',
          extraCosts: 'Frais annexes (DZD)',
          supplierName: 'Fournisseur / Ancien propriétaire',
          supplierPlaceholder: 'Ex : Importateur ou particulier',
          dateAdded: 'Date d’entrée au parc',
          documentStatus: 'Statut des documents',
          internalNotes: 'Notes internes privées (cachées du public)',
          internalNotesPlaceholder: 'Prix plancher, frais douane, réparations effectuées...',
        },
      },
      reports: {
        exportTitle: 'Exportations Excel & Sauvegarde complète',
        exportDesc: 'Téléchargez le stock complet en CSV compatible Excel ou en sauvegarde JSON complète.',
        exportCsvBtn: 'Exporter Excel / CSV',
        exportJsonBtn: 'Exporter Sauvegarde JSON',
        importTitle: 'Importer une sauvegarde (JSON)',
        importDesc: 'Restaurez véhicules, finances et liens sociaux depuis un fichier JSON exporté.',
        importJsonBtn: 'Choisir un fichier JSON',
        importSuccess: (count) => `${count} véhicules restaurés avec succès.`,
        importError: 'Fichier invalide. Veuillez sélectionner une sauvegarde JSON valide.',
        socialTitle: 'Réseaux sociaux du showroom',
        socialSubtitle: 'Modifiez les liens Facebook, Instagram, TikTok et YouTube affichés en pied de page.',
        socialSaved: 'Liens enregistrés avec succès',
        socialUrlError:
          'URL invalide détectée : seules les adresses https:// valides sont acceptées.',
        socialSaveBtn: 'Enregistrer les liens',
        socialResetBtn: 'Réinitialiser',
        pinSecurityTitle: 'Modifier le code PIN & Re-chiffrer',
        pinSecuritySubtitle:
          'Code protégé par hash SHA-256 salé ; données clients/finances chiffrées AES-GCM.',
        currentPinLabel: 'Code PIN actuel *',
        newPinLabel: 'Nouveau PIN (4+ caractères) *',
        confirmPinLabel: 'Confirmer le nouveau PIN *',
        changePinBtn: 'Mettre à jour & Re-chiffrer',
        changePinSuccess: 'Mot de passe administrateur mis à jour avec succès.',
        changePinMismatch:
          'Les nouveaux mots de passe diffèrent ou font moins de 8 caractères.',
        changePinWrongCurrent: 'Mot de passe actuel incorrect.',
        twoFactorTitle: 'Double authentification (2FA / TOTP)',
        twoFactorSubtitle: 'Protégez le DMS avec Google Authenticator ou Authy par QR Code.',
        twoFactorEnabledBadge: '2FA Activée',
        twoFactorDisabledBadge: 'Désactivée',
        twoFactorSetupBtn: 'Configurer 2FA (QR Code)',
        twoFactorConfirmBtn: 'Activer la 2FA',
        twoFactorDisableBtn: 'Désactiver 2FA',
        twoFactorScanHint: 'Scannez ce QR Code ou copiez la clé manuelle puis validez avec 6 chiffres :',
        twoFactorCodePlaceholder: 'Code à 6 chiffres',
        backupServerBtn: 'Sauvegarde chiffrée immédiate (SQLite AES-256)',
        backupServerDone: (name) => `Sauvegarde chiffrée créée : ${name}`,
        securityAlertsTitle: 'Journal des alertes sécurité',
        securityAlertsEmpty: 'Aucune alerte sécurité enregistrée.',
        phonesTitle: 'Numéros de téléphone & WhatsApp',
        phonesSubtitle: 'Ajoutez, modifiez ou supprimez les numéros affichés sur le site et le pied de page.',
        phoneLabelArPlaceholder: 'Libellé Arabe (ex: المبيعات)',
        phoneLabelFrPlaceholder: 'Libellé Français (ex: Ventes)',
        phoneDisplayPlaceholder: '05XX XX XX XX',
        addPhoneBtn: 'Ajouter un numéro',
        primaryBadge: 'Principal',
        dangerTitle: 'Zone de réinitialisation',
        dangerDesc: 'Restaure les 8 véhicules de démonstration par défaut et efface les modifications locales.',
        resetDefaultsBtn: 'Réinitialiser par défaut',
        confirmResetTitle: 'Confirmer la réinitialisation complète ?',
        confirmResetDesc: 'Le stock actuel et l’historique financier local seront remplacés par les 8 véhicules initiaux.',
        confirmResetCancel: 'Annuler',
        confirmResetProceed: 'Oui, réinitialiser',
      },
      printSheet: {
        title: 'Aperçu Fiche Vitrine A4',
        printBtn: 'Imprimer la fiche',
        close: 'Fermer',
        showroomTag: 'Fiche Technique Officielle',
        priceLabel: 'Prix affiché',
        specsHeading: 'Caractéristiques & Dossier',
        notesHeading: 'Informations Showroom',
        footerNotice: 'Disponible pour visite chez La Suisse Automobiles — 9V36+FX4, El Oued • 0540 40 07 21',
      },
    },
    footer: {
      desc: 'La Suisse Automobiles — Concessionnaire Automobile & Poids Lourds à El Oued, Algérie. Transparence, contrôle soigné et offre complète.',
      quickLinks: 'Navigation',
      contactTitle: 'Contact',
      followUs: 'Suivez-nous',
      rights: 'Tous droits réservés.',
    },
    floatingWhatsapp: {
      label: 'WhatsApp Showroom',
      defaultMessage:
        'Bonjour La Suisse Automobiles (El Oued), je souhaite obtenir des renseignements sur vos véhicules disponibles.',
    },
    antiBot: {
      humanVerifyTitle: 'Protection anti-robot',
      sliderAria: 'Glisser pour confirmer que vous êtes humain',
      slidePrompt: 'Glisser pour vérifier',
      verifiedBadge: 'Vérifié avec succès',
      switchToMath: 'Ou défi rapide',
      switchToSlider: 'Mode glisser',
      mathPrompt: 'Choisissez la bonne réponse :',
      mathWrong: 'Réponse incorrecte, réessayez.',
      verifyRequired: 'Veuillez valider la vérification humaine avant l’envoi.',
      fillTooFast: 'Veuillez patienter un instant avant d’envoyer le formulaire.',
      rateLimited: (seconds) =>
        `Veuillez patienter ${seconds} secondes avant d’envoyer une nouvelle demande.`,
    },
  },
};
