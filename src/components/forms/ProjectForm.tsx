import { useState } from 'react';
import type { Project, ProjectStatus } from '../../types';
import { PROJECT_STATUSES } from '../../types';
import { store, useApp } from '../../store/store';
import { useT } from '../../store/hooks';
import { showToast } from '../../store/toast';
import { parseMoneyInput } from '../../utils/format';
import { todayISO } from '../../utils/dates';
import { Modal } from '../ui';
import { DateField, NumberField, SelectField, TextAreaField, TextField, Field } from './fields';

interface ProjectFormProps {
  project?: Project;
  /** Pre-selects the client when creating from a client page. */
  defaultClientId?: string;
  onClose: () => void;
  onSaved?: (project: Project) => void;
}

export function ProjectForm({ project, defaultClientId, onClose, onSaved }: ProjectFormProps) {
  const t = useT();
  const { clients } = useApp();
  const [name, setName] = useState(project?.name ?? '');
  const [clientId, setClientId] = useState(project?.clientId ?? defaultClientId ?? '');
  const [totalValue, setTotalValue] = useState(project ? String(project.totalValue) : '');
  const [startDate, setStartDate] = useState(project?.startDate ?? todayISO());
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '');
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'briefing');
  const [progress, setProgress] = useState(project?.progress ?? 0);
  const [owner, setOwner] = useState(project?.owner ?? '');
  const [category, setCategory] = useState(project?.category ?? '');
  const [notes, setNotes] = useState(project?.notes ?? '');
  const [tried, setTried] = useState(false);

  const submit = () => {
    setTried(true);
    if (!name.trim()) return;
    const saved = store.saveProject({
      id: project?.id,
      name: name.trim(),
      clientId: clientId || null,
      totalValue: parseMoneyInput(totalValue),
      startDate,
      dueDate,
      status,
      progress,
      owner: owner.trim(),
      category: category.trim(),
      notes: notes.trim(),
    });
    showToast(t('toast.saved'));
    onSaved?.(saved);
    onClose();
  };

  return (
    <Modal
      title={project ? t('projects.edit') : t('projects.new')}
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
          label={t('projects.name')}
          value={name}
          onChange={setName}
          span2
          error={tried && !name.trim() ? t('valid.required') : undefined}
        />
        <SelectField
          label={t('projects.client')}
          value={clientId ?? ''}
          onChange={setClientId}
          options={[
            { value: '', label: t('common.notLinked') },
            ...clients.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <NumberField label={t('projects.totalValue')} value={totalValue} onChange={setTotalValue} />
        <DateField label={t('projects.startDate')} value={startDate} onChange={setStartDate} />
        <DateField label={t('projects.dueDate')} value={dueDate} onChange={setDueDate} optional />
        <SelectField
          label={t('projects.status')}
          value={status}
          onChange={(v) => setStatus(v as ProjectStatus)}
          options={PROJECT_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))}
        />
        <Field label={`${t('projects.progress')} — ${progress}%`}>
          {(id) => (
            <input
              id={id}
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              style={{ accentColor: 'var(--accent)', width: '100%' }}
            />
          )}
        </Field>
        <TextField label={t('projects.owner')} value={owner} onChange={setOwner} optional />
        <TextField
          label={t('projects.category')}
          value={category}
          onChange={setCategory}
          optional
          placeholder="Branding, Web, Social…"
        />
        <TextAreaField label={t('projects.notes')} value={notes} onChange={setNotes} optional span2 />
      </div>
    </Modal>
  );
}
