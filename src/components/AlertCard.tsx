import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface AlertCardProps {
  id: string;
  severity: "amber" | "red";
  rule: string;
  payload: any;
  acknowledged: boolean;
  timestamp: string;
  onAcknowledge?: () => void;
}

export const AlertCard = ({
  id,
  severity,
  rule,
  payload,
  acknowledged,
  timestamp,
  onAcknowledge,
}: AlertCardProps) => {
  const { toast } = useToast();

  const handleAcknowledge = async () => {
    try {
      const { error } = await supabase.functions.invoke("manage-alert", {
        body: { action: "acknowledge", alertId: id }
      });

      if (error) throw error;

      toast({
        title: "Alert Acknowledged",
        description: "The alert has been marked as reviewed.",
      });

      onAcknowledge?.();
    } catch (error) {
      console.error("Error acknowledging alert:", error);
      toast({
        title: "Error",
        description: "Failed to acknowledge alert",
        variant: "destructive",
      });
    }
  };

  const handleClear = async () => {
    try {
      const { error } = await supabase.functions.invoke("manage-alert", {
        body: { action: "clear", alertId: id }
      });

      if (error) throw error;

      toast({
        title: "Alert Cleared",
        description: "The alert has been removed.",
      });

      onAcknowledge?.();
    } catch (error) {
      console.error("Error clearing alert:", error);
      toast({
        title: "Error",
        description: "Failed to clear alert",
        variant: "destructive",
      });
    }
  };

  const bgClass = severity === "red" 
    ? "bg-gradient-alert-red border-destructive/50" 
    : "bg-gradient-alert-amber border-warning/50";

  return (
    <Card className={`${bgClass} border-2 ${!acknowledged && "animate-alert-pulse"}`}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <AlertTriangle 
            className={severity === "red" ? "text-destructive" : "text-warning"} 
            size={20}
          />
          <span>{rule}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="text-sm text-foreground/80">
          <div className="font-medium">Details:</div>
          <div className="mt-1 space-y-1">
            {Object.entries(payload).map(([key, value]) => (
              <div key={key} className="flex justify-between">
                <span className="text-muted-foreground">{key}:</span>
                <span className="font-mono">{String(value)}</span>
              </div>
            ))}
          </div>
        </div>
        
        <div className="text-xs text-muted-foreground space-y-1">
          <div>Created: {new Date(timestamp).toLocaleString()}</div>
          {acknowledged && (
            <div>Acknowledged: {new Date(timestamp).toLocaleString()}</div>
          )}
        </div>

        <div className="flex gap-2">
          {!acknowledged ? (
            <Button 
              onClick={handleAcknowledge}
              variant="secondary" 
              size="sm"
              className="flex-1"
            >
              <CheckCircle className="mr-2" size={16} />
              Acknowledge
            </Button>
          ) : (
            <div className="text-xs text-center text-muted-foreground italic flex-1 py-2">
              ✓ Acknowledged
            </div>
          )}
          <Button 
            onClick={handleClear}
            variant="destructive" 
            size="sm"
            className="flex-1"
          >
            Clear
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
