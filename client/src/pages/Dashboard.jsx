import LessonActions from "../components/LessonActions";
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { Spot } from "../components/LocationPickerModal";
import VideoRoomModal from "../components/VideoRoomModal";
import { start } from "../components/OfferCard";
export default function Dashboard() {
  const { user } = useAuth(),
    socket = useSocket();
  const [data, set] = useState({ bookings: [], pending: [] }),
    [room, join] = useState(),
    [error, warn] = useState("");
  const load = useCallback(
    () =>
      api
        .get("/bookings")
        .then((result) => {
          set(result);
          warn("");
        })
        .catch((e) => warn(e.message)),
    [],
  );
  useEffect(() => {
    load();
    const interval = setInterval(load, 60000);
    socket?.on("refresh", load).on("connect", load);
    return () => {
      clearInterval(interval);
      socket?.off("refresh", load).off("connect", load);
    };
  }, [socket, load]);
  const future = (b) =>
    b.status === "confirmed" && start(b) + 3600000 > Date.now();
  const paid = data.bookings.filter((b) => b.paidAt);
  const groups = [
    ["Upcoming confirmed bookings", data.bookings.filter(future)],
    [
      "Pending negotiations",
      data.pending.filter((m) => start(m.offerDetails) > Date.now()),
    ],
    [
      "Past sessions",
      data.bookings
        .filter((b) => !future(b) && b.status !== "cancelled")
        .reverse(),
    ],
    [
      "Cancelled sessions",
      data.bookings.filter((b) => b.status === "cancelled"),
    ],
  ];
  return (
    <div className="stack">
      <div className="row flex-wrap">
        <h1>Hello, {user.name}</h1>
        <Link
          className="btn"
          to={user.role === "student" ? "/tutors" : "/profile"}
        >
          {user.role === "student" ? "Find a tutor" : "Edit teaching profile"}
        </Link>
      </div>
      <section className="stats">
        <div>
          Upcoming lessons<b>{groups[0][1].length}</b>
        </div>
        <div>
          Open offers<b>{groups[1][1].length}</b>
        </div>
        <div>
          Past lessons<b>{groups[2][1].length}</b>
        </div>
        <div>
          {user.role === "student" ? "Test payments" : "Test earnings"}
          <b>
            ₹
            {paid
              .filter((b) => b.status !== "cancelled")
              .reduce((n, b) => n + b.agreedFee, 0)}
          </b>
        </div>
      </section>
      {error}
      {groups.map(([title, items]) => (
        <section key={title}>
          <h2 className="mb-4">{title}</h2>
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mb-5">
            {!items.length && <p>Nothing here yet.</p>}
            {items.map((b) => {
              const o = b.offerDetails || b;
              return (
                <article className="panel stack" key={b._id}>
                  <h3>
                    {o.subject} · ₹{o.proposedFee ?? b.agreedFee}
                  </h3>
                  <p>
                    {o.date} · {o.timeSlot} IST · {o.mode}
                  </p>
                  {b.offerDetails ? (
                    <Link to={"/messages/" + b.conversationId}>
                      {b.senderId === user._id
                        ? "Awaiting reply"
                        : "Review offer"}{" "}
                      →
                    </Link>
                  ) : (
                    <>
                      <b>
                        {user.role === "student"
                          ? b.tutorId.name
                          : b.studentId.name}
                      </b>
                      {b.locationDetails && (
                        <Spot map pin={b.locationDetails} />
                      )}
                      {future(b) && b.meetingRoomId && (
                        <button onClick={() => join(b.meetingRoomId)}>
                          Join Online Class
                        </button>
                      )}
                      <LessonActions
                        b={b}
                        refresh={load}
                        checkout={data.checkout}
                      />
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
      <section className="panel stack">
        <h2>Test payment history</h2>
        {!paid.length ? (
          <p>No payments recorded.</p>
        ) : (
          paid.map((b) => (
            <div className="row flex-wrap" key={b._id}>
              <span>
                {b.subject} · {new Date(b.paidAt).toLocaleDateString()} ·{" "}
                {b.paymentId} · {b.status}
              </span>
              <b>₹{b.agreedFee}</b>
            </div>
          ))
        )}
      </section>
      {room && <VideoRoomModal id={room} close={() => join(null)} />}
    </div>
  );
}
