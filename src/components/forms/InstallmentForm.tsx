import { useState } from 'react';
import type { Installment } from '../../types';
import { store } from '../../store/store';
import { useT } from '../../store/hooks';
import { showToast } from '../../store/toast';
import { parseMoneyInput } from '../../utils/format';
import { addMonths, todayISO } from '../../utils/dates';
import { Modal } from '../ui';
import { DateField, NumberField, TextField } from './fields';

interface InstallmentFormProps {
  projectId: string;
  installment?: Installment;
  onClose: () => void;
}

export function InstallmentForm({ projectId, installment, onClose }: InstallmentFormProps) {
  const t = useT();
  const [description, setDescription] = useState(installment?.description ?? '');
  const [amount, setAmount] = useState(installment ? String(installment.amount) : '');
  const [dueDate, setDueDate] = useState(installment?.dueDate ?? todayISO());
  const [tried, setTried] = useState(false);

  const amountValue = parseMoneyInput(amount);

  const submit = () => {
    setTried(true);
    if (amountValue <= 0 || !dueDate) return;
    store.saveInstallment({
      id: installment?.id,
      projectId,
      description: description.trim(),
      amount: amountValue,
      dueDate,
    });
    showToast(t('toast.saved'));
    onClose();
  };

  return (
    <Modal
      title={installment ? t('projects.editInstallment') : t('projects.addInstallment')}
      onClose={onClose}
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
        <TextField
          label={t('inst.description')}
          value={description}
          onChange={setDescription}
          optional
          span2
          placeholder={`${t('projects.installmentOf')} 1/3`}
        />
        <NumberField
          label={t('inst.amount')}
          value={amount}
          onChange={setAmount}
          error={tried && amountValue <= 0 ? t('valid.invalidValue') : undefined}
        />
        <DateField
          label={t('inst.dueDate')}
          value={dueDate}
          onChange={setDueDate}
          error={tried && !dueDate ? t('valid.required') : undefined}
        />
      </div>
    </Modal>
  );
}

interface GenerateInstallmentsFormProps {
  projectId: string;
  /** Default total: the project's pending value. */
  defaultTotal: number;
  onClose: () => void;
}

export function GenerateInstallmentsForm({ projectId, defaultTotal, onClose }: GenerateInstallmentsFormProps) {
  const t = useT();
  const [count, setCount] = useState('3');
  const [total, setTotal] = useState(defaultTotal > 0 ? String(defaultTotal.toFixed(2)) : '');
  const [firstDueDate, setFirstDueDate] = useState(todayISO());
  const [tried, setTried] = useState(false);

  const countValue = Math.floor(Number(count));
  const totalValue = parseMoneyInput(total);
  const valid = countValue >= 1 && countValue <= 48 && totalValue > 0 && Boolean(firstDueDate);

  const submit = () => {
    setTried(true);
    if (!valid) return;
    store.generateInstallments(
      projectId,
      countValue,
      totalValue,
      firstDueDate,
      addMonths,
      t('projects.installmentOf'),
    );
    showToast(t('toast.saved'));
    onClose();
  };

  return (
    <Modal
      title={t('projects.generateInstallments')}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            {t('action.cancel')}
          </button>
          <button className="btn btn-primary" onClick={submit}>
            {t('action.confirm')}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <NumberField
          label={t('projects.installmentCount')}
          value={count}
          onChange={setCount}
          error={tried && (countValue < 1 || countValue > 48) ? t('valid.invalidValue') : undefined}
        />
        <NumberField
          label={t('common.total')}
          value={total}
          onChange={setTotal}
          error={tried && totalValue <= 0 ? t('valid.invalidValue') : undefined}
        />
        <DateField
          label={t('projects.firstDueDate')}
          value={firstDueDate}
          onChange={setFirstDueDate}
          span2
          error={tried && !firstDueDate ? t('valid.required') : undefined}
        />
      </div>
    </Modal>
  );
}
