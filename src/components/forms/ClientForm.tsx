import { useState } from 'react';
import type { Client } from '../../types';
import { store } from '../../store/store';
import { useT } from '../../store/hooks';
import { showToast } from '../../store/toast';
import { Modal } from '../ui';
import { TextField, TextAreaField } from './fields';

interface ClientFormProps {
  client?: Client;
  onClose: () => void;
  onSaved?: (client: Client) => void;
}

export function ClientForm({ client, onClose, onSaved }: ClientFormProps) {
  const t = useT();
  const [name, setName] = useState(client?.name ?? '');
  const [company, setCompany] = useState(client?.company ?? '');
  const [email, setEmail] = useState(client?.email ?? '');
  const [phone, setPhone] = useState(client?.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(client?.whatsapp ?? '');
  const [taxId, setTaxId] = useState(client?.taxId ?? '');
  const [address, setAddress] = useState(client?.address ?? '');
  const [notes, setNotes] = useState(client?.notes ?? '');
  const [tried, setTried] = useState(false);

  const submit = () => {
    setTried(true);
    if (!name.trim()) return;
    const saved = store.saveClient({
      id: client?.id,
      name: name.trim(),
      company: company.trim(),
      email: email.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp.trim(),
      taxId: taxId.trim(),
      address: address.trim(),
      notes: notes.trim(),
    });
    showToast(t('toast.saved'));
    onSaved?.(saved);
    onClose();
  };

  return (
    <Modal
      title={client ? t('clients.edit') : t('clients.new')}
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
        <TextField
          label={t('clients.name')}
          value={name}
          onChange={setName}
          error={tried && !name.trim() ? t('valid.required') : undefined}
        />
        <TextField label={t('clients.company')} value={company} onChange={setCompany} optional />
        <TextField label={t('clients.email')} value={email} onChange={setEmail} type="email" optional />
        <TextField label={t('clients.taxId')} value={taxId} onChange={setTaxId} optional />
        <TextField label={t('clients.phone')} value={phone} onChange={setPhone} type="tel" optional />
        <TextField
          label={t('clients.whatsapp')}
          value={whatsapp}
          onChange={setWhatsapp}
          type="tel"
          optional
        />
        <TextField label={t('clients.address')} value={address} onChange={setAddress} optional span2 />
        <TextAreaField label={t('clients.notes')} value={notes} onChange={setNotes} optional span2 />
      </div>
    </Modal>
  );
}
