// A labelled input with an optional hint and error, both linked for screen readers
export default function FormField({ label, name, hint, error, ...inputProps }) {
  const hintId = hint && `${name}-hint`;
  const errorId = error && `${name}-error`;

  return (
    <div className="form-field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        {...inputProps}
      />
      {hint && (
        <p className="field-hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
