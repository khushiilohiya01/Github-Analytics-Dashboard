import Section from "./Section.jsx";

const PARTS = [
  { id: "activity", title: "Activity", about: "Repos pushed in the last 90 days" },
  { id: "documentation", title: "Documentation", about: "Descriptions, READMEs and licences" },
  { id: "presentation", title: "Presentation", about: "Name, bio, topics and a live link" },
  { id: "popularity", title: "Popularity", about: "Stars and followers" },
];

function getStatus(value) {
  if (value >= 70) return { id: "good", label: "Strong" };
  if (value >= 40) return { id: "ok", label: "Fair" };
  return { id: "low", label: "Needs work" };
}

export default function Breakdown({ breakdown }) {
  return (
    <Section number="01" title="Score breakdown" note="Each part is scored out of 100">
      <ul className="metrics">
        {PARTS.map(({ id, title, about }) => {
          const value = breakdown[id];
          const status = getStatus(value);
          return (
            <li key={id} className={`metric metric-${status.id}`}>
              <h3 className="caps-label">{title}</h3>
              <p className="metric-value">{value}</p>
              <div className="metric-track">
                <div className="metric-fill" style={{ width: `${value}%` }} />
              </div>
              <p className="metric-status">{status.label}</p>
              <p className="metric-about">{about}</p>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
