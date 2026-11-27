'use client'

import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import { CAMPUS_CENTER, type LatLng } from "@/lib/venues";

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export type MapDestination = {
  title: string;
  location: string;
  coords: LatLng | null; // null = venue unknown
};

function DestinationMarker({ destination }: { destination: MapDestination }) {
  const map = useMap();
  const markerRef = useRef<L.Marker>(null);
  const position = destination.coords ?? CAMPUS_CENTER;

  useEffect(() => {
    map.setView(position, destination.coords ? 17 : 15);
    const resizeTimer = setTimeout(() => map.invalidateSize(), 100);
    const popupTimer = setTimeout(() => markerRef.current?.openPopup(), 300);
    return () => {
      clearTimeout(resizeTimer);
      clearTimeout(popupTimer);
    };
  }, [map, position, destination.coords]);

  const mapsUrl = destination.coords
    ? `https://www.google.com/maps/dir/?api=1&destination=${destination.coords[0]},${destination.coords[1]}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${destination.location}, UC Santa Cruz`
      )}`;

  return (
    <Marker position={position} ref={markerRef}>
      <Popup>
        <div className="text-sm">
          <p className="font-bold">{destination.title}</p>
          <p className="mb-2">{destination.location}</p>
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            Open Maps
          </a>
        </div>
      </Popup>
    </Marker>
  );
}

export default function MapView({ destination }: { destination?: MapDestination | null }) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    return () => setMounted(false) // page hidden/unmounted → tear the map down
  }, [])

  const initialCenter = destination?.coords ?? CAMPUS_CENTER;
  const initialZoom = destination?.coords ? 17 : 15;

  if (!mounted) {
    return <div className="w-full my-3 rounded-xl bg-slate-100" style={{ height: "200px" }} />
  }

  return (
    <div className="w-full my-3 rounded-xl overflow-hidden border border-slate-200 relative z-0">
      <MapContainer
        center={initialCenter}
        zoom={initialZoom}
        scrollWheelZoom={false}
        style={{ height: "200px", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {destination ? (
          <DestinationMarker
            key={`${destination.title}|${destination.location}`}
            destination={destination}
          />
        ) : (
          <Marker position={CAMPUS_CENTER}>
            <Popup>UC Santa Cruz</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  )
}
