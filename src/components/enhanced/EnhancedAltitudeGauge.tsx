import { useEffect, useState } from "react";

interface EnhancedAltitudeGaugeProps {
  altitude: number;
  targetAltitude?: number;
}

export const EnhancedAltitudeGauge = ({ altitude, targetAltitude }: EnhancedAltitudeGaugeProps) => {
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

  // Calculate deviation status
  const getDeviationColor = () => {
    if (!targetAltitude) return "hsl(var(--primary))";
    const deviation = Math.abs(displayAltitude - targetAltitude);
    if (deviation < 100) return "hsl(142, 76%, 36%)"; // Green
    if (deviation < 300) return "hsl(48, 96%, 53%)"; // Amber
    return "hsl(var(--destructive))"; // Red
  };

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
          {Math.round(displayAltitude)}
        </div>
        <div className="text-xs text-muted-foreground font-medium">FEET</div>
      </div>

      {/* Subtle rotation indicator */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ transform: `rotate(${rotation}deg)` }}>
        <circle 
          cx="50%" 
          cy="50%" 
          r="35%" 
          fill="none" 
          stroke={borderColor} 
          strokeWidth="1"
          opacity="0.2"
          strokeDasharray="4 4"
        />
      </svg>

    </div>
  );
};
