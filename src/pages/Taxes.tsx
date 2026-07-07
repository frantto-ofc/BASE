import { useMemo, useState } from 'react';
import { store, useApp } from '../store/store';
import { useFmt, useT } from '../store/hooks';
import { monthMetrics, monthlySeries, yearMetrics } from '../store/selectors';
import type { TaxRegime } from '../types';
import { TAX_REGIMES } from '../types';
import { StatCard } from '../components/ui';
import { NumberField, SelectField } from '../components/forms/fields';
import { IconDollar, IconPercent } from '../components/icons';
import { showToast } from '../store/toast';
import { parseMoneyInput } from '../utils/format';

/** Suggested default rate per regime (editable — informative only). */
const REGIME_SUGGESTION: Record<TaxRegime, number> = {
  mei: 6,
  simples: 6,
  lucro_presumido: 13.33,
  autonomo: 27.5,
  custom: 0,
};

export function Taxes() {
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const [regime, setRegime] = useState<TaxRegime>(data.settings.taxRegime);
  const [percent, setPercent] = useState(String(data.settings.taxPercent));

  const month = useMemo(() => monthMetrics(data), [data]);
  const year = useMemo(() => yearMetrics(data), [data]);
  const series = useMemo(() => monthlySeries(data, 12), [data]);
  const taxRate = data.settings.taxPercent / 100;

  const save = () => {
    const value = Math.max(0, Math.min(100, parseMoneyInput(percent)));
    store.updateSettings({ taxRegime: regime, taxPercent: value });
    setPercent(String(value));
    showToast(t('toast.saved'));
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('taxes.title')}</h1>
          <p className="page-subtitle">{t('taxes.subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-stats" style={{ marginBottom: 16 }}>
        <StatCard label={t('taxes.baseMonth')} value={fmt.money(month.received)} icon={<IconDollar size={15} />} />
        <StatCard
          label={t('taxes.estimatedMonth')}
          value={fmt.money(month.tax)}
          tone="negative"
          icon={<IconPercent size={15} />}
          hint={`${data.settings.taxPercent}% · ${t(`taxes.regime.${data.settings.taxRegime}`)}`}
        />
        <StatCard label={t('taxes.baseYear')} value={fmt.money(year.received)} icon={<IconDollar size={15} />} />
        <StatCard label={t('taxes.estimatedYear')} value={fmt.money(year.tax)} tone="negative" icon={<IconPercent size={15} />} />
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('taxes.regime')}</h2>
          </div>
          <div className="card-body stack" style={{ gap: 14 }}>
            <SelectField
              label={t('taxes.regime')}
              value={regime}
              onChange={(v) => {
                const r = v as TaxRegime;
                setRegime(r);
                if (r !== 'custom') setPercent(String(REGIME_SUGGESTION[r]));
              }}
              options={TAX_REGIMES.map((r) => ({ value: r, label: t(`taxes.regime.${r}`) }))}
            />
            <NumberField
              label={`${t('taxes.percent')} (%)`}
              value={percent}
              onChange={setPercent}
              hint={t('taxes.percentHint')}
            />
            <p className="text-sm subtle">{t('taxes.reserveHint')}</p>
            <div>
              <button className="btn btn-primary" onClick={save}>
                {t('taxes.save')}
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('taxes.monthlyBreakdown')}</h2>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('common.month')}</th>
                  <th className="num">{t('dash.receivedMonth')}</th>
                  <th className="num">{t('dash.taxEstimated')}</th>
                </tr>
              </thead>
              <tbody>
                {series
                  .slice()
                  .reverse()
                  .map((p) => (
                    <tr key={p.key}>
                      <td style={{ textTransform: 'capitalize' }}>
                        {fmt.monthLabel(p.key)} {p.key.slice(0, 4)}
                      </td>
                      <td className="num">{fmt.money(p.revenue)}</td>
                      <td className="num">{fmt.money(p.revenue * taxRate)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
