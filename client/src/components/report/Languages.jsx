import Section from "../common/Section.jsx";

const MAX_SHOWN = 6; // There are six language colours in tokens.css

// Groups the smallest languages, so the bar always adds up to every repo
function groupLanguages(languages) {
  if (languages.length <= MAX_SHOWN) return languages;
  const rest = languages.slice(MAX_SHOWN - 1);
  const sum = (field) => rest.reduce((total, language) => total + language[field], 0);
  return [
    ...languages.slice(0, MAX_SHOWN - 1),
    { name: `${rest.length} others`, count: sum("count"), percent: sum("percent") },
  ];
}

export default function Languages({ languages }) {
  const shown = groupLanguages(languages);
  const colour = (index) => ({ "--lang-color": `var(--lang-${index + 1})` });

  return (
    <Section number="03" title="Languages" note="Main language of each original repo">
      {shown.length === 0 ? (
        <p className="empty">There are no repos to show languages for.</p>
      ) : (
        <>
          <div className="language-bar" aria-hidden="true">
            {shown.map(({ name, count }, index) => (
              <span key={name} style={{ flexGrow: count, ...colour(index) }} />
            ))}
          </div>
          <ul className="language-list">
            {shown.map(({ name, count, percent }, index) => (
              <li key={name} style={colour(index)}>
                <strong>{name}</strong> {percent}% ({count} {count === 1 ? "repo" : "repos"})
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}
