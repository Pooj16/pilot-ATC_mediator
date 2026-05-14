import { useEffect, useState } from "react";

interface EnhancedHeadingCompassProps {
  heading: number;
  targetHeading?: number;
}

export const EnhancedHeadingCompass = ({ heading, targetHeading }: EnhancedHeadingCompassProps) => {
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

  // Calculate deviation status
  const getDeviationColor = () => {
    if (!targetHeading) return "hsl(var(--accent))";
    let deviation = Math.abs(displayHeading - targetHeading);
    if (deviation > 180) deviation = 360 - deviation;
    if (deviation < 5) return "hsl(142, 76%, 36%)"; // Green
    if (deviation < 15) return "hsl(48, 96%, 53%)"; // Amber
    return "hsl(var(--destructive))"; // Red
  };

  const borderColor = getDeviationColor();
  const cardinalPoints = ["N", "E", "S", "W"];

  return (
    <div className="relative w-48 h-48 bg-card/90 backdrop-blur-sm rounded-full border-4 flex items-center justify-center overflow-hidden" style={{ 
      borderColor,
      boxShadow: `var(--shadow-instrument), 0 0 0 1px ${borderColor}40`
    }}>
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-accent/5 via-transparent to-accent/10" />
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-transparent to-black/20" />
      
      {/* Center display */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
        <div className="text-4xl font-bold text-foreground tabular-nums">
          {Math.round(displayHeading).toString().padStart(3, '0')}°
        </div>
        <div className="text-xs text-muted-foreground font-medium">HEADING</div>
      </div>

      {/* Rotating compass rose */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ transform: `rotate(${-displayHeading}deg)` }}>
        {cardinalPoints.map((point, i) => (
          <g key={point}>
            <text
              x="50%"
              y="18%"
              textAnchor="middle"
              fill={borderColor}
              fontSize="16"
              fontWeight="bold"
              style={{ transformOrigin: "50% 50%", transform: `rotate(${i * 90}deg)` }}
            >
              {point}
            </text>
          </g>
        ))}
        
        {/* Degree markers at intercardinal points */}
        {[45, 135, 225, 315].map((deg, i) => (
          <text
            key={deg}
            x="50%"
            y="18%"
            textAnchor="middle"
            fill={borderColor}
            fontSize="10"
            fontWeight="normal"
            opacity="0.6"
            style={{ transformOrigin: "50% 50%", transform: `rotate(${deg}deg)` }}
          >
            {deg}
          </text>
        ))}
      </svg>

      {/* Fixed aircraft symbol */}
      <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-r-[10px] border-b-[18px] border-l-transparent border-r-transparent z-20" style={{ 
        borderBottomColor: borderColor,
        filter: `drop-shadow(0 0 8px ${borderColor})`
      }} />

    </div>
  );
};
