import { useState, useRef, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  useMapEvents,
} from "react-leaflet";
import { X } from "lucide-react";
export function Modal({ title, close, children, wide }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} className={wide ? "wide" : ""} onCancel={close}>
      <div className="row">
        <h2>{title}</h2>
        <button
          type="button"
          className="light"
          aria-label="Close"
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Clicks({ pick }) {
  useMapEvents({
    click: (e) => pick?.({ lat: e.latlng.lat, lng: e.latlng.wrap().lng }),
  });
  return null;
}
export function PinMap({ pin, pick }) {
  return (
    <MapContainer
      center={pin ? [pin.lat, pin.lng] : [20.6, 78.9]}
      zoom={pin ? 14 : 5}
      scrollWheelZoom={!!pick}
      style={{ height: pick ? 310 : 170 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      />
      <Clicks pick={pick} />
      {pin && (
        <CircleMarker
          center={[pin.lat, pin.lng]}
          radius={9}
          pathOptions={{ color: "#fff", fillColor: "#007660", fillOpacity: 1 }}
        />
      )}
    </MapContainer>
  );
}
export function Spot({ pin, map = false }) {
  return (
    <div>
      {map && <PinMap pin={pin} />}
      <a
        target="_blank"
        rel="noreferrer"
        href={
          "https://www.google.com/maps/dir/?api=1&destination=" +
          pin.lat +
          "," +
          pin.lng
        }
      >
        {pin.label} · Directions ↗
      </a>
    </div>
  );
}
export default function LocationPickerModal({ initial, save, close }) {
  const [pin, pick] = useState(initial);
  const [label, set] = useState(initial?.label || "");
  const [center, move] = useState(0);
  const [error, warn] = useState("");
  return (
    <Modal title="Choose a location" close={close}>
      <div className="stack">
        <p>Zoom in and tap the map to place your pin.</p>
        <PinMap key={center} pin={pin} pick={pick} />
        <button
          type="button"
          className="light"
          onClick={() =>
            navigator.geolocation?.getCurrentPosition(
              ({ coords }) => {
                pick({ lat: coords.latitude, lng: coords.longitude });
                move(center + 1);
              },
              () => warn("Location unavailable. Tap the map instead."),
            )
          }
        >
          Use my location
        </button>
        {error}
        <input
          aria-label="Place name"
          placeholder="Place name (optional)"
          maxLength={100}
          value={label}
          onChange={(e) => set(e.target.value)}
        />
        <button
          type="button"
          disabled={!pin}
          onClick={() => {
            save({ ...pin, label: label.trim() || "Map pin" });
            close();
          }}
        >
          Use this pin
        </button>
      </div>
    </Modal>
  );
}
