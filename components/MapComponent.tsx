'use client';
import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Issue } from '@/types';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const SEVERITY_COLORS: Record<string, string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
};

const CATEGORY_ICONS: Record<string, string> = {
  pothole: '🕳️',
  water_leakage: '💧',
  streetlight: '💡',
  garbage: '🗑️',
  sewage: '🚰',
  road_damage: '🛣️',
  encroachment: '⚠️',
  other: '📍',
};

function createMarkerIcon(severity: string, category: string) {
  const color = SEVERITY_COLORS[severity] || '#3b82f6';
  const emoji = CATEGORY_ICONS[category] || '📍';
  return L.divIcon({
    html: `
      <div style="
        background: ${color};
        border: 3px solid white;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(0,0,0,0.4);
      ">
        <span style="transform: rotate(45deg); font-size: 14px;">${emoji}</span>
      </div>
    `,
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -40],
  });
}

function FlyToSelected({ selected }: { selected: Issue | null }) {
  const map = useMap();
  useEffect(() => {
    if (selected) {
      map.flyTo([selected.location.lat, selected.location.lng], 16, { duration: 1 });
    }
  }, [selected, map]);
  return null;
}


interface MapComponentProps {
  issues: Issue[];
  onSelect: (issue: Issue) => void;
  selected: Issue | null;
}

export default function MapComponent({ issues, onSelect, selected }: MapComponentProps) {
  return (
    <MapContainer
      center={[17.385, 78.4867]}
      zoom={12}
      style={{ height: '100%', width: '100%', background: '#1a1a2e' }}
      zoomControl={false}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
      />
      <FlyToSelected selected={selected} />
      {issues.map(issue => (
        <Marker
          key={issue.id}
          position={[issue.location.lat, issue.location.lng]}
          icon={createMarkerIcon(issue.severity, issue.category)}
          eventHandlers={{ click: () => onSelect(issue) }}
        >
          <Popup>
            <div className="p-1" style={{ minWidth: 180 }}>
              {issue.imageBase64 ? (
                <img
                  src={issue.imageBase64}
                  alt={issue.title}
                  style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8, marginBottom: 8, display: 'block' }}
                />
              ) : (
                <div style={{ width: '100%', height: 80, background: '#1a1a2e', borderRadius: 8, marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>
                  {CATEGORY_ICONS[issue.category] || '📍'}
                </div>
              )}
              <p className="font-semibold text-sm mb-1">{issue.title}</p>
              <p className="text-xs text-gray-600 mb-2">{issue.location.address}</p>
              <div className="flex gap-1">
                <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded capitalize">{issue.severity}</span>
                <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded capitalize">{issue.status.replace('_', ' ')}</span>
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}