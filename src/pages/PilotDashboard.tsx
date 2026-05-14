import { useEffect, useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Plane, Activity } from "lucide-react";
import { EnhancedAltitudeGauge } from "@/components/enhanced/EnhancedAltitudeGauge";
import { EnhancedHeadingCompass } from "@/components/enhanced/EnhancedHeadingCompass";
import { EnhancedAirspeedIndicator } from "@/components/enhanced/EnhancedAirspeedIndicator";
import { AlertCard } from "@/components/AlertCard";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ConversationSimulator } from "@/components/simulation/ConversationSimulator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SimulationAnalytics } from "@/components/analytics/SimulationAnalytics";
import { VoiceController } from "@/components/voice/VoiceController";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAlerts } from "@/hooks/useAlerts";
import { useFlightData } from "@/hooks/useFlightData";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

export default function PilotDashboard() {
  const { toast } = useToast();
  const [callsign] = useState<string>("N747XY");
  const [currentTime, setCurrentTime] = useState(new Date());

  const { alerts, isLoading: alertsLoading, acknowledgeAlert } = useAlerts();
  const { flightData } = useFlightData(callsign);

  const [alertAudio] = useState(() => {
    const audio = new Audio();
    // Create a more prominent beep sound
    audio.src = "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMHG2y57+idUQ0PVqzn77BdGAg+ltryxnMpBSl+zPLaizsIHGS37OihUxENT6Xh8LVhGwc4kdfy0H0uBSl+zPLaizsIHGS37OihUxENT6Xh8LVhGwc4kdfy0H0uBSl+zPLaizsIHGS37OihUxENT6Xh8LVhGwc4kdfy0H0uBSl+zPLaizsIHGS37OihUxENT6Xh8LVhGwc4kdfy0H0uBQ==";
    audio.volume = 0.8;
    return audio;
  });

  // Watch for new alerts to play audio and toast
  useEffect(() => {
    const channel = supabase
      .channel("pilot-alerts-effects")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "alerts",
        },
        (payload) => {
          const newAlert = payload.new as any;

          // Play alert beep sound
          alertAudio.currentTime = 0;
          alertAudio.play().catch((err) => console.error("Audio play failed:", err));

          // Show toast notification
          toast({
            title: "⚠️ ALERT TRIGGERED",
            description: newAlert.rule_triggered,
            variant: "destructive",
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [alertAudio, toast]);

  useEffect(() => {
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timeInterval);
  }, []);

  const unacknowledgedAlerts = useMemo(
    () => alerts.filter((a) => !a.acknowledged),
    [alerts]
  );

  return (
    <div className="min-h-screen bg-background scanline">
      {/* Avionics Header */}
      <header className="border-b border-cyan-500/30 bg-slate-950/60 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Badge variant="default" className="flex items-center gap-2 px-4 py-2 bg-cyan-500/20 text-cyan-400 border-cyan-500/50 glass">
                <Plane size={18} className="animate-pulse-glow" />
                <span className="font-mono text-lg">{callsign}</span>
              </Badge>
              <div className="flex items-center gap-2 text-green-400 font-mono text-sm">
                <Activity size={16} className="animate-pulse" />
                <span>SYSTEM ACTIVE</span>
              </div>
            </div>
            <div className="text-cyan-400 font-mono text-sm">
              {currentTime.toUTCString()}
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 space-y-4">
        {/* Critical Alerts Banner */}
        {unacknowledgedAlerts.length > 0 && (
          <div className="p-4 bg-red-950/40 border-2 border-red-500/50 rounded-lg backdrop-blur-xl animate-pulse shadow-glow-destructive glass">
            <div className="flex items-center gap-2 text-red-400 font-bold font-mono">
              <AlertTriangle size={20} className="animate-bounce" />
              {unacknowledgedAlerts.length} CRITICAL ALERT{unacknowledgedAlerts.length > 1 ? 'S' : ''} - IMMEDIATE ATTENTION REQUIRED
            </div>
          </div>
        )}

        {/* Main Avionics Display */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Flight Instruments */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="glass border-cyan-500/30">
              <CardHeader className="border-b border-cyan-500/20">
                <CardTitle className="text-cyan-400 font-mono text-sm flex items-center gap-2">
                  <Activity size={16} className="text-cyan-500" />
                  PRIMARY FLIGHT DISPLAY
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-3 gap-4">
                  <div className="flex justify-center transition-transform hover:scale-105 duration-500">
                    <EnhancedAltitudeGauge altitude={flightData.altitude} targetAltitude={35000} />
                  </div>
                  <div className="flex justify-center transition-transform hover:scale-105 duration-500">
                    <EnhancedHeadingCompass heading={flightData.heading} targetHeading={270} />
                  </div>
                  <div className="flex justify-center transition-transform hover:scale-105 duration-500">
                    <EnhancedAirspeedIndicator airspeed={flightData.airspeed} targetAirspeed={450} />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tabs for different views */}
            <Tabs defaultValue="communication" className="w-full">
              <TabsList className="grid w-full grid-cols-3 glass">
                <TabsTrigger value="communication" className="data-[state=active]:bg-primary/20">Communication</TabsTrigger>
                <TabsTrigger value="analytics" className="data-[state=active]:bg-primary/20">Analytics</TabsTrigger>
                <TabsTrigger value="simulation" className="data-[state=active]:bg-primary/20">Simulation</TabsTrigger>
              </TabsList>

              <TabsContent value="communication" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="glass-primary p-1 rounded-xl">
                    <VoiceController callsign={callsign} role="pilot" />
                  </div>
                  <div className="glass-accent p-1 rounded-xl">
                    <VoiceController callsign={callsign} role="atc" />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="analytics">
                <div className="glass p-4 rounded-xl">
                  <SimulationAnalytics flightData={flightData} alerts={alerts} />
                </div>
              </TabsContent>

              <TabsContent value="simulation">
                <div className="glass p-4 rounded-xl">
                  <ConversationSimulator callsign={callsign} />
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Alerts Panel */}
          <div className="space-y-4">
            <Card className="glass border-amber-500/30">
              <CardHeader className="border-b border-amber-500/20">
                <CardTitle className="text-amber-400 font-mono text-sm flex items-center gap-2">
                  <AlertTriangle size={16} className="text-amber-500" />
                  SYSTEM ALERTS
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[calc(100vh-280px)]">
                  <div className="space-y-2 p-4">
                    {alerts.length === 0 && !alertsLoading ? (
                      <div className="text-center text-green-400 py-8 font-mono text-sm animate-pulse">
                        ✓ ALL SYSTEMS NOMINAL
                      </div>
                    ) : (
                      alerts.map((alert) => (
                        <div key={alert.id} className="transition-all hover:translate-x-1 duration-300">
                          <AlertCard
                            id={alert.id}
                            severity={alert.severity}
                            rule={alert.rule_triggered}
                            payload={alert.payload}
                            acknowledged={alert.acknowledged}
                            timestamp={alert.timestamp}
                            onAcknowledge={() => acknowledgeAlert(alert.id)}
                          />
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
