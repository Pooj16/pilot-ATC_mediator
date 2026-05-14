import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useActiveAircraft } from "@/hooks/useActiveAircraft";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// Fix for default marker icons in Leaflet
const DefaultIcon = L.icon({
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

const planeIcon = (color: string) => L.divIcon({
    html: `<div style="transform: rotate(45deg); color: ${color}; filter: drop-shadow(0 0 5px ${color});">
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-plane"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3.5c-.5-.5-2.5 0-4 1.5L13.5 8.5 5.3 6.7c-1.1-.3-2.2.3-2.5 1.4l-.4 1.4c-.2.8.2 1.7 1 2.1l6.5 3.5-3.3 3.3c-.6.6-1.4.9-2.2.8l-1.6-.1L2 22l3.3-1.1c.4-.1.8-.1 1.2-.1h.1c.8 0 1.6-.3 2.2-.9L12 16.6l3.5 6.5c.4.8 1.3 1.2 2.1 1l1.4-.4c1.1-.3 1.7-1.4 1.4-2.5Z"/></svg>
  </div>`,
    className: "custom-plane-icon",
    iconSize: [24, 24],
});

export const RadarMap = () => {
    const { aircraft } = useActiveAircraft();
    const [center] = useState<[number, number]>([37.7749, -122.4194]); // SF Center by default

    return (
        <div className="h-[400px] w-full rounded-xl overflow-hidden glass border border-primary/20 relative">
            <div className="absolute top-4 left-4 z-[1000] p-2 bg-black/60 backdrop-blur-md rounded border border-white/10 text-[10px] font-mono text-cyan-400">
                RADAR FEED: ACTIVE LIVE
            </div>
            <MapContainer
                center={center}
                zoom={10}
                className="h-full w-full grayscale contrast-125 opacity-80"
                zoomControl={false}
            >
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                />
                {aircraft.map((ac) => {
                    // Use lat/lng if available, otherwise fallback to slightly offset SF coordinates for demo
                    const lat = ac.latitude || center[0] + (Math.random() - 0.5) * 0.1;
                    const lng = ac.longitude || center[1] + (Math.random() - 0.5) * 0.1;
                    const color = ac.has_alerts ? "#f87171" : "#22d3ee";

                    return (
                        <Marker
                            key={ac.callsign}
                            position={[lat, lng]}
                            icon={planeIcon(color)}
                        >
                            <Popup className="custom-popup">
                                <div className="p-2 font-mono text-xs bg-slate-900 text-white rounded">
                                    <div className="font-bold border-b border-white/20 mb-1">{ac.callsign}</div>
                                    <div>ALT: {ac.altitude} FT</div>
                                    <div>SPD: {ac.airspeed} KTS</div>
                                    <div className={cn("mt-1", ac.has_alerts ? "text-red-400" : "text-green-400")}>
                                        {ac.has_alerts ? "⚠️ ANOMALY" : "✓ NORMAL"}
                                    </div>
                                </div>
                            </Popup>
                        </Marker>
                    );
                })}
            </MapContainer>
        </div>
    );
};
