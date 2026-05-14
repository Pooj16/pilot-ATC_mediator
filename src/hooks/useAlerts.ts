import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Alert } from "@/types";

export const useAlerts = (limit = 20) => {
    const queryClient = useQueryClient();
    const { toast } = useToast();

    const { data: alerts = [], isLoading, error } = useQuery({
        queryKey: ["alerts"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("alerts")
                .select("*")
                .order("timestamp", { ascending: false })
                .limit(limit);

            if (error) throw error;
            return data as Alert[];
        },
    });

    useEffect(() => {
        const channel = supabase
            .channel("alerts-realtime")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "alerts",
                },
                (payload) => {
                    if (payload.eventType === "INSERT") {
                        const newAlert = payload.new as Alert;

                        // Optimistically update query data
                        queryClient.setQueryData(["alerts"], (old: Alert[] = []) => [
                            newAlert,
                            ...old.slice(0, limit - 1),
                        ]);

                        // Triggers any additional side effects (like sound or toast in the component)
                    } else if (payload.eventType === "UPDATE") {
                        const updatedAlert = payload.new as Alert;
                        queryClient.setQueryData(["alerts"], (old: Alert[] = []) =>
                            old.map((alert) =>
                                alert.id === updatedAlert.id ? updatedAlert : alert
                            )
                        );
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [queryClient, limit]);

    const acknowledgeAlert = async (id: string) => {
        const { error } = await supabase
            .from("alerts")
            .update({ acknowledged: true })
            .eq("id", id);

        if (error) {
            toast({
                title: "Error",
                description: "Failed to acknowledge alert",
                variant: "destructive",
            });
            return false;
        }

        return true;
    };

    return {
        alerts,
        isLoading,
        error,
        acknowledgeAlert,
    };
};
