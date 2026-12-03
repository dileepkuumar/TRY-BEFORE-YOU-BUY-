import { GoogleMap, Marker, useJsApiLoader } from '@react-google-maps/api';
import { MapPin } from 'lucide-react';

// Renders a Google Map with markers. Falls back to a styled placeholder when no
// API key is configured, so the app is fully usable without one.
export default function StoreMap({ center, markers = [], height = 360 }) {
  const key = import.meta.env.VITE_GOOGLE_MAPS_KEY;
  if (!key) {
    return (
      <div
        style={{ height }}
        className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-sm text-slate-500"
      >
        <MapPin />
        <p className="font-medium text-slate-600">Map preview unavailable</p>
        <p className="max-w-xs">Add <code>VITE_GOOGLE_MAPS_KEY</code> to <code>frontend/.env</code> to enable the live Google Map.</p>
      </div>
    );
  }
  return <MapInner apiKey={key} center={center} markers={markers} height={height} />;
}

function MapInner({ apiKey, center, markers, height }) {
  const { isLoaded } = useJsApiLoader({ googleMapsApiKey: apiKey });
  if (!isLoaded) return <div style={{ height }} className="animate-pulse rounded-xl bg-slate-100" />;
  return (
    <GoogleMap
      mapContainerStyle={{ width: '100%', height, borderRadius: 12 }}
      center={center}
      zoom={12}
      options={{ streetViewControl: false, mapTypeControl: false }}
    >
      <Marker position={center} label="You" />
      {markers.map((m) => (
        <Marker key={m.id} position={{ lat: m.lat, lng: m.lng }} title={m.title} />
      ))}
    </GoogleMap>
  );
}
