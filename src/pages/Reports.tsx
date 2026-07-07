import { useMemo, useState } from 'react';
import { useApp } from '../store/store';
import { useFmt, useT } from '../store/hooks';
import {
  expensesByCategory,
  monthlySeries,
  projectFinance,
  revenueByClient,
  yearMetrics,
} from '../store/selectors';
import { monthKeyOfISO } from '../utils/dates';
import { exportCSV, exportExcel, exportPDF } from '../utils/export';
import { ChartLegend, GroupedBarChart, HBarList, LineChart } from '../components/charts';
import { EmptyState, StatCard } from '../components/ui';
import { IconChart, IconDownload, IconPercent, IconPrinter, IconWallet } from '../components/icons';
import { showToast } from '../store/toast';
import type { TranslationKey } from '../i18n';

type Period = 'last6' | 'last12' | 'thisYear';

export function Reports() {
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const [period, setPeriod] = useState<Period>('last6');

  const months = period === 'last6' ? 6 : period === 'last12' ? 12 : new Date().getMonth() + 1;
  const series = useMemo(() => monthlySeries(data, months), [data, months]);
  const keys = useMemo(() => new Set(series.map((p) => p.key)), [series]);
  const inPeriod = useMemo(() => (iso: string) => keys.has(monthKeyOfISO(iso)), [keys]);

  const byCategory = useMemo(() => expensesByCategory(data, inPeriod), [data, inPeriod]);
  const byClient = useMemo(() => revenueByClient(data, inPeriod), [data, inPeriod]);
  const year = useMemo(() => yearMetrics(data), [data]);

  const totals = series.reduce(
    (acc, p) => ({ revenue: acc.revenue + p.revenue, expenses: acc.expenses + p.expenses }),
    { revenue: 0, expenses: 0 },
  );
  const taxRate = data.settings.taxPercent / 100;

  const profitability = useMemo(
    () =>
      data.projects
        .filter((p) => p.status !== 'cancelled')
        .map((project) => ({ project, finance: projectFinance(data, project.id) }))
        .sort((a, b) => b.finance.profit - a.finance.profit),
    [data],
  );

  const hasData = totals.revenue > 0 || totals.expenses > 0;

  const chartSeries = [
    { name: t('reports.revenue'), color: 'var(--chart-revenue)' },
    { name: t('reports.expensesLabel'), color: 'var(--chart-expense)' },
  ];

  let accumulated = 0;
  const rowsWithAccumulated = series.map((p) => {
    accumulated += p.balance;
    return { ...p, accumulated };
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('reports.title')}</h1>
          <p className="page-subtitle">{t('reports.period')}</p>
        </div>
        <div className="page-actions">
          <div className="segmented">
            {(
              [
                ['last6', t('reports.last6')],
                ['last12', t('reports.last12')],
                ['thisYear', t('reports.thisYear')],
              ] as [Period, string][]
            ).map(([value, label]) => (
              <button key={value} className={period === value ? 'active' : ''} onClick={() => setPeriod(value)}>
                {label}
              </button>
            ))}
          </div>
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
            className="btn btn-primary"
            onClick={() => exportPDF(data, t, fmt, t('reports.title'))}
          >
            <IconPrinter size={14} />
            {t('action.print')}
          </button>
        </div>
      </div>

      {/* Period summary */}
      <div className="grid grid-stats" style={{ marginBottom: 16 }}>
        <StatCard label={t('reports.revenue')} value={fmt.money(totals.revenue)} tone="positive" icon={<IconWallet size={15} />} />
        <StatCard label={t('reports.expensesLabel')} value={fmt.money(totals.expenses)} tone="negative" icon={<IconChart size={15} />} />
        <StatCard
          label={t('reports.result')}
          value={fmt.money(totals.revenue - totals.expenses)}
          tone={totals.revenue - totals.expenses >= 0 ? 'positive' : 'negative'}
          icon={<IconChart size={15} />}
        />
        <StatCard
          label={`${t('reports.annualRevenue')} · ${new Date().getFullYear()}`}
          value={fmt.money(year.received)}
          icon={<IconWallet size={15} />}
          hint={`${t('reports.taxes')}: ${fmt.money(year.tax)}`}
        />
      </div>

      {!hasData ? (
        <div className="card">
          <EmptyState icon={<IconChart size={20} />} title={t('reports.noData')} />
        </div>
      ) : (
        <>
          <div className="grid grid-2" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">{t('reports.monthlyRevenue')}</h2>
                <ChartLegend series={chartSeries} />
              </div>
              <div className="card-body">
                <GroupedBarChart
                  groups={series.map((p) => ({ label: fmt.monthLabel(p.key), values: [p.revenue, p.expenses] }))}
                  series={chartSeries}
                  formatValue={fmt.money}
                  formatAxis={fmt.moneyCompact}
                />
              </div>
            </div>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">{t('reports.profit')}</h2>
                <span className="text-sm subtle">{t('reports.result')}</span>
              </div>
              <div className="card-body">
                <LineChart
                  points={series.map((p) => ({ label: fmt.monthLabel(p.key), value: p.balance }))}
                  color="var(--chart-revenue)"
                  formatValue={fmt.money}
                  formatAxis={fmt.moneyCompact}
                />
              </div>
            </div>
          </div>

          {/* Cash flow table */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">
              <h2 className="card-title">{t('reports.cashflow')}</h2>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('common.month')}</th>
                    <th className="num">{t('reports.revenue')}</th>
                    <th className="num">{t('reports.expensesLabel')}</th>
                    <th className="num">{t('dash.taxEstimated')}</th>
                    <th className="num">{t('reports.result')}</th>
                    <th className="num">{t('reports.accumulated')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rowsWithAccumulated.map((p) => (
                    <tr key={p.key}>
                      <td style={{ textTransform: 'capitalize' }}>
                        {fmt.monthLabel(p.key)} {p.key.slice(0, 4)}
                      </td>
                      <td className="num">{fmt.money(p.revenue)}</td>
                      <td className="num">{fmt.money(p.expenses)}</td>
                      <td className="num">{fmt.money(p.revenue * taxRate)}</td>
                      <td className="num" style={{ color: p.balance >= 0 ? 'var(--good-text)' : 'var(--critical-text)', fontWeight: 600 }}>
                        {fmt.money(p.balance)}
                      </td>
                      <td className="num">{fmt.money(p.accumulated)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-2" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">{t('reports.byCategory')}</h2>
              </div>
              <div className="card-body">
                {byCategory.length === 0 ? (
                  <span className="subtle text-sm">{t('reports.noData')}</span>
                ) : (
                  <HBarList
                    items={byCategory.slice(0, 8).map((c) => ({
                      label: t(`expcat.${c.category}` as TranslationKey),
                      value: c.total,
                    }))}
                    color="var(--chart-expense)"
                    formatValue={fmt.money}
                  />
                )}
              </div>
            </div>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">{t('reports.byClient')}</h2>
              </div>
              <div className="card-body">
                {byClient.length === 0 ? (
                  <span className="subtle text-sm">{t('reports.noData')}</span>
                ) : (
                  <HBarList
                    items={byClient.slice(0, 8).map((c) => ({
                      label: data.clients.find((cl) => cl.id === c.clientId)?.name ?? t('common.other'),
                      value: c.total,
                    }))}
                    color="var(--chart-revenue)"
                    formatValue={fmt.money}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Profitability by project */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">{t('reports.profitability')}</h2>
              <IconPercent size={15} />
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('projects.name')}</th>
                    <th className="num">{t('projects.totalValue')}</th>
                    <th className="num">{t('projects.received')}</th>
                    <th className="num">{t('projects.costs')}</th>
                    <th className="num">{t('projects.profit')}</th>
                    <th className="num">{t('projects.profitMargin')}</th>
                  </tr>
                </thead>
                <tbody>
                  {profitability.map(({ project, finance }) => (
                    <tr key={project.id}>
                      <td className="cell-main">{project.name}</td>
                      <td className="num">{fmt.money(finance.total)}</td>
                      <td className="num">{fmt.money(finance.received)}</td>
                      <td className="num">{fmt.money(finance.costs)}</td>
                      <td className="num" style={{ color: finance.profit >= 0 ? 'var(--good-text)' : 'var(--critical-text)', fontWeight: 600 }}>
                        {fmt.money(finance.profit)}
                      </td>
                      <td className="num">{finance.margin.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
