import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Globe2,
  HardDriveDownload,
  KeyRound,
  PhoneCall,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { normalizeWhatsappDigits } from '../../data/initialVehicles';
import { DEFAULT_SOCIAL_LINKS } from '../../data/socialLinks';
import type { Translations } from '../../i18n/translations';
import {
  confirmAdmin2FA,
  disableAdmin2FA,
  fetchSecurityLogs,
  runEncryptedBackupNow,
  setupAdmin2FA,
  type ServerSecurityLog,
} from '../../services/api';
import type {
  ContactPhone,
  ShowroomSettings,
  SocialLinks,
  Vehicle,
} from '../../types/vehicle';
import {
  MAX_BACKUP_JSON_BYTES,
  isValidOptionalUrl,
  sanitizeCsvCell,
  sanitizeExternalUrl,
  validateBackupPayload,
} from '../../utils/security';

interface AdminReportsTabProps {
  vehicles: Vehicle[];
  socialLinks: SocialLinks;
  showroomSettings: ShowroomSettings;
  contactPhones: ContactPhone[];
  totpEnabled: boolean;
  onTotpStatusChange: (enabled: boolean) => void;
  t: Translations;
  onSaveSocialLinks: (links: SocialLinks) => void;
  onUpdateContactPhones: (phones: ContactPhone[]) => void;
  onImportBackup: (data: {
    vehicles: Vehicle[];
    socialLinks?: SocialLinks;
    showroomSettings?: ShowroomSettings;
    contactPhones?: ContactPhone[];
  }) => void;
  onChangePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: true } | { ok: false; reason: 'wrongCurrent' | 'invalidLength' }>;
  onResetDefaults: () => void;
}

export default function AdminReportsTab({
  vehicles,
  socialLinks,
  showroomSettings,
  contactPhones,
  totpEnabled,
  onTotpStatusChange,
  t,
  onSaveSocialLinks,
  onUpdateContactPhones,
  onImportBackup,
  onChangePassword,
  onResetDefaults,
}: AdminReportsTabProps) {
  const [socialForm, setSocialForm] = useState<SocialLinks>(socialLinks);
  const [socialSaved, setSocialSaved] = useState(false);
  const [socialUrlError, setSocialUrlError] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdStatus, setPwdStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  // 2FA (TOTP) setup state
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [totpConfirmInput, setTotpConfirmInput] = useState('');
  const [disablePwd, setDisablePwd] = useState('');
  const [disableTotpInput, setDisableTotpInput] = useState('');
  const [totpMsg, setTotpMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  // Encrypted server backup + live security alerts
  const [serverBackupMsg, setServerBackupMsg] = useState('');
  const [securityLogs, setSecurityLogs] = useState<ServerSecurityLog[]>([]);

  const [newPhoneLabelAr, setNewPhoneLabelAr] = useState('');
  const [newPhoneLabelFr, setNewPhoneLabelFr] = useState('');
  const [newPhoneDisplay, setNewPhoneDisplay] = useState('');

  const [importStatus, setImportStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setSocialForm(socialLinks);
  }, [socialLinks]);

  useEffect(() => {
    void fetchSecurityLogs()
      .then((logs) => setSecurityLogs(logs))
      .catch(() => {
        // Offline fallback gracefully shows empty alerts list
      });
  }, []);

  const handleExportCsv = () => {
    const headers = [
      'Stock Code',
      'Name',
      'Year',
      'Status',
      'Type',
      'Origin',
      'Document Status',
      'Listed Price (DZD)',
      'Purchase Price (DZD)',
      'Extra Costs (DZD)',
      'Total Cost (DZD)',
      'Final Sale Price (DZD)',
      'Profit (DZD)',
      'VIN',
      'Supplier',
      'Date Added',
      'Date Sold',
      'Buyer Name',
      'Buyer Phone',
    ];

    const rows = vehicles.map((v) => {
      const totalCost = (v.purchasePrice || 0) + (v.extraCosts || 0);
      const effectivePrice =
        v.status === 'sold' && typeof v.salePrice === 'number'
          ? v.salePrice
          : v.price;
      const profit = effectivePrice - totalCost;
      return [
        v.stockCode,
        v.name,
        v.year,
        t.card.statuses[v.status],
        t.filters.vehicleTypes[v.vehicleType],
        t.filters.origins[v.origin],
        t.card.documentStatuses[v.documentStatus],
        v.price,
        v.purchasePrice,
        v.extraCosts,
        totalCost,
        v.salePrice ?? '',
        profit,
        v.vin,
        v.supplierName,
        v.dateAdded,
        v.dateSold ?? '',
        v.buyerName ?? '',
        v.buyerPhone ?? '',
      ]
        .map(sanitizeCsvCell)
        .join(',');
    });

    const csvContent = `\uFEFF${headers.map(sanitizeCsvCell).join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `la-suisse-dms-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      vehicles,
      socialLinks,
      showroomSettings,
      contactPhones,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `la-suisse-dms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BACKUP_JSON_BYTES) {
      setImportStatus({
        ok: false,
        message: t.admin.reports.importError,
      });
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = validateBackupPayload(String(reader.result ?? ''));
      if (!result.ok) {
        setImportStatus({
          ok: false,
          message: t.admin.reports.importError,
        });
        return;
      }

      onImportBackup(result.data);
      setImportStatus({
        ok: true,
        message: t.admin.reports.importSuccess(result.data.vehicles.length),
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddPhone = (e: FormEvent) => {
    e.preventDefault();
    if (!newPhoneDisplay.trim()) return;
    const item: ContactPhone = {
      id: `phone-${Date.now()}`,
      labelAr: newPhoneLabelAr.trim() || 'مبيعات المعرض',
      labelFr: newPhoneLabelFr.trim() || 'Service commercial',
      display: newPhoneDisplay.trim(),
      whatsapp: normalizeWhatsappDigits(newPhoneDisplay.trim()),
    };
    onUpdateContactPhones([...contactPhones, item]);
    setNewPhoneLabelAr('');
    setNewPhoneLabelFr('');
    setNewPhoneDisplay('');
  };

  const handleUpdatePhoneDisplay = (id: string, display: string) => {
    onUpdateContactPhones(
      contactPhones.map((p) =>
        p.id === id
          ? { ...p, display, whatsapp: normalizeWhatsappDigits(display) }
          : p
      )
    );
  };

  const handleDeletePhone = (id: string) => {
    if (contactPhones.length <= 1) return;
    onUpdateContactPhones(contactPhones.filter((p) => p.id !== id));
  };

  const handleSocialSave = (e: FormEvent) => {
    e.preventDefault();
    const fields = [
      socialForm.facebook,
      socialForm.instagram,
      socialForm.tiktok,
      socialForm.youtube,
    ];
    if (!fields.every((u) => isValidOptionalUrl(u, 'external'))) {
      setSocialUrlError(true);
      setSocialSaved(false);
      return;
    }
    setSocialUrlError(false);
    onSaveSocialLinks({
      facebook: sanitizeExternalUrl(socialForm.facebook),
      instagram: sanitizeExternalUrl(socialForm.instagram),
      tiktok: sanitizeExternalUrl(socialForm.tiktok),
      youtube: sanitizeExternalUrl(socialForm.youtube),
    });
    setSocialSaved(true);
    setTimeout(() => setSocialSaved(false), 2500);
  };

  const handleSocialReset = () => {
    setSocialForm(DEFAULT_SOCIAL_LINKS);
    onSaveSocialLinks(DEFAULT_SOCIAL_LINKS);
    setSocialSaved(true);
    setTimeout(() => setSocialSaved(false), 2500);
  };

  const handlePasswordChangeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanNew = newPassword.trim();
    const cleanConfirm = confirmPassword.trim();
    if (cleanNew.length < 8 || cleanNew.length > 128 || cleanNew !== cleanConfirm) {
      setPwdStatus({
        ok: false,
        message: t.admin.reports.changePinMismatch,
      });
      return;
    }

    setPwdSaving(true);
    try {
      const res = await onChangePassword(currentPassword, cleanNew);
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPwdStatus({
          ok: true,
          message: t.admin.reports.changePinSuccess,
        });
      } else {
        setPwdStatus({
          ok: false,
          message:
            res.reason === 'wrongCurrent'
              ? t.admin.reports.changePinWrongCurrent
              : t.admin.reports.changePinMismatch,
        });
      }
    } finally {
      setPwdSaving(false);
    }
  };

  const handleSetup2fa = async () => {
    setTotpMsg(null);
    try {
      const res = await setupAdmin2FA();
      setQrDataUrl(res.qrCodeDataUrl);
      setManualKey(res.manualEntryKey);
    } catch {
      setTotpMsg({ ok: false, text: t.admin.pinDecryptError });
    }
  };

  const handleConfirm2fa = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await confirmAdmin2FA(totpConfirmInput.trim());
      onTotpStatusChange(true);
      setQrDataUrl('');
      setManualKey('');
      setTotpConfirmInput('');
      setTotpMsg({ ok: true, text: t.admin.reports.twoFactorEnabledBadge });
    } catch {
      setTotpMsg({ ok: false, text: t.admin.pinError });
    }
  };

  const handleDisable2fa = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await disableAdmin2FA(disablePwd, disableTotpInput.trim() || undefined);
      onTotpStatusChange(false);
      setDisablePwd('');
      setDisableTotpInput('');
      setTotpMsg({ ok: true, text: t.admin.reports.twoFactorDisabledBadge });
    } catch {
      setTotpMsg({ ok: false, text: t.admin.pinError });
    }
  };

  const handleRunServerBackup = async () => {
    try {
      const res = await runEncryptedBackupNow();
      setServerBackupMsg(t.admin.reports.backupServerDone(res.filename));
      const freshLogs = await fetchSecurityLogs().catch(() => securityLogs);
      setSecurityLogs(freshLogs);
    } catch {
      setServerBackupMsg(t.admin.pinDecryptError);
    }
  };

  return (
    <div className="space-y-5">
      {/* 2FA (TOTP) Authenticator & QR Setup */}
      <div className="rounded-2xl border border-[#B89328]/35 dark:border-[#D4AF37]/30 bg-[#F8F9FA] dark:bg-[#09090B] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#B89328] dark:text-[#D4AF37]">
              <QrCode className="h-4 w-4" strokeWidth={1.6} />
            </div>
            <div>
              <h3 className="font-display text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                {t.admin.reports.twoFactorTitle}
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                {t.admin.reports.twoFactorSubtitle}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
              totpEnabled
                ? 'bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-100 dark:bg-white/10 text-[#475569] dark:text-[#94A3B8]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>
              {totpEnabled
                ? t.admin.reports.twoFactorEnabledBadge
                : t.admin.reports.twoFactorDisabledBadge}
            </span>
          </span>
        </div>

        {!totpEnabled && !qrDataUrl && (
          <button
            type="button"
            onClick={handleSetup2fa}
            className="inline-flex items-center gap-2 rounded-xl gold-gradient-bg px-4 py-2 text-xs font-bold text-white dark:text-[#09090B]"
          >
            <QrCode className="h-4 w-4" strokeWidth={1.6} />
            <span>{t.admin.reports.twoFactorSetupBtn}</span>
          </button>
        )}

        {qrDataUrl && (
          <form
            onSubmit={handleConfirm2fa}
            className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-4 space-y-3"
          >
            <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              {t.admin.reports.twoFactorScanHint}
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <img
                src={qrDataUrl}
                alt="2FA QR Code"
                className="h-36 w-36 rounded-xl border border-[#E2E8F0] bg-white p-1.5"
              />
              <div className="flex-1 space-y-2.5 w-full">
                <div
                  dir="ltr"
                  className="rounded-lg bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E2E8F0] dark:border-white/[0.08] px-3 py-2 font-mono text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] break-all"
                >
                  {manualKey}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={6}
                    required
                    value={totpConfirmInput}
                    onChange={(e) => setTotpConfirmInput(e.target.value)}
                    placeholder={t.admin.reports.twoFactorCodePlaceholder}
                    className="flex-1 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3 py-2 text-xs font-mono tracking-widest text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white"
                  >
                    {t.admin.reports.twoFactorConfirmBtn}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {totpEnabled && (
          <form
            onSubmit={handleDisable2fa}
            className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] dark:border-white/[0.08]"
          >
            <input
              type="password"
              required
              value={disablePwd}
              onChange={(e) => setDisablePwd(e.target.value)}
              placeholder={t.admin.passwordPlaceholder}
              className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
            />
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              maxLength={6}
              required
              value={disableTotpInput}
              onChange={(e) => setDisableTotpInput(e.target.value)}
              placeholder={t.admin.totpPlaceholder}
              className="w-28 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
            />
            <button
              type="submit"
              className="rounded-xl border border-rose-300 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300"
            >
              {t.admin.reports.twoFactorDisableBtn}
            </button>
          </form>
        )}

        {totpMsg && (
          <p
            className={`text-xs font-bold ${
              totpMsg.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
            }`}
          >
            {totpMsg.text}
          </p>
        )}
      </div>

      {/* Multiple Phone & WhatsApp Numbers Manager */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#B89328] dark:text-[#D4AF37]">
            <PhoneCall className="h-4 w-4" strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="font-display text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              {t.admin.reports.phonesTitle}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {t.admin.reports.phonesSubtitle}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {contactPhones.map((phone, idx) => (
            <div
              key={phone.id}
              className="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-3"
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                {idx === 0 && (
                  <span className="rounded-md bg-[#B89328]/15 dark:bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-bold text-[#9A7A1F] dark:text-[#F2E3AE] shrink-0">
                    {t.admin.reports.primaryBadge}
                  </span>
                )}
                <span className="truncate text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                  {phone.labelAr} / {phone.labelFr}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  dir="ltr"
                  aria-label={phone.labelFr}
                  value={phone.display}
                  onChange={(e) =>
                    handleUpdatePhoneDisplay(phone.id, e.target.value)
                  }
                  className="w-40 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3 py-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                />
                {contactPhones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeletePhone(phone.id)}
                    aria-label="Delete phone"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddPhone}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-[#E2E8F0] dark:border-white/[0.08]"
        >
          <input
            type="text"
            value={newPhoneLabelAr}
            onChange={(e) => setNewPhoneLabelAr(e.target.value)}
            placeholder={t.admin.reports.phoneLabelArPlaceholder}
            className="sm:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          />
          <input
            type="text"
            dir="ltr"
            value={newPhoneLabelFr}
            onChange={(e) => setNewPhoneLabelFr(e.target.value)}
            placeholder={t.admin.reports.phoneLabelFrPlaceholder}
            className="sm:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          />
          <input
            required
            type="text"
            dir="ltr"
            value={newPhoneDisplay}
            onChange={(e) => setNewPhoneDisplay(e.target.value)}
            placeholder={t.admin.reports.phoneDisplayPlaceholder}
            className="sm:col-span-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          />
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl gold-gradient-bg px-3 py-2 text-xs font-bold text-white dark:text-[#09090B]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.admin.reports.addPhoneBtn}</span>
          </button>
        </form>
      </div>

      {/* Export CSV / JSON + Encrypted Server Backup */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-5 space-y-3">
        <div>
          <h3 className="font-display text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
            {t.admin.reports.exportTitle}
          </h3>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
            {t.admin.reports.exportDesc}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4" strokeWidth={1.6} />
            <span>{t.admin.reports.exportCsvBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 rounded-xl gold-gradient-bg px-4 py-2.5 text-xs font-bold text-white dark:text-[#09090B]"
          >
            <Download className="h-4 w-4" strokeWidth={1.6} />
            <span>{t.admin.reports.exportJsonBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleRunServerBackup}
            className="inline-flex items-center gap-2 rounded-xl border border-[#B89328]/45 bg-white dark:bg-[#121216] px-4 py-2.5 text-xs font-bold text-[#9A7A1F] dark:text-[#F2E3AE]"
          >
            <HardDriveDownload className="h-4 w-4" strokeWidth={1.6} />
            <span>{t.admin.reports.backupServerBtn}</span>
          </button>
        </div>

        {serverBackupMsg && (
          <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            {serverBackupMsg}
          </p>
        )}
      </div>

      {/* Restore JSON Backup */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-5 space-y-3">
        <div>
          <h3 className="font-display text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
            {t.admin.reports.importTitle}
          </h3>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
            {t.admin.reports.importDesc}
          </p>
        </div>

        <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-[#B89328]/45 bg-[#B89328]/10 px-4 py-2.5 text-xs font-bold text-[#9A7A1F] dark:text-[#F2E3AE] hover:bg-[#B89328]/20">
          <Upload className="h-4 w-4" strokeWidth={1.6} />
          <span>{t.admin.reports.importJsonBtn}</span>
          <input
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </label>

        {importStatus && (
          <div
            className={`flex items-center gap-2 text-xs font-bold ${
              importStatus.ok
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-500'
            }`}
          >
            {importStatus.ok && (
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.6} />
            )}
            <span>{importStatus.message}</span>
          </div>
        )}
      </div>

      {/* Social Links Configuration */}
      <form
        onSubmit={handleSocialSave}
        className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-5 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#B89328] dark:text-[#D4AF37]">
            <Globe2 className="h-4 w-4" strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="font-display text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              {t.admin.reports.socialTitle}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {t.admin.reports.socialSubtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            dir="ltr"
            aria-label="Facebook URL"
            value={socialForm.facebook}
            onChange={(e) => {
              setSocialUrlError(false);
              setSocialForm({ ...socialForm, facebook: e.target.value });
            }}
            placeholder="Facebook URL"
            className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          />
          <input
            type="text"
            dir="ltr"
            aria-label="Instagram URL"
            value={socialForm.instagram}
            onChange={(e) => {
              setSocialUrlError(false);
              setSocialForm({ ...socialForm, instagram: e.target.value });
            }}
            placeholder="Instagram URL"
            className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          />
          <input
            type="text"
            dir="ltr"
            aria-label="TikTok URL"
            value={socialForm.tiktok}
            onChange={(e) => {
              setSocialUrlError(false);
              setSocialForm({ ...socialForm, tiktok: e.target.value });
            }}
            placeholder="TikTok URL"
            className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          />
          <input
            type="text"
            dir="ltr"
            aria-label="YouTube URL"
            value={socialForm.youtube}
            onChange={(e) => {
              setSocialUrlError(false);
              setSocialForm({ ...socialForm, youtube: e.target.value });
            }}
            placeholder="YouTube URL"
            className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          />
        </div>

        {socialUrlError && (
          <p className="text-xs font-semibold text-red-500">
            {t.admin.reports.socialUrlError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSocialReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{t.admin.reports.socialResetBtn}</span>
            </button>
            {socialSaved && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.6} />
                <span>{t.admin.reports.socialSaved}</span>
              </span>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl gold-gradient-bg px-4 py-2 text-xs font-bold text-white dark:text-[#09090B]"
          >
            <Save className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.admin.reports.socialSaveBtn}</span>
          </button>
        </div>
      </form>

      {/* Change Admin Password (bcryptjs cost 12) */}
      <form
        onSubmit={handlePasswordChangeSubmit}
        className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-5 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#B89328] dark:text-[#D4AF37]">
            <KeyRound className="h-4 w-4" strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="font-display text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              {t.admin.reports.pinSecurityTitle}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {t.admin.reports.pinSecuritySubtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="admin-current-pwd"
              className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              {t.admin.reports.currentPinLabel}
            </label>
            <input
              id="admin-current-pwd"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => {
                setPwdStatus(null);
                setCurrentPassword(e.target.value);
              }}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3.5 py-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>
          <div>
            <label
              htmlFor="admin-new-pwd"
              className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              {t.admin.reports.newPinLabel}
            </label>
            <input
              id="admin-new-pwd"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => {
                setPwdStatus(null);
                setNewPassword(e.target.value);
              }}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3.5 py-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>
          <div>
            <label
              htmlFor="admin-confirm-pwd"
              className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              {t.admin.reports.confirmPinLabel}
            </label>
            <input
              id="admin-confirm-pwd"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => {
                setPwdStatus(null);
                setConfirmPassword(e.target.value);
              }}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3.5 py-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {pwdStatus && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold ${
                  pwdStatus.ok
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-500'
                }`}
              >
                {pwdStatus.ok && (
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.6} />
                )}
                <span>{pwdStatus.message}</span>
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={pwdSaving}
            className="inline-flex items-center gap-1.5 rounded-xl gold-gradient-bg px-4 py-2 text-xs font-bold text-white dark:text-[#09090B] disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.admin.reports.changePinBtn}</span>
          </button>
        </div>
      </form>

      {/* Live Security Alerts Log */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert
            className="h-4 w-4 text-[#B89328] dark:text-[#D4AF37]"
            strokeWidth={1.7}
          />
          <h3 className="font-display text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
            {t.admin.reports.securityAlertsTitle}
          </h3>
        </div>

        {securityLogs.length === 0 ? (
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            {t.admin.reports.securityAlertsEmpty}
          </p>
        ) : (
          <div className="max-h-48 overflow-y-auto space-y-1.5 text-[11px]">
            {securityLogs.slice(0, 15).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono font-bold uppercase ${
                      log.severity === 'critical'
                        ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        : log.severity === 'warning'
                        ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {log.event_type}
                  </span>
                  <span className="truncate text-[#475569] dark:text-[#94A3B8]">
                    {log.details}
                  </span>
                </div>
                <span dir="ltr" className="font-mono text-[#475569]/80 dark:text-[#94A3B8]/80 shrink-0">
                  {log.created_at.slice(0, 19).replace('T', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reset Defaults with Confirmation */}
      <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-sm font-extrabold text-rose-800 dark:text-rose-200">
            {t.admin.reports.dangerTitle}
          </h3>
          <p className="mt-0.5 text-xs text-rose-700 dark:text-rose-300">
            {t.admin.reports.dangerDesc}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-white dark:bg-[#121216] px-4 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-100"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>{t.admin.reports.resetDefaultsBtn}</span>
        </button>
      </div>

      {confirmResetOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            onClick={() => setConfirmResetOpen(false)}
            className="fixed inset-0 bg-slate-950/70 dark:bg-black/80 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-6 shadow-luxury space-y-4"
          >
            <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" strokeWidth={1.8} />
              <h4 className="font-display text-base font-black">
                {t.admin.reports.confirmResetTitle}
              </h4>
            </div>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8]">
              {t.admin.reports.confirmResetDesc}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] px-4 py-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]"
              >
                {t.admin.reports.confirmResetCancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setConfirmResetOpen(false);
                }}
                className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-bold text-white"
              >
                {t.admin.reports.confirmResetProceed}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
