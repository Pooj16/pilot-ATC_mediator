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
}

export const CommunicationLog = () => {
  const [communications, setCommunications] = useState<Communication[]>([]);

  useEffect(() => {
    fetchCommunications();

    const channel = supabase
      .channel('communication-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'communication_log'
        },
        (payload) => {
          setCommunications((prev) => [payload.new as Communication, ...prev].slice(0, 50));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchCommunications = async () => {
    const { data, error } = await supabase
      .from("communication_log")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(50);

    if (data && !error) {
      setCommunications(data);
    }
  };

  return (
    <Card className="bg-card shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Radio className="text-primary" size={20} />
          Communication Log
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-3">
            {communications.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                No communications logged yet
              </div>
            ) : (
              communications.map((comm) => (
                <div
                  key={comm.id}
                  className="p-3 bg-secondary/30 rounded-lg border border-border animate-slide-up"
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-mono text-sm text-accent font-bold">
                      {comm.callsign || "UNKNOWN"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(comm.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">
                    {comm.transcript}
                  </p>
                  {comm.confidence && (
                    <div className="mt-2 text-xs text-muted-foreground">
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
