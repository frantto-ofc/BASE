import { useRef, useState } from 'react';
import type { DocumentType } from '../../types';
import { DOCUMENT_TYPES } from '../../types';
import { store } from '../../store/store';
import { useT } from '../../store/hooks';
import { showToast } from '../../store/toast';
import { formatFileSize } from '../../utils/format';
import { Modal } from '../ui';
import { IconFile, IconX } from '../icons';

interface PendingFile {
  file: File;
  docType: DocumentType;
}

function guessType(file: File): DocumentType {
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type.startsWith('image/')) return 'image';
  return 'project_file';
}

interface DocumentUploadProps {
  projectId: string;
  onClose: () => void;
}

/** Attach one or more documents (contract, briefing, NF, files…) to a project. */
export function DocumentUpload({ projectId, onClose }: DocumentUploadProps) {
  const t = useT();
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [dragover, setDragover] = useState(false);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    setPending((prev) => [...prev, ...Array.from(files).map((file) => ({ file, docType: guessType(file) }))]);
  };

  const submit = async () => {
    if (pending.length === 0 || saving) return;
    setSaving(true);
    for (const { file, docType } of pending) {
      await store.addDocument(
        { projectId, name: file.name, docType, mimeType: file.type || 'application/octet-stream', size: file.size },
        file,
      );
    }
    showToast(t('toast.saved'));
    onClose();
  };

  return (
    <Modal
      title={t('docs.upload')}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            {t('action.cancel')}
          </button>
          <button
            className="btn btn-primary"
            disabled={pending.length === 0 || saving}
            onClick={() => void submit()}
          >
            {t('action.save')}
          </button>
        </>
      }
    >
      <input ref={inputRef} type="file" hidden multiple onChange={(e) => addFiles(e.target.files)} />
      <div
        className={`file-drop${dragover ? ' dragover' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragover(true);
        }}
        onDragLeave={() => setDragover(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragover(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        {t('docs.dropHint')}
      </div>

      {pending.length > 0 && (
        <div className="stack" style={{ marginTop: 14 }}>
          {pending.map((item, idx) => (
            <div className="list-row" key={`${item.file.name}-${idx}`}>
              <IconFile size={16} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="cell-main" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.file.name}
                </div>
                <div className="cell-sub">{formatFileSize(item.file.size)}</div>
              </div>
              <select
                className="select"
                style={{ width: 170 }}
                value={item.docType}
                onChange={(e) =>
                  setPending((prev) =>
                    prev.map((p, i) => (i === idx ? { ...p, docType: e.target.value as DocumentType } : p)),
                  )
                }
              >
                {DOCUMENT_TYPES.map((dt) => (
                  <option key={dt} value={dt}>
                    {t(`doctype.${dt}`)}
                  </option>
                ))}
              </select>
              <button
                className="btn btn-ghost btn-icon"
                aria-label={t('action.delete')}
                onClick={() => setPending((prev) => prev.filter((_, i) => i !== idx))}
              >
                <IconX size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
