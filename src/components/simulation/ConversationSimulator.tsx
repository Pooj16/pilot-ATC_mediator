import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Loader2, Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ConversationSimulatorProps {
  callsign: string;
}

export const ConversationSimulator = ({ callsign }: ConversationSimulatorProps) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastMetadata, setLastMetadata] = useState<any>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [conversationText, setConversationText] = useState<{ atc: string; pilot: string } | null>(null);
  const { toast } = useToast();

  const generateConversation = async () => {
    setIsGenerating(true);
    setLastMetadata(null);
    setConversationText(null);

    try {
      const { data, error } = await supabase.functions.invoke("generate-conversation", {
        body: { callsign },
      });

      if (error) throw error;

      if (data?.conversation) {
        setLastMetadata(data.conversation.metadata);
        setConversationText({
          atc: data.conversation.atc_message,
          pilot: data.conversation.pilot_message
        });
        
        setIsSpeaking(true);
        
        // Speak the messages using TTS
        const atcUtterance = new SpeechSynthesisUtterance(data.conversation.atc_message);
        atcUtterance.rate = 0.9;
        atcUtterance.pitch = 1.1;
        
        speechSynthesis.speak(atcUtterance);

        // Wait for ATC to finish, then speak pilot response
        atcUtterance.onend = () => {
          setTimeout(() => {
            const pilotUtterance = new SpeechSynthesisUtterance(data.conversation.pilot_message);
            pilotUtterance.rate = 0.9;
            pilotUtterance.pitch = 0.9;
            
            pilotUtterance.onend = () => {
              setIsSpeaking(false);
            };
            
            speechSynthesis.speak(pilotUtterance);
          }, 300);
        };

        toast({
          title: "Conversation Generated",
          description: `${data.alerts_generated} alert(s) triggered.`,
        });
      }
    } catch (error) {
      console.error("Error generating conversation:", error);
      toast({
        title: "Error",
        description: "Failed to generate conversation",
        variant: "destructive",
      });
      setIsSpeaking(false);
    } finally {
      setIsGenerating(false);
    }
  };

  const stopSpeaking = () => {
    speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  return (
    <Card className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border-purple-500/30 shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-purple-300">
          <Sparkles size={20} />
          AI Conversation Simulator
          <Badge variant="outline" className="ml-auto">
            <Radio size={12} className="mr-1" />
            Gemini
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-muted-foreground">
          Generate realistic ATC ↔ Pilot conversations with intentional mismatches for training & EDA.
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={generateConversation}
            disabled={isGenerating || isSpeaking}
            className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          >
            {isGenerating ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Generating Conversation...
              </>
            ) : (
              <>
                <Sparkles size={16} className="mr-2" />
                Generate New Conversation
              </>
            )}
          </Button>
          
          {isSpeaking && (
            <Button
              onClick={stopSpeaking}
              variant="destructive"
              className="px-6"
            >
              Stop
            </Button>
          )}
        </div>

        {conversationText && (
          <div className="p-4 bg-card/50 rounded-lg border border-border space-y-3">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-amber-400">ATC Instruction:</div>
              <div className="text-sm text-foreground/90 pl-2 border-l-2 border-amber-400">{conversationText.atc}</div>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-blue-400">Pilot Reply:</div>
              <div className="text-sm text-foreground/90 pl-2 border-l-2 border-blue-400">{conversationText.pilot}</div>
            </div>
          </div>
        )}

        {lastMetadata && (
          <div className="mt-4 p-4 bg-card/50 rounded-lg border border-border space-y-2">
            <div className="text-xs font-mono text-muted-foreground">
              Last Simulation Metadata (for EDA):
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-muted-foreground">Mismatch Type:</span>
                <Badge variant="destructive" className="ml-2 text-xs">
                  {lastMetadata.mismatch_type}
                </Badge>
              </div>
              <div>
                <span className="text-muted-foreground">Phase:</span>
                <Badge variant="outline" className="ml-2 text-xs">
                  {lastMetadata.phase_of_flight}
                </Badge>
              </div>
              <div className="col-span-2 text-xs text-amber-400">
                ATC: Alt {lastMetadata.atc_instruction_altitude || 'N/A'} | 
                Hdg {lastMetadata.atc_instruction_heading || 'N/A'}
              </div>
              <div className="col-span-2 text-xs text-blue-400">
                Pilot: Alt {lastMetadata.pilot_readback_altitude || 'N/A'} | 
                Hdg {lastMetadata.pilot_readback_heading || 'N/A'}
              </div>
              <div className="col-span-2 text-xs italic text-muted-foreground">
                {lastMetadata.expected_sensor_change}
              </div>
            </div>
          </div>
        )}

        <div className="text-xs text-muted-foreground">
          <div>✓ Metadata for rule-based analysis</div>
        </div>
      </CardContent>
    </Card>
  );
};
