import { useState } from "react";
import LocationPickerModal from "./LocationPickerModal";
import { modes } from "./TutorCard";
import { SlidersHorizontal, MapPin, X } from "lucide-react";

export default function FilterSidebar({ params, apply, onClose }) {
  const [mapOpen, setMapOpen] = useState(false);
  const [pin, set] = useState(
    params.has("lat")
      ? { lat: +params.get("lat"), lng: +params.get("lng") }
      : null,
  );
  function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(
      [...new FormData(e.currentTarget)].filter(([, v]) => v.trim()),
    );
    if (pin) Object.assign(values, { lat: pin.lat, lng: pin.lng });
    apply(values);
    onClose?.();
  }
  return (
    <form onSubmit={submit} className="panel stack filter-popover">
      <div className="row">
        <h2 className="flex gap-2 items-center">
          <SlidersHorizontal size={18} />
          Filters
        </h2>
        {onClose && (
          <button
            type="button"
            className="filter-close-btn"
            aria-label="Close filters"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        )}
      </div>
      <div className="filter-fields">
        <label>
          Subject
          <input
            name="subject"
            defaultValue={params.get("subject") || ""}
            placeholder="e.g. Mathematics"
          />
        </label>
        <label>
          Teaching mode
          <select name="mode" defaultValue={params.get("mode") || ""}>
            <option value="">Any mode</option>
            {Object.entries(modes).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Maximum ₹ / hr
          <input
            type="number"
            min="0"
            name="maxRate"
            placeholder="Any rate"
            defaultValue={params.get("maxRate") || ""}
          />
        </label>
        <label>
          City
          <input
            name="city"
            placeholder="Any city"
            defaultValue={params.get("city") || ""}
          />
        </label>
      </div>
      {pin && (
        <div className="row flex-wrap gap-3">
          <label className="max-w-[180px]">
            Radius in km
            <input
              name="radiusKm"
              type="number"
              min="1"
              max="500"
              defaultValue={params.get("radiusKm") || 10}
            />
          </label>
          <button type="button" className="link" onClick={() => set(null)}>
            Remove pin
          </button>
        </div>
      )}
      <div className="filter-actions">
        <button type="button" className="light" onClick={() => setMapOpen(true)}>
          <MapPin size={16} />
          {pin ? "Change pin" : "Search nearby"}
        </button>
        <button>Apply filters</button>
        <button
          className="link"
          type="button"
          onClick={(e) => {
            e.currentTarget.form.reset();
            set(null);
            apply({});
            onClose?.();
          }}
        >
          Clear filters
        </button>
      </div>
      {mapOpen && (
        <LocationPickerModal
          initial={pin}
          save={set}
          close={() => setMapOpen(false)}
        />
      )}
    </form>
  );
}
