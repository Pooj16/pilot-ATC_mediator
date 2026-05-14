import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { FlightData } from "@/types";

export const useFlightData = (callsign: string) => {
    const [flightData, setFlightData] = useState<FlightData>({
        altitude: 35000,
        heading: 270,
        airspeed: 450,
        callsign,
    });

    const storeFlightData = useCallback(async (data: FlightData) => {
        // Replace hardcoded DEMO_USER_ID with auth user
        const { data: { session } } = await supabase.auth.getSession();
        const userId = session?.user.id || "00000000-0000-0000-0000-000000000000";

        const { error } = await supabase
            .from("flight_data_replay")
            .insert({
                callsign: data.callsign,
                altitude: Math.round(data.altitude),
                heading: Math.round(data.heading),
                airspeed: Math.round(data.airspeed),
                timestamp: new Date().toISOString(),
                user_id: userId,
            });

        if (error) {
            console.error("Error storing flight data:", error);
        }
    }, []);

    useEffect(() => {
        // Initial data store
        const initialData = {
            altitude: 35000,
            heading: 270,
            airspeed: 450,
            callsign,
        };
        storeFlightData(initialData);

        const interval = setInterval(async () => {
            setFlightData((prev) => {
                const newData = {
                    altitude: Math.max(10000, Math.min(41000, prev.altitude + (Math.random() - 0.5) * 100)),
                    heading: (prev.heading + (Math.random() - 0.5) * 5 + 360) % 360,
                    airspeed: Math.max(250, Math.min(500, prev.airspeed + (Math.random() - 0.5) * 20)),
                    callsign,
                };

                // Asynchronously store new data
                storeFlightData(newData);
                return newData;
            });
        }, 2000);

        return () => clearInterval(interval);
    }, [callsign, storeFlightData]);

    return { flightData };
};
