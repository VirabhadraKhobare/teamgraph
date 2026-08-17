import { useEffect, useState, useCallback } from "react";
import { api } from "../api";
import { PersonCard } from "../components/PersonCard";
import { Loading, EmptyState, ErrorState } from "../components/States";
import "./home.css";

export function Home() {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | error
  const [stats, setStats] = useState(null);
  const [statsStatus, setStatsStatus] = useState("loading");

  const loadStats = useCallback(() => {
    setStatsStatus("loading");
    api
      .stats()
      .then((s) => {
        setStats(s);
        setStatsStatus("ok");
      })
      .catch(() => setStatsStatus("error"));
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (!term.trim()) {
      setResults(null);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    const handle = setTimeout(() => {
      api
        .searchPeople(term)
        .then((people) => {
          setResults(people);
          setStatus("ok");
        })
        .catch(() => setStatus("error"));
    }, 250);
    return () => clearTimeout(handle);
  }, [term]);

  return (
    <div className="home">
      <section className="home__hero">
        <p className="home__eyebrow mono">team graph · internal directory</p>
        <h1>Find who knows what, and who connects you to them.</h1>
        <p className="home__sub">
          Search for a colleague to see their skills, their projects, and who
          they should be working with next.
        </p>
        <input
          className="home__search"
          type="search"
          placeholder="Search by name…"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          aria-label="Search people by name"
        />
      </section>

      <section className="home__results">
        {status === "loading" && <Loading label="Searching" />}
        {status === "error" && <ErrorState onRetry={() => setTerm((t) => t)} />}
        {status === "ok" && results?.length === 0 && (
          <EmptyState
            title="No one matches that name"
            hint="Try a shorter search, like just a first name."
          />
        )}
        {status === "ok" && results?.length > 0 && (
          <div className="home__grid">
            {results.map((p) => (
              <PersonCard key={p.id} person={p} />
            ))}
          </div>
        )}
      </section>

      <section className="home__stats">
        {statsStatus === "loading" && <Loading label="Loading graph stats" />}
        {statsStatus === "error" && <ErrorState onRetry={loadStats} />}
        {statsStatus === "ok" && stats && (
          <div className="stat-bar">
            <Stat label="people" value={stats.people} />
            <Stat label="skills" value={stats.skills} />
            <Stat label="projects" value={stats.projects} />
            <Stat label="relationships" value={stats.relationships} />
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat-bar__item">
      <span className="stat-bar__value mono">{value}</span>
      <span className="stat-bar__label">{label}</span>
    </div>
  );
}
