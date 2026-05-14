import { useEffect, useState } from "react";

interface HeadingCompassProps {
  heading: number;
  targetHeading?: number;
}

export const HeadingCompass = ({ heading, targetHeading }: HeadingCompassProps) => {
  const [displayHeading, setDisplayHeading] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setDisplayHeading((prev) => {
        let diff = heading - prev;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        if (Math.abs(diff) < 1) return heading;
        return (prev + diff * 0.1 + 360) % 360;
      });
    }, 50);
    return () => clearInterval(interval);
  }, [heading]);

  const cardinalPoints = ["N", "E", "S", "W"];

  return (
    <div className="relative w-48 h-48 bg-card rounded-full border-4 border-primary shadow-glow flex items-center justify-center">
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-accent/10 to-transparent" />
      
      {/* Center display */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
        <div className="text-4xl font-bold text-foreground tabular-nums">
          {Math.round(displayHeading).toString().padStart(3, '0')}°
        </div>
        <div className="text-xs text-muted-foreground font-medium">HEADING</div>
      </div>

      {/* Rotating compass rose */}
      <svg className="absolute inset-0 w-full h-full" style={{ transform: `rotate(${-displayHeading}deg)` }}>
        {/* Cardinal directions */}
        {cardinalPoints.map((point, i) => (
          <g key={point}>
            <text
              x="50%"
              y="18%"
              textAnchor="middle"
              fill="hsl(var(--accent))"
              fontSize="14"
              fontWeight="bold"
              style={{ transformOrigin: "50% 50%", transform: `rotate(${i * 90}deg)` }}
            >
              {point}
            </text>
          </g>
        ))}
        
        {/* Tick marks */}
        {Array.from({ length: 36 }).map((_, i) => (
          <line
            key={i}
            x1="50%"
            y1="10%"
            x2="50%"
            y2={i % 9 === 0 ? "18%" : "13%"}
            stroke="hsl(var(--primary))"
            strokeWidth={i % 9 === 0 ? "2" : "1"}
            opacity={i % 9 === 0 ? "1" : "0.5"}
            style={{ transformOrigin: "50% 50%", transform: `rotate(${i * 10}deg)` }}
          />
        ))}
      </svg>

      {/* Fixed aircraft symbol */}
      <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-r-[8px] border-b-[16px] border-l-transparent border-r-transparent border-b-accent z-20" />

      {/* Target indicator */}
      {targetHeading !== undefined && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-warning font-bold bg-warning/20 px-2 py-1 rounded">
          TGT: {Math.round(targetHeading).toString().padStart(3, '0')}°
        </div>
      )}
    </div>
  );
};
