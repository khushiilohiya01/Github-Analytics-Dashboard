import { useId } from "react";

// One numbered part of the report
export default function Section({ number, title, note, children }) {
  const titleId = useId();

  return (
    <section className="section" aria-labelledby={titleId}>
      <header className="section-head">
        <span className="section-number" aria-hidden="true">
          {number}
        </span>
        <h2 id={titleId}>{title}</h2>
        {note && <p className="section-note">{note}</p>}
      </header>
      {children}
    </section>
  );
}
