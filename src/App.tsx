import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { CarFront, MessageCircle, RotateCcw } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import FilterBar from './components/FilterBar';
import VehicleCard from './components/VehicleCard';
import VehicleDetailsModal from './components/VehicleDetailsModal';
import SmartAdvisorModal from './components/SmartAdvisorModal';
import CompareBar from './components/CompareBar';
import CompareModal from './components/CompareModal';
import FavoritesDrawer from './components/FavoritesDrawer';
import AdminPanel from './components/AdminPanel';
import type {
  AuthLoginResult,
  PasswordChangeResult,
} from './components/AdminPanel';
import TrustSection from './components/TrustSection';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import { TRANSLATIONS } from './i18n/translations';
import {
  ApiError,
  changeAdminPassword,
  deleteAdminVehicle,
  fetchAdminSession,
  fetchAdminVehicles,
  fetchPublicBootstrap,
  importAdminBackup,
  loginAdmin,
  logoutAdmin,
  markAdminVehicleSold,
  resetAdminDefaults,
  saveAdminVehicle,
  updateAdminSettings,
  updateAdminVehicleStatus,
} from './services/api';
import type {
  AdminLockoutState,
  ContactPhone,
  FilterState,
  Language,
  PublicVehicle,
  ShowroomSettings,
  SocialLinks,
  ThemeMode,
  Vehicle,
  VehicleStatus,
} from './types/vehicle';
import { triggerDynamicWhatsApp } from './utils/antiBot';
import { sanitizePublicVehicleList } from './utils/sanitizePublicVehicle';
import {
  INACTIVITY_TIMEOUT_MS,
  LOCKOUT_DURATION_MS,
  MAX_PIN_ATTEMPTS,
  clearAdminSession,
  clearLockoutState,
  loadContactPhones,
  loadFavorites,
  loadLanguage,
  loadLockoutState,
  loadPublicInventory,
  loadShowroomSettings,
  loadSocialLinks,
  loadTheme,
  saveAdminSession,
  saveContactPhones,
  saveFavorites,
  saveLanguage,
  saveLockoutState,
  savePublicInventory,
  saveShowroomSettings,
  saveSocialLinks,
  saveTheme,
} from './utils/storage';

const DEFAULT_FILTERS: FilterState = {
  search: '',
  vehicleType: 'all',
  budgetTier: 'all',
  maxPrice: null,
  origin: 'all',
  transmission: 'all',
  fuel: 'all',
  sort: 'newest',
};

export default function App() {
  const [lang, setLang] = useState<Language>(loadLanguage);
  const [theme, setTheme] = useState<ThemeMode>(loadTheme);

  const [publicVehicles, setPublicVehicles] =
    useState<PublicVehicle[]>(loadPublicInventory);
  const [adminVehicles, setAdminVehicles] = useState<Vehicle[] | null>(null);
  const [totpEnabled, setTotpEnabled] = useState(false);

  const [lockoutState, setLockoutState] =
    useState<AdminLockoutState>(loadLockoutState);
  const [sessionTimedOut, setSessionTimedOut] = useState(false);

  const authTimestampRef = useRef<number>(0);
  const lastActivityRef = useRef<number>(0);

  const [socialLinks, setSocialLinks] = useState<SocialLinks>(loadSocialLinks);
  const [showroomSettings, setShowroomSettings] = useState<ShowroomSettings>(
    loadShowroomSettings
  );
  const [contactPhones, setContactPhones] =
    useState<ContactPhone[]>(loadContactPhones);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavorites);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(
    null
  );
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const t = TRANSLATIONS[lang];
  const isAdminAuthenticated = adminVehicles !== null;

  // Bootstrap public showroom + check active HTTPOnly Admin session from hardened backend
  useEffect(() => {
    let active = true;
    fetchPublicBootstrap()
      .then((boot) => {
        if (!active) return;
        const safePublic = sanitizePublicVehicleList(boot.vehicles);
        setPublicVehicles(safePublic);
        setShowroomSettings(boot.showroomSettings);
        setSocialLinks(boot.socialLinks);
        if (boot.contactPhones.length > 0) {
          setContactPhones(boot.contactPhones);
        }
      })
      .catch(() => {
        // Offline fallback gracefully uses sanitized public inventory
      });

    fetchAdminSession()
      .then(async (session) => {
        if (!active || !session.authenticated) {
          clearAdminSession();
          return;
        }
        const privateList = await fetchAdminVehicles();
        if (!active) return;
        const now = Date.now();
        authTimestampRef.current = now;
        lastActivityRef.current = now;
        setTotpEnabled(Boolean(session.totpEnabled));
        setAdminVehicles(privateList);
        saveAdminSession({ authenticatedAt: now, lastActivityAt: now });
      })
      .catch(() => {
        clearAdminSession();
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t.metaTitle;
    saveLanguage(lang);
  }, [lang, t.metaTitle]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    savePublicInventory(publicVehicles);
  }, [publicVehicles]);

  useEffect(() => {
    saveFavorites(favoriteIds);
  }, [favoriteIds]);

  useEffect(() => {
    saveSocialLinks(socialLinks);
  }, [socialLinks]);

  useEffect(() => {
    saveShowroomSettings(showroomSettings);
  }, [showroomSettings]);

  useEffect(() => {
    saveContactPhones(contactPhones);
  }, [contactPhones]);

  const handleAdminLogout = useCallback(
    (reason: 'manual' | 'timeout' = 'manual') => {
      authTimestampRef.current = 0;
      lastActivityRef.current = 0;
      setAdminVehicles(null);
      clearAdminSession();
      setSessionTimedOut(reason === 'timeout');
      void logoutAdmin().catch(() => {
        // Session cleared in client memory regardless
      });
    },
    []
  );

  // Inactivity Auto-Logout Timer (15 minutes)
  useEffect(() => {
    if (!isAdminAuthenticated) return;

    const recordActivity = () => {
      const now = Date.now();
      if (now - lastActivityRef.current >= 10_000) {
        lastActivityRef.current = now;
        saveAdminSession({
          authenticatedAt: authTimestampRef.current,
          lastActivityAt: now,
        });
      }
    };

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
      'scroll',
    ];
    events.forEach((ev) =>
      window.addEventListener(ev, recordActivity, { passive: true })
    );

    const interval = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current >= INACTIVITY_TIMEOUT_MS) {
        handleAdminLogout('timeout');
      }
    }, 5000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, recordActivity));
      window.clearInterval(interval);
    };
  }, [isAdminAuthenticated, handleAdminLogout]);

  const syncAfterAdminLogin = async () => {
    const [sessionInfo, privateList] = await Promise.all([
      fetchAdminSession(),
      fetchAdminVehicles(),
    ]);
    const now = Date.now();
    authTimestampRef.current = now;
    lastActivityRef.current = now;
    clearLockoutState();
    setLockoutState({ failedAttempts: 0, lockedUntil: null });
    setSessionTimedOut(false);
    setTotpEnabled(Boolean(sessionInfo.totpEnabled));
    setAdminVehicles(privateList);
    setPublicVehicles(sanitizePublicVehicleList(privateList));
    saveAdminSession({ authenticatedAt: now, lastActivityAt: now });
  };

  const handleAdminAuthenticate = async (payload: {
    email: string;
    password: string;
    _hp: string;
  }): Promise<AuthLoginResult> => {
    const freshLockout = loadLockoutState();
    setLockoutState(freshLockout);
    if (freshLockout.lockedUntil && Date.now() < freshLockout.lockedUntil) {
      return { ok: false, reason: 'locked' };
    }

    try {
      const res = await loginAdmin(payload);
      if ('requires2FA' in res && res.requires2FA) {
        return {
          requires2FA: true,
          tempChallengeToken: res.tempChallengeToken,
        };
      }

      await syncAfterAdminLogin();
      return { ok: true };
    } catch (err) {
      if (err instanceof ApiError && (err.status === 423 || err.status === 429)) {
        const until =
          typeof err.data.lockedUntil === 'number'
            ? err.data.lockedUntil
            : Date.now() + LOCKOUT_DURATION_MS;
        const lockState: AdminLockoutState = {
          failedAttempts: MAX_PIN_ATTEMPTS,
          lockedUntil: until,
        };
        saveLockoutState(lockState);
        setLockoutState(lockState);
        return { ok: false, reason: 'locked' };
      }

      if (err instanceof ApiError && err.status === 401) {
        const nextAttempts = freshLockout.failedAttempts + 1;
        const lockedUntil =
          nextAttempts >= MAX_PIN_ATTEMPTS
            ? Date.now() + LOCKOUT_DURATION_MS
            : null;
        const nextLockout: AdminLockoutState = {
          failedAttempts: nextAttempts,
          lockedUntil,
        };
        saveLockoutState(nextLockout);
        setLockoutState(nextLockout);
        return { ok: false, reason: lockedUntil ? 'locked' : 'invalid' };
      }

      return { ok: false, reason: 'decryptError' };
    }
  };

  const handleChangeAdminPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<PasswordChangeResult> => {
    if (newPassword.trim().length < 8) {
      return { ok: false, reason: 'invalidLength' };
    }
    try {
      await changeAdminPassword(currentPassword, newPassword.trim());
      return { ok: true };
    } catch {
      return { ok: false, reason: 'wrongCurrent' };
    }
  };

  const applyServerAdminVehicles = (nextVehicles: Vehicle[]) => {
    setAdminVehicles(nextVehicles);
    setPublicVehicles(sanitizePublicVehicleList(nextVehicles));
  };

  const primaryPhone = contactPhones[0];

  const publicCatalog: PublicVehicle[] = useMemo(() => {
    return publicVehicles
      .filter((v) => {
        if (v.status === 'sold' && !showroomSettings.showSoldOnPublic) {
          return false;
        }
        if (
          v.status === 'maintenance' &&
          !showroomSettings.showMaintenanceOnPublic
        ) {
          return false;
        }
        return true;
      })
      .map((v) => sanitizePublicVehicleList([v])[0]);
  }, [publicVehicles, showroomSettings]);

  const selectedPublicVehicle: PublicVehicle | null = useMemo(() => {
    if (!selectedVehicleId) return null;
    return publicCatalog.find((v) => v.id === selectedVehicleId) || null;
  }, [publicCatalog, selectedVehicleId]);

  const updateFilter = <K extends keyof FilterState>(
    key: K,
    value: FilterState[K]
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const dynamicMaxPrice = useMemo(() => {
    const highest = publicCatalog.reduce(
      (max, v) => Math.max(max, Number(v.price) || 0),
      1500000
    );
    return Math.max(1500000, Math.ceil(highest / 100000) * 100000);
  }, [publicCatalog]);

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.vehicleType !== 'all' ||
    filters.budgetTier !== 'all' ||
    (filters.maxPrice !== null && filters.maxPrice < dynamicMaxPrice) ||
    filters.origin !== 'all' ||
    filters.transmission !== 'all' ||
    filters.fuel !== 'all' ||
    filters.sort !== 'newest';

  const filteredPublicVehicles = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    const matched = publicCatalog.filter((v) => {
      const numericPrice = Number(v.price) || 0;
      const typeLabelAr = TRANSLATIONS.ar.filters.vehicleTypes[v.vehicleType];
      const typeLabelFr = TRANSLATIONS.fr.filters.vehicleTypes[v.vehicleType];
      const originLabelAr = TRANSLATIONS.ar.filters.origins[v.origin];
      const originLabelFr = TRANSLATIONS.fr.filters.origins[v.origin];

      const matchesSearch =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.engine.toLowerCase().includes(q) ||
        String(v.year).includes(q) ||
        typeLabelAr.toLowerCase().includes(q) ||
        typeLabelFr.toLowerCase().includes(q) ||
        originLabelAr.toLowerCase().includes(q) ||
        originLabelFr.toLowerCase().includes(q);

      const matchesType =
        filters.vehicleType === 'all' || v.vehicleType === filters.vehicleType;

      let matchesBudget = true;
      if (filters.budgetTier === 'under150') {
        matchesBudget = numericPrice <= 1500000;
      } else if (filters.budgetTier === '150to300') {
        matchesBudget = numericPrice > 1500000 && numericPrice <= 3000000;
      } else if (filters.budgetTier === '300to500') {
        matchesBudget = numericPrice > 3000000 && numericPrice <= 5000000;
      } else if (filters.budgetTier === 'over500') {
        matchesBudget = numericPrice > 5000000;
      }

      const matchesCustomMax =
        filters.maxPrice === null || numericPrice <= filters.maxPrice;

      const matchesOrigin =
        filters.origin === 'all' || v.origin === filters.origin;

      const matchesTransmission =
        filters.transmission === 'all' ||
        v.transmission === filters.transmission;

      const matchesFuel = filters.fuel === 'all' || v.fuel === filters.fuel;

      return (
        matchesSearch &&
        matchesType &&
        matchesBudget &&
        matchesCustomMax &&
        matchesOrigin &&
        matchesTransmission &&
        matchesFuel
      );
    });

    const sorted = [...matched];
    if (filters.sort === 'priceAsc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (filters.sort === 'priceDesc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (filters.sort === 'mileageAsc') {
      sorted.sort((a, b) => a.mileage - b.mileage);
    } else {
      sorted.sort((a, b) => b.year - a.year || a.price - b.price);
    }

    return sorted;
  }, [publicCatalog, filters]);

  const favoriteVehicles = useMemo(
    () => publicCatalog.filter((v) => favoriteIds.includes(v.id)),
    [publicCatalog, favoriteIds]
  );

  const compareVehicles = useMemo(
    () => publicCatalog.filter((v) => compareIds.includes(v.id)),
    [publicCatalog, compareIds]
  );

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleSaveVehicle = (vehicle: Vehicle, isEdit: boolean) => {
    if (!adminVehicles) return;
    void saveAdminVehicle(vehicle, isEdit)
      .then(applyServerAdminVehicles)
      .catch(() => {
        // Ignore transient failure
      });
  };

  const handleInlineStatusChange = (id: string, status: VehicleStatus) => {
    if (!adminVehicles) return;
    void updateAdminVehicleStatus(id, status)
      .then(applyServerAdminVehicles)
      .catch(() => {
        // Ignore transient failure
      });
  };

  const handleMarkSold = (data: {
    vehicleId: string;
    salePrice: number;
    buyerName: string;
    buyerPhone: string;
    dateSold: string;
  }) => {
    if (!adminVehicles) return;
    void markAdminVehicleSold(data.vehicleId, {
      salePrice: data.salePrice,
      buyerName: data.buyerName,
      buyerPhone: data.buyerPhone,
      dateSold: data.dateSold,
    })
      .then(applyServerAdminVehicles)
      .catch(() => {
        // Ignore transient failure
      });
  };

  const handleDeleteVehicle = (id: string) => {
    if (!adminVehicles) return;
    void deleteAdminVehicle(id)
      .then((next) => {
        applyServerAdminVehicles(next);
        setFavoriteIds((prev) => prev.filter((fid) => fid !== id));
        setCompareIds((prev) => prev.filter((cid) => cid !== id));
        if (selectedVehicleId === id) setSelectedVehicleId(null);
      })
      .catch(() => {
        // Ignore transient failure
      });
  };

  const handleResetDefaults = () => {
    if (!adminVehicles) return;
    void resetAdminDefaults()
      .then(applyServerAdminVehicles)
      .catch(() => {
        // Ignore transient failure
      });
  };

  const handleImportBackup = (data: {
    vehicles: Vehicle[];
    socialLinks?: SocialLinks;
    showroomSettings?: ShowroomSettings;
    contactPhones?: ContactPhone[];
  }) => {
    if (!adminVehicles) return;
    void importAdminBackup(data)
      .then((res) => {
        applyServerAdminVehicles(res.vehicles);
        setSocialLinks(res.config.socialLinks);
        setShowroomSettings(res.config.visibility);
        setContactPhones(res.config.contactPhones);
      })
      .catch(() => {
        // Ignore transient failure
      });
  };

  const handleSaveSocialLinks = (next: SocialLinks) => {
    setSocialLinks(next);
    void updateAdminSettings({ socialLinks: next }).catch(() => {});
  };

  const handleUpdateShowroomSettings = (next: ShowroomSettings) => {
    setShowroomSettings(next);
    void updateAdminSettings({ visibility: next }).catch(() => {});
  };

  const handleUpdateContactPhones = (next: ContactPhone[]) => {
    setContactPhones(next);
    void updateAdminSettings({ contactPhones: next }).catch(() => {});
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0F172A] dark:bg-[#09090B] dark:text-[#F8FAFC] transition-colors duration-200">
      <Navbar
        lang={lang}
        onChangeLang={setLang}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
        }
        t={t}
        primaryPhone={primaryPhone}
        favoritesCount={favoriteVehicles.length}
        onOpenFavorites={() => setFavoritesOpen(true)}
        onOpenAdvisor={() => setAdvisorOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <main>
        <Hero
          lang={lang}
          t={t}
          searchQuery={filters.search}
          onSearchChange={(val) => updateFilter('search', val)}
          onOpenAdvisor={() => setAdvisorOpen(true)}
        />

        {/* Catalog & Smart Filter Section */}
        <section
          id="catalog"
          className="py-12 sm:py-16 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8"
        >
          <FilterBar
            lang={lang}
            t={t}
            filters={filters}
            dynamicMaxPrice={dynamicMaxPrice}
            onUpdateFilter={updateFilter}
            onResetFilters={resetFilters}
            hasActiveFilters={hasActiveFilters}
            shownCount={filteredPublicVehicles.length}
            totalCount={publicCatalog.length}
          />

          {filteredPublicVehicles.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-10 sm:p-14 text-center shadow-card">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#B89328]/10 dark:bg-[#D4AF37]/15 text-[#B89328] dark:text-[#D4AF37]">
                <CarFront className="h-7 w-7" strokeWidth={1.6} />
              </div>
              <h3 className="font-display text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                {t.filters.emptyTitle}
              </h3>
              <p className="mt-2 mx-auto max-w-md text-sm text-[#475569] dark:text-[#94A3B8]">
                {t.filters.emptyDesc}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-2 rounded-xl gold-gradient-bg px-5 py-2.5 text-sm font-bold text-white dark:text-[#09090B]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.6} />
                  <span>{t.filters.emptyReset}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerDynamicWhatsApp(
                      t.filters.emptyWhatsappMessage(filters.search.trim()),
                      primaryPhone?.whatsapp
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                  <span>{t.filters.emptyWhatsapp}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence mode="popLayout">
                {filteredPublicVehicles.map((vehicle) => (
                  <VehicleCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    lang={lang}
                    t={t}
                    isFavorite={favoriteIds.includes(vehicle.id)}
                    isCompared={compareIds.includes(vehicle.id)}
                    canAddToCompare={compareIds.length < 3}
                    onToggleFavorite={toggleFavorite}
                    onToggleCompare={toggleCompare}
                    onSelect={(v) => setSelectedVehicleId(v.id)}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        <TrustSection t={t} />

        <ContactSection
          lang={lang}
          t={t}
          contactPhones={contactPhones}
        />
      </main>

      <Footer
        lang={lang}
        t={t}
        socialLinks={socialLinks}
        contactPhones={contactPhones}
        onOpenAdvisor={() => setAdvisorOpen(true)}
      />

      <FloatingWhatsApp t={t} primaryPhone={primaryPhone} />

      <CompareBar
        vehicles={compareVehicles}
        t={t}
        onOpenCompare={() => setCompareOpen(true)}
        onClearCompare={() => setCompareIds([])}
      />

      <VehicleDetailsModal
        vehicle={selectedPublicVehicle}
        primaryPhone={primaryPhone}
        lang={lang}
        t={t}
        onClose={() => setSelectedVehicleId(null)}
      />

      <SmartAdvisorModal
        isOpen={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        vehicles={publicCatalog}
        primaryPhone={primaryPhone}
        lang={lang}
        t={t}
        onSelectVehicle={(v) => setSelectedVehicleId(v.id)}
      />

      <CompareModal
        isOpen={compareOpen}
        onClose={() => setCompareOpen(false)}
        vehicles={compareVehicles}
        lang={lang}
        t={t}
      />

      <FavoritesDrawer
        isOpen={favoritesOpen}
        onClose={() => setFavoritesOpen(false)}
        favorites={favoriteVehicles}
        lang={lang}
        t={t}
        onRemoveFavorite={toggleFavorite}
        onSelectVehicle={(v) => setSelectedVehicleId(v.id)}
      />

      <AdminPanel
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        vehicles={adminVehicles}
        isAuthenticated={isAdminAuthenticated}
        totpEnabled={totpEnabled}
        onTotpStatusChange={setTotpEnabled}
        lockoutUntil={lockoutState.lockedUntil}
        failedAttempts={lockoutState.failedAttempts}
        maxAttempts={MAX_PIN_ATTEMPTS}
        sessionTimedOut={sessionTimedOut}
        socialLinks={socialLinks}
        showroomSettings={showroomSettings}
        contactPhones={contactPhones}
        lang={lang}
        t={t}
        onAuthenticate={handleAdminAuthenticate}
        onComplete2FA={syncAfterAdminLogin}
        onLogout={() => handleAdminLogout('manual')}
        onChangePassword={handleChangeAdminPassword}
        onSaveVehicle={handleSaveVehicle}
        onInlineStatusChange={handleInlineStatusChange}
        onMarkSold={handleMarkSold}
        onDeleteVehicle={handleDeleteVehicle}
        onResetDefaults={handleResetDefaults}
        onSaveSocialLinks={handleSaveSocialLinks}
        onUpdateShowroomSettings={handleUpdateShowroomSettings}
        onUpdateContactPhones={handleUpdateContactPhones}
        onImportBackup={handleImportBackup}
      />
    </div>
  );
}
