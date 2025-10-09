import { Settings } from "lucide-react";

export default function LoadingState() {
  return (
    <div className="text-center py-16">
      <div className="max-w-md mx-auto">
        <div className="w-16 h-16 cro-gradient rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse glow-effect">
          <Settings className="text-primary-foreground text-2xl h-8 w-8 animate-spin" />
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-3">Analyzing Your Website</h3>
        <p className="text-muted-foreground mb-6">Our AI is performing a comprehensive CRO audit...</p>
        <div className="bg-secondary rounded-full h-2 mb-4">
          <div className="cro-gradient h-2 rounded-full animate-pulse" style={{ width: "65%" }}></div>
        </div>
        <p className="text-sm text-muted-foreground">Estimated time remaining: 30 seconds</p>
      </div>
    </div>
  );
}
