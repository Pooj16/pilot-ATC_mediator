import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema
const inputSchema = z.object({
  transcript: z.string()
    .trim()
    .min(1, "Transcript required")
    .max(5000, "Transcript too long")
    .regex(/^[\w\s.,!?'\-():]+$/, "Invalid characters in transcript"),
  callsign: z.string()
    .trim()
    .min(3, "Callsign too short")
    .max(20, "Callsign too long")
    .regex(/^[A-Z0-9\-]+$/i, "Invalid callsign format"),
  isInstruction: z.boolean().optional().default(false)
});

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  console.log('=== PROCESS-COMMUNICATION EDGE FUNCTION CALLED ===');
  
  try {
    // Parse and validate input
    const body = await req.json();
    console.log('Request body:', body);
    
    const parseResult = inputSchema.safeParse(body);
    
    if (!parseResult.success) {
      console.error("Input validation failed:", parseResult.error.issues);
      return new Response(
        JSON.stringify({ 
          error: "Invalid input", 
          details: parseResult.error.issues 
        }), 
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    const { transcript, callsign, isInstruction } = parseResult.data;
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY")!;
    
    // Get user from JWT token (optional for demo mode)
    const DEMO_USER_ID = "00000000-0000-0000-0000-000000000000";
    let userId = DEMO_USER_ID;
    
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const token = authHeader.replace("Bearer ", "");
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      
      if (user && !authError) {
        userId = user.id;
      }
    }

    console.log("Processing communication for user:", userId, "callsign:", callsign);

    // Use Lovable AI to extract aviation parameters from transcript
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: "You are an aviation communication parser. Extract flight parameters from ATC instructions. Respond ONLY with JSON."
          },
          {
            role: "user",
            content: `Extract parameters from: "${transcript}"`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "extract_flight_params",
            description: "Extract flight parameters from ATC communication",
            parameters: {
              type: "object",
              properties: {
                altitude: { type: "integer", description: "Target altitude in feet" },
                heading: { type: "integer", description: "Target heading in degrees" },
                airspeed: { type: "integer", description: "Target airspeed in knots" },
                action: { type: "string", description: "Action requested (climb, descend, turn, etc.)" }
              }
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "extract_flight_params" } }
      }),
    });

    if (!aiResponse.ok) {
      console.error("AI gateway error:", aiResponse.status);
      throw new Error("AI processing failed");
    }

    const aiData = await aiResponse.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    const extracted = toolCall ? JSON.parse(toolCall.function.arguments) : {};

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Store in communication_log with extracted parameters and user_id
    const { data: commLog, error: commError } = await supabase
      .from("communication_log")
      .insert({
        transcript,
        callsign,
        user_id: userId,
        confidence: 0.95,
        extracted_altitude: extracted.altitude || null,
        extracted_heading: extracted.heading || null,
        extracted_airspeed: extracted.airspeed || null,
        extracted_action: extracted.action || null,
        is_instruction: isInstruction,
      })
      .select()
      .single();

    if (commError) throw commError;

    // Check for mismatches if this is a pilot readback
    if (!isInstruction) {
      // Get the most recent ATC instruction for this callsign - with fallback heuristic
      let { data: recentInstruction } = await supabase
        .from("communication_log")
        .select("*")
        .eq("callsign", callsign)
        .eq("is_instruction", true)
        .order("timestamp", { ascending: false })
        .limit(1)
        .single();

      // Fallback: If no instruction found with is_instruction=true, 
      // look for recent communications with extracted parameters (likely ATC instructions)
      if (!recentInstruction) {
        console.log('No instruction with is_instruction=true found, using fallback heuristic');
        const { data: fallbackInstructions } = await supabase
          .from("communication_log")
          .select("*")
          .eq("callsign", callsign)
          .not("extracted_altitude", "is", null)
          .order("timestamp", { ascending: false })
          .limit(1)
          .single();
        
        if (fallbackInstructions) {
          console.log('Found ATC instruction using fallback heuristic:', fallbackInstructions);
          recentInstruction = fallbackInstructions;
        }
      }

      if (recentInstruction) {
        // Check for parameter mismatches
        const mismatches = [];
        
        if (recentInstruction.extracted_altitude && extracted.altitude) {
          const altDiff = Math.abs(recentInstruction.extracted_altitude - extracted.altitude);
          if (altDiff >= 50) { // Alert on ANY mismatch >= 50ft for flight safety
            mismatches.push(`Altitude mismatch: ATC instructed ${recentInstruction.extracted_altitude}ft, pilot read back ${extracted.altitude}ft`);
          }
        }
        
        if (recentInstruction.extracted_heading !== null && extracted.heading !== null) {
          let headingDiff = Math.abs(recentInstruction.extracted_heading - extracted.heading);
          if (headingDiff > 180) headingDiff = 360 - headingDiff;
          if (headingDiff >= 5) { // Alert on ANY mismatch >= 5° for flight safety
            mismatches.push(`Heading mismatch: ATC instructed ${recentInstruction.extracted_heading}°, pilot read back ${extracted.heading}°`);
          }
        }
        
        if (recentInstruction.extracted_airspeed && extracted.airspeed) {
          const speedDiff = Math.abs(recentInstruction.extracted_airspeed - extracted.airspeed);
          if (speedDiff >= 10) { // Alert on ANY mismatch >= 10kts for flight safety
            mismatches.push(`Airspeed mismatch: ATC instructed ${recentInstruction.extracted_airspeed}kts, pilot read back ${extracted.airspeed}kts`);
          }
        }

        // Generate alert if mismatches found
        if (mismatches.length > 0) {
          const severity = mismatches.some(m => m.includes('Altitude')) ? 'red' : 'amber';
          
          console.log('MISMATCH DETECTED - Generating alert:', {
            severity,
            mismatches,
            callsign,
            userId
          });
          
          const { data: alertData, error: alertError } = await supabase
            .from("alerts")
            .insert({
              user_id: userId,
              severity,
              rule_triggered: "Communication Readback Mismatch",
              payload: {
                callsign,
                atc_instruction: recentInstruction.transcript,
                pilot_readback: transcript,
                mismatches,
                atc_params: {
                  altitude: recentInstruction.extracted_altitude,
                  heading: recentInstruction.extracted_heading,
                  airspeed: recentInstruction.extracted_airspeed
                },
                pilot_params: {
                  altitude: extracted.altitude,
                  heading: extracted.heading,
                  airspeed: extracted.airspeed
                }
              },
              acknowledged: false
            })
            .select()
            .single();

          if (alertError) {
            console.error('Failed to create alert:', alertError);
          } else {
            console.log('Alert created successfully:', alertData);
          }
        } else {
          console.log('No mismatches detected - parameters match within tolerance');
        }
      }
    }

    console.log(`Communication logged successfully. ${isInstruction ? 'ATC instruction' : 'Pilot readback'} processed.`);

    return new Response(
      JSON.stringify({ success: true, extracted, commLog }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});