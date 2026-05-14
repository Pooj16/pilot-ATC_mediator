import { useActiveAircraft } from "@/hooks/useActiveAircraft";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plane, AlertTriangle, ArrowUpRight, TrendingUp, Radio } from "lucide-react";
import { cn } from "@/lib/utils";

export const FleetView = () => {
    const { aircraft, isLoading } = useActiveAircraft();

    if (isLoading) {
        return <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => <div key={i} className="h-24 bg-card/40 rounded-xl" />)}
        </div>;
    }

    if (aircraft.length === 0) {
        return <div className="text-center py-12 glass rounded-xl border border-border/20">
            <Plane className="mx-auto text-muted-foreground mb-3 opacity-30" size={48} />
            <p className="text-muted-foreground font-mono">NO ACTIVE FLIGHTS DETECTED</p>
        </div>;
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {aircraft.map((ac) => (
                <Card
                    key={ac.callsign}
                    className={cn(
                        "glass transition-all hover:scale-102 hover:shadow-glow-accent group relative overflow-hidden",
                        ac.has_alerts && ac.alert_count > 0 ? "border-red-500/30" : "border-border/20"
                    )}
                >
                    <CardHeader className="pb-2 border-b border-white/5 bg-white/5 group-hover:bg-primary/10 transition-colors">
                        <div className="flex justify-between items-center">
                            <CardTitle className="text-lg font-mono flex items-center gap-2">
                                <Plane size={18} className={cn("text-primary group-hover:animate-pulse", ac.has_alerts ? "text-red-400" : "text-cyan-400")} />
                                {ac.callsign}
                            </CardTitle>
                            {ac.has_alerts && (
                                <Badge variant="destructive" className="animate-pulse">
                                    <AlertTriangle size={12} className="mr-1" />
                                    {ac.alert_count} ERR
                                </Badge>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                            <div className="p-2 bg-black/30 rounded border border-white/5">
                                <span className="text-muted-foreground block mb-1 uppercase">Altitude</span>
                                <span className="text-cyan-400 text-sm font-bold">{ac.altitude.toLocaleString()} FT</span>
                            </div>
                            <div className="p-2 bg-black/30 rounded border border-white/5">
                                <span className="text-muted-foreground block mb-1 uppercase">Airspeed</span>
                                <span className="text-amber-400 text-sm font-bold">{ac.airspeed} KTS</span>
                            </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-muted-foreground py-1 border-t border-white/5 pt-2">
                            <div className="flex items-center gap-2">
                                <Radio size={12} className={cn(ac.has_alerts ? "text-red-500" : "text-green-500 animate-pulse")} />
                                <span>COMMUNICATION LINK: {ac.has_alerts ? 'WARNING' : 'STABLE'}</span>
                            </div>
                            <span className="font-mono">{new Date(ac.last_updated).toLocaleTimeString()}</span>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
};
