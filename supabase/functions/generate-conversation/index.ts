import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema
const inputSchema = z.object({
  callsign: z.string()
    .trim()
    .min(3, "Callsign too short")
    .max(20, "Callsign too long")
    .regex(/^[A-Z0-9\-]+$/i, "Invalid callsign format")
});

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Parse and validate input
    const body = await req.json();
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

    const { callsign } = parseResult.data;

    // Optional authentication for demo mode
    const DEMO_USER_ID = "00000000-0000-0000-0000-000000000000";
    let userId = DEMO_USER_ID;
    
    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const token = authHeader.replace('Bearer ', '');
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);

      if (user && !authError) {
        userId = user.id;
      }
    }
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log("Generating conversation for user:", userId, "callsign:", callsign);

    // Generate simulated flight data for the conversation
    const currentAltitude = 35000 + Math.floor(Math.random() * 1000 - 500);
    const currentHeading = Math.floor(Math.random() * 360);
    const currentAirspeed = 450 + Math.floor(Math.random() * 50 - 25);

    // Randomly decide if this should be a normal communication or miscommunication (50% chance each)
    const shouldIntroduceMismatch = Math.random() < 0.5;

    // Generate realistic conversation with Gemini AI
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
            content: `You are a dual-simulation AI acting as both Air Traffic Controller (ATC) and Pilot.
Generate a natural, timestamped conversation about in-flight altitude and heading instructions.
Use realistic aviation radio style with human emotions — calm, professional, but sometimes uncertain or distracted.

Current flight status:
- Callsign: ${callsign}
- Current Altitude: ${currentAltitude} feet (FL${Math.floor(currentAltitude / 100)})
- Current Heading: ${currentHeading}°
- Current Airspeed: ${currentAirspeed} knots

${shouldIntroduceMismatch ? 
  `Introduce ONE intentional communication mismatch from these types:
1. Misheard altitude (e.g., ATC says FL320, pilot reads back FL300)
2. Misheard heading (e.g., ATC says 270, pilot reads back 250)
3. Delayed or incomplete readback (e.g., pilot only confirms part of the instruction)
4. Radio interference causing partial message [static]` 
  : 
  `Generate a NORMAL, CORRECT communication where the pilot reads back EXACTLY what ATC instructed.
This is for training positive examples. The pilot should confirm the instruction accurately.`}

Output format: Return a JSON object with this exact structure:
{
  "atc_message": "Complete ATC instruction with realistic phrasing",
  "atc_timestamp": "2025-10-08T14:32:15Z",
  "pilot_message": "Complete pilot readback with potential error",
  "pilot_timestamp": "2025-10-08T14:32:18Z",
  "metadata": {
    "atc_instruction_altitude": <number or null>,
    "atc_instruction_heading": <number or null>,
    "atc_instruction_airspeed": <number or null>,
    "pilot_readback_altitude": <number or null>,
    "pilot_readback_heading": <number or null>,
    "pilot_readback_airspeed": <number or null>,
    "mismatch_type": "readback_error|mishearing|delay|interference",
    "expected_sensor_change": "Human readable description",
    "phase_of_flight": "Cruise|Climb|Descent|Approach",
    "has_interference": boolean
  }
}

Make it sound HUMAN and REALISTIC. Use phrases like:
- "Roger", "Copy that", "Affirm", "Negative", "Say again"
- Add hesitation: "Uh...", "Let me confirm..."
- Include radio callouts: "[static]", "[pause]"
- Use aviation phonetics naturally`
          },
          {
            role: "user",
            content: shouldIntroduceMismatch 
              ? "Generate one realistic ATC-Pilot exchange with an intentional mismatch for training purposes."
              : "Generate one realistic ATC-Pilot exchange where the pilot correctly reads back the instruction."
          }
        ],
        response_format: { type: "json_object" }
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errorText);
      throw new Error("AI conversation generation failed");
    }

    const aiData = await aiResponse.json();
    
    // Extract and clean the content, handling markdown code fences
    let contentToParse = aiData.choices[0].message.content;
    
    // Strip markdown code fences if present
    if (contentToParse.trim().startsWith('```')) {
      const lines = contentToParse.split('\n');
      // Remove first line (```json or ```)
      lines.shift();
      // Remove last line (```) if present
      if (lines[lines.length - 1].trim() === '```') {
        lines.pop();
      }
      contentToParse = lines.join('\n').trim();
    }
    
    let conversation = JSON.parse(contentToParse);
    
    // Handle case where AI returns an array instead of an object
    if (Array.isArray(conversation)) {
      conversation = conversation[0];
    }

    console.log("Generated conversation:", conversation);

    // Insert ATC message with user_id
    const { error: atcError } = await supabase
      .from("communication_log")
      .insert({
        transcript: conversation.atc_message,
        callsign,
        user_id: userId,
        confidence: 0.95,
        extracted_altitude: conversation.metadata.atc_instruction_altitude,
        extracted_heading: conversation.metadata.atc_instruction_heading,
        extracted_airspeed: conversation.metadata.atc_instruction_airspeed,
        extracted_action: "instruction",
        is_instruction: true,
        timestamp: conversation.atc_timestamp,
      });

    if (atcError) throw atcError;

    // Wait a moment to simulate real-time
    await new Promise(resolve => setTimeout(resolve, 500));

    // Insert Pilot message with user_id
    const { error: pilotError } = await supabase
      .from("communication_log")
      .insert({
        transcript: conversation.pilot_message,
        callsign,
        user_id: userId,
        confidence: conversation.metadata.has_interference ? 0.75 : 0.92,
        extracted_altitude: conversation.metadata.pilot_readback_altitude,
        extracted_heading: conversation.metadata.pilot_readback_heading,
        extracted_airspeed: conversation.metadata.pilot_readback_airspeed,
        extracted_action: "readback",
        is_instruction: false,
        timestamp: conversation.pilot_timestamp,
      });

    if (pilotError) throw pilotError;

    // Generate alerts based on mismatches with user_id
    const alerts = [];

    // Check altitude mismatch
    if (conversation.metadata.atc_instruction_altitude && 
        conversation.metadata.pilot_readback_altitude &&
        conversation.metadata.atc_instruction_altitude !== conversation.metadata.pilot_readback_altitude) {
      alerts.push({
        user_id: userId,
        rule_triggered: "Readback Error - Altitude",
        severity: "red",
        payload: {
          atc_instruction: `FL${Math.floor(conversation.metadata.atc_instruction_altitude / 100)}`,
          pilot_readback: `FL${Math.floor(conversation.metadata.pilot_readback_altitude / 100)}`,
          mismatch_type: conversation.metadata.mismatch_type,
          current_altitude: `FL${Math.floor(currentAltitude / 100)}`
        }
      });
    }

    // Check heading mismatch
    if (conversation.metadata.atc_instruction_heading && 
        conversation.metadata.pilot_readback_heading &&
        conversation.metadata.atc_instruction_heading !== conversation.metadata.pilot_readback_heading) {
      alerts.push({
        user_id: userId,
        rule_triggered: "Readback Error - Heading",
        severity: "amber",
        payload: {
          atc_instruction: `${conversation.metadata.atc_instruction_heading}°`,
          pilot_readback: `${conversation.metadata.pilot_readback_heading}°`,
          mismatch_type: conversation.metadata.mismatch_type,
          current_heading: `${currentHeading}°`
        }
      });
    }

    // Insert alerts if any
    if (alerts.length > 0) {
      await supabase.from("alerts").insert(alerts);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        conversation,
        alerts_generated: alerts.length
      }),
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