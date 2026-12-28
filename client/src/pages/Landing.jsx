import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Calculator,
  CodeXml,
  Languages,
  FlaskConical,
  Earth,
  ArrowUpRight,
} from "lucide-react";
const topics = [
  ["Mathematics", Calculator],
  ["Python", CodeXml],
  ["English", Languages],
  ["Chemistry", FlaskConical],
  ["Geography", Earth],
];
function Books() {
  return (
    <svg className="books" viewBox="0 0 460 400" aria-hidden="true">
      <circle cx="234" cy="205" r="172" fill="#ffcf67" />
      <g
        stroke="#153e38"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <ellipse cx="235" cy="346" rx="181" ry="14" fill="#153e38" />
        <g transform="rotate(-5 200 300)">
          <path
            d="M100 271H367V333H100C55 333 55 271 100 271Z"
            fill="#ff8666"
          />
          <path
            d="M190 282H367Q353 302 367 322H190Q165 302 190 282Z"
            fill="#fff9ed"
          />
          <path d="M208 296H329M270 308H354" fill="none" strokeWidth="2" />
          <path d="M230 303h24v47l-12-10-12 10Z" fill="#168974" />
        </g>
        <path d="M99 209H337C379 209 379 274 337 274H99Z" fill="#11836d" />
        <path
          d="M99 220H270Q291 242 270 263H99Q111 242 99 220Z"
          fill="#fff9ed"
        />
        <path d="M119 234H232M108 246H188" strokeWidth="2" />
        <path d="M308 210V273M320 210V273" stroke="#ffcf67" />
        <g transform="rotate(8 224 185)">
          <path
            d="M132 143H343V206H132C91 206 91 143 132 143Z"
            fill="#a39ae3"
          />
          <path
            d="M184 153H343Q329 176 343 195H184Q163 175 184 153Z"
            fill="#fff9ed"
          />
          <path d="M211 167H317M230 180H334" strokeWidth="2" />
        </g>
        <g transform="rotate(-25 230 98)">
          <path d="M139 81H333V115H139L92 98Z" fill="#fff9ed" />
          <path d="M139 81H309V115H139Z" fill="#ff8666" />
          <path d="M139 98H309M309 81V115" />
          <path d="M92 98L112 91V105Z" fill="#153e38" />
        </g>
        <path
          d="M56 95Q61 135 90 135Q59 138 56 174Q52 138 22 135Q53 132 56 95ZM390 94Q393 119 415 122Q393 124 390 151Q386 124 365 122Q386 119 390 94Z"
          fill="#fff9ed"
        />
        <path
          d="M388 198l24-16m-14 36 30-3M41 245l-19-12M47 223l-8-20"
          fill="none"
        />
      </g>
    </svg>
  );
}
export default function Landing() {
  const go = useNavigate();
  return (
    <>
      <section className="hero">
        <div>
          <span className="eyebrow">ONE-TO-ONE TUTORING</span>
          <h1>
            Find a tutor
            <br />
            who <em>gets you.</em>
          </h1>
          <p>
            Learn online or meet nearby. Chat with a tutor and agree on a price
            and time that work for you.
          </p>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = e.currentTarget.subject.value.trim();
              go("/tutors" + (q ? "?subject=" + encodeURIComponent(q) : ""));
            }}
          >
            <Search size={22} />
            <input
              name="subject"
              aria-label="Subject"
              placeholder="What do you want to learn?"
            />
            <button>Find tutors</button>
          </form>
        </div>
        <Books />
      </section>
      <div className="row mb-5">
        <h2>Popular subjects</h2>
        <Link to="/tutors">Browse all →</Link>
      </div>
      <div className="topics">
        {topics.map(([name, Icon]) => (
          <Link key={name} to={"/tutors?subject=" + name}>
            <Icon />
            <span>{name}</span>
            <ArrowUpRight size={16} />
          </Link>
        ))}
      </div>
    </>
  );
}
