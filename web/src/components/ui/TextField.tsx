import { type InputHTMLAttributes, type ReactNode, useId } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  /** Кнопка внутри поля справа */
  action?: ReactNode;
}

/** Поле с подписью, которая поднимается на рамку, когда в нём есть текст. */
export function TextField({ label, hint, action, ...input }: Props) {
  const id = useId();

  return (
    <div className="field">
      <div className="field-box">
        {/* Пустой placeholder нужен стилям: по нему видно, что поле пустое */}
        <input
          {...input}
          id={id}
          placeholder=" "
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        <label htmlFor={id}>{label}</label>
        {action}
      </div>
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}
