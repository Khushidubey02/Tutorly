import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import FilterSidebar from "../components/FilterSidebar";
import TutorCard from "../components/TutorCard";
import api from "../services/api";

export default function TutorSearch() {
  const [params, apply] = useSearchParams();
  const [results, set] = useState({});
  const [filterOpen, setFilterOpen] = useState(false);

  const activeCount = [
    params.get("subject"),
    params.get("mode"),
    params.get("maxRate"),
    params.get("city"),
    params.has("lat") ? "pin" : "",
  ].filter(Boolean).length;

  useEffect(() => {
    let live = true;
    set({});
    api
      .get("/tutors", { params })
      .then((items) => live && set({ items }))
      .catch((e) => live && set({ error: e.message }));
    return () => {
      live = false;
    };
  }, [params]);

  return (
    <div className="page-shell">
      <div className="results-bar">
        <p>
          {results.items ? (
            <>
              <strong>{results.items.length}</strong>{" "}
              {results.items.length === 1 ? "tutor" : "tutors"} found{" "}
              {params.has("lat") && "· Nearest first"}
            </>
          ) : (
            "Finding tutors…"
          )}
        </p>
        <div className="flex items-center gap-3">
          {activeCount > 0 && (
            <button
              type="button"
              className="link"
              onClick={() => apply({})}
            >
              Clear filters
            </button>
          )}
          <button
            type="button"
            className={"filter-trigger" + (filterOpen ? " open" : "")}
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen((o) => !o)}
          >
            <SlidersHorizontal size={16} />
            Filters
            {activeCount > 0 && (
              <span className="filter-count">{activeCount}</span>
            )}
          </button>
        </div>
      </div>

      {filterOpen && (
        <FilterSidebar
          key={params.toString()}
          params={params}
          apply={apply}
          onClose={() => setFilterOpen(false)}
        />
      )}

      <section>
        {results.error ? (
          <div className="panel">
            <p role="alert">
              {results.error} · Check that the API is running.
            </p>
          </div>
        ) : !results.items ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5" aria-live="polite">
            {[0, 1, 2].map((i) => (
              <div className="panel skeleton-card" key={i} aria-hidden="true">
                <div className="sk sk-row" />
                <div className="sk sk-title" />
                <div className="sk sk-line" />
                <div className="sk sk-line short" />
              </div>
            ))}
            <span className="sr-only">Finding tutors…</span>
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {results.items.map((t) => (
                <TutorCard key={t._id} t={t} />
              ))}
            </div>
            {!results.items.length && (
              <div className="panel empty-state">
                <p>No tutors matched those filters.</p>
                <button onClick={() => apply({})}>Show all tutors</button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
