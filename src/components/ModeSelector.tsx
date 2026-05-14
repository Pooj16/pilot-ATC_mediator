import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Radio, Mic } from "lucide-react";

interface ModeSelectorProps {
  mode: "simulation" | "live";
  onModeChange: (mode: "simulation" | "live") => void;
}

export const ModeSelector = ({ mode, onModeChange }: ModeSelectorProps) => {
  return (
    <Card className="bg-card shadow-card">
      <CardHeader>
        <CardTitle>Operation Mode</CardTitle>
      </CardHeader>
      <CardContent className="flex gap-4">
        <Button
          variant={mode === "simulation" ? "default" : "outline"}
          onClick={() => onModeChange("simulation")}
          className="flex-1"
        >
          <Radio className="mr-2" size={16} />
          Simulation (TTS)
        </Button>
        <Button
          variant={mode === "live" ? "default" : "outline"}
          onClick={() => onModeChange("live")}
          className="flex-1"
        >
          <Mic className="mr-2" size={16} />
          Live Communication
        </Button>
      </CardContent>
    </Card>
  );
};
