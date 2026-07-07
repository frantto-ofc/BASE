import { useRef, useState } from 'react';
import { store, useApp } from '../store/store';
import { useFmt, useT } from '../store/hooks';
import type { CurrencyCode, Language, ThemeMode } from '../types';
import { NumberField, SelectField, TextField } from '../components/forms/fields';
import { ConfirmDialog } from '../components/ui';
import { exportBackup, exportCSV, exportExcel, exportPDF, importBackup } from '../utils/export';
import { parseMoneyInput } from '../utils/format';
import { showToast } from '../store/toast';
import { IconDownload, IconPrinter, IconTrash, IconUpload } from '../components/icons';

export function Settings() {
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const { settings } = data;

  const [studioName, setStudioName] = useState(settings.studioName);
  const [goal, setGoal] = useState(String(settings.monthlyGoal));
  const [taxPercent, setTaxPercent] = useState(String(settings.taxPercent));
  const [confirmImport, setConfirmImport] = useState<File | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const logoInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);

  const saveStudio = () => {
    store.updateSettings({ studioName: studioName.trim() || t('app.name') });
    showToast(t('toast.saved'));
  };

  const saveFinance = () => {
    store.updateSettings({
      monthlyGoal: Math.max(0, parseMoneyInput(goal)),
      taxPercent: Math.max(0, Math.min(100, parseMoneyInput(taxPercent))),
    });
    showToast(t('toast.saved'));
  };

  const onLogoPicked = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      store.updateSettings({ logo: reader.result as string });
      showToast(t('toast.saved'));
    };
    reader.readAsDataURL(file);
  };

  const runImport = async (file: File) => {
    try {
      await importBackup(file);
      showToast(t('toast.imported'));
    } catch {
      showToast(t('toast.importError'), 'error');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('settings.title')}</h1>
        </div>
      </div>

      <div className="stack" style={{ gap: 16, maxWidth: 760 }}>
        {/* Studio */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('settings.studio')}</h2>
          </div>
          <div className="card-body stack" style={{ gap: 14 }}>
            <TextField label={t('settings.studioName')} value={studioName} onChange={setStudioName} />
            <div className="field">
              <span className="field-label">{t('settings.logo')}</span>
              <div className="row">
                {settings.logo && (
                  <img
                    src={settings.logo}
                    alt=""
                    style={{ width: 40, height: 40, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border)' }}
                  />
                )}
                <input
                  ref={logoInput}
                  type="file"
                  hidden
                  accept="image/*"
                  onChange={(e) => onLogoPicked(e.target.files?.[0])}
                />
                <button className="btn btn-secondary btn-sm" onClick={() => logoInput.current?.click()}>
                  <IconUpload size={14} />
                  {t('action.import')}
                </button>
                {settings.logo && (
                  <button
                    className="btn btn-ghost btn-sm btn-danger-ghost"
                    onClick={() => store.updateSettings({ logo: null })}
                  >
                    {t('settings.removeLogo')}
                  </button>
                )}
              </div>
              <span className="field-hint">{t('settings.logoHint')}</span>
            </div>
            <div>
              <button className="btn btn-primary" onClick={saveStudio}>
                {t('action.save')}
              </button>
            </div>
          </div>
        </div>

        {/* Finance */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('settings.finance')}</h2>
          </div>
          <div className="card-body">
            <div className="form-grid">
              <NumberField label={t('settings.monthlyGoal')} value={goal} onChange={setGoal} />
              <NumberField label={`${t('settings.taxPercent')} (%)`} value={taxPercent} onChange={setTaxPercent} />
            </div>
            <div style={{ marginTop: 14 }}>
              <button className="btn btn-primary" onClick={saveFinance}>
                {t('action.save')}
              </button>
            </div>
          </div>
        </div>

        {/* Preferences (apply immediately) */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('settings.preferences')}</h2>
          </div>
          <div className="card-body">
            <div className="form-grid">
              <SelectField
                label={t('settings.theme')}
                value={settings.theme}
                onChange={(v) => store.updateSettings({ theme: v as ThemeMode })}
                options={[
                  { value: 'light', label: t('settings.theme.light') },
                  { value: 'dark', label: t('settings.theme.dark') },
                  { value: 'system', label: t('settings.theme.system') },
                ]}
              />
              <SelectField
                label={t('settings.currency')}
                value={settings.currency}
                onChange={(v) => store.updateSettings({ currency: v as CurrencyCode })}
                options={[
                  { value: 'BRL', label: 'Real (R$)' },
                  { value: 'USD', label: 'Dollar (US$)' },
                  { value: 'EUR', label: 'Euro (€)' },
                ]}
              />
              <SelectField
                label={t('settings.language')}
                value={settings.language}
                onChange={(v) => store.updateSettings({ language: v as Language })}
                options={[
                  { value: 'pt-BR', label: 'Português (Brasil)' },
                  { value: 'en-US', label: 'English (US)' },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Data import/export */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('settings.data')}</h2>
          </div>
          <div className="card-body stack" style={{ gap: 12 }}>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <button
                className="btn btn-secondary"
                onClick={() => void exportBackup(data).then(() => showToast(t('toast.exported')))}
              >
                <IconDownload size={14} />
                {t('settings.exportJson')}
              </button>
              <input
                ref={importInput}
                type="file"
                hidden
                accept="application/json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setConfirmImport(f);
                  e.target.value = '';
                }}
              />
              <button className="btn btn-secondary" onClick={() => importInput.current?.click()}>
                <IconUpload size={14} />
                {t('settings.importJson')}
              </button>
            </div>
            <span className="field-hint">{t('settings.exportJsonHint')}</span>
            <hr className="divider" />
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  exportCSV(data, t);
                  showToast(t('toast.exported'));
                }}
              >
                <IconDownload size={14} />
                {t('settings.exportCsv')}
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  exportExcel(data, t);
                  showToast(t('toast.exported'));
                }}
              >
                <IconDownload size={14} />
                {t('settings.exportExcel')}
              </button>
              <button className="btn btn-secondary" onClick={() => exportPDF(data, t, fmt, t('reports.title'))}>
                <IconPrinter size={14} />
                {t('settings.exportPdf')}
              </button>
            </div>
            <span className="field-hint">{t('settings.exportHint')}</span>
          </div>
        </div>

        {/* Danger zone */}
        <div className="card" style={{ borderColor: 'rgba(208,59,59,0.35)' }}>
          <div className="card-header">
            <h2 className="card-title" style={{ color: 'var(--critical-text)' }}>
              {t('settings.danger')}
            </h2>
          </div>
          <div className="card-body">
            <button className="btn btn-danger" onClick={() => setConfirmReset(true)}>
              <IconTrash size={14} />
              {t('settings.reset')}
            </button>
          </div>
        </div>
      </div>

      {confirmImport && (
        <ConfirmDialog
          message={t('confirm.importOverwrite')}
          onCancel={() => setConfirmImport(null)}
          onConfirm={() => {
            const f = confirmImport;
            setConfirmImport(null);
            void runImport(f);
          }}
        />
      )}
      {confirmReset && (
        <ConfirmDialog
          message={t('confirm.resetData')}
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            setConfirmReset(false);
            void store.resetAll().then(() => showToast(t('toast.deleted')));
          }}
        />
      )}
    </div>
  );
}
