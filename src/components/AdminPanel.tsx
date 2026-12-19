import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  TableProperties,
  X,
} from 'lucide-react';
import AdminDashboardTab from './admin/AdminDashboardTab';
import AdminInventoryTab from './admin/AdminInventoryTab';
import AdminMarkSoldModal from './admin/AdminMarkSoldModal';
import AdminReportsTab from './admin/AdminReportsTab';
import AdminVehicleForm from './admin/AdminVehicleForm';
import PrintableVehicleSheet from './admin/PrintableVehicleSheet';
import HumanVerify from './HumanVerify';
import { generateNextStockCode } from '../data/initialVehicles';
import type { Translations } from '../i18n/translations';
import {
  confirmPasswordReset,
  requestPasswordReset,
  verifyAdmin2FA,
} from '../services/api';
import type {
  ContactPhone,
  Language,
  ShowroomSettings,
  SocialLinks,
  Vehicle,
  VehicleStatus,
} from '../types/vehicle';
import { isHoneypotTriggered } from '../utils/antiBot';
import { sanitizePrintableVehicle } from '../utils/sanitizePublicVehicle';

type AdminTab = 'dashboard' | 'inventory' | 'form' | 'reports';
type AuthViewMode = 'login' | 'twoFactor' | 'forgot' | 'reset';

export type AuthLoginResult =
  | { ok: true }
  | { requires2FA: true; tempChallengeToken: string }
  | { ok: false; reason: 'locked' | 'invalid' | 'decryptError' };

export type PasswordChangeResult =
  | { ok: true }
  | { ok: false; reason: 'wrongCurrent' | 'invalidLength' };

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicle[] | null;
  isAuthenticated: boolean;
  totpEnabled: boolean;
  onTotpStatusChange: (enabled: boolean) => void;
  lockoutUntil: number | null;
  failedAttempts: number;
  maxAttempts: number;
  sessionTimedOut: boolean;
  socialLinks: SocialLinks;
  showroomSettings: ShowroomSettings;
  contactPhones: ContactPhone[];
  lang: Language;
  t: Translations;
  onAuthenticate: (payload: {
    email: string;
    password: string;
    _hp: string;
  }) => Promise<AuthLoginResult>;
  onComplete2FA: () => Promise<void>;
  onLogout: () => void;
  onChangePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<PasswordChangeResult>;
  onSaveVehicle: (vehicle: Vehicle, isEdit: boolean) => void;
  onInlineStatusChange: (id: string, status: VehicleStatus) => void;
  onMarkSold: (data: {
    vehicleId: string;
    salePrice: number;
    buyerName: string;
    buyerPhone: string;
    dateSold: string;
  }) => void;
  onDeleteVehicle: (id: string) => void;
  onResetDefaults: () => void;
  onSaveSocialLinks: (links: SocialLinks) => void;
  onUpdateShowroomSettings: (settings: ShowroomSettings) => void;
  onUpdateContactPhones: (phones: ContactPhone[]) => void;
  onImportBackup: (data: {
    vehicles: Vehicle[];
    socialLinks?: SocialLinks;
    showroomSettings?: ShowroomSettings;
    contactPhones?: ContactPhone[];
  }) => void;
}

function formatCountdown(msRemaining: number): string {
  const totalSecs = Math.max(0, Math.ceil(msRemaining / 1000));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function AdminPanel({
  isOpen,
  onClose,
  vehicles,
  isAuthenticated,
  totpEnabled,
  onTotpStatusChange,
  lockoutUntil,
  failedAttempts,
  maxAttempts,
  sessionTimedOut,
  socialLinks,
  showroomSettings,
  contactPhones,
  lang,
  t,
  onAuthenticate,
  onComplete2FA,
  onLogout,
  onChangePassword,
  onSaveVehicle,
  onInlineStatusChange,
  onMarkSold,
  onDeleteVehicle,
  onResetDefaults,
  onSaveSocialLinks,
  onUpdateShowroomSettings,
  onUpdateContactPhones,
  onImportBackup,
}: AdminPanelProps) {
  const [authView, setAuthView] = useState<AuthViewMode>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [temp2faToken, setTemp2faToken] = useState('');
  const [totpCodeInput, setTotpCodeInput] = useState('');
  const [resetEmailInput, setResetEmailInput] = useState('');
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [resetNewPwdInput, setResetNewPwdInput] = useState('');
  const [authFeedback, setAuthFeedback] = useState<string | null>(null);
  const [authFeedbackOk, setAuthFeedbackOk] = useState(false);

  const [authError, setAuthError] = useState<
    'invalid' | 'decryptError' | 'locked' | null
  >(null);
  const [verifying, setVerifying] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [honeypot, setHoneypot] = useState('');
  const [humanVerified, setHumanVerified] = useState(false);
  const [humanVerifyResetKey, setHumanVerifyResetKey] = useState(0);

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [markSoldTarget, setMarkSoldTarget] = useState<Vehicle | null>(null);
  const [printTarget, setPrintTarget] = useState<Vehicle | null>(null);

  const isLockedOut = Boolean(lockoutUntil && nowTick < lockoutUntil);
  const requiresHumanVerify = failedAttempts >= 2 && !isLockedOut;

  useEffect(() => {
    if (!isOpen || isAuthenticated || !lockoutUntil) return;
    setNowTick(Date.now());
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, isAuthenticated, lockoutUntil]);

  useEffect(() => {
    if (!isAuthenticated) {
      setEditingVehicle(null);
      setMarkSoldTarget(null);
      setPrintTarget(null);
      setActiveTab('dashboard');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !markSoldTarget && !printTarget) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, markSoldTarget, printTarget, onClose]);

  if (!isOpen) return null;

  const activeVehicles = isAuthenticated && vehicles ? vehicles : null;

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isHoneypotTriggered(honeypot)) return;
    if (isLockedOut || verifying) return;
    if (requiresHumanVerify && !humanVerified) return;

    setVerifying(true);
    setAuthFeedback(null);
    try {
      const result = await onAuthenticate({
        email: emailInput.trim(),
        password: passwordInput,
        _hp: honeypot,
      });

      if ('requires2FA' in result && result.requires2FA) {
        setTemp2faToken(result.tempChallengeToken);
        setAuthView('twoFactor');
        setAuthError(null);
        setPasswordInput('');
        return;
      }

      if ('ok' in result && result.ok) {
        setAuthError(null);
        setPasswordInput('');
        setHumanVerified(false);
      } else if ('reason' in result) {
        setAuthError(result.reason);
        setPasswordInput('');
        setHumanVerified(false);
        setHumanVerifyResetKey((prev) => prev + 1);
        setNowTick(Date.now());
      }
    } finally {
      setVerifying(false);
    }
  };

  const handle2faSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isHoneypotTriggered(honeypot) || verifying) return;
    setVerifying(true);
    try {
      await verifyAdmin2FA({
        tempChallengeToken: temp2faToken,
        totpCode: totpCodeInput.trim(),
        _hp: honeypot,
      });
      await onComplete2FA();
      setAuthView('login');
      setTemp2faToken('');
      setTotpCodeInput('');
      setAuthError(null);
    } catch {
      setAuthError('invalid');
    } finally {
      setVerifying(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isHoneypotTriggered(honeypot) || verifying) return;
    setVerifying(true);
    try {
      await requestPasswordReset(resetEmailInput.trim());
      setAuthFeedbackOk(true);
      setAuthFeedback(t.admin.forgotSent);
      setAuthView('reset');
    } catch {
      setAuthFeedbackOk(false);
      setAuthFeedback(t.admin.pinDecryptError);
    } finally {
      setVerifying(false);
    }
  };

  const handleResetConfirmSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isHoneypotTriggered(honeypot) || verifying) return;
    setVerifying(true);
    try {
      await confirmPasswordReset(resetTokenInput.trim(), resetNewPwdInput);
      setAuthFeedbackOk(true);
      setAuthFeedback(t.admin.resetSuccess);
      setResetTokenInput('');
      setResetNewPwdInput('');
      setAuthView('login');
    } catch {
      setAuthFeedbackOk(false);
      setAuthFeedback(t.admin.pinError);
    } finally {
      setVerifying(false);
    }
  };

  const handleSecureLogout = () => {
    setEmailInput('');
    setPasswordInput('');
    setTemp2faToken('');
    setTotpCodeInput('');
    setAuthError(null);
    setAuthView('login');
    setEditingVehicle(null);
    setMarkSoldTarget(null);
    setPrintTarget(null);
    setActiveTab('dashboard');
    onLogout();
  };

  const handleDuplicate = (vehicle: Vehicle) => {
    if (!activeVehicles) return;
    const copy: Vehicle = {
      ...vehicle,
      id: `vehicle-${Date.now()}`,
      stockCode: generateNextStockCode(activeVehicles),
      vin: '',
      status: 'available',
      dateAdded: new Date().toISOString().slice(0, 10),
      dateSold: undefined,
      salePrice: undefined,
      buyerName: undefined,
      buyerPhone: undefined,
      name: `${vehicle.name} (Copy)`,
    };
    onSaveVehicle(copy, false);
  };

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: t.admin.tabs.dashboard, icon: LayoutDashboard },
    { id: 'inventory', label: t.admin.tabs.inventory, icon: TableProperties },
    {
      id: 'form',
      label: editingVehicle ? t.admin.tabs.formEdit : t.admin.tabs.formAdd,
      icon: Plus,
    },
    { id: 'reports', label: t.admin.tabs.reports, icon: FileSpreadsheet },
  ];

  const remainingAttempts = Math.max(0, maxAttempts - failedAttempts);
  const lockoutCountdown =
    isLockedOut && lockoutUntil ? formatCountdown(lockoutUntil - nowTick) : '';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="no-print fixed inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md"
        />

        {!activeVehicles ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            role="dialog"
            aria-modal="true"
            aria-label={t.admin.pinTitle}
            className="no-print relative z-10 w-full max-w-md rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-6 shadow-luxury dark:shadow-luxury-dark space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#B89328] dark:text-[#D4AF37]">
                  <Lock className="h-5 w-5" strokeWidth={1.6} />
                </div>
                <div>
                  <h2 className="font-display text-lg font-black text-[#0F172A] dark:text-[#F8FAFC]">
                    {t.admin.pinTitle}
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    {authView === 'twoFactor'
                      ? t.admin.totpSubtitle
                      : t.admin.pinSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.admin.close}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] text-[#475569] dark:text-[#94A3B8]"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            {sessionTimedOut && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-300 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-500/15 p-3 text-xs font-semibold text-amber-800 dark:text-amber-200">
                <Clock className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.6} />
                <span>{t.admin.pinSessionTimeout}</span>
              </div>
            )}

            {isLockedOut && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 p-3 text-xs font-bold text-rose-700 dark:text-rose-200"
              >
                <AlertTriangle
                  className="h-4 w-4 shrink-0 mt-0.5"
                  strokeWidth={1.7}
                />
                <span>{t.admin.pinLockedOut(lockoutCountdown)}</span>
              </div>
            )}

            {authFeedback && (
              <p
                className={`rounded-xl px-3 py-2 text-xs font-bold ${
                  authFeedbackOk
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {authFeedback}
              </p>
            )}

            {/* Hidden Honeypot Input */}
            <input
              type="text"
              name="admin_portal_ref"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="pointer-events-none fixed -left-[9999px] top-0 h-0 w-0 opacity-0"
            />

            {authView === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="admin-login-email"
                    className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                  >
                    {t.admin.emailLabel}
                  </label>
                  <input
                    id="admin-login-email"
                    type="email"
                    dir="ltr"
                    required
                    disabled={isLockedOut || verifying}
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      setAuthError(null);
                    }}
                    placeholder={t.admin.emailPlaceholder}
                    autoFocus
                    className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none disabled:opacity-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-login-password"
                    className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                  >
                    {t.admin.passwordLabel}
                  </label>
                  <input
                    id="admin-login-password"
                    type="password"
                    required
                    disabled={isLockedOut || verifying}
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setAuthError(null);
                    }}
                    placeholder={t.admin.passwordPlaceholder}
                    className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none disabled:opacity-50"
                  />
                </div>

                {!isLockedOut && authError === 'invalid' && (
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-red-500">
                      {t.admin.pinError}
                    </p>
                    <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                      {t.admin.pinAttemptsRemaining(remainingAttempts)}
                    </p>
                  </div>
                )}

                {!isLockedOut && authError === 'decryptError' && (
                  <p className="text-xs font-semibold text-red-500">
                    {t.admin.pinDecryptError}
                  </p>
                )}

                {requiresHumanVerify && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                      {t.admin.humanCheckNotice}
                    </p>
                    <HumanVerify
                      lang={lang}
                      t={t}
                      verified={humanVerified}
                      onVerifyChange={setHumanVerified}
                      resetKey={humanVerifyResetKey}
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    isLockedOut ||
                    verifying ||
                    emailInput.trim() === '' ||
                    passwordInput === '' ||
                    (requiresHumanVerify && !humanVerified)
                  }
                  className="w-full rounded-xl gold-gradient-bg py-3 text-sm font-bold text-white dark:text-[#09090B] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t.admin.pinSubmit}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthFeedback(null);
                      setAuthView('forgot');
                    }}
                    className="text-xs font-semibold text-[#B89328] dark:text-[#D4AF37] hover:underline"
                  >
                    {t.admin.forgotLink}
                  </button>
                </div>
              </form>
            )}

            {authView === 'twoFactor' && (
              <form onSubmit={handle2faSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="admin-totp-code"
                    className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                  >
                    {t.admin.totpLabel}
                  </label>
                  <input
                    id="admin-totp-code"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={6}
                    required
                    value={totpCodeInput}
                    onChange={(e) => {
                      setTotpCodeInput(e.target.value);
                      setAuthError(null);
                    }}
                    placeholder={t.admin.totpPlaceholder}
                    autoFocus
                    className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-3 text-center font-mono text-lg tracking-[0.35em] text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
                {authError && (
                  <p className="text-xs font-semibold text-red-500">
                    {t.admin.pinError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={verifying || totpCodeInput.trim().length < 6}
                  className="w-full rounded-xl gold-gradient-bg py-3 text-sm font-bold text-white dark:text-[#09090B] disabled:opacity-50"
                >
                  {t.admin.verify2faBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthView('login');
                    setTemp2faToken('');
                  }}
                  className="w-full text-center text-xs font-semibold text-[#475569] dark:text-[#94A3B8]"
                >
                  {t.admin.backToLogin}
                </button>
              </form>
            )}

            {(authView === 'forgot' || authView === 'reset') && (
              <div className="space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  <KeyRound className="h-4 w-4 text-[#B89328]" strokeWidth={1.6} />
                  <span>{t.admin.forgotTitle}</span>
                </div>

                {authView === 'forgot' ? (
                  <form onSubmit={handleForgotSubmit} className="space-y-3">
                    <input
                      type="email"
                      dir="ltr"
                      required
                      value={resetEmailInput}
                      onChange={(e) => setResetEmailInput(e.target.value)}
                      placeholder={t.admin.emailPlaceholder}
                      className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                    />
                    <button
                      type="submit"
                      disabled={verifying}
                      className="w-full rounded-xl gold-gradient-bg py-2.5 text-sm font-bold text-white dark:text-[#09090B]"
                    >
                      {t.admin.forgotSubmit}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetConfirmSubmit} className="space-y-3">
                    <input
                      type="text"
                      dir="ltr"
                      required
                      value={resetTokenInput}
                      onChange={(e) => setResetTokenInput(e.target.value)}
                      placeholder={t.admin.resetTokenLabel}
                      className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-2.5 font-mono text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={resetNewPwdInput}
                      onChange={(e) => setResetNewPwdInput(e.target.value)}
                      placeholder={t.admin.resetNewPasswordLabel}
                      className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                    />
                    <button
                      type="submit"
                      disabled={verifying}
                      className="w-full rounded-xl gold-gradient-bg py-2.5 text-sm font-bold text-white dark:text-[#09090B]"
                    >
                      {t.admin.resetSubmit}
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setAuthView('login');
                    setAuthFeedback(null);
                  }}
                  className="w-full text-center text-xs font-semibold text-[#475569] dark:text-[#94A3B8]"
                >
                  {t.admin.backToLogin}
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            role="dialog"
            aria-modal="true"
            aria-label={t.admin.panelTitle}
            className="no-print relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] shadow-luxury dark:shadow-luxury-dark"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-white/[0.08] px-4 sm:px-6 py-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#B89328] dark:text-[#D4AF37]">
                  <ShieldCheck className="h-5 w-5" strokeWidth={1.6} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-display text-base sm:text-lg font-black text-[#0F172A] dark:text-[#F8FAFC]">
                      {t.admin.panelTitle}
                    </h2>
                    <span className="inline-flex items-center rounded-full border border-emerald-300 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      {totpEnabled ? t.admin.reports.twoFactorEnabledBadge : 'HTTPOnly JWT'}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#475569] dark:text-[#94A3B8]">
                    {t.admin.panelSubtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSecureLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.7} />
                  <span>{t.admin.safeLogout}</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.admin.close}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>
            </div>

            {/* 4 DMS Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#0D0D10] px-4 sm:px-6 py-2.5">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (tab.id === 'form' && activeTab !== 'form') {
                        setEditingVehicle(null);
                      }
                      setActiveTab(tab.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                      active
                        ? 'gold-gradient-bg text-white dark:text-[#09090B] shadow-sm'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:bg-white dark:hover:bg-[#121216] hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {activeTab === 'dashboard' && (
                <AdminDashboardTab
                  vehicles={activeVehicles}
                  lang={lang}
                  t={t}
                  onEditVehicle={(v) => {
                    setEditingVehicle(v);
                    setActiveTab('form');
                  }}
                />
              )}

              {activeTab === 'inventory' && (
                <AdminInventoryTab
                  vehicles={activeVehicles}
                  showroomSettings={showroomSettings}
                  onUpdateShowroomSettings={onUpdateShowroomSettings}
                  lang={lang}
                  t={t}
                  onEdit={(v) => {
                    setEditingVehicle(v);
                    setActiveTab('form');
                  }}
                  onInlineStatusChange={(v, status) =>
                    onInlineStatusChange(v.id, status)
                  }
                  onRequestMarkSold={(v) => setMarkSoldTarget(v)}
                  onDuplicate={handleDuplicate}
                  onPrintSheet={(v) => setPrintTarget(v)}
                  onDelete={onDeleteVehicle}
                />
              )}

              {activeTab === 'form' && (
                <AdminVehicleForm
                  key={editingVehicle?.id || 'new-vehicle'}
                  existingVehicles={activeVehicles}
                  initialVehicle={editingVehicle}
                  lang={lang}
                  t={t}
                  onCancel={() => {
                    setEditingVehicle(null);
                    setActiveTab('inventory');
                  }}
                  onSubmit={(vehicle, isEdit) => {
                    onSaveVehicle(vehicle, isEdit);
                    setEditingVehicle(null);
                    setActiveTab('inventory');
                  }}
                />
              )}

              {activeTab === 'reports' && (
                <AdminReportsTab
                  vehicles={activeVehicles}
                  socialLinks={socialLinks}
                  showroomSettings={showroomSettings}
                  contactPhones={contactPhones}
                  totpEnabled={totpEnabled}
                  onTotpStatusChange={onTotpStatusChange}
                  t={t}
                  onSaveSocialLinks={onSaveSocialLinks}
                  onUpdateContactPhones={onUpdateContactPhones}
                  onImportBackup={onImportBackup}
                  onChangePassword={onChangePassword}
                  onResetDefaults={onResetDefaults}
                />
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Mark as Sold Sub-Modal */}
      <AdminMarkSoldModal
        vehicle={markSoldTarget}
        lang={lang}
        t={t}
        onClose={() => setMarkSoldTarget(null)}
        onConfirm={(data) => {
          onMarkSold(data);
          setMarkSoldTarget(null);
        }}
      />

      {/* Printable A4 Window Sheet (strictly sanitized PrintableVehicle DTO) */}
      <PrintableVehicleSheet
        vehicle={printTarget ? sanitizePrintableVehicle(printTarget) : null}
        lang={lang}
        t={t}
        onClose={() => setPrintTarget(null)}
      />
    </AnimatePresence>
  );
}
