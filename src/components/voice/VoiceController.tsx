import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Radio, Volume2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface VoiceControllerProps {
  callsign: string;
  role: "pilot" | "atc";
}

export function VoiceController({ callsign, role }: VoiceControllerProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [pttMode, setPttMode] = useState(true); // Default to Push-to-Talk

  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef<string>("");
  const processingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  // Acoustic Feedback: Aviation Mic Clicks
  const playClick = (type: 'on' | 'off') => {
    const audio = new Audio();
    // Simple click/static sounds
    audio.src = type === 'on'
      ? "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMHG2y57+idUQ0PVqzn77BdGAg+ltryxnMpBSl+zPLaizsIHGS37OihUxENT6Xh8LVhGwc4kdfy0H0uBSl+zPLaizsIHGS37OihUxENT6Xh8LVhGwc4kdfy0H0uBQ=="
      : "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMHG2y57+idUQ0PVqzn77BdGAg+ltryxnMpBSl+zPLaizsIHGS37OihUxENT6Xh8LVhGwc4kdfy0H0uBSl+zPLaizsIHGS37OihUxENT6Xh8LVhGwc4kdfy0H0uBQ==";
    audio.volume = 0.2;
    audio.play().catch(() => { });
  };

  const processTranscript = async (transcribedText: string) => {
    if (!transcribedText.trim()) return;

    toast({
      title: `📝 Captured: "${transcribedText}"`,
      description: "Processing communication...",
    });

    const { data, error } = await supabase.functions.invoke("process-communication", {
      body: {
        transcript: transcribedText,
        callsign,
        isInstruction: role === "atc"
      },
    });

    if (error) {
      console.error("Error processing communication:", error);
      toast({
        title: "❌ Processing failed",
        description: error.message || "Failed to process communication",
        variant: "destructive",
      });
    } else {
      toast({
        title: "✅ Logged Successfully",
        description: `${role === "atc" ? "ATC instruction" : "Pilot readback"} analyzed`,
      });
    }
  };

  const startRecording = useCallback(async () => {
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) throw new Error("Browser not supported");

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsRecording(true);
        playClick('on');
      };

      recognition.onresult = (event: any) => {
        const transcribedText = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join("");

        setTranscript(transcribedText);
        transcriptRef.current = transcribedText;
      };

      recognition.onerror = (event: any) => {
        if (event.error !== "no-speech") {
          setIsRecording(false);
          console.error("Speech Error:", event.error);
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (e) {
      toast({ title: "Microphone Error", description: "Could not access voice services", variant: "destructive" });
    }
  }, [role, toast]);

  const stopRecording = useCallback(async () => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
      playClick('off');
      if (transcriptRef.current) {
        await processTranscript(transcriptRef.current);
      }
    }
  }, [isRecording]);

  // Keyboard support for PTT (Spacebar)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isRecording && pttMode) {
        e.preventDefault();
        startRecording();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" && isRecording && pttMode) {
        e.preventDefault();
        stopRecording();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isRecording, pttMode, startRecording, stopRecording]);

  return (
    <Card className="glass border-primary/20 overflow-hidden group">
      <CardHeader className="py-3 bg-white/5 border-b border-white/5 flex flex-row items-center justify-between">
        <CardTitle className="text-xs font-mono uppercase tracking-widest flex items-center gap-2">
          <Radio className={cn("h-4 w-4", role === "atc" ? "text-cyan-400" : "text-green-400", isRecording && "animate-pulse")} />
          VHF {role === "pilot" ? "COM 1" : "TOWER"}
        </CardTitle>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground uppercase font-mono">{pttMode ? "PTT" : "TOGGLE"}</span>
          <button
            onClick={() => setPttMode(!pttMode)}
            className="w-8 h-4 rounded-full bg-white/10 relative p-1 transition-colors"
          >
            <div className={cn("w-2 h-2 rounded-full bg-primary transition-all", pttMode ? "translate-x-0" : "translate-x-4")} />
          </button>
        </div>
      </header>
      <CardContent className="pt-6 space-y-6">
        <div className="flex flex-col items-center gap-4">
          <Button
            size="lg"
            variant={isRecording ? "destructive" : "default"}
            className={cn(
              "rounded-full w-24 h-24 shadow-2xl transition-all duration-300",
              isRecording ? "ring-4 ring-destructive/20 scale-110" : "hover:scale-105"
            )}
            onMouseDown={() => pttMode && startRecording()}
            onMouseUp={() => pttMode && stopRecording()}
            onClick={() => !pttMode && (isRecording ? stopRecording() : startRecording())}
          >
            {isRecording ? (
              <MicOff className="h-10 w-10 animate-pulse" />
            ) : (
              <Mic className="h-10 w-10" />
            )}
          </Button>
          <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
            {pttMode ? "Hold to Transmit" : "Click to Toggle"}
          </div>
        </div>

        <div className="min-h-[80px] flex items-center justify-center">
          {isRecording ? (
            <div className="flex items-center gap-1 h-8">
              {[1, 2, 3, 4, 5, 4, 3, 2, 1].map((h, i) => (
                <div
                  key={i}
                  className="w-1 bg-primary rounded-full animate-pulse"
                  style={{
                    height: `${h * 20}%`,
                    animationDelay: `${i * 100}ms`
                  }}
                />
              ))}
            </div>
          ) : transcript ? (
            <div className="w-full p-3 bg-black/40 rounded border border-white/5 font-mono text-xs animate-in fade-in slide-in-from-bottom-2">
              <div className="text-[10px] text-primary mb-1 uppercase opacity-50">Last Transmission</div>
              <div className="text-foreground leading-relaxed italic">"{transcript}"</div>
            </div>
          ) : (
            <div className="text-[10px] font-mono text-muted-foreground/30 uppercase">Radio Silent</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
