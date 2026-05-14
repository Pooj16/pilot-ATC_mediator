import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Play, Volume2 } from "lucide-react";

interface TTSControllerProps {
  callsign: string;
  role: "pilot" | "atc";
}

export const TTSController = ({ callsign, role }: TTSControllerProps) => {
  const [transcript, setTranscript] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const { toast } = useToast();

  const handleSpeak = async () => {
    if (!transcript.trim()) {
      toast({
        title: "Error",
        description: "Please enter a message",
        variant: "destructive",
      });
      return;
    }

    setIsPlaying(true);

    try {
      // Process communication through backend
      await supabase.functions.invoke("process-communication", {
        body: { 
          transcript, 
          callsign
        },
      });

      // Simulate TTS playback
      const utterance = new SpeechSynthesisUtterance(transcript);
      utterance.rate = 0.9;
      utterance.pitch = role === "atc" ? 1.1 : 0.9;
      
      utterance.onend = () => {
        setIsPlaying(false);
      };

      speechSynthesis.speak(utterance);

      toast({
        title: "Message sent",
        description: "Communication processed and transmitted",
      });

      setTranscript("");
    } catch (error) {
      console.error("Error processing communication:", error);
      toast({
        title: "Error",
        description: "Failed to process communication",
        variant: "destructive",
      });
      setIsPlaying(false);
    }
  };

  const presetMessages = role === "atc" ? [
    `${callsign}, climb and maintain flight level three five zero`,
    `${callsign}, turn left heading two seven zero`,
    `${callsign}, reduce speed to two five zero knots`,
    `${callsign}, cleared for approach runway two seven left`,
  ] : [
    "Climbing to flight level three five zero",
    "Turning left heading two seven zero",
    "Reducing to two five zero knots",
    "Roger, cleared for approach",
  ];

  return (
    <Card className="bg-card shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Volume2 size={20} />
          {role === "atc" ? "ATC" : "Pilot"} TTS Simulation
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          placeholder={`Enter ${role === "atc" ? "ATC instruction" : "pilot response"}...`}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={3}
          className="resize-none"
        />
        <div className="flex gap-2">
          <Button
            onClick={handleSpeak}
            disabled={isPlaying}
            className="flex-1"
          >
            <Play size={16} className="mr-2" />
            {isPlaying ? "Speaking..." : "Speak"}
          </Button>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Quick presets:</p>
          <div className="flex flex-wrap gap-2">
            {presetMessages.map((msg, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                onClick={() => setTranscript(msg)}
                className="text-xs"
              >
                Preset {idx + 1}
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
