import { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];

export interface Alert {
    id: string;
    timestamp: string;
    rule_triggered: string;
    severity: "amber" | "red";
    payload: AlertPayload;
    acknowledged: boolean;
    acknowledged_at?: string;
    acknowledged_by?: string;
}

export interface AlertPayload {
    mismatch_type?: string;
    expected?: number | string;
    observed?: number | string;
    parameter?: string;
    transcript_atc?: string;
    transcript_pilot?: string;
    [key: string]: any;
}

export interface FlightData {
    altitude: number;
    heading: number;
    airspeed: number;
    latitude?: number;
    longitude?: number;
    timestamp?: string;
    callsign: string;
}

export interface CommunicationLog {
    id: string;
    timestamp: string;
    transcript: string;
    confidence: number;
    callsign: string;
    extracted_altitude?: number;
    extracted_heading?: number;
    extracted_airspeed?: number;
    is_instruction: boolean;
    user_id: string;
}
