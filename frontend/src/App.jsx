import { Routes, Route, Link } from "react-router-dom";
import { Home } from "./pages/Home";
import { Person } from "./pages/Person";
import "./App.css";

export default function App() {
  return (
    <div className="app">
      <header className="app__nav">
        <Link to="/" className="app__brand">
          <span className="app__brand-mark" aria-hidden="true" />
          TeamGraph
        </Link>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/people/:id" element={<Person />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <div style={{ textAlign: "center", padding: "80px 24px" }}>
      <h1>Page not found</h1>
      <p><Link to="/">Back home</Link></p>
    </div>
  );
}
