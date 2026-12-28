import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import TutorCard from "../components/TutorCard";
import api from "../services/api";
import { Link } from "react-router-dom";

async function thumbnail(file) {
  if (
    file.size > 5 * 1024 * 1024 ||
    !["image/png", "image/jpeg", "image/webp"].includes(file.type)
  )
    throw Error("Select a JPEG, PNG or WebP up to 5 MB.");
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 180;
  const size = Math.min(image.width, image.height);
  canvas
    .getContext("2d")
    .drawImage(
      image,
      (image.width - size) / 2,
      (image.height - size) / 2,
      size,
      size,
      0,
      0,
      180,
      180,
    );
  image.close();
  return canvas.toDataURL("image/jpeg", 0.72);
}
export default function Account() {
  const { user, refreshUser } = useAuth();
  const [avatar, set] = useState(),
    [saved, list] = useState([]),
    [status, say] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    let live = true;
    api
      .get("/account/favorites")
      .then((data) => live && list(data))
      .catch((e) => say(e.message));
    return () => {
      live = false;
    };
  }, [user]);
  async function save(e) {
    e.preventDefault();
    wait(true);
    try {
      const data = Object.fromEntries(new FormData(e.currentTarget));
      await api.patch("/account", { ...data, avatar });
      await refreshUser();
      say("Profile saved.");
    } catch (err) {
      say(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      <h1>My account</h1>
      <div className="account-grid">
        <form className="panel stack self-start" onSubmit={save}>
          <div className="row">
            <h2>Personal details</h2>
            <span className="badge">{user.role}</span>
          </div>
          {(avatar || user.avatar) && (
            <img
              className="avatar object-cover"
              alt="Profile"
              src={avatar || user.avatar}
            />
          )}
          <label>
            Profile photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                wait(true);
                try {
                  set(await thumbnail(file));
                  say("Save to apply this photo.");
                } catch (err) {
                  say(err.message);
                } finally {
                  wait(false);
                }
              }}
            />
          </label>
          <label>
            Display name
            <input
              required
              name="name"
              minLength={2}
              maxLength={80}
              defaultValue={user.name}
            />
          </label>
          <label>
            Phone (optional)
            <input
              type="tel"
              maxLength={24}
              name="phone"
              defaultValue={user.phone}
            />
          </label>
          <p>{user.email}</p>
          <button disabled={busy}>Save changes</button>
          <p role="status">{status}</p>
        </form>
        {user.role === "student" ? (
          <section className="stack">
            <h2>Saved tutors</h2>
            {!saved.length && (
              <p>
                Use “Save tutor” to keep a shortlist here.{" "}
                <Link to="/tutors">Explore tutors →</Link>
              </p>
            )}
            <div className="grid lg:grid-cols-2 gap-4">
              {saved.map((t) => (
                <TutorCard t={t} key={t._id} />
              ))}
            </div>
          </section>
        ) : (
          <section className="panel stack self-start">
            <h2>Teaching details</h2>
            <p>
              {user.verified
                ? "Verified by an administrator"
                : "Awaiting verification"}
            </p>
            <Link to="/profile">Edit subjects, rates and availability →</Link>
          </section>
        )}
      </div>
    </div>
  );
}
