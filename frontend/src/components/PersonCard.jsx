import { Link } from "react-router-dom";
import "./person-card.css";

function initials(name) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function PersonCard({ person, subtitle }) {
  return (
    <Link to={`/people/${person.id}`} className="person-card">
      <span className="person-card__avatar">{initials(person.name)}</span>
      <span className="person-card__info">
        <span className="person-card__name">{person.name}</span>
        <span className="person-card__meta">
          {person.title} · {person.team}
        </span>
        {subtitle && <span className="person-card__subtitle">{subtitle}</span>}
      </span>
    </Link>
  );
}
