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
    map.flyTo(position, destination.coords ? 17 : 15);
    const t = setTimeout(() => markerRef.current?.openPopup(), 400);
    return () => clearTimeout(t);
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

  if (!mounted) {
    return <div className="mx-auto max-w-3xl w-full p-4" style={{ height: "500px" }} />
  }

  return (
    <div className="mx-auto max-w-3xl w-full p-4">
      <MapContainer
        center={CAMPUS_CENTER}
        zoom={14}
        style={{ height: "500px", width: "100%" }}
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
