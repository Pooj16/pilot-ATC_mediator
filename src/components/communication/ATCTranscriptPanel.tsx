import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { Radio } from "lucide-react";

interface Communication {
  id: string;
  timestamp: string;
  transcript: string;
  callsign: string | null;
  confidence: number | null;
  extracted_action: string | null;
  is_instruction?: boolean | null;
  extracted_altitude?: number | null;
  extracted_heading?: number | null;
  extracted_airspeed?: number | null;
}

export const ATCTranscriptPanel = () => {
  const [communications, setCommunications] = useState<Communication[]>([]);

  useEffect(() => {
    fetchCommunications();

    const channel = supabase
      .channel('atc-transcripts')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'communication_log'
        },
        (payload) => {
          const newComm = payload.new as Communication;
          // Add if it's marked as instruction OR has extracted parameters (fallback heuristic)
          if (newComm.is_instruction || newComm.extracted_altitude !== null) {
            setCommunications((prev) => [newComm, ...prev].slice(0, 25));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchCommunications = async () => {
    // Try to fetch with is_instruction=true first
    let { data, error } = await supabase
      .from("communication_log")
      .select("*")
      .eq("is_instruction", true)
      .order("timestamp", { ascending: false })
      .limit(25);

    // Fallback: if no results, fetch entries with extracted parameters (likely ATC instructions)
    if ((!data || data.length === 0) && !error) {
      console.log("No is_instruction=true found, using fallback heuristic");
      const fallbackResult = await supabase
        .from("communication_log")
        .select("*")
        .not("extracted_altitude", "is", null)
        .order("timestamp", { ascending: false })
        .limit(25);
      
      data = fallbackResult.data;
      error = fallbackResult.error;
    }

    if (data && !error) {
      setCommunications(data);
    }
  };

  return (
    <Card className="bg-card shadow-card h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-accent">
          <Radio size={20} />
          ATC Instructions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[500px] pr-4">
          <div className="space-y-3">
            {communications.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                No ATC instructions logged yet
              </div>
            ) : (
              communications.map((comm) => (
                <div
                  key={comm.id}
                  className="p-3 bg-accent/10 rounded-lg border border-accent/30 animate-slide-up"
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-mono text-sm text-accent font-bold">
                      ATC → {comm.callsign || "AIRCRAFT"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(comm.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed mb-2">
                    {comm.transcript}
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {comm.extracted_altitude && (
                      <span className="bg-blue-500/20 text-blue-300 px-2 py-1 rounded">
                        Alt: {comm.extracted_altitude}ft
                      </span>
                    )}
                    {comm.extracted_heading && (
                      <span className="bg-purple-500/20 text-purple-300 px-2 py-1 rounded">
                        Hdg: {comm.extracted_heading}°
                      </span>
                    )}
                    {comm.extracted_airspeed && (
                      <span className="bg-green-500/20 text-green-300 px-2 py-1 rounded">
                        Spd: {comm.extracted_airspeed}kts
                      </span>
                    )}
                  </div>
                  {comm.confidence && (
                    <div className="mt-1 text-xs text-muted-foreground">
                      Confidence: {(comm.confidence * 100).toFixed(0)}%
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};
