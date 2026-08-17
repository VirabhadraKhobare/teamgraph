import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import { PersonCard } from "../components/PersonCard";
import { PathVisualizer } from "../components/PathVisualizer";
import { Loading, EmptyState, ErrorState } from "../components/States";
import "./person.css";

export function Person() {
  const { id } = useParams();

  const [profile, setProfile] = useState(null);
  const [profileStatus, setProfileStatus] = useState("loading");

  const [recs, setRecs] = useState(null);
  const [recsStatus, setRecsStatus] = useState("loading");

  const [pathTerm, setPathTerm] = useState("");
  const [pathCandidates, setPathCandidates] = useState([]);
  const [pathResult, setPathResult] = useState(null);
  const [pathStatus, setPathStatus] = useState("idle");

  const loadProfile = useCallback(() => {
    setProfileStatus("loading");
    api
      .person(id)
      .then((data) => {
        setProfile(data);
        setProfileStatus("ok");
      })
      .catch((err) =>
        setProfileStatus(err.message === "not_found" ? "not_found" : "error")
      );
  }, [id]);

  const loadRecs = useCallback(() => {
    setRecsStatus("loading");
    api
      .recommendations(id)
      .then((data) => {
        setRecs(data);
        setRecsStatus("ok");
      })
      .catch(() => setRecsStatus("error"));
  }, [id]);

  useEffect(() => {
    setPathResult(null);
    setPathTerm("");
    loadProfile();
    loadRecs();
  }, [loadProfile, loadRecs]);

  useEffect(() => {
    if (!pathTerm.trim()) {
      setPathCandidates([]);
      return;
    }
    const handle = setTimeout(() => {
      api.searchPeople(pathTerm).then(setPathCandidates).catch(() => {});
    }, 250);
    return () => clearTimeout(handle);
  }, [pathTerm]);

  function findPath(toId) {
    setPathCandidates([]);
    setPathStatus("loading");
    api
      .path(id, toId)
      .then((data) => {
        setPathResult(data);
        setPathStatus("ok");
      })
      .catch(() => setPathStatus("error"));
  }

  if (profileStatus === "loading") return <Centered><Loading label="Loading profile" /></Centered>;
  if (profileStatus === "not_found")
    return (
      <Centered>
        <EmptyState title="Person not found" hint="They may have left the graph." />
      </Centered>
    );
  if (profileStatus === "error")
    return (
      <Centered>
        <ErrorState onRetry={loadProfile} />
      </Centered>
    );

  const { person, skills, projects } = profile;

  return (
    <div className="person-page">
      <Link to="/" className="back-link">← Back to search</Link>

      <header className="person-header">
        <h1>{person.name}</h1>
        <p className="person-header__meta mono">{person.title} · {person.team}</p>
      </header>

      <section className="person-section">
        <h2>Skills</h2>
        {skills.length === 0 ? (
          <EmptyState title="No skills recorded" />
        ) : (
          <div className="pill-row">
            {skills.map((s) => (
              <span key={s.id} className="pill pill--indigo">{s.name}</span>
            ))}
          </div>
        )}
      </section>

      <section className="person-section">
        <h2>Projects</h2>
        {projects.length === 0 ? (
          <EmptyState title="No projects recorded" />
        ) : (
          <div className="pill-row">
            {projects.map((p) => (
              <span key={p.id} className={`pill pill--status-${p.status}`}>
                {p.name}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="person-section">
        <h2>Recommended collaborators</h2>
        <p className="section-hint">
          People who share a skill with {person.name.split(" ")[0]} and are already
          connected through a mutual collaborator.
        </p>
        {recsStatus === "loading" && <Loading label="Finding matches" />}
        {recsStatus === "error" && <ErrorState onRetry={loadRecs} />}
        {recsStatus === "ok" && recs.length === 0 && (
          <EmptyState
            title="No indirect matches yet"
            hint="This person doesn't share skills with anyone reachable through a mutual project yet."
          />
        )}
        {recsStatus === "ok" && recs.length > 0 && (
          <div className="home__grid-like">
            {recs.map((r) => (
              <PersonCard
                key={r.person.id}
                person={r.person}
                subtitle={`shared: ${r.sharedSkills.slice(0, 2).join(", ")}`}
              />
            ))}
          </div>
        )}
      </section>

      <section className="person-section">
        <h2>How am I connected to…</h2>
        <p className="section-hint">
          Find the shortest chain of collaboration between {person.name.split(" ")[0]} and
          anyone else in the graph.
        </p>
        <input
          className="path-search"
          type="search"
          placeholder="Search for a colleague…"
          value={pathTerm}
          onChange={(e) => setPathTerm(e.target.value)}
          aria-label="Search for a colleague to find the collaboration path"
        />
        {pathCandidates.length > 0 && (
          <ul className="path-candidates">
            {pathCandidates
              .filter((c) => c.id !== id)
              .map((c) => (
                <li key={c.id}>
                  <button className="path-candidates__item" onClick={() => findPath(c.id)}>
                    {c.name} <span className="mono">· {c.title}</span>
                  </button>
                </li>
              ))}
          </ul>
        )}

        {pathStatus === "loading" && <Loading label="Tracing path" />}
        {pathStatus === "error" && <ErrorState onRetry={() => setPathStatus("idle")} />}
        {pathStatus === "ok" && pathResult && !pathResult.connected && (
          <EmptyState
            title="No path found"
            hint="These two haven't been connected through shared projects (within 6 hops)."
          />
        )}
        {pathStatus === "ok" && pathResult?.connected && (
          <PathVisualizer chain={pathResult.chain} hops={pathResult.hops} />
        )}
      </section>
    </div>
  );
}

function Centered({ children }) {
  return <div className="person-page person-page--centered">{children}</div>;
}
