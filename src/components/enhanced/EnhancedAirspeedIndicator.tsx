import { useEffect, useState } from "react";

interface EnhancedAirspeedIndicatorProps {
  airspeed: number;
  targetAirspeed?: number;
}

export const EnhancedAirspeedIndicator = ({ airspeed, targetAirspeed }: EnhancedAirspeedIndicatorProps) => {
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

  // Calculate deviation status
  const getDeviationColor = () => {
    if (!targetAirspeed) return "hsl(var(--primary))";
    const deviation = Math.abs(displaySpeed - targetAirspeed);
    if (deviation < 10) return "hsl(142, 76%, 36%)"; // Green
    if (deviation < 25) return "hsl(48, 96%, 53%)"; // Amber
    return "hsl(var(--destructive))"; // Red
  };

  const needleRotation = (displaySpeed / 400) * 270 - 135;
  const borderColor = getDeviationColor();

  return (
    <div className="relative w-48 h-48 bg-card/90 backdrop-blur-sm rounded-full border-4 flex items-center justify-center overflow-hidden" style={{ 
      borderColor,
      boxShadow: `var(--shadow-instrument), 0 0 0 1px ${borderColor}40`
    }}>
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-transparent to-black/20" />
      
      {/* Center display */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
        <div className="text-4xl font-bold text-foreground tabular-nums">
          {Math.round(displaySpeed)}
        </div>
        <div className="text-xs text-muted-foreground font-medium">KNOTS</div>
      </div>

      {/* Speed markers */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        {Array.from({ length: 9 }).map((_, i) => {
          const angle = -135 + i * 33.75;
          const speed = i * 50;
          const isMainMark = i % 2 === 0;
          return (
            <text
              key={i}
              x="50%"
              y="22%"
              textAnchor="middle"
              fill={isMainMark ? borderColor : "hsl(var(--muted-foreground))"}
              fontSize={isMainMark ? "11" : "9"}
              fontWeight={isMainMark ? "bold" : "normal"}
              opacity={isMainMark ? "1" : "0.6"}
              style={{ transformOrigin: "50% 50%", transform: `rotate(${angle}deg)` }}
            >
              {speed}
            </text>
          );
        })}
      </svg>

      {/* Needle */}
      <div
        className="absolute top-1/2 left-1/2 w-1.5 h-20 origin-bottom -translate-x-1/2 -translate-y-full rounded-full"
        style={{ 
          transform: `translateX(-50%) translateY(-100%) rotate(${needleRotation}deg)`,
          background: `linear-gradient(to bottom, ${borderColor}, ${borderColor}CC)`,
          boxShadow: `0 0 8px ${borderColor}, 0 0 16px ${borderColor}80`
        }}
      />
      <div className="absolute top-1/2 left-1/2 w-4 h-4 rounded-full -translate-x-1/2 -translate-y-1/2 border-2" style={{ 
        backgroundColor: borderColor,
        borderColor: 'hsl(var(--card))',
        boxShadow: `0 0 12px ${borderColor}`
      }} />
      
    </div>
  );
};
