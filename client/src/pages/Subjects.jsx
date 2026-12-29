import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calculator,
  CodeXml,
  Languages,
  FlaskConical,
  Earth,
  Atom,
  BookOpen,
  TrendingUp,
  ArrowUpRight,
  Search,
} from "lucide-react";
import api from "../services/api";

const catalog = [
  { name: "Mathematics", icon: Calculator, tone: "indigo" },
  { name: "Python", icon: CodeXml, tone: "violet" },
  { name: "English", icon: Languages, tone: "amber" },
  { name: "Chemistry", icon: FlaskConical, tone: "coral" },
  { name: "Geography", icon: Earth, tone: "indigo" },
  { name: "Physics", icon: Atom, tone: "violet" },
  { name: "Economics", icon: TrendingUp, tone: "amber" },
  { name: "Literature", icon: BookOpen, tone: "coral" },
];

export default function Subjects() {
  const [query, setQuery] = useState("");
  const [counts, setCounts] = useState({});

  useEffect(() => {
    let live = true;
    api
      .get("/tutors")
      .then((items) => {
        if (!live || !Array.isArray(items)) return;
        const map = {};
        for (const t of items) {
          for (const s of t.subjects || []) {
            const key = s.trim().toLowerCase();
            map[key] = (map[key] || 0) + 1;
          }
        }
        setCounts(map);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const filtered = catalog.filter((item) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="page-shell stack">
      <div className="search-inline">
        <Search size={19} aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter subjects…"
          aria-label="Filter subjects"
        />
      </div>

      <div className="subject-grid">
        {filtered.map(({ name, icon: Icon, tone }) => {
          const count = counts[name.toLowerCase()];
          return (
            <Link
              key={name}
              to={"/tutors?subject=" + encodeURIComponent(name)}
              className={"subject-card tone-" + tone}
            >
              <div className="row">
                <span className="subject-icon">
                  <Icon size={22} />
                </span>
                <ArrowUpRight size={18} className="subject-arrow" />
              </div>
              <h2>{name}</h2>
              <div className="subject-meta">
                <span>
                  {count
                    ? `${count} ${count === 1 ? "tutor" : "tutors"}`
                    : "View tutors"}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {!filtered.length && (
        <div className="panel empty-state">
          <p>No subjects match “{query}”.</p>
          <button type="button" className="light" onClick={() => setQuery("")}>
            Clear filter
          </button>
        </div>
      )}
    </div>
  );
}
