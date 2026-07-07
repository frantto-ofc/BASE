import { useState } from 'react';
import type { Revenue, RevenueStatus } from '../../types';
import { store, useApp } from '../../store/store';
import { useT } from '../../store/hooks';
import { showToast } from '../../store/toast';
import { parseMoneyInput } from '../../utils/format';
import { todayISO } from '../../utils/dates';
import { Modal } from '../ui';
import { DateField, NumberField, SelectField, TextField } from './fields';
import type { TranslationKey } from '../../i18n';

const REVENUE_CATEGORIES = ['project', 'consulting', 'maintenance', 'royalties', 'products', 'mentoring', 'other'];

interface RevenueFormProps {
  revenue?: Revenue;
  onClose: () => void;
}

export function RevenueForm({ revenue, onClose }: RevenueFormProps) {
  const t = useT();
  const { clients, projects } = useApp();
  const [clientId, setClientId] = useState(revenue?.clientId ?? '');
  const [projectId, setProjectId] = useState(revenue?.projectId ?? '');
  const [amount, setAmount] = useState(revenue ? String(revenue.amount) : '');
  const [date, setDate] = useState(revenue?.date ?? todayISO());
  const [status, setStatus] = useState<RevenueStatus>(revenue?.status ?? 'received');
  const [category, setCategory] = useState(revenue?.category ?? 'consulting');
  const [description, setDescription] = useState(revenue?.description ?? '');
  const [tried, setTried] = useState(false);

  const amountValue = parseMoneyInput(amount);

  const submit = () => {
    setTried(true);
    if (amountValue <= 0) return;
    store.saveRevenue({
      id: revenue?.id,
      clientId: clientId || null,
      projectId: projectId || null,
      amount: amountValue,
      date,
      status,
      category,
      description: description.trim(),
    });
    showToast(t('toast.saved'));
    onClose();
  };

  return (
    <Modal
      title={revenue ? t('revenues.edit') : t('revenues.new')}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            {t('action.cancel')}
          </button>
          <button className="btn btn-primary" onClick={submit}>
            {t('action.save')}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <NumberField
          label={t('revenues.amount')}
          value={amount}
          onChange={setAmount}
          error={tried && amountValue <= 0 ? t('valid.invalidValue') : undefined}
        />
        <DateField label={t('revenues.date')} value={date} onChange={setDate} />
        <SelectField
          label={t('revenues.status')}
          value={status}
          onChange={(v) => setStatus(v as RevenueStatus)}
          options={[
            { value: 'received', label: t('revenues.received') },
            { value: 'pending', label: t('revenues.pending') },
          ]}
        />
        <SelectField
          label={t('revenues.category')}
          value={category}
          onChange={setCategory}
          options={REVENUE_CATEGORIES.map((c) => ({ value: c, label: t(`revcat.${c}` as TranslationKey) }))}
        />
        <SelectField
          label={t('revenues.client')}
          value={clientId ?? ''}
          onChange={setClientId}
          optional
          options={[
            { value: '', label: t('common.notLinked') },
            ...clients.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <SelectField
          label={t('revenues.project')}
          value={projectId ?? ''}
          onChange={setProjectId}
          optional
          options={[
            { value: '', label: t('common.notLinked') },
            ...projects.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
        <TextField
          label={t('revenues.description')}
          value={description}
          onChange={setDescription}
          optional
          span2
        />
      </div>
    </Modal>
  );
}
