import { useEffect, useState } from "react";

interface AltitudeGaugeProps {
  altitude: number;
  targetAltitude?: number;
}

export const AltitudeGauge = ({ altitude, targetAltitude }: AltitudeGaugeProps) => {
  const [displayAltitude, setDisplayAltitude] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setDisplayAltitude((prev) => {
        const diff = altitude - prev;
        if (Math.abs(diff) < 10) return altitude;
        return prev + diff * 0.1;
      });
    }, 50);
    return () => clearInterval(interval);
  }, [altitude]);

  const rotation = (displayAltitude % 1000) * 0.36;
  const thousands = Math.floor(displayAltitude / 1000);

  return (
    <div className="relative w-48 h-48 bg-card rounded-full border-4 border-primary shadow-glow flex items-center justify-center">
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/10 to-transparent" />
      
      {/* Center display */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
        <div className="text-4xl font-bold text-foreground tabular-nums">
          {Math.round(displayAltitude)}
        </div>
        <div className="text-xs text-muted-foreground font-medium">FEET</div>
      </div>

      {/* Rotating dial */}
      <svg className="absolute inset-0 w-full h-full" style={{ transform: `rotate(${rotation}deg)` }}>
        {Array.from({ length: 10 }).map((_, i) => (
          <line
            key={i}
            x1="50%"
            y1="10%"
            x2="50%"
            y2="15%"
            stroke="hsl(var(--primary))"
            strokeWidth={i % 5 === 0 ? "3" : "1.5"}
            opacity={i % 5 === 0 ? "1" : "0.5"}
            style={{ transformOrigin: "50% 50%", transform: `rotate(${i * 36}deg)` }}
          />
        ))}
      </svg>

      {/* Target indicator */}
      {targetAltitude && (
        <div className="absolute top-2 right-2 text-xs text-warning font-bold bg-warning/20 px-2 py-1 rounded">
          TGT: {targetAltitude}
        </div>
      )}
    </div>
  );
};
