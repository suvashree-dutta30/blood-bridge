import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Default center: West Bengal, India
const DEFAULT_CENTER = [22.9868, 87.8550];
const DEFAULT_ZOOM = 7;

// Marker icon colors by facility type
const FACILITY_COLORS = {
  hospital: '#7db4ff',   // info blue
  bloodbank: '#c8102e',  // primary crimson
};

/**
 * FacilityMap - Reusable Leaflet map for hospitals and blood banks.
 *
 * Props:
 *   facilities  Array of { id, name, lat, lon, type ('hospital'|'bloodbank'),
 *                        address?, city?, state?, contact?, email?, source? }
 *   center      [lat, lon] - initial map center (default: West Bengal)
 *   zoom        initial zoom level (default: 7)
 *   height      CSS height string (default: '100%')
 *   width       CSS width string (default: '100%')
 */
export default function FacilityMap({
  facilities = [],
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  height = '100%',
  width = '100%',
}) {
  const mapRef = useRef(null);

  // Filter to facilities with valid numeric latitude and longitude
  const validFacilities = React.useMemo(
    () =>
      facilities.filter((f) => {
        const lat = Number(f.lat);
        const lon = Number(f.lon);
        return Number.isFinite(lat) && Number.isFinite(lon) && lat !== 0 && lon !== 0;
      }),
    [facilities],
  );

  return (
    <div
      className="facility-map-wrapper"
      style={{ height, width, borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--color-border)' }}
    >
      <MapContainer
        ref={mapRef}
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
        attributionControl={true}
      >
        <TileLayer
          url={OSM_TILE_URL}
          attribution={OSM_ATTRIBUTION}
        />

        {validFacilities.map((facility) => {
          const lat = Number(facility.lat);
          const lon = Number(facility.lon);
          const type = facility.type || 'hospital';
          const color = FACILITY_COLORS[type] || FACILITY_COLORS.hospital;
          const markerPosition = [lat, lon];

          return (
            <Marker key={facility.id} position={markerPosition}>
              <Popup>
                <div className="facility-popup">
                  <div className="facility-popup-name" style={{ color: color }}>
                    {facility.name || 'Unnamed facility'}
                  </div>
                  {facility.type && (
                    <div className="facility-popup-type">
                      {type === 'hospital' ? 'Hospital' : 'Blood Bank'}
                    </div>
                  )}
                  {facility.address && (
                    <div className="facility-popup-address">{facility.address}</div>
                  )}
                  {facility.city && facility.state && (
                    <div className="facility-popup-location">
                      {facility.city}, {facility.state}
                    </div>
                  )}
                  {facility.contact && (
                    <div className="facility-popup-contact">{facility.contact}</div>
                  )}
                  {facility.email && (
                    <div className="facility-popup-email">{facility.email}</div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
