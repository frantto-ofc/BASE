import { useRef, useState } from 'react';
import type { Expense, ExpenseKind } from '../../types';
import { store, useApp } from '../../store/store';
import { fileStore } from '../../storage';
import { useT } from '../../store/hooks';
import { showToast } from '../../store/toast';
import { parseMoneyInput } from '../../utils/format';
import { todayISO } from '../../utils/dates';
import { uid } from '../../utils/id';
import { Modal } from '../ui';
import { DateField, NumberField, SelectField, TextAreaField, TextField, Field } from './fields';
import { IconPaperclip, IconX } from '../icons';
import type { TranslationKey } from '../../i18n';

export const FIXED_CATEGORIES = ['internet', 'adobe', 'energy', 'rent', 'accountant', 'tools', 'software', 'other'];
export const VARIABLE_CATEGORIES = [
  'freelancers',
  'printing',
  'transport',
  'equipment',
  'food',
  'marketing',
  'taxes',
  'other',
];

export const PAYMENT_METHODS = ['pix', 'transfer', 'credit_card', 'debit_card', 'boleto', 'cash', 'other'];

interface ExpenseFormProps {
  expense?: Expense;
  /** Locks the linked project (used inside a project's expense tab). */
  fixedProjectId?: string;
  defaultKind?: ExpenseKind;
  onClose: () => void;
}

export function ExpenseForm({ expense, fixedProjectId, defaultKind, onClose }: ExpenseFormProps) {
  const t = useT();
  const { projects } = useApp();
  const [kind, setKind] = useState<ExpenseKind>(expense?.kind ?? defaultKind ?? 'variable');
  const [category, setCategory] = useState(expense?.category ?? (defaultKind === 'fixed' ? 'internet' : 'freelancers'));
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '');
  const [date, setDate] = useState(expense?.date ?? todayISO());
  const [description, setDescription] = useState(expense?.description ?? '');
  const [paymentMethod, setPaymentMethod] = useState(expense?.paymentMethod ?? 'pix');
  const [projectId, setProjectId] = useState(expense?.projectId ?? fixedProjectId ?? '');
  const [notes, setNotes] = useState(expense?.notes ?? '');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [keepReceipt, setKeepReceipt] = useState(Boolean(expense?.receiptFileId));
  const [tried, setTried] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const categories = kind === 'fixed' ? FIXED_CATEGORIES : VARIABLE_CATEGORIES;
  const amountValue = parseMoneyInput(amount);

  const submit = async () => {
    setTried(true);
    if (amountValue <= 0) return;

    let receiptFileId = keepReceipt ? (expense?.receiptFileId ?? null) : null;
    let receiptName = keepReceipt ? (expense?.receiptName ?? '') : '';
    if (receiptFile) {
      receiptFileId = uid();
      receiptName = receiptFile.name;
      await fileStore.put(receiptFileId, receiptFile);
    }

    store.saveExpense({
      id: expense?.id,
      kind,
      category: categories.includes(category) ? category : 'other',
      amount: amountValue,
      date,
      description: description.trim(),
      paymentMethod,
      projectId: projectId || null,
      notes: notes.trim(),
      receiptFileId,
      receiptName,
    });
    showToast(t('toast.saved'));
    onClose();
  };

  return (
    <Modal
      title={expense ? t('expenses.edit') : t('expenses.new')}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            {t('action.cancel')}
          </button>
          <button className="btn btn-primary" onClick={() => void submit()}>
            {t('action.save')}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <SelectField
          label={t('expenses.kind')}
          value={kind}
          onChange={(v) => {
            const k = v as ExpenseKind;
            setKind(k);
            setCategory(k === 'fixed' ? 'internet' : 'freelancers');
          }}
          options={[
            { value: 'fixed', label: t('expenses.kind.fixed') },
            { value: 'variable', label: t('expenses.kind.variable') },
          ]}
        />
        <SelectField
          label={t('expenses.category')}
          value={category}
          onChange={setCategory}
          options={categories.map((c) => ({ value: c, label: t(`expcat.${c}` as TranslationKey) }))}
        />
        <NumberField
          label={t('expenses.amount')}
          value={amount}
          onChange={setAmount}
          error={tried && amountValue <= 0 ? t('valid.invalidValue') : undefined}
        />
        <DateField label={t('expenses.date')} value={date} onChange={setDate} />
        <SelectField
          label={t('pay.method')}
          value={paymentMethod}
          onChange={setPaymentMethod}
          options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`pay.${m}` as TranslationKey) }))}
        />
        <SelectField
          label={t('expenses.project')}
          value={projectId ?? ''}
          onChange={setProjectId}
          optional
          options={[
            { value: '', label: t('common.notLinked') },
            ...projects.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
        <TextField
          label={t('expenses.description')}
          value={description}
          onChange={setDescription}
          optional
          span2
        />
        <Field label={t('expenses.receipt')} optional span2>
          {() => (
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <input
                ref={fileInput}
                type="file"
                hidden
                accept="image/*,application/pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setReceiptFile(f);
                    setKeepReceipt(false);
                  }
                }}
              />
              <button className="btn btn-secondary btn-sm" onClick={() => fileInput.current?.click()} type="button">
                <IconPaperclip size={14} />
                {t('action.attach')}
              </button>
              {(receiptFile || keepReceipt) && (
                <span className="badge badge-info">
                  {receiptFile?.name ?? expense?.receiptName ?? t('expenses.receipt')}
                  <button
                    className="btn btn-ghost btn-icon"
                    style={{ padding: 0 }}
                    type="button"
                    aria-label={t('action.delete')}
                    onClick={() => {
                      setReceiptFile(null);
                      setKeepReceipt(false);
                    }}
                  >
                    <IconX size={12} />
                  </button>
                </span>
              )}
            </div>
          )}
        </Field>
        <TextAreaField label={t('expenses.notes')} value={notes} onChange={setNotes} optional span2 />
      </div>
    </Modal>
  );
}
