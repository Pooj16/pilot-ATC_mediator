import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Plane, Shield, Radio, Activity } from "lucide-react";

export default function Index() {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        // Redirect based on role from user_roles table
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .single()
          .then(({ data }) => {
            if (data?.role === "atc") {
              navigate("/atc/dashboard");
            } else {
              navigate("/pilot/dashboard");
            }
          });
      }
    });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-accent/10" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iZ3JpZCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNIDQwIDAgTCAwIDAgMCA0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJoc2woMjEwIDEwMCUgNDUlIC8gMC4xKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-20" />
        
        <div className="container mx-auto px-4 py-20 relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="flex justify-center mb-8">
              <Plane className="w-20 h-20 text-primary animate-pulse-glow" />
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-r from-primary via-accent to-primary-glow bg-clip-text text-transparent animate-slide-up">
              Aviation Safety Platform
            </h1>
            
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
              Advanced voice-driven anomaly detection for pilots and air traffic control
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
              <Button 
                size="lg" 
                onClick={() => navigate("/auth")}
                className="shadow-glow hover:shadow-glow-accent transition-all"
              >
                Get Started
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => navigate("/auth")}
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="container mx-auto px-4 py-20">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 text-foreground">
          Built for Safety-Critical Operations
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <div className="bg-card p-6 rounded-xl border border-primary/20 shadow-card hover:shadow-glow transition-all">
            <div className="bg-primary/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Radio className="text-primary" size={24} />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">Live Voice Monitoring</h3>
            <p className="text-muted-foreground">
              Real-time transcription of ATC communications with high-accuracy speech recognition
            </p>
          </div>

          <div className="bg-card p-6 rounded-xl border border-accent/20 shadow-card hover:shadow-glow-accent transition-all">
            <div className="bg-accent/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Activity className="text-accent" size={24} />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">Flight Data Streaming</h3>
            <p className="text-muted-foreground">
              Continuous monitoring of altitude, heading, airspeed, and position data
            </p>
          </div>

          <div className="bg-card p-6 rounded-xl border border-warning/20 shadow-card hover:shadow-glow transition-all">
            <div className="bg-warning/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Shield className="text-warning" size={24} />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">Anomaly Detection</h3>
            <p className="text-muted-foreground">
              Rule-based alerts when flight parameters deviate from ATC instructions
            </p>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="container mx-auto px-4 py-20">
        <div className="bg-gradient-cockpit rounded-2xl p-12 text-center border border-primary/30 shadow-card">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Ready to Enhance Flight Safety?
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-2xl mx-auto">
            Join pilots and air traffic controllers using cutting-edge technology to prevent incidents
          </p>
          <Button 
            size="lg"
            onClick={() => navigate("/auth")}
            className="shadow-glow hover:shadow-glow-accent transition-all"
          >
            Start Monitoring Now
          </Button>
        </div>
      </div>
    </div>
  );
}
