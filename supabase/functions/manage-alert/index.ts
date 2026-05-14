import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  console.log('=== MANAGE-ALERT EDGE FUNCTION CALLED ===');
  
  try {
    const { action, alertId } = await req.json();
    console.log('Action:', action, 'Alert ID:', alertId);
    
    if (!action || !alertId) {
      return new Response(
        JSON.stringify({ error: "Missing required parameters: action and alertId" }), 
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get authenticated user (optional for demo mode)
    const DEMO_USER_ID = "00000000-0000-0000-0000-000000000000";
    let userId = DEMO_USER_ID;
    
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      
      if (user && !authError) {
        userId = user.id;
      }
    }

    console.log("Processing alert action for user:", userId);

    if (action === "acknowledge") {
      const { error } = await supabase
        .from("alerts")
        .update({
          acknowledged: true,
          acknowledged_at: new Date().toISOString(),
          acknowledged_by: userId === DEMO_USER_ID ? null : userId,
        })
        .eq("id", alertId);

      if (error) {
        console.error('Error acknowledging alert:', error);
        throw error;
      }

      console.log('Alert acknowledged successfully:', alertId);

      return new Response(
        JSON.stringify({ success: true, message: "Alert acknowledged" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } else if (action === "clear") {
      const { error } = await supabase
        .from("alerts")
        .delete()
        .eq("id", alertId);

      if (error) {
        console.error('Error clearing alert:', error);
        throw error;
      }

      console.log('Alert cleared successfully:', alertId);

      return new Response(
        JSON.stringify({ success: true, message: "Alert cleared" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } else {
      return new Response(
        JSON.stringify({ error: "Invalid action. Use 'acknowledge' or 'clear'" }), 
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
