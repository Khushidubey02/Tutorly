import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Calculator,
  CodeXml,
  Languages,
  FlaskConical,
  Earth,
  ArrowUpRight,
  ArrowRight,
  Video,
  MapPin,
  ShieldCheck,
  MessageSquareText,
  CalendarCheck2,
} from "lucide-react";
import BooksScene3D from "../components/BooksScene3D";

const topics = [
  ["Mathematics", Calculator],
  ["Python", CodeXml],
  ["English", Languages],
  ["Chemistry", FlaskConical],
  ["Geography", Earth],
];

const DROP_PHASE = 4.2;
const HOLD_PHASE = 2.0;
const RESET_PHASE = 0.55;
const TOTAL_CYCLE = DROP_PHASE + HOLD_PHASE + RESET_PHASE;

export default function Landing() {
  const go = useNavigate();
  const pageRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const startTimeRef = useRef(performance.now());

  // Scroll-reveal IntersectionObserver for every element on the landing page
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setProgress(1);
      return;
    }

    let raf = 0;
    const tick = (now) => {
      const elapsed = ((now - startTimeRef.current) / 1000) % TOTAL_CYCLE;
      let p = 0;
      if (elapsed < DROP_PHASE) {
        p = elapsed / DROP_PHASE;
      } else if (elapsed < DROP_PHASE + HOLD_PHASE) {
        p = 1;
      } else {
        const resetT = (elapsed - DROP_PHASE - HOLD_PHASE) / RESET_PHASE;
        p = Math.max(0, 1 - resetT * 1.4);
      }
      setProgress(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="landing-page" ref={pageRef}>
      <section className="hero-stage">
        <div className="hero">
          <div className="hero-copy" data-reveal="up">
            <span className="eyebrow">ONE-TO-ONE TUTORING</span>
            <h1>
              Find a tutor
              <br />
              who <em>gets you.</em>
            </h1>
            <p>Learn online or meet nearby. Chat, agree, and book.</p>
            <form
              className="search"
              onSubmit={(e) => {
                e.preventDefault();
                const q = e.currentTarget.subject.value.trim();
                go("/tutors" + (q ? "?subject=" + encodeURIComponent(q) : ""));
              }}
            >
              <Search size={20} className="search-icon" aria-hidden="true" />
              <input
                name="subject"
                aria-label="Subject"
                placeholder="What do you want to learn?"
              />
              <button>Find tutors</button>
            </form>
          </div>

          <div className="hero-visual" data-reveal="zoom" style={{ "--delay": "120ms" }}>
            <div className="books-stage">
              <BooksScene3D progress={progress} />
            </div>
          </div>
        </div>
      </section>

      <div className="landing-below">
        <div className="row mb-4" data-reveal="up">
          <h2>Popular subjects</h2>
          <Link to="/subjects">Browse all →</Link>
        </div>
        <div className="topics">
          {topics.map(([name, Icon], idx) => (
            <Link
              key={name}
              to={"/tutors?subject=" + name}
              data-reveal="up"
              style={{ "--delay": `${idx * 65}ms` }}
            >
              <Icon />
              <span>{name}</span>
              <ArrowUpRight size={16} />
            </Link>
          ))}
        </div>

        {/* Visual Editorial Feature Cards */}
        <section className="feature-duo" aria-label="Ways to learn">
          <article className="feature-card" data-reveal="left">
            <div className="feature-media">
              <img
                src="/online-learning.jpg"
                alt="One-to-one online video tutoring desk setup"
                loading="lazy"
              />
            </div>
            <div className="feature-body">
              <span className="feature-tag">
                <Video size={14} /> Online lessons
              </span>
              <h3>Learn from your desk</h3>
              <p>Join private Jitsi video rooms straight from your dashboard.</p>
              <Link className="feature-link" to="/tutors?mode=online">
                Browse online tutors <ArrowRight size={14} />
              </Link>
            </div>
          </article>

          <article
            className="feature-card"
            data-reveal="right"
            style={{ "--delay": "100ms" }}
          >
            <div className="feature-media">
              <img
                src="/nearby-tutoring.jpg"
                alt="Tutor and student studying together at a library table"
                loading="lazy"
              />
            </div>
            <div className="feature-body">
              <span className="feature-tag coral">
                <MapPin size={14} /> In-person nearby
              </span>
              <h3>Meet in your neighborhood</h3>
              <p>Drop a pin on the map to rank nearby tutors closest first.</p>
              <Link className="feature-link" to="/tutors?mode=offline">
                Browse nearby tutors <ArrowRight size={14} />
              </Link>
            </div>
          </article>
        </section>

        {/* Connected learning showcase */}
        <section
          className="globe-band"
          aria-label="Connected tutoring network"
          data-reveal="zoom"
        >
          <div
            className="globe-copy"
            data-reveal="left"
            style={{ "--delay": "90ms" }}
          >
            <span className="eyebrow light-eyebrow">CONNECTED LEARNING</span>
            <h2>Online everywhere, local near you.</h2>
            <p>
              Compare verified tutors, negotiate hourly rates in chat, and lock
              in conflict-free one-hour lessons.
            </p>
            <div className="globe-metrics">
              <div>
                <b>1-on-1</b>
                <span>Private chat</span>
              </div>
              <div>
                <b>IST</b>
                <span>Flexible slots</span>
              </div>
              <div>
                <b>Verified</b>
                <span>Trusted tutors</span>
              </div>
            </div>
            <div className="globe-actions">
              <Link className="btn" to="/tutors">
                Find tutors <ArrowRight size={15} />
              </Link>
              <Link className="btn btn-outline-light" to="/how-it-works">
                How it works
              </Link>
            </div>
          </div>
          <div
            className="globe-visual teaching-pip"
            data-reveal="right"
            style={{ "--delay": "150ms" }}
          >
            <img
              className="pip-main"
              src="/live-tutor-hero.jpg"
              alt="Tutor teaching live on a laptop"
              loading="lazy"
            />
            <span className="pip-live">
              <span className="pip-dot" aria-hidden="true" /> Live lesson
            </span>
            <div className="pip-inset">
              <img
                src="/indian-kids-studying.jpg"
                alt="Young Indian students studying and taking notes"
                loading="lazy"
              />
            </div>
          </div>
        </section>

        {/* Compact Closing CTA */}
        <section className="home-cta" data-reveal="up">
          <div>
            <h2>Start your next lesson today.</h2>
            <p>Create a free student or tutor account in seconds.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link className="btn" to="/login?signup=1">
              Get started
            </Link>
            <Link className="btn light" to="/subjects">
              Explore subjects
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
