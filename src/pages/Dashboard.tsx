import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../store/store';
import { useFmt, useT } from '../store/hooks';
import {
  activeProjects,
  monthMetrics,
  monthlySeries,
  overdueInstallments,
  topProfitableProjects,
  totalReceivable,
  upcomingInstallments,
} from '../store/selectors';
import { StatCard, ProgressBar, EmptyState, InstallmentStatusBadge } from '../components/ui';
import { ChartLegend, GroupedBarChart, LineChart } from '../components/charts';
import {
  IconAlert,
  IconCalendar,
  IconChart,
  IconDollar,
  IconFolder,
  IconPercent,
  IconReceipt,
  IconSparkle,
  IconTarget,
  IconTrendingDown,
  IconTrendingUp,
  IconUsers,
  IconWallet,
} from '../components/icons';
import { ClientForm } from '../components/forms/ClientForm';
import { daysUntil } from '../utils/dates';

export function Dashboard() {
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const navigate = useNavigate();
  const [showClientForm, setShowClientForm] = useState(false);

  const metrics = useMemo(() => monthMetrics(data), [data]);
  const lastMonth = useMemo(() => {
    const ref = new Date();
    ref.setDate(1);
    ref.setMonth(ref.getMonth() - 1);
    return monthMetrics(data, ref);
  }, [data]);
  const receivable = useMemo(() => totalReceivable(data), [data]);
  const active = useMemo(() => activeProjects(data), [data]);
  const activeValue = active.reduce((s, p) => s + p.totalValue, 0);
  const top = useMemo(() => topProfitableProjects(data, 3), [data]);
  const upcoming = useMemo(() => upcomingInstallments(data, 7), [data]);
  const overdue = useMemo(() => overdueInstallments(data), [data]);
  const series = useMemo(() => monthlySeries(data, 6), [data]);

  const goal = data.settings.monthlyGoal;
  const goalPercent = goal > 0 ? (metrics.received / goal) * 100 : 0;

  const monthName = new Date().toLocaleDateString(data.settings.language, {
    month: 'long',
    year: 'numeric',
  });

  const isEmpty =
    data.clients.length === 0 && data.projects.length === 0 && data.expenses.length === 0;

  const deltaBadge = (current: number, previous: number) => {
    if (previous === 0) return null;
    const pct = ((current - previous) / Math.abs(previous)) * 100;
    const up = pct >= 0;
    return (
      <span className={`stat-delta ${up ? 'up' : 'down'}`}>
        {up ? <IconTrendingUp size={13} /> : <IconTrendingDown size={13} />}
        {`${up ? '+' : ''}${pct.toFixed(0)}% ${t('dash.vsLastMonth')}`}
      </span>
    );
  };

  const chartSeries = [
    { name: t('dash.revenue'), color: 'var(--chart-revenue)' },
    { name: t('dash.expenses'), color: 'var(--chart-expense)' },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('dash.title')}</h1>
          <p className="page-subtitle">
            {t('dash.subtitle')} {monthName}
          </p>
        </div>
      </div>

      {isEmpty ? (
        <div className="card">
          <EmptyState
            icon={<IconSparkle size={20} />}
            title={t('dash.emptyTitle')}
            body={t('dash.emptyBody')}
            action={
              <button className="btn btn-primary" onClick={() => setShowClientForm(true)}>
                <IconUsers size={15} />
                {t('dash.emptyCta')}
              </button>
            }
          />
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-stats" style={{ marginBottom: 16 }}>
            <StatCard
              label={t('dash.netMonth')}
              value={fmt.money(metrics.net)}
              tone={metrics.net >= 0 ? 'positive' : 'negative'}
              icon={<IconDollar size={15} />}
              hint={t('dash.netMonthHint')}
            />
            <StatCard
              label={t('dash.receivedMonth')}
              value={fmt.money(metrics.received)}
              icon={<IconWallet size={15} />}
            >
              {deltaBadge(metrics.received, lastMonth.received)}
            </StatCard>
            <StatCard
              label={t('dash.receivable')}
              value={fmt.money(receivable)}
              icon={<IconCalendar size={15} />}
            />
            <StatCard
              label={t('dash.expensesMonth')}
              value={fmt.money(metrics.expenses)}
              icon={<IconReceipt size={15} />}
            >
              {deltaBadge(metrics.expenses, lastMonth.expenses)}
            </StatCard>
            <StatCard
              label={t('dash.taxEstimated')}
              value={fmt.money(metrics.tax)}
              icon={<IconPercent size={15} />}
              hint={`${data.settings.taxPercent}% · ${t(`taxes.regime.${data.settings.taxRegime}`)}`}
            />
            <StatCard
              label={t('dash.netProfit')}
              value={fmt.money(metrics.netProfit)}
              tone={metrics.netProfit >= 0 ? 'positive' : 'negative'}
              icon={<IconChart size={15} />}
              hint={t('dash.netProfitHint')}
            />
          </div>

          {/* Goal + active projects */}
          <div className="grid grid-3" style={{ marginBottom: 16 }}>
            <div className="stat-card">
              <span className="stat-label">
                <IconTarget size={15} />
                {t('dash.monthlyGoal')}
              </span>
              <span className="stat-value">{fmt.money(goal)}</span>
              <ProgressBar percent={goalPercent} tone={goalPercent >= 100 ? 'good' : 'accent'} />
              <span className="stat-hint">
                {fmt.money(metrics.received)} · {Math.round(goalPercent)}%
                {goalPercent >= 100 && ` — ${t('dash.goalReached')} 🎉`}
              </span>
            </div>
            <StatCard
              label={t('dash.activeProjects')}
              value={String(active.length)}
              icon={<IconFolder size={15} />}
            />
            <StatCard
              label={t('dash.activeProjectsValue')}
              value={fmt.money(activeValue)}
              icon={<IconDollar size={15} />}
            />
          </div>

          {/* Charts */}
          <div className="grid grid-2" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">{t('dash.revenueVsExpenses')}</h2>
                <ChartLegend series={chartSeries} />
              </div>
              <div className="card-body">
                <GroupedBarChart
                  groups={series.map((p) => ({
                    label: fmt.monthLabel(p.key),
                    values: [p.revenue, p.expenses],
                  }))}
                  series={chartSeries}
                  formatValue={fmt.money}
                  formatAxis={fmt.moneyCompact}
                />
              </div>
            </div>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">{t('dash.cashflow')}</h2>
                <span className="text-sm subtle">{t('dash.balance')}</span>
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

          {/* Ranking + lists */}
          <div className="grid grid-3">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">{t('dash.topProjects')}</h2>
                <Link to="/projects" className="btn btn-ghost btn-sm">
                  {t('action.seeAll')}
                </Link>
              </div>
              <div className="card-body stack" style={{ gap: 14 }}>
                {top.length === 0 && <span className="subtle text-sm">{t('dash.noProfitData')}</span>}
                {top.map(({ project, finance }, i) => (
                  <div
                    key={project.id}
                    className="row"
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/projects/${project.id}`)}
                  >
                    <span className="avatar" style={{ borderRadius: 8 }}>
                      {i + 1}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="cell-main" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {project.name}
                      </div>
                      <div className="cell-sub">
                        {t('dash.margin')}: {finance.margin.toFixed(0)}%
                      </div>
                    </div>
                    <strong className="mono-num">{fmt.money(finance.profit)}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">{t('dash.upcomingBills')}</h2>
                <IconCalendar size={15} />
              </div>
              <div className="card-body stack" style={{ gap: 12 }}>
                {upcoming.length === 0 && (
                  <span className="subtle text-sm">{t('dash.noUpcoming')}</span>
                )}
                {upcoming.slice(0, 5).map((item) => {
                  const d = daysUntil(item.installment.dueDate);
                  return (
                    <div
                      key={item.installment.id}
                      className="row"
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/projects/${item.installment.projectId}`)}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="cell-main" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.project?.name ?? '—'}
                        </div>
                        <div className="cell-sub">
                          {d === 0
                            ? t('common.dueToday')
                            : `${t('common.dueIn')} ${d} ${d === 1 ? t('common.day') : t('common.days')}`}
                        </div>
                      </div>
                      <strong className="mono-num">{fmt.money(item.remaining)}</strong>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">{t('dash.overdueInstallments')}</h2>
                <IconAlert size={15} />
              </div>
              <div className="card-body stack" style={{ gap: 12 }}>
                {overdue.length === 0 && <span className="subtle text-sm">{t('dash.noOverdue')}</span>}
                {overdue.slice(0, 5).map((item) => (
                  <div
                    key={item.installment.id}
                    className="row"
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/projects/${item.installment.projectId}`)}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="cell-main" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.project?.name ?? '—'}
                      </div>
                      <div className="cell-sub">
                        {t('common.overdueBy')} {Math.abs(daysUntil(item.installment.dueDate))}{' '}
                        {Math.abs(daysUntil(item.installment.dueDate)) === 1
                          ? t('common.day')
                          : t('common.days')}
                      </div>
                    </div>
                    <div className="stack" style={{ gap: 3, alignItems: 'flex-end' }}>
                      <strong className="mono-num">{fmt.money(item.remaining)}</strong>
                      <InstallmentStatusBadge status={item.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {showClientForm && <ClientForm onClose={() => setShowClientForm(false)} />}
    </div>
  );
}
