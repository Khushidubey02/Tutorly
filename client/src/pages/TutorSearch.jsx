import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import FilterSidebar from "../components/FilterSidebar";
import TutorCard from "../components/TutorCard";
import api from "../services/api";
export default function TutorSearch() {
  const [params, apply] = useSearchParams();
  const [results, set] = useState({});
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
    <>
      <h1>Find a tutor</h1>
      <div className="layout">
        <FilterSidebar key={params.toString()} params={params} apply={apply} />
        <section>
          {results.error ? (
            <p role="alert">{results.error} · Check that the API is running.</p>
          ) : !results.items ? (
            "Finding tutors…"
          ) : (
            <>
              <p className="mb-4">
                {results.items.length}{" "}
                {results.items.length === 1 ? "tutor" : "tutors"} found{" "}
                {params.has("lat") && "· Nearest first"}
              </p>
              <div className="grid lg:grid-cols-2 gap-5">
                {results.items.map((t) => (
                  <TutorCard key={t._id} t={t} />
                ))}
              </div>
              {!results.items.length && (
                <button onClick={() => apply({})}>Show all tutors</button>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
