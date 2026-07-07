import { useState } from 'react';
import type { Installment } from '../../types';
import { store } from '../../store/store';
import { useFmt, useT } from '../../store/hooks';
import { showToast } from '../../store/toast';
import { installmentRemaining } from '../../store/selectors';
import { parseMoneyInput } from '../../utils/format';
import { todayISO } from '../../utils/dates';
import { Modal } from '../ui';
import { DateField, NumberField, SelectField, TextField } from './fields';
import { PAYMENT_METHODS } from './ExpenseForm';
import type { TranslationKey } from '../../i18n';

interface PaymentFormProps {
  installment: Installment;
  onClose: () => void;
}

/** Registers a (possibly partial) payment against an installment. */
export function PaymentForm({ installment, onClose }: PaymentFormProps) {
  const t = useT();
  const fmt = useFmt();
  const remaining = installmentRemaining(installment);
  const [amount, setAmount] = useState(String(remaining.toFixed(2)));
  const [date, setDate] = useState(todayISO());
  const [method, setMethod] = useState('pix');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);

  const amountValue = parseMoneyInput(amount);
  const exceeds = amountValue > remaining + 0.005;
  const valid = amountValue > 0 && !exceeds && Boolean(date);

  const submit = () => {
    setTried(true);
    if (!valid) return;
    store.addPayment(installment.id, { amount: amountValue, date, method, note: note.trim() });
    showToast(t('toast.paymentRegistered'));
    onClose();
  };

  return (
    <Modal
      title={t('action.registerPayment')}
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
      <p className="muted text-sm" style={{ marginBottom: 14 }}>
        {installment.description || t('projects.installmentOf')} · {t('inst.remaining')}:{' '}
        <strong className="mono-num">{fmt.money(remaining)}</strong>
      </p>
      <div className="form-grid">
        <NumberField
          label={t('inst.paymentAmount')}
          value={amount}
          onChange={setAmount}
          hint={t('inst.paymentHint')}
          error={
            tried && amountValue <= 0
              ? t('valid.invalidValue')
              : exceeds
                ? t('valid.exceedsRemaining')
                : undefined
          }
        />
        <DateField label={t('inst.paymentDate')} value={date} onChange={setDate} />
        <SelectField
          label={t('pay.method')}
          value={method}
          onChange={setMethod}
          options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`pay.${m}` as TranslationKey) }))}
        />
        <TextField label={t('clients.notes')} value={note} onChange={setNote} optional />
      </div>
    </Modal>
  );
}
