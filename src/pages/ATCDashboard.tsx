import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Radio, AlertTriangle, LayoutDashboard, Map as MapIcon, Plane } from "lucide-react";
import { AlertCard } from "@/components/AlertCard";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ConversationSimulator } from "@/components/simulation/ConversationSimulator";
import { useAlerts } from "@/hooks/useAlerts";
import { FleetView } from "@/components/analytics/FleetView";
import { RadarMap } from "@/components/analytics/RadarMap";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";

export default function ATCDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [userName, setUserName] = useState<string>("ATC");
  const [isConnected, setIsConnected] = useState(true);

  const { alerts, isLoading: alertsLoading, acknowledgeAlert } = useAlerts(50);

  useEffect(() => {
    checkAuth();

    const channel = supabase
      .channel("atc-alerts-effects")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "alerts",
        },
        (payload) => {
          const newAlert = payload.new as any;
          if (newAlert.severity === "red") {
            toast({
              title: "CRITICAL SAFETY ALERT",
              description: newAlert.rule_triggered,
              variant: "destructive",
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [toast]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
      return;
    }

    const { data: userRole } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .single();

    if (userRole?.role !== "atc") {
      navigate("/pilot/dashboard");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("callsign")
      .eq("id", session.user.id)
      .single();

    if (profile?.callsign) {
      setUserName(profile.callsign);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({
      title: "Logged out",
      description: "You have been successfully logged out",
    });
    navigate("/auth");
  };

  const unacknowledgedAlerts = useMemo(
    () => alerts.filter((a) => !a.acknowledged),
    [alerts]
  );

  return (
    <div className="min-h-screen bg-background scanline">
      <header className="border-b border-border/20 bg-card/40 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="flex items-center gap-2 px-3 py-2 glass">
              <Radio size={16} className="text-primary animate-pulse" />
              ATC VIEW - {userName}
            </Badge>
            {isConnected && (
              <div className="flex items-center gap-2 text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-glow" />
                Live Feed Active
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleLogout} className="hover:bg-destructive/10 hover:text-destructive transition-colors">
              <LogOut size={16} className="mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 space-y-8">
        {unacknowledgedAlerts.length > 0 && (
          <div className="p-4 bg-destructive/10 border-2 border-destructive rounded-xl animate-alert-pulse glass shadow-glow-destructive">
            <div className="flex items-center gap-3 text-destructive font-bold font-mono">
              <AlertTriangle size={24} className="animate-bounce" />
              <div className="flex-1">
                <div className="text-lg">{unacknowledgedAlerts.length} ACTIVE SAFETY ANOMALIES</div>
                <div className="text-xs font-normal opacity-80 letter tracking-tight">Immediate instruction validation required for non-compliant aircraft.</div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          <div className="xl:col-span-3 space-y-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-mono text-cyan-400 flex items-center gap-2">
                  <MapIcon size={20} />
                  LIVE RADAR TRACKING
                </h2>
                <div className="text-[10px] text-muted-foreground font-mono">SECTOR: SF-NORTHWAY-24</div>
              </div>
              <RadarMap />
            </div>

            <Tabs defaultValue="fleet" className="w-full">
              <TabsList className="bg-muted/10 border border-white/5 p-1 glass scale-100">
                <TabsTrigger value="fleet" className="flex items-center gap-2 min-w-[120px]">
                  <LayoutDashboard size={14} />
                  Fleet Overview
                </TabsTrigger>
                <TabsTrigger value="simulation" className="flex items-center gap-2 min-w-[120px]">
                  <Radio size={14} />
                  Sim Stream
                </TabsTrigger>
              </TabsList>

              <TabsContent value="fleet" className="pt-4">
                <div className="space-y-4">
                  <h2 className="text-xl font-mono text-cyan-400 flex items-center gap-2">
                    <Plane size={20} />
                    ACTIVE AIRCRAFT
                  </h2>
                  <FleetView />
                </div>
              </TabsContent>

              <TabsContent value="simulation" className="pt-4">
                <div className="glass p-6 rounded-xl border border-primary/20">
                  <ConversationSimulator callsign="ATC" />
                </div>
              </TabsContent>
            </Tabs>
          </div>

          <div className="xl:col-span-1">
            <div className="sticky top-24 space-y-4">
              <h2 className="text-xl font-mono text-amber-500 flex items-center gap-2">
                <AlertTriangle size={20} />
                SAFETY LOG
              </h2>

              <Card className="glass border-amber-500/20">
                <CardContent className="p-0">
                  <ScrollArea className="h-[calc(100vh-200px)]">
                    <div className="space-y-3 p-4">
                      {alerts.length === 0 && !alertsLoading ? (
                        <div className="text-center py-12 text-muted-foreground">
                          <div className="w-12 h-12 rounded-full border-2 border-green-500/20 flex items-center justify-center mx-auto mb-4">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                          </div>
                          <p className="text-xs uppercase tracking-widest font-mono">Operations Nominal</p>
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
    </div>
  );
}

