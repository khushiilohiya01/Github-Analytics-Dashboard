import { useRef, useState } from "react";
import FormField from "./FormField.jsx";

// Shared by the login and sign up pages. "fields" lists the inputs to show.
// noValidate lets the server's messages appear instead of the browser's own pop-ups.
export default function AuthForm({ fields, submitLabel, sendingLabel, onSubmit }) {
  const formRef = useRef(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError(null);

    try {
      // On success the page changes, so there is nothing more to do here
      await onSubmit(Object.fromEntries(new FormData(formRef.current)));
    } catch (failure) {
      setError(failure);
      setSending(false);
      // Take the visitor straight to the first field that needs fixing
      const firstWrong = fields.find(({ name }) => failure.fields?.[name]);
      if (firstWrong) formRef.current.elements[firstWrong.name].focus();
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      {error && (
        <p className="form-error" role="alert">
          {error.message}
        </p>
      )}
      {fields.map((field) => (
        <FormField key={field.name} {...field} error={error?.fields?.[field.name]} />
      ))}
      <button type="submit" className="button" disabled={sending}>
        {sending ? sendingLabel : submitLabel}
      </button>
    </form>
  );
}
