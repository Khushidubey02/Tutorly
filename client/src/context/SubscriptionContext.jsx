import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";

const SubscriptionContext = createContext(null);

export const PLANS = [
  {
    id: "free",
    name: "Free",
    price: 0,
    tagline: "Explore & message tutors",
    features: [
      { label: "Browse all tutors & subjects", included: true },
      { label: "In-app chat & lesson offers", included: true },
      { label: "Online Jitsi video rooms", included: true },
      { label: "View tutor phone number", included: false },
      { label: "Share live location pin", included: false },
      { label: "Tutorly team concierge matching", included: false },
    ],
  },
  {
    id: "plus",
    name: "Plus",
    price: 299,
    badge: "Popular",
    tagline: "Direct contact & location tools",
    features: [
      { label: "Everything in Free", included: true },
      { label: "View tutor phone number", included: true },
      { label: "Share live location pin in chat", included: true },
      { label: "Priority booking updates", included: true },
      { label: "Unlimited saved tutors shortlist", included: true },
      { label: "Tutorly team concierge matching", included: false },
    ],
  },
  {
    id: "premium",
    name: "Concierge",
    price: 799,
    badge: "Best value",
    tagline: "We find & negotiate for you",
    features: [
      { label: "Everything in Plus", included: true },
      { label: "Dedicated Tutorly concierge team", included: true },
      { label: "We shortlist verified tutors for you", included: true },
      { label: "We negotiate fee & timings for you", included: true },
      { label: "Finalized tutor details shared directly", included: true },
      { label: "Priority replacement guarantee", included: true },
    ],
  },
];

export function SubscriptionProvider({ children }) {
  const { user } = useAuth();
  const storageKey = user ? `tutorly-plan-${user._id}` : "tutorly-plan-guest";
  const reqKey = user
    ? `tutorly-concierge-${user._id}`
    : "tutorly-concierge-guest";

  const [plan, setPlanState] = useState("free");
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    setPlanState(localStorage.getItem(storageKey) || "free");
    try {
      setRequests(JSON.parse(localStorage.getItem(reqKey) || "[]"));
    } catch {
      setRequests([]);
    }
  }, [storageKey, reqKey]);

  const setPlan = (next) => {
    setPlanState(next);
    localStorage.setItem(storageKey, next);
  };

  const addConciergeRequest = (req) => {
    const entry = {
      ...req,
      id: Date.now().toString(36),
      status: "Negotiating with tutors",
      createdAt: new Date().toLocaleDateString(),
    };
    const next = [entry, ...requests];
    setRequests(next);
    localStorage.setItem(reqKey, JSON.stringify(next));
    return entry;
  };

  const value = {
    plan,
    setPlan,
    canSeePhone: plan === "plus" || plan === "premium",
    canShareLocation: plan === "plus" || plan === "premium",
    hasConcierge: plan === "premium",
    requests,
    addConciergeRequest,
  };

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export const useSubscription = () => useContext(SubscriptionContext);
