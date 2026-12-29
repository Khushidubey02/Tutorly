import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  MessageSquareText,
  CalendarCheck2,
  Video,
  ShieldCheck,
  MapPin,
} from "lucide-react";

const studentSteps = [
  {
    step: "01",
    icon: Search,
    title: "Find a tutor",
    desc: "Filter by subject, fee, or nearby map pin.",
  },
  {
    step: "02",
    icon: MessageSquareText,
    title: "Chat & negotiate",
    desc: "Agree on a custom fee and time directly.",
  },
  {
    step: "03",
    icon: CalendarCheck2,
    title: "Book instantly",
    desc: "Confirmed slots lock with no double booking.",
  },
  {
    step: "04",
    icon: Video,
    title: "Learn anywhere",
    desc: "Join via Jitsi video or meet in person.",
  },
];

const highlights = [
  {
    icon: ShieldCheck,
    title: "Verified tutors",
    desc: "Admin-reviewed profiles for trust.",
  },
  {
    icon: MapPin,
    title: "Nearby search",
    desc: "Geospatial map ranking by distance.",
  },
  {
    icon: CalendarCheck2,
    title: "Flexible changes",
    desc: "Mutual approval for rescheduling.",
  },
];

export default function HowItWorks() {
  const [reached, setReached] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setReached(studentSteps.length);
      return;
    }

    setReached(0);
    const timers = studentSteps.map((_, idx) =>
      setTimeout(() => setReached(idx + 1), 220 + idx * 650),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="page-shell stack">
      <section
        className="dotted-timeline"
        aria-label="Four procedural steps to book a lesson"
      >
        {studentSteps.map(({ step, icon: Icon, title, desc }, idx) => {
          const isReached = reached >= idx + 1;
          const isCurrent = reached === idx + 1;
          const isLineLit = reached >= idx + 2;
          const isLast = idx === studentSteps.length - 1;

          return (
            <div
              key={step}
              className={
                "timeline-step" +
                (isReached ? " reached" : "") +
                (isCurrent ? " current" : "")
              }
            >
              <div className="timeline-rail" aria-hidden="true">
                <div className="timeline-node">
                  <span>{step}</span>
                </div>
                {!isLast && (
                  <div
                    className={"timeline-dots" + (isLineLit ? " lit" : "")}
                  />
                )}
              </div>

              <article className="panel step-card timeline-card">
                <div className="timeline-card-head">
                  <span className="step-icon">
                    <Icon size={18} />
                  </span>
                  <h2>{title}</h2>
                </div>
                <p>{desc}</p>
              </article>
            </div>
          );
        })}
      </section>

      <section className="panel highlight-band">
        <div className="grid md:grid-cols-3 gap-6">
          {highlights.map(({ icon: Icon, title, desc }) => (
            <div className="stack gap-2" key={title}>
              <span className="highlight-icon">
                <Icon size={18} />
              </span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <h2>Ready to start?</h2>
        <div className="flex flex-wrap gap-3">
          <Link className="btn" to="/subjects">
            Explore subjects
          </Link>
          <Link className="btn btn-outline-light" to="/tutors">
            Find tutors
          </Link>
        </div>
      </section>
    </div>
  );
}
