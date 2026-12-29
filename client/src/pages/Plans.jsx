import { Link } from "react-router-dom";
import { Lock, Clock, Crown, Check } from "lucide-react";
import { PLANS } from "../context/SubscriptionContext";

export default function Plans() {
  return (
    <div className="page-shell stack plans-locked-page">
      <div className="panel coming-soon-banner" role="status">
        <span className="coming-soon-icon" aria-hidden="true">
          <Lock size={22} />
        </span>
        <span className="coming-soon-badge">
          <Clock size={12} /> Coming Soon
        </span>
        <h2>Subscription plans are locked for now</h2>
        <p>
          Plus &amp; Tutorly Concierge matching will launch soon. You can keep
          browsing tutors, chatting, and booking lessons freely in the meantime.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link className="btn" to="/tutors">
            Find tutors
          </Link>
          <Link className="btn light" to="/how-it-works">
            How it works
          </Link>
        </div>
      </div>

      <div className="plans-preview-wrap" aria-hidden="true">
        <div className="plans-grid plans-blurred">
          {PLANS.map((p) => (
            <article
              key={p.id}
              className={
                "panel plan-card" + (p.id === "premium" ? " plan-premium" : "")
              }
            >
              <div className="row">
                <span className="plan-name">
                  {p.id === "premium" && <Crown size={15} />}
                  {p.name}
                </span>
                <span className="chip">
                  <Lock size={11} /> Soon
                </span>
              </div>

              <div className="plan-price">
                <b>₹{p.price}</b>
                <span>/ month</span>
              </div>
              <p>{p.tagline}</p>

              <ul className="plan-features">
                {p.features.map((f) => (
                  <li key={f.label} className={f.included ? "" : "locked"}>
                    {f.included ? <Check size={14} /> : <Lock size={13} />}
                    <span>{f.label}</span>
                  </li>
                ))}
              </ul>

              <button type="button" className="light" disabled>
                Coming soon
              </button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
