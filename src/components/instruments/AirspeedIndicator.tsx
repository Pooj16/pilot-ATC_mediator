import { useEffect, useState } from "react";

interface AirspeedIndicatorProps {
  airspeed: number;
}

export const AirspeedIndicator = ({ airspeed }: AirspeedIndicatorProps) => {
  const [displaySpeed, setDisplaySpeed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setDisplaySpeed((prev) => {
        const diff = airspeed - prev;
        if (Math.abs(diff) < 1) return airspeed;
        return prev + diff * 0.1;
      });
    }, 50);
    return () => clearInterval(interval);
  }, [airspeed]);

  const needleRotation = (displaySpeed / 400) * 270 - 135;

  return (
    <div className="relative w-48 h-48 bg-card rounded-full border-4 border-primary shadow-glow flex items-center justify-center">
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/10 to-transparent" />
      
      {/* Center display */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
        <div className="text-4xl font-bold text-foreground tabular-nums">
          {Math.round(displaySpeed)}
        </div>
        <div className="text-xs text-muted-foreground font-medium">KNOTS</div>
      </div>

      {/* Dial markings */}
      <svg className="absolute inset-0 w-full h-full">
        {Array.from({ length: 9 }).map((_, i) => {
          const angle = -135 + i * 33.75;
          const speed = i * 50;
          return (
            <g key={i}>
              <line
                x1="50%"
                y1="10%"
                x2="50%"
                y2="20%"
                stroke="hsl(var(--primary))"
                strokeWidth="2"
                style={{ transformOrigin: "50% 50%", transform: `rotate(${angle}deg)` }}
              />
              <text
                x="50%"
                y="25%"
                textAnchor="middle"
                fill="hsl(var(--foreground))"
                fontSize="10"
                fontWeight="bold"
                style={{ transformOrigin: "50% 50%", transform: `rotate(${angle}deg)` }}
              >
                {speed}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Needle */}
      <div
        className="absolute top-1/2 left-1/2 w-1 h-20 bg-accent origin-bottom -translate-x-1/2 -translate-y-full rounded-full shadow-glow-accent"
        style={{ transform: `translateX(-50%) translateY(-100%) rotate(${needleRotation}deg)` }}
      />
      <div className="absolute top-1/2 left-1/2 w-3 h-3 bg-accent rounded-full -translate-x-1/2 -translate-y-1/2 shadow-glow-accent" />
    </div>
  );
};
