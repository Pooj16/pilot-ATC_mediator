import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { Radio, CheckCircle2, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Communication {
  id: string;
  timestamp: string;
  transcript: string;
  callsign: string | null;
  confidence: number | null;
  extracted_action: string | null;
  extracted_altitude: number | null;
  extracted_heading: number | null;
  extracted_airspeed: number | null;
  is_instruction: boolean | null;
}

interface ComparisonPair {
  atc: Communication | null;
  pilot: Communication | null;
  mismatches: string[];
  matches: string[];
}

export const CommunicationComparison = () => {
  const [pairs, setPairs] = useState<ComparisonPair[]>([]);

  useEffect(() => {
    fetchCommunications();

    const channel = supabase
      .channel('communication-comparison')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'communication_log'
        },
        () => {
          fetchCommunications();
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
      const comparisonPairs = buildComparisonPairs(data);
      setPairs(comparisonPairs);
    }
  };

  const buildComparisonPairs = (comms: Communication[]): ComparisonPair[] => {
    const pairs: ComparisonPair[] = [];
    const instructions = comms.filter(c => c.is_instruction);
    
    for (const instruction of instructions) {
      // Find the next pilot readback after this instruction
      const readback = comms.find(c => 
        !c.is_instruction && 
        c.timestamp > instruction.timestamp &&
        c.callsign === instruction.callsign
      );

      const { mismatches, matches } = compareParams(instruction, readback);
      
      pairs.push({
        atc: instruction,
        pilot: readback || null,
        mismatches,
        matches
      });
    }

    return pairs;
  };

  const compareParams = (atc: Communication, pilot: Communication | undefined) => {
    const mismatches: string[] = [];
    const matches: string[] = [];

    if (!pilot) {
      return { mismatches: ["No pilot readback received"], matches };
    }

    // Compare altitude
    if (atc.extracted_altitude !== null && pilot.extracted_altitude !== null) {
      const diff = Math.abs(atc.extracted_altitude - pilot.extracted_altitude);
      if (diff > 50) {
        mismatches.push(`Altitude: ATC ${atc.extracted_altitude}ft ≠ Pilot ${pilot.extracted_altitude}ft`);
      } else {
        matches.push(`Altitude: ${atc.extracted_altitude}ft ✓`);
      }
    }

    // Compare heading
    if (atc.extracted_heading !== null && pilot.extracted_heading !== null) {
      let diff = Math.abs(atc.extracted_heading - pilot.extracted_heading);
      if (diff > 180) diff = 360 - diff;
      if (diff > 5) {
        mismatches.push(`Heading: ATC ${atc.extracted_heading}° ≠ Pilot ${pilot.extracted_heading}°`);
      } else {
        matches.push(`Heading: ${atc.extracted_heading}° ✓`);
      }
    }

    // Compare airspeed
    if (atc.extracted_airspeed !== null && pilot.extracted_airspeed !== null) {
      const diff = Math.abs(atc.extracted_airspeed - pilot.extracted_airspeed);
      if (diff > 10) {
        mismatches.push(`Airspeed: ATC ${atc.extracted_airspeed}kts ≠ Pilot ${pilot.extracted_airspeed}kts`);
      } else {
        matches.push(`Airspeed: ${atc.extracted_airspeed}kts ✓`);
      }
    }

    return { mismatches, matches };
  };

  return (
    <Card className="bg-card shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Radio className="text-primary" size={20} />
          Communication Analysis
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[600px] pr-4">
          <div className="space-y-4">
            {pairs.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                No communication exchanges yet
              </div>
            ) : (
              pairs.map((pair, idx) => (
                <div
                  key={pair.atc?.id || idx}
                  className={`p-4 rounded-lg border-2 ${
                    pair.mismatches.length > 0
                      ? 'bg-red-950/30 border-red-500/50'
                      : 'bg-green-950/30 border-green-500/50'
                  }`}
                >
                  {/* Status Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {pair.mismatches.length > 0 ? (
                        <>
                          <AlertTriangle className="text-red-400" size={18} />
                          <span className="text-red-400 font-bold">MISMATCH DETECTED</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="text-green-400" size={18} />
                          <span className="text-green-400 font-bold">PARAMETERS MATCH</span>
                        </>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {pair.atc && new Date(pair.atc.timestamp).toLocaleTimeString()}
                    </span>
                  </div>

                  {/* ATC Instruction */}
                  {pair.atc && (
                    <div className="mb-3 p-3 bg-accent/10 rounded border border-accent/30">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className="bg-accent/20 text-accent border-accent/50">
                          ATC INSTRUCTION
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono">
                          {pair.atc.callsign}
                        </span>
                      </div>
                      <p className="text-sm text-foreground mb-2">
                        "{pair.atc.transcript}"
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {pair.atc.extracted_altitude && (
                          <Badge variant="secondary" className="bg-blue-500/20 text-blue-300">
                            Alt: {pair.atc.extracted_altitude}ft
                          </Badge>
                        )}
                        {pair.atc.extracted_heading && (
                          <Badge variant="secondary" className="bg-purple-500/20 text-purple-300">
                            Hdg: {pair.atc.extracted_heading}°
                          </Badge>
                        )}
                        {pair.atc.extracted_airspeed && (
                          <Badge variant="secondary" className="bg-green-500/20 text-green-300">
                            Spd: {pair.atc.extracted_airspeed}kts
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Pilot Readback */}
                  {pair.pilot ? (
                    <div className="p-3 bg-primary/10 rounded border border-primary/30">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className="bg-primary/20 text-primary border-primary/50">
                          PILOT READBACK
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(pair.pilot.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm text-foreground mb-2">
                        "{pair.pilot.transcript}"
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {pair.pilot.extracted_altitude && (
                          <Badge variant="secondary" className="bg-blue-500/20 text-blue-300">
                            Alt: {pair.pilot.extracted_altitude}ft
                          </Badge>
                        )}
                        {pair.pilot.extracted_heading && (
                          <Badge variant="secondary" className="bg-purple-500/20 text-purple-300">
                            Hdg: {pair.pilot.extracted_heading}°
                          </Badge>
                        )}
                        {pair.pilot.extracted_airspeed && (
                          <Badge variant="secondary" className="bg-green-500/20 text-green-300">
                            Spd: {pair.pilot.extracted_airspeed}kts
                          </Badge>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-muted/10 rounded border border-muted">
                      <span className="text-sm text-muted-foreground italic">
                        Awaiting pilot readback...
                      </span>
                    </div>
                  )}

                  {/* Comparison Results */}
                  <div className="mt-3 p-3 bg-background/50 rounded">
                    {pair.mismatches.length > 0 && (
                      <div className="mb-2">
                        <div className="text-xs font-bold text-red-400 mb-1">MISMATCHES:</div>
                        {pair.mismatches.map((mismatch, i) => (
                          <div key={i} className="text-xs text-red-300 flex items-center gap-2">
                            <AlertTriangle size={12} />
                            {mismatch}
                          </div>
                        ))}
                      </div>
                    )}
                    {pair.matches.length > 0 && (
                      <div>
                        <div className="text-xs font-bold text-green-400 mb-1">MATCHES:</div>
                        {pair.matches.map((match, i) => (
                          <div key={i} className="text-xs text-green-300 flex items-center gap-2">
                            <CheckCircle2 size={12} />
                            {match}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};
