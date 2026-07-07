import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  LayoutDashboard, Users, FolderKanban, Receipt,
  Settings, Search, Bell, Plus, MoreVertical,
  TrendingUp, TrendingDown, DollarSign, Target, Calendar,
  Filter, Download, Upload, PieChart, Activity,
  Briefcase, Clock, X, Pencil, Trash2, Moon, Sun,
  CheckCircle2, CircleDollarSign, ArrowRight
} from 'lucide-react';

// --- UTILITÁRIOS ---
const formatCurrency = (value, currency = 'BRL') => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(Number(value) || 0);
};

const formatDate = (dateString) => {
  if (!dateString) return '-';
  const options = { day: '2-digit', month: '2-digit', year: 'numeric' };
  return new Date(`${dateString}T00:00:00`).toLocaleDateString('pt-BR', options);
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const generateId = () => Math.random().toString(36).substr(2, 9);

const downloadFile = (filename, content, type = 'application/json') => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// --- DADOS INICIAIS (MOCK) ---
const initialSettings = {
  studioName: 'Studio Design',
  monthlyGoal: 20000,
  taxRate: 6,
  taxType: 'Simples Nacional',
  currency: 'BRL',
  theme: 'light'
};

const initialClients = [
  { id: 'c1', name: 'Acme Corp', company: 'Acme LTDA', email: 'contato@acme.com', phone: '11999999999', document: '00.000.000/0001-00', status: 'active' },
  { id: 'c2', name: 'Tech Solutions', company: 'Tech Sol', email: 'hello@tech.com', phone: '11888888888', document: '11.111.111/0001-11', status: 'active' }
];

const initialProjects = [
  { id: 'p1', clientId: 'c1', name: 'Redesign App Mobile', totalValue: 15000, startDate: '2026-07-01', endDate: '2026-08-15', status: 'Em andamento', progress: 45, owner: 'Admin', category: 'UI/UX' },
  { id: 'p2', clientId: 'c2', name: 'Branding Completo', totalValue: 8000, startDate: '2026-06-10', endDate: '2026-07-20', status: 'Aprovação', progress: 90, owner: 'Admin', category: 'Branding' }
];

const initialTransactions = [
  { id: 't1', type: 'revenue', description: 'Sinal - Redesign App', value: 5000, date: '2026-07-02', status: 'pago', projectId: 'p1', category: 'Serviço' },
  { id: 't2', type: 'expense', expenseType: 'fixed', description: 'Adobe CC', value: 250, date: '2026-07-05', status: 'pago', category: 'Software' },
  { id: 't3', type: 'expense', expenseType: 'variable', description: 'Freelancer Ilustração', value: 1200, date: '2026-07-10', status: 'pendente', projectId: 'p2', category: 'Terceiros' },
  { id: 't4', type: 'revenue', description: 'Parcela 2 - Branding', value: 4000, date: '2026-07-15', status: 'pendente', projectId: 'p2', category: 'Serviço' }
];

const PROJECT_STATUSES = ['Briefing', 'Em andamento', 'Aprovação', 'Concluído', 'Cancelado'];
const ACTIVE_PROJECT_STATUSES = ['Briefing', 'Em andamento', 'Aprovação'];

const emptyState = {
  settings: initialSettings,
  clients: initialClients,
  projects: initialProjects,
  transactions: initialTransactions
};

// --- HOOKS ---
const useClickOutside = (handler) => {
  const ref = useRef(null);
  useEffect(() => {
    const listener = (event) => {
      if (!ref.current || ref.current.contains(event.target)) return;
      handler();
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [handler]);
  return ref;
};

// --- COMPONENTES DE UI ---
const Card = ({ children, className = '' }) => (
  <div className={`bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm ${className}`}>
    {children}
  </div>
);

const Badge = ({ children, variant = 'default', className = '' }) => {
  const variants = {
    default: 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300',
    success: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
    warning: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
    danger: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    info: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

const Button = ({ children, variant = 'primary', className = '', icon: Icon, onClick, type = 'button', disabled = false }) => {
  const baseStyle = "inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-zinc-950 disabled:opacity-50 disabled:pointer-events-none";
  const variants = {
    primary: "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 focus:ring-zinc-900",
    secondary: "bg-white text-zinc-700 border border-zinc-300 hover:bg-zinc-50 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 dark:hover:bg-zinc-700 focus:ring-zinc-500",
    danger: "bg-red-600 text-white hover:bg-red-700 focus:ring-red-600",
    ghost: "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
  };

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${baseStyle} ${variants[variant]} ${className}`}>
      {Icon && <Icon size={16} />}
      {children}
    </button>
  );
};

const Modal = ({ isOpen, onClose, title, children, size = 'md' }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const sizes = { md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-2xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onMouseDown={onClose}>
      <div
        className={`bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full ${sizes[size]} overflow-hidden flex flex-col max-h-[90vh]`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-4 border-b border-zinc-200 dark:border-zinc-800">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-4 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

const inputClass = "w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100";

const Field = ({ label, children }) => (
  <div>
    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">{label}</label>
    {children}
  </div>
);

const ActionMenu = ({ items }) => {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(useCallback(() => setOpen(false), []));
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        <MoreVertical size={18} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-20 w-44 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg py-1">
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <button
                key={i}
                onClick={() => { setOpen(false); item.onClick(); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors ${
                  item.danger
                    ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {Icon && <Icon size={15} />}
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// --- FORMULÁRIOS (MODAIS) ---
const ClientForm = ({ isOpen, onClose, onSubmit, initial }) => {
  const blank = { name: '', company: '', email: '', phone: '', document: '', status: 'active' };
  const [form, setForm] = useState(blank);

  useEffect(() => {
    if (isOpen) setForm(initial ? { ...blank, ...initial } : blank);
  }, [isOpen, initial]);

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    onSubmit(form);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initial ? 'Editar Cliente' : 'Adicionar Novo Cliente'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome do Contato *">
          <input required type="text" name="name" value={form.name} onChange={change} className={inputClass} />
        </Field>
        <Field label="Empresa">
          <input type="text" name="company" value={form.company} onChange={change} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="E-mail">
            <input type="email" name="email" value={form.email} onChange={change} className={inputClass} />
          </Field>
          <Field label="Telefone / WhatsApp">
            <input type="tel" name="phone" value={form.phone} onChange={change} className={inputClass} />
          </Field>
        </div>
        <Field label="CPF/CNPJ">
          <input type="text" name="document" value={form.document} onChange={change} className={inputClass} />
        </Field>
        <Field label="Status">
          <select name="status" value={form.status} onChange={change} className={inputClass}>
            <option value="active">Ativo</option>
            <option value="inactive">Inativo</option>
          </select>
        </Field>
        <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800 mt-6">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">{initial ? 'Salvar Alterações' : 'Salvar Cliente'}</Button>
        </div>
      </form>
    </Modal>
  );
};

const ProjectForm = ({ isOpen, onClose, onSubmit, initial, clients }) => {
  const blank = {
    name: '', clientId: clients[0]?.id || '', totalValue: '', startDate: todayISO(),
    endDate: todayISO(), status: 'Briefing', progress: 0, owner: 'Admin', category: ''
  };
  const [form, setForm] = useState(blank);

  useEffect(() => {
    if (isOpen) setForm(initial ? { ...blank, ...initial } : blank);
  }, [isOpen, initial]);

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      totalValue: Number(form.totalValue) || 0,
      progress: Math.max(0, Math.min(100, Number(form.progress) || 0))
    });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initial ? 'Editar Projeto' : 'Novo Projeto'} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome do Projeto *">
          <input required type="text" name="name" value={form.name} onChange={change} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Cliente *">
            <select required name="clientId" value={form.clientId} onChange={change} className={inputClass}>
              <option value="" disabled>Selecione...</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Valor Total (R$)">
            <input type="number" min="0" step="0.01" name="totalValue" value={form.totalValue} onChange={change} className={inputClass} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Início">
            <input type="date" name="startDate" value={form.startDate} onChange={change} className={inputClass} />
          </Field>
          <Field label="Entrega">
            <input type="date" name="endDate" value={form.endDate} onChange={change} className={inputClass} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Status">
            <select name="status" value={form.status} onChange={change} className={inputClass}>
              {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Progresso (%)">
            <input type="number" min="0" max="100" name="progress" value={form.progress} onChange={change} className={inputClass} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Categoria">
            <input type="text" name="category" value={form.category} onChange={change} className={inputClass} placeholder="UI/UX, Branding..." />
          </Field>
          <Field label="Responsável">
            <input type="text" name="owner" value={form.owner} onChange={change} className={inputClass} />
          </Field>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800 mt-6">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">{initial ? 'Salvar Alterações' : 'Criar Projeto'}</Button>
        </div>
      </form>
    </Modal>
  );
};

const TransactionForm = ({ isOpen, onClose, onSubmit, initial, projects, presetType }) => {
  const blank = {
    type: presetType || 'revenue', description: '', value: '', date: todayISO(),
    status: 'pendente', category: '', projectId: '', expenseType: 'fixed'
  };
  const [form, setForm] = useState(blank);

  useEffect(() => {
    if (isOpen) setForm(initial ? { ...blank, ...initial } : { ...blank, type: presetType || 'revenue' });
  }, [isOpen, initial, presetType]);

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    onSubmit({ ...form, value: Number(form.value) || 0, projectId: form.projectId || null });
    onClose();
  };

  const title = initial
    ? 'Editar Transação'
    : form.type === 'revenue' ? 'Nova Receita' : 'Nova Despesa';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Tipo">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, type: 'revenue' }))}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium border transition-colors ${
                form.type === 'revenue'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-400'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
              }`}
            >
              <TrendingUp size={16} /> Receita
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, type: 'expense' }))}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium border transition-colors ${
                form.type === 'expense'
                  ? 'bg-red-50 border-red-300 text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-400'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
              }`}
            >
              <TrendingDown size={16} /> Despesa
            </button>
          </div>
        </Field>
        <Field label="Descrição *">
          <input required type="text" name="description" value={form.description} onChange={change} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Valor (R$) *">
            <input required type="number" min="0" step="0.01" name="value" value={form.value} onChange={change} className={inputClass} />
          </Field>
          <Field label="Data">
            <input type="date" name="date" value={form.date} onChange={change} className={inputClass} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Categoria">
            <input type="text" name="category" value={form.category} onChange={change} className={inputClass} placeholder="Serviço, Software..." />
          </Field>
          <Field label="Status">
            <select name="status" value={form.status} onChange={change} className={inputClass}>
              <option value="pendente">Pendente</option>
              <option value="pago">Pago</option>
            </select>
          </Field>
        </div>
        {form.type === 'expense' && (
          <Field label="Tipo de Despesa">
            <select name="expenseType" value={form.expenseType} onChange={change} className={inputClass}>
              <option value="fixed">Fixa</option>
              <option value="variable">Variável</option>
            </select>
          </Field>
        )}
        <Field label="Projeto vinculado (opcional)">
          <select name="projectId" value={form.projectId || ''} onChange={change} className={inputClass}>
            <option value="">Nenhum</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800 mt-6">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">{initial ? 'Salvar Alterações' : 'Salvar'}</Button>
        </div>
      </form>
    </Modal>
  );
};

const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message }) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title || 'Confirmar exclusão'}>
    <p className="text-sm text-zinc-600 dark:text-zinc-400">{message || 'Tem certeza que deseja excluir? Esta ação não pode ser desfeita.'}</p>
    <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-zinc-200 dark:border-zinc-800">
      <Button variant="ghost" onClick={onClose}>Cancelar</Button>
      <Button variant="danger" onClick={() => { onConfirm(); onClose(); }}>Excluir</Button>
    </div>
  </Modal>
);

// --- MÓDULOS (VIEWS) ---

// 1. Dashboard
const Dashboard = ({ data, onAddTransaction, onNavigate, notify }) => {
  const [txModalOpen, setTxModalOpen] = useState(false);
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const monthTransactions = data.transactions.filter((t) => {
    const d = new Date(`${t.date}T00:00:00`);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const received = monthTransactions.filter((t) => t.type === 'revenue' && t.status === 'pago').reduce((acc, t) => acc + Number(t.value), 0);
  const receivables = monthTransactions.filter((t) => t.type === 'revenue' && t.status !== 'pago').reduce((acc, t) => acc + Number(t.value), 0);
  const expenses = monthTransactions.filter((t) => t.type === 'expense').reduce((acc, t) => acc + Number(t.value), 0);

  const estimatedTaxes = received * (Number(data.settings.taxRate) / 100);
  const netProfit = received - expenses - estimatedTaxes;
  const goal = Number(data.settings.monthlyGoal) || 0;
  const progressPercent = goal > 0 ? Math.min((received / goal) * 100, 100) : 0;

  const activeProjects = data.projects.filter((p) => ACTIVE_PROJECT_STATUSES.includes(p.status));
  const activeProjectsValue = activeProjects.reduce((acc, p) => acc + Number(p.totalValue), 0);

  const exportReport = () => {
    const header = ['Tipo', 'Descrição', 'Categoria', 'Data', 'Status', 'Valor'];
    const rows = monthTransactions.map((t) => [
      t.type === 'revenue' ? 'Receita' : 'Despesa',
      `"${(t.description || '').replace(/"/g, '""')}"`,
      t.category || '',
      t.date,
      t.status,
      String(t.value).replace('.', ',')
    ].join(';'));
    const csv = [header.join(';'), ...rows].join('\n');
    downloadFile(`relatorio-${currentYear}-${String(currentMonth + 1).padStart(2, '0')}.csv`, '﻿' + csv, 'text/csv;charset=utf-8');
    notify('Relatório do mês exportado em CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">Visão Geral</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Resumo financeiro e operacional do mês atual.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={Download} onClick={exportReport}>Exportar Relatório</Button>
          <Button variant="primary" icon={Plus} onClick={() => setTxModalOpen(true)}>Nova Transação</Button>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Valor Líquido (Mês)</p>
              <h3 className="text-2xl font-bold text-zinc-900 dark:text-white mt-1">{formatCurrency(netProfit)}</h3>
            </div>
            <div className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
              <DollarSign size={20} className="text-zinc-700 dark:text-zinc-300" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            {netProfit >= 0
              ? <TrendingUp size={16} className="text-emerald-500 mr-1" />
              : <TrendingDown size={16} className="text-red-500 mr-1" />}
            <span className={`font-medium ${netProfit >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>Lucro real</span>
            <span className="text-zinc-400 ml-2">após impostos</span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Total Recebido</p>
              <h3 className="text-2xl font-bold text-zinc-900 dark:text-white mt-1">{formatCurrency(received)}</h3>
            </div>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
              <TrendingUp size={20} className="text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <div className="mt-4 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-1.5">
            <div className="bg-emerald-500 h-1.5 rounded-full transition-all" style={{ width: `${progressPercent}%` }}></div>
          </div>
          <p className="text-xs text-zinc-500 mt-2">{progressPercent.toFixed(1)}% da meta de {formatCurrency(goal)}</p>
        </Card>

        <Card className="p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Total de Despesas</p>
              <h3 className="text-2xl font-bold text-zinc-900 dark:text-white mt-1">{formatCurrency(expenses)}</h3>
            </div>
            <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <TrendingDown size={20} className="text-red-600 dark:text-red-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-zinc-500">Impostos est.:</span>
            <span className="font-medium text-zinc-700 dark:text-zinc-300">{formatCurrency(estimatedTaxes)}</span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Contas a Receber</p>
              <h3 className="text-2xl font-bold text-zinc-900 dark:text-white mt-1">{formatCurrency(receivables)}</h3>
            </div>
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <Activity size={20} className="text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <Clock size={16} className="text-amber-500 mr-1" />
            <span className="text-zinc-500">Previsto para este mês</span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Projetos Ativos */}
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Projetos em Andamento ({activeProjects.length})</h3>
            <span className="text-sm font-medium text-zinc-500">Vol. Total: {formatCurrency(activeProjectsValue)}</span>
          </div>
          <div className="space-y-4">
            {activeProjects.map((project) => (
              <button
                key={project.id}
                onClick={() => onNavigate('projects')}
                className="w-full text-left group flex items-center justify-between p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-lg border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500">
                    <Briefcase size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{project.name}</h4>
                    <p className="text-xs text-zinc-500">{data.clients.find((c) => c.id === project.clientId)?.name} • Entrega: {formatDate(project.endDate)}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{formatCurrency(project.totalValue)}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-zinc-100 dark:bg-zinc-800 rounded-full h-1.5">
                      <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${project.progress}%` }}></div>
                    </div>
                    <span className="text-xs text-zinc-500 w-8 text-right">{project.progress}%</span>
                  </div>
                </div>
              </button>
            ))}
            {activeProjects.length === 0 && (
              <div className="text-center py-8 text-zinc-500 text-sm">Nenhum projeto ativo no momento.</div>
            )}
          </div>
        </Card>

        {/* Alertas e Próximos Vencimentos */}
        <Card className="p-6 flex flex-col">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">Pendências</h3>
          <div className="flex-1 space-y-4">
            {data.transactions
              .filter((t) => t.status === 'pendente')
              .sort((a, b) => new Date(a.date) - new Date(b.date))
              .slice(0, 5)
              .map((t) => (
                <div key={t.id} className="flex items-start justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 line-clamp-1">{t.description}</p>
                    <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
                      <Calendar size={12} /> {formatDate(t.date)}
                    </p>
                  </div>
                  <Badge variant={t.type === 'revenue' ? 'success' : 'danger'}>
                    {t.type === 'revenue' ? '+' : '-'}{formatCurrency(t.value)}
                  </Badge>
                </div>
              ))}
            {data.transactions.filter((t) => t.status === 'pendente').length === 0 && (
              <div className="text-center py-6 text-zinc-500 text-sm">Sem pendências. 🎉</div>
            )}
          </div>
          <Button variant="ghost" className="w-full mt-4 text-xs" onClick={() => onNavigate('financial')}>Ver todas as transações</Button>
        </Card>
      </div>

      <TransactionForm
        isOpen={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onSubmit={onAddTransaction}
        projects={data.projects}
      />
    </div>
  );
};

// 2. Clientes
const ClientsView = ({ data, onAddClient, onUpdateClient, onDeleteClient }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.clients.filter((c) => {
      const matchesQuery = !q || [c.name, c.company, c.document, c.email]
        .some((v) => (v || '').toLowerCase().includes(q));
      const matchesStatus = statusFilter === 'all' || (c.status || 'active') === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [data.clients, query, statusFilter]);

  const openNew = () => { setEditing(null); setModalOpen(true); };
  const openEdit = (client) => { setEditing(client); setModalOpen(true); };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Clientes</h1>
          <p className="text-sm text-zinc-500">Gerencie sua carteira de clientes.</p>
        </div>
        <Button variant="primary" icon={Plus} onClick={openNew}>Novo Cliente</Button>
      </div>

      <Card>
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, empresa ou documento..."
              className="w-full pl-10 pr-4 py-2 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-zinc-500"
          >
            <option value="all">Todos os status</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-800">
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider">Cliente / Empresa</th>
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider">Contato</th>
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider">Projetos</th>
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider">Status</th>
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {filtered.map((client) => {
                const clientProjects = data.projects.filter((p) => p.clientId === client.id).length;
                const isActive = (client.status || 'active') === 'active';
                return (
                  <tr key={client.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="p-4">
                      <p className="text-sm font-medium text-zinc-900 dark:text-white">{client.name}</p>
                      <p className="text-xs text-zinc-500">{client.company}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-zinc-700 dark:text-zinc-300">{client.email}</p>
                      <p className="text-xs text-zinc-500">{client.phone}</p>
                    </td>
                    <td className="p-4 text-sm text-zinc-700 dark:text-zinc-300">{clientProjects} {clientProjects === 1 ? 'projeto' : 'projetos'}</td>
                    <td className="p-4">
                      <Badge variant={isActive ? 'success' : 'default'}>{isActive ? 'Ativo' : 'Inativo'}</Badge>
                    </td>
                    <td className="p-4">
                      <div className="flex justify-end">
                        <ActionMenu items={[
                          { label: 'Editar', icon: Pencil, onClick: () => openEdit(client) },
                          { label: 'Excluir', icon: Trash2, danger: true, onClick: () => setConfirmId(client.id) }
                        ]} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-8 text-zinc-500 text-sm">
              {data.clients.length === 0 ? 'Nenhum cliente cadastrado.' : 'Nenhum cliente encontrado para os filtros aplicados.'}
            </div>
          )}
        </div>
      </Card>

      <ClientForm
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={(payload) => (editing ? onUpdateClient(editing.id, payload) : onAddClient(payload))}
        initial={editing}
      />
      <ConfirmDialog
        isOpen={!!confirmId}
        onClose={() => setConfirmId(null)}
        onConfirm={() => onDeleteClient(confirmId)}
        message="Excluir este cliente? Projetos vinculados não serão removidos."
      />
    </div>
  );
};

// 3. Projetos
const ProjectsView = ({ data, onAddProject, onUpdateProject, onDeleteProject }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const projects = statusFilter === 'all'
    ? data.projects
    : data.projects.filter((p) => p.status === statusFilter);

  const openNew = () => {
    if (data.clients.length === 0) return;
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (project) => { setEditing(project); setModalOpen(true); };

  const statusVariant = (status) => {
    if (status === 'Concluído') return 'success';
    if (status === 'Cancelado') return 'danger';
    if (status === 'Aprovação') return 'warning';
    return 'info';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Projetos</h1>
          <p className="text-sm text-zinc-500">Acompanhamento e controle financeiro por projeto.</p>
        </div>
        <Button variant="primary" icon={Plus} onClick={openNew} disabled={data.clients.length === 0}>Novo Projeto</Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {['all', ...PROJECT_STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              statusFilter === s
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            {s === 'all' ? 'Todos' : s}
          </button>
        ))}
      </div>

      {data.clients.length === 0 && (
        <Card className="p-4 text-sm text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-900/40">
          Cadastre um cliente antes de criar projetos.
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => {
          const client = data.clients.find((c) => c.id === project.clientId);
          const projectTx = data.transactions.filter((t) => t.projectId === project.id);
          const received = projectTx.filter((t) => t.type === 'revenue' && t.status === 'pago').reduce((a, b) => a + Number(b.value), 0);
          const costs = projectTx.filter((t) => t.type === 'expense').reduce((a, b) => a + Number(b.value), 0);
          const profit = received - costs;
          const margin = received > 0 ? ((profit / received) * 100).toFixed(0) : 0;

          return (
            <Card key={project.id} className="p-5 flex flex-col hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <Badge variant={statusVariant(project.status)} className="mb-2 inline-block">{project.status}</Badge>
                  <h3 className="text-lg font-semibold text-zinc-900 dark:text-white leading-tight">{project.name}</h3>
                  <p className="text-sm text-zinc-500">{client?.name || 'Cliente removido'}</p>
                </div>
                <ActionMenu items={[
                  { label: 'Editar', icon: Pencil, onClick: () => openEdit(project) },
                  { label: 'Excluir', icon: Trash2, danger: true, onClick: () => setConfirmId(project.id) }
                ]} />
              </div>

              <div className="space-y-3 flex-1">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-zinc-500">Progresso</span>
                    <span className="font-medium text-zinc-900 dark:text-white">{project.progress}%</span>
                  </div>
                  <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-1.5">
                    <div className="bg-zinc-900 dark:bg-zinc-100 h-1.5 rounded-full" style={{ width: `${project.progress}%` }}></div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <div>
                    <p className="text-xs text-zinc-500">Valor</p>
                    <p className="text-sm font-medium text-zinc-900 dark:text-white">{formatCurrency(project.totalValue)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Recebido</p>
                    <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">{formatCurrency(received)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Margem</p>
                    <p className={`text-sm font-medium ${profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{margin}%</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500">
                <span className="flex items-center gap-1"><Calendar size={14} /> {formatDate(project.endDate)}</span>
                <span className="flex items-center gap-1"><Users size={14} /> {project.owner}</span>
              </div>
            </Card>
          );
        })}
      </div>
      {projects.length === 0 && (
        <div className="text-center py-12 text-zinc-500 text-sm">Nenhum projeto para este filtro.</div>
      )}

      <ProjectForm
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={(payload) => (editing ? onUpdateProject(editing.id, payload) : onAddProject(payload))}
        initial={editing}
        clients={data.clients}
      />
      <ConfirmDialog
        isOpen={!!confirmId}
        onClose={() => setConfirmId(null)}
        onConfirm={() => onDeleteProject(confirmId)}
        message="Excluir este projeto? As transações vinculadas serão desassociadas."
      />
    </div>
  );
};

// 4. Financeiro (Despesas e Receitas)
const FinancialView = ({ data, onAddTransaction, onUpdateTransaction, onDeleteTransaction, onToggleStatus }) => {
  const [activeTab, setActiveTab] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [presetType, setPresetType] = useState('revenue');
  const [confirmId, setConfirmId] = useState(null);

  const filteredTx = useMemo(() => {
    return data.transactions
      .filter((t) => {
        if (activeTab === 'revenues') return t.type === 'revenue';
        if (activeTab === 'expenses') return t.type === 'expense';
        return true;
      })
      .filter((t) => statusFilter === 'all' || t.status === statusFilter)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [data.transactions, activeTab, statusFilter]);

  const totals = useMemo(() => {
    const rev = filteredTx.filter((t) => t.type === 'revenue').reduce((a, b) => a + Number(b.value), 0);
    const exp = filteredTx.filter((t) => t.type === 'expense').reduce((a, b) => a + Number(b.value), 0);
    return { rev, exp, balance: rev - exp };
  }, [filteredTx]);

  const openNew = (type) => { setPresetType(type); setEditing(null); setModalOpen(true); };
  const openEdit = (tx) => { setEditing(tx); setModalOpen(true); };

  const tabClass = (tab, activeClasses) =>
    `px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
      activeTab === tab ? activeClasses : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
    }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Financeiro</h1>
          <p className="text-sm text-zinc-500">Gestão de receitas, despesas e fluxo de caixa.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={TrendingDown} onClick={() => openNew('expense')}>Nova Despesa</Button>
          <Button variant="primary" icon={TrendingUp} onClick={() => openNew('revenue')}>Nova Receita</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-xs text-zinc-500">Receitas (filtro)</p>
          <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(totals.rev)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-zinc-500">Despesas (filtro)</p>
          <p className="text-lg font-bold text-red-600 dark:text-red-400">{formatCurrency(totals.exp)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-zinc-500">Saldo</p>
          <p className={`text-lg font-bold ${totals.balance >= 0 ? 'text-zinc-900 dark:text-white' : 'text-red-600 dark:text-red-400'}`}>{formatCurrency(totals.balance)}</p>
        </Card>
      </div>

      <Card>
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
          <div className="flex gap-2">
            <button onClick={() => setActiveTab('all')} className={tabClass('all', 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white')}>Todas</button>
            <button onClick={() => setActiveTab('revenues')} className={tabClass('revenues', 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400')}>Receitas</button>
            <button onClick={() => setActiveTab('expenses')} className={tabClass('expenses', 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400')}>Despesas</button>
          </div>
          <div className="flex gap-2 items-center">
            <Filter size={16} className="text-zinc-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-md text-sm text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-zinc-500"
            >
              <option value="all">Todos os status</option>
              <option value="pago">Pagos</option>
              <option value="pendente">Pendentes</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-800">
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider">Descrição</th>
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider">Categoria</th>
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider">Data</th>
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider">Status</th>
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider text-right">Valor</th>
                <th className="p-4 text-xs font-medium text-zinc-500 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {filteredTx.map((tx) => (
                <tr key={tx.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                  <td className="p-4">
                    <p className="text-sm font-medium text-zinc-900 dark:text-white">{tx.description}</p>
                    {tx.projectId && <p className="text-xs text-zinc-500">Proj: {data.projects.find((p) => p.id === tx.projectId)?.name || '—'}</p>}
                  </td>
                  <td className="p-4 text-sm text-zinc-700 dark:text-zinc-300">{tx.category || '—'}</td>
                  <td className="p-4 text-sm text-zinc-700 dark:text-zinc-300">{formatDate(tx.date)}</td>
                  <td className="p-4">
                    <button onClick={() => onToggleStatus(tx.id)} title="Alternar status">
                      <Badge variant={tx.status === 'pago' ? 'success' : 'warning'}>{tx.status}</Badge>
                    </button>
                  </td>
                  <td className={`p-4 text-sm font-medium text-right ${tx.type === 'revenue' ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-900 dark:text-white'}`}>
                    {tx.type === 'revenue' ? '+' : '-'}{formatCurrency(tx.value)}
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end">
                      <ActionMenu items={[
                        { label: tx.status === 'pago' ? 'Marcar pendente' : 'Marcar pago', icon: CheckCircle2, onClick: () => onToggleStatus(tx.id) },
                        { label: 'Editar', icon: Pencil, onClick: () => openEdit(tx) },
                        { label: 'Excluir', icon: Trash2, danger: true, onClick: () => setConfirmId(tx.id) }
                      ]} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredTx.length === 0 && (
            <div className="text-center py-8 text-zinc-500 text-sm">Nenhuma transação encontrada.</div>
          )}
        </div>
      </Card>

      <TransactionForm
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={(payload) => (editing ? onUpdateTransaction(editing.id, payload) : onAddTransaction(payload))}
        initial={editing}
        projects={data.projects}
        presetType={presetType}
      />
      <ConfirmDialog
        isOpen={!!confirmId}
        onClose={() => setConfirmId(null)}
        onConfirm={() => onDeleteTransaction(confirmId)}
        message="Excluir esta transação?"
      />
    </div>
  );
};

// 5. Relatórios
const ReportsView = ({ data, notify }) => {
  const monthly = useMemo(() => {
    const map = {};
    data.transactions.forEach((t) => {
      const key = (t.date || '').slice(0, 7);
      if (!key) return;
      if (!map[key]) map[key] = { revenue: 0, expense: 0 };
      map[key][t.type === 'revenue' ? 'revenue' : 'expense'] += Number(t.value);
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [data.transactions]);

  const maxMonthly = Math.max(1, ...monthly.map(([, v]) => Math.max(v.revenue, v.expense)));

  const byCategory = useMemo(() => {
    const map = {};
    data.transactions.filter((t) => t.type === 'expense').forEach((t) => {
      const key = t.category || 'Sem categoria';
      map[key] = (map[key] || 0) + Number(t.value);
    });
    return Object.entries(map).sort(([, a], [, b]) => b - a);
  }, [data.transactions]);
  const totalExpense = byCategory.reduce((a, [, v]) => a + v, 0);

  const projectProfit = useMemo(() => {
    return data.projects.map((p) => {
      const tx = data.transactions.filter((t) => t.projectId === p.id);
      const rev = tx.filter((t) => t.type === 'revenue' && t.status === 'pago').reduce((a, b) => a + Number(b.value), 0);
      const cost = tx.filter((t) => t.type === 'expense').reduce((a, b) => a + Number(b.value), 0);
      return { name: p.name, profit: rev - cost };
    }).sort((a, b) => b.profit - a.profit);
  }, [data.projects, data.transactions]);

  const exportAllCsv = () => {
    const header = ['Tipo', 'Descrição', 'Categoria', 'Data', 'Status', 'Projeto', 'Valor'];
    const rows = data.transactions.map((t) => [
      t.type === 'revenue' ? 'Receita' : 'Despesa',
      `"${(t.description || '').replace(/"/g, '""')}"`,
      t.category || '',
      t.date,
      t.status,
      `"${(data.projects.find((p) => p.id === t.projectId)?.name || '').replace(/"/g, '""')}"`,
      String(t.value).replace('.', ',')
    ].join(';'));
    downloadFile('relatorio-completo.csv', '﻿' + [header.join(';'), ...rows].join('\n'), 'text/csv;charset=utf-8');
    notify('Relatório completo exportado.');
  };

  const monthLabel = (key) => {
    const [y, m] = key.split('-');
    return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Relatórios</h1>
          <p className="text-sm text-zinc-500">Análise de desempenho financeiro.</p>
        </div>
        <Button variant="secondary" icon={Download} onClick={exportAllCsv}>Exportar CSV</Button>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-6">Receitas x Despesas por mês</h3>
        {monthly.length === 0 ? (
          <p className="text-sm text-zinc-500">Sem dados.</p>
        ) : (
          <div className="space-y-4">
            {monthly.map(([key, v]) => (
              <div key={key}>
                <div className="flex justify-between text-xs text-zinc-500 mb-1">
                  <span className="font-medium text-zinc-700 dark:text-zinc-300">{monthLabel(key)}</span>
                  <span>Saldo: <span className={v.revenue - v.expense >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>{formatCurrency(v.revenue - v.expense)}</span></span>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-16 text-xs text-emerald-600 dark:text-emerald-400">Receita</span>
                  <div className="flex-1 bg-zinc-100 dark:bg-zinc-800 rounded-full h-3">
                    <div className="bg-emerald-500 h-3 rounded-full" style={{ width: `${(v.revenue / maxMonthly) * 100}%` }}></div>
                  </div>
                  <span className="w-24 text-right text-xs text-zinc-600 dark:text-zinc-400">{formatCurrency(v.revenue)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 text-xs text-red-600 dark:text-red-400">Despesa</span>
                  <div className="flex-1 bg-zinc-100 dark:bg-zinc-800 rounded-full h-3">
                    <div className="bg-red-500 h-3 rounded-full" style={{ width: `${(v.expense / maxMonthly) * 100}%` }}></div>
                  </div>
                  <span className="w-24 text-right text-xs text-zinc-600 dark:text-zinc-400">{formatCurrency(v.expense)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">Despesas por categoria</h3>
          {byCategory.length === 0 ? (
            <p className="text-sm text-zinc-500">Sem despesas registradas.</p>
          ) : (
            <div className="space-y-3">
              {byCategory.map(([cat, val]) => (
                <div key={cat}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-zinc-700 dark:text-zinc-300">{cat}</span>
                    <span className="text-zinc-500">{formatCurrency(val)} · {((val / totalExpense) * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-2">
                    <div className="bg-zinc-900 dark:bg-zinc-100 h-2 rounded-full" style={{ width: `${(val / totalExpense) * 100}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">Lucro por projeto</h3>
          {projectProfit.length === 0 ? (
            <p className="text-sm text-zinc-500">Sem projetos.</p>
          ) : (
            <div className="space-y-3">
              {projectProfit.map((p) => (
                <div key={p.name} className="flex items-center justify-between py-2 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                  <span className="text-sm text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                    <CircleDollarSign size={15} className="text-zinc-400" /> {p.name}
                  </span>
                  <span className={`text-sm font-medium ${p.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {formatCurrency(p.profit)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

// 6. Configurações
const SettingsView = ({ data, updateSettings, onExportBackup, onImportBackup, onReset, notify }) => {
  const [formData, setFormData] = useState(data.settings);
  const fileRef = useRef(null);

  useEffect(() => { setFormData(data.settings); }, [data.settings]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    updateSettings({
      ...formData,
      monthlyGoal: Number(formData.monthlyGoal) || 0,
      taxRate: Number(formData.taxRate) || 0
    });
    notify('Configurações salvas.');
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        onImportBackup(parsed);
      } catch (err) {
        notify('Arquivo inválido. Não foi possível restaurar.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Configurações</h1>
        <p className="text-sm text-zinc-500">Ajuste os parâmetros globais do sistema.</p>
      </div>

      <Card className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Field label="Nome do Estúdio">
            <input type="text" name="studioName" value={formData.studioName} onChange={handleChange} className={inputClass} />
          </Field>
          <Field label="Meta Financeira Mensal (R$)">
            <input type="number" name="monthlyGoal" value={formData.monthlyGoal} onChange={handleChange} className={inputClass} />
          </Field>
          <Field label="Percentual de Imposto Estimado (%)">
            <input type="number" name="taxRate" value={formData.taxRate} onChange={handleChange} className={inputClass} />
          </Field>
          <Field label="Tipo de Tributação">
            <select name="taxType" value={formData.taxType} onChange={handleChange} className={inputClass}>
              <option value="Simples Nacional">Simples Nacional</option>
              <option value="Lucro Presumido">Lucro Presumido</option>
              <option value="MEI">MEI</option>
              <option value="Pessoa Física">Pessoa Física</option>
            </select>
          </Field>
          <Field label="Tema">
            <select name="theme" value={formData.theme} onChange={handleChange} className={inputClass}>
              <option value="light">Claro</option>
              <option value="dark">Escuro</option>
            </select>
          </Field>
        </div>

        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex justify-end">
          <Button variant="primary" onClick={handleSave}>Salvar Alterações</Button>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">Dados</h3>
        <p className="text-sm text-zinc-500 mb-4">Gere um arquivo JSON com todos os registros locais para backup, ou restaure a partir de um arquivo.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={Download} onClick={onExportBackup}>Baixar Backup (JSON)</Button>
          <Button variant="secondary" icon={Upload} onClick={() => fileRef.current?.click()}>Restaurar Backup</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleFile} />
          <Button variant="danger" icon={Trash2} onClick={onReset}>Restaurar Dados de Exemplo</Button>
        </div>
      </Card>
    </div>
  );
};

// --- TOASTS ---
const Toaster = ({ toasts }) => (
  <div className="fixed bottom-4 right-4 z-[60] space-y-2">
    {toasts.map((t) => (
      <div
        key={t.id}
        className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-medium text-white animate-in ${
          t.type === 'error' ? 'bg-red-600' : 'bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900'
        }`}
      >
        {t.type === 'error' ? <X size={16} /> : <CheckCircle2 size={16} />}
        {t.message}
      </div>
    ))}
  </div>
);

// --- BUSCA GLOBAL ---
const GlobalSearch = ({ data, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(useCallback(() => setOpen(false), []));

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const out = [];
    data.clients.forEach((c) => {
      if ([c.name, c.company, c.email, c.document].some((v) => (v || '').toLowerCase().includes(q)))
        out.push({ type: 'Cliente', label: c.name, sub: c.company, view: 'clients' });
    });
    data.projects.forEach((p) => {
      if ((p.name || '').toLowerCase().includes(q))
        out.push({ type: 'Projeto', label: p.name, sub: formatCurrency(p.totalValue), view: 'projects' });
    });
    data.transactions.forEach((t) => {
      if ((t.description || '').toLowerCase().includes(q))
        out.push({ type: 'Transação', label: t.description, sub: formatCurrency(t.value), view: 'financial' });
    });
    return out.slice(0, 8);
  }, [query, data]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ref.current?.querySelector('input')?.focus();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [ref]);

  return (
    <div className="relative hidden sm:block w-96" ref={ref}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
      <input
        type="text"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Buscar clientes, projetos ou transações (Ctrl+K)..."
        className="w-full pl-9 pr-4 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 placeholder:text-zinc-400"
      />
      {open && query.trim() && (
        <div className="absolute top-full mt-1 w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg py-1 z-30 max-h-80 overflow-y-auto">
          {results.length === 0 ? (
            <p className="px-3 py-3 text-sm text-zinc-500">Nenhum resultado.</p>
          ) : results.map((r, i) => (
            <button
              key={i}
              onClick={() => { onNavigate(r.view); setOpen(false); setQuery(''); }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm text-zinc-900 dark:text-white truncate">{r.label}</p>
                <p className="text-xs text-zinc-500 truncate">{r.sub}</p>
              </div>
              <span className="flex items-center gap-1 text-xs text-zinc-400 shrink-0">{r.type} <ArrowRight size={12} /></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// --- NOTIFICAÇÕES (SINO) ---
const NotificationBell = ({ data, onNavigate }) => {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(useCallback(() => setOpen(false), []));
  const pending = data.transactions.filter((t) => t.status === 'pendente');

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        <Bell size={20} />
        {pending.length > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white dark:border-zinc-950"></span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg z-30">
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
            <p className="text-sm font-semibold text-zinc-900 dark:text-white">Notificações</p>
            <p className="text-xs text-zinc-500">{pending.length} transação(ões) pendente(s)</p>
          </div>
          <div className="max-h-64 overflow-y-auto py-1">
            {pending.length === 0 ? (
              <p className="px-4 py-4 text-sm text-zinc-500">Tudo em dia. 🎉</p>
            ) : pending.slice(0, 6).map((t) => (
              <div key={t.id} className="px-4 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm text-zinc-900 dark:text-white truncate">{t.description}</p>
                  <p className="text-xs text-zinc-500">{formatDate(t.date)}</p>
                </div>
                <Badge variant={t.type === 'revenue' ? 'success' : 'danger'}>{formatCurrency(t.value)}</Badge>
              </div>
            ))}
          </div>
          <button
            onClick={() => { onNavigate('financial'); setOpen(false); }}
            className="w-full px-4 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 border-t border-zinc-200 dark:border-zinc-800 rounded-b-lg"
          >
            Ver financeiro
          </button>
        </div>
      )}
    </div>
  );
};

// --- APP PRINCIPAL ---
const STORAGE_KEY = 'creative_finance_data';

export default function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const [appData, setAppData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...emptyState, ...JSON.parse(saved) };
    } catch (e) {
      console.error('Erro ao carregar dados locais.');
    }
    return emptyState;
  });

  // Persistência local
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  }, [appData]);

  // Aplica o tema no documento (Tailwind darkMode: 'class')
  useEffect(() => {
    const root = document.documentElement;
    if (appData.settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [appData.settings.theme]);

  const notify = useCallback((message, type = 'success') => {
    const id = generateId();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  }, []);

  // --- HANDLERS: Settings ---
  const updateSettings = (newSettings) => setAppData((prev) => ({ ...prev, settings: newSettings }));
  const toggleTheme = () => setAppData((prev) => ({
    ...prev,
    settings: { ...prev.settings, theme: prev.settings.theme === 'dark' ? 'light' : 'dark' }
  }));

  // --- HANDLERS: Clients ---
  const handleAddClient = (payload) => {
    setAppData((prev) => ({ ...prev, clients: [...prev.clients, { ...payload, id: generateId() }] }));
    notify('Cliente adicionado.');
  };
  const handleUpdateClient = (id, payload) => {
    setAppData((prev) => ({ ...prev, clients: prev.clients.map((c) => (c.id === id ? { ...c, ...payload } : c)) }));
    notify('Cliente atualizado.');
  };
  const handleDeleteClient = (id) => {
    setAppData((prev) => ({ ...prev, clients: prev.clients.filter((c) => c.id !== id) }));
    notify('Cliente excluído.');
  };

  // --- HANDLERS: Projects ---
  const handleAddProject = (payload) => {
    setAppData((prev) => ({ ...prev, projects: [...prev.projects, { ...payload, id: generateId() }] }));
    notify('Projeto criado.');
  };
  const handleUpdateProject = (id, payload) => {
    setAppData((prev) => ({ ...prev, projects: prev.projects.map((p) => (p.id === id ? { ...p, ...payload } : p)) }));
    notify('Projeto atualizado.');
  };
  const handleDeleteProject = (id) => {
    setAppData((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
      transactions: prev.transactions.map((t) => (t.projectId === id ? { ...t, projectId: null } : t))
    }));
    notify('Projeto excluído.');
  };

  // --- HANDLERS: Transactions ---
  const handleAddTransaction = (payload) => {
    setAppData((prev) => ({ ...prev, transactions: [...prev.transactions, { ...payload, id: generateId() }] }));
    notify(payload.type === 'revenue' ? 'Receita registrada.' : 'Despesa registrada.');
  };
  const handleUpdateTransaction = (id, payload) => {
    setAppData((prev) => ({ ...prev, transactions: prev.transactions.map((t) => (t.id === id ? { ...t, ...payload } : t)) }));
    notify('Transação atualizada.');
  };
  const handleDeleteTransaction = (id) => {
    setAppData((prev) => ({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) }));
    notify('Transação excluída.');
  };
  const handleToggleStatus = (id) => {
    setAppData((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) => (t.id === id ? { ...t, status: t.status === 'pago' ? 'pendente' : 'pago' } : t))
    }));
  };

  // --- HANDLERS: Backup ---
  const handleExportBackup = () => {
    downloadFile(`backup-${todayISO()}.json`, JSON.stringify(appData, null, 2));
    notify('Backup exportado.');
  };
  const handleImportBackup = (parsed) => {
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.clients)) {
      notify('Backup inválido.', 'error');
      return;
    }
    setAppData({ ...emptyState, ...parsed });
    notify('Backup restaurado com sucesso.');
  };
  const handleReset = () => {
    setAppData(emptyState);
    notify('Dados de exemplo restaurados.');
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'clients', label: 'Clientes', icon: Users },
    { id: 'projects', label: 'Projetos', icon: FolderKanban },
    { id: 'financial', label: 'Financeiro', icon: Receipt },
    { id: 'reports', label: 'Relatórios', icon: PieChart },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  const navigate = (view) => { setActiveView(view); setSidebarOpen(false); };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard data={appData} onAddTransaction={handleAddTransaction} onNavigate={navigate} notify={notify} />;
      case 'clients':
        return <ClientsView data={appData} onAddClient={handleAddClient} onUpdateClient={handleUpdateClient} onDeleteClient={handleDeleteClient} />;
      case 'projects':
        return <ProjectsView data={appData} onAddProject={handleAddProject} onUpdateProject={handleUpdateProject} onDeleteProject={handleDeleteProject} />;
      case 'financial':
        return <FinancialView data={appData} onAddTransaction={handleAddTransaction} onUpdateTransaction={handleUpdateTransaction} onDeleteTransaction={handleDeleteTransaction} onToggleStatus={handleToggleStatus} />;
      case 'reports':
        return <ReportsView data={appData} notify={notify} />;
      case 'settings':
        return <SettingsView data={appData} updateSettings={updateSettings} onExportBackup={handleExportBackup} onImportBackup={handleImportBackup} onReset={handleReset} notify={notify} />;
      default:
        return <div className="p-8 text-center text-zinc-500">Módulo em desenvolvimento.</div>;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans">

      {/* Overlay para mobile */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 sm:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 z-40 h-screen transition-transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full sm:translate-x-0'} w-64 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800`}>
        <div className="h-full px-3 py-4 flex flex-col">
          <div className="flex items-center gap-3 px-2 mb-8">
            <div className="w-8 h-8 bg-zinc-900 dark:bg-white rounded-lg flex items-center justify-center shrink-0">
              <Target size={18} className="text-white dark:text-zinc-900" />
            </div>
            <span className="text-sm font-bold tracking-tight uppercase truncate">{appData.settings.studioName}</span>
          </div>

          <div className="space-y-1 flex-1">
            <p className="px-2 text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Menu Principal</p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    isActive
                      ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white'
                      : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-white'
                  }`}
                >
                  <Icon size={18} className={isActive ? 'text-zinc-900 dark:text-white' : 'text-zinc-500'} />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="mt-auto pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center text-sm font-medium">AD</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">Admin</p>
                <p className="text-xs text-zinc-500 truncate">admin@estudio.com</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Área Principal */}
      <div className="p-4 sm:ml-64 transition-all duration-300">
        {/* Topbar */}
        <header className="flex items-center justify-between h-14 mb-6 gap-4">
          <div className="flex items-center gap-4 flex-1">
            <button onClick={() => setSidebarOpen((o) => !o)} className="sm:hidden text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
              <LayoutDashboard size={20} />
            </button>
            <GlobalSearch data={appData} onNavigate={navigate} />
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={toggleTheme}
              title="Alternar tema"
              className="p-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {appData.settings.theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <NotificationBell data={appData} onNavigate={navigate} />
          </div>
        </header>

        {/* Conteúdo */}
        <main className="max-w-7xl mx-auto pb-12">
          {renderView()}
        </main>
      </div>

      <Toaster toasts={toasts} />
    </div>
  );
}
