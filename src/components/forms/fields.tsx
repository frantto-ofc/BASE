import { useId, type ReactNode } from 'react';
import { useT } from '../../store/hooks';

interface BaseFieldProps {
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  span2?: boolean;
  children: (id: string, invalid: boolean) => ReactNode;
}

/** Label + control + hint/error wrapper used by every form field. */
export function Field({ label, optional, hint, error, span2, children }: BaseFieldProps) {
  const t = useT();
  const id = useId();
  return (
    <div className={`field${span2 ? ' span-2' : ''}`}>
      <label className="field-label" htmlFor={id}>
        {label} {optional && <span className="opt">({t('common.optional')})</span>}
      </label>
      {children(id, Boolean(error))}
      {error ? (
        <span className="field-error">{error}</span>
      ) : (
        hint && <span className="field-hint">{hint}</span>
      )}
    </div>
  );
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  span2?: boolean;
}

export function TextField({ label, value, onChange, type = 'text', placeholder, ...rest }: TextFieldProps) {
  return (
    <Field label={label} {...rest}>
      {(id, invalid) => (
        <input
          id={id}
          className={`input${invalid ? ' invalid' : ''}`}
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

interface NumberFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
  hint?: string;
  error?: string;
  span2?: boolean;
  min?: number;
  max?: number;
  step?: string;
}

/** Numeric input kept as a string while editing (allows "1.234,56"). */
export function NumberField({ label, value, onChange, min, max, step, ...rest }: NumberFieldProps) {
  return (
    <Field label={label} {...rest}>
      {(id, invalid) => (
        <input
          id={id}
          className={`input mono-num${invalid ? ' invalid' : ''}`}
          type="text"
          inputMode="decimal"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

interface DateFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
  hint?: string;
  error?: string;
  span2?: boolean;
}

export function DateField({ label, value, onChange, ...rest }: DateFieldProps) {
  return (
    <Field label={label} {...rest}>
      {(id, invalid) => (
        <input
          id={id}
          className={`input${invalid ? ' invalid' : ''}`}
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  optional?: boolean;
  hint?: string;
  error?: string;
  span2?: boolean;
}

export function SelectField({ label, value, onChange, options, ...rest }: SelectFieldProps) {
  return (
    <Field label={label} {...rest}>
      {(id, invalid) => (
        <select
          id={id}
          className={`select${invalid ? ' invalid' : ''}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

interface TextAreaFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
  hint?: string;
  error?: string;
  span2?: boolean;
  rows?: number;
}

export function TextAreaField({ label, value, onChange, rows = 3, ...rest }: TextAreaFieldProps) {
  return (
    <Field label={label} {...rest}>
      {(id) => (
        <textarea
          id={id}
          className="textarea"
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}
