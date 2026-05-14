import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { FlightData } from "@/types";

export interface AircraftStatus extends FlightData {
    last_updated: string;
    has_alerts: boolean;
    alert_count: number;
}

export const useActiveAircraft = () => {
    const queryClient = useQueryClient();

    const { data: aircraft = [], isLoading, error } = useQuery({
        queryKey: ["active-aircraft"],
        queryFn: async () => {
            // Get all unique callsigns with their latest data
            const { data, error } = await supabase
                .from("flight_data_replay")
                .select("*")
                .order("timestamp", { ascending: false });

            if (error) throw error;

            // Group by callsign and get the latest for each
            const latestMap = new Map<string, AircraftStatus>();

            // Also fetch unacknowledged alert counts for all aircraft
            const { data: alertCounts } = await supabase
                .from("alerts")
                .select("payload, severity")
                .eq("acknowledged", false);

            const alertMap = new Map<string, { count: number; hasCritical: boolean }>();
            alertCounts?.forEach(alert => {
                const payload = alert.payload as any;
                const callsign = payload?.callsign || "UNKNOWN";
                const current = alertMap.get(callsign) || { count: 0, hasCritical: false };
                alertMap.set(callsign, {
                    count: current.count + 1,
                    hasCritical: current.hasCritical || alert.severity === 'red'
                });
            });

            data?.forEach((row) => {
                if (!latestMap.has(row.callsign)) {
                    const stats = alertMap.get(row.callsign) || { count: 0, hasCritical: false };
                    latestMap.set(row.callsign, {
                        ...row,
                        last_updated: row.timestamp,
                        has_alerts: stats.count > 0,
                        alert_count: stats.count,
                    });
                }
            });

            return Array.from(latestMap.values());
        },
        refetchInterval: 10000, // Refresh every 10s as a fallback
    });

    useEffect(() => {
        // Subscribe to both flight data and alerts to refresh the list
        const flightChannel = supabase
            .channel("active-aircraft-monitor")
            .on(
                "postgres_changes",
                { event: "*", schema: "public", table: "flight_data_replay" },
                () => queryClient.invalidateQueries({ queryKey: ["active-aircraft"] })
            )
            .on(
                "postgres_changes",
                { event: "*", schema: "public", table: "alerts" },
                () => queryClient.invalidateQueries({ queryKey: ["active-aircraft"] })
            )
            .subscribe();

        return () => {
            supabase.removeChannel(flightChannel);
        };
    }, [queryClient]);

    return { aircraft, isLoading, error };
};
