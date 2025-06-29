import { Settings } from "lucide-react";

export default function LoadingState() {
  return (
    <div className="text-center py-16">
      <div className="max-w-md mx-auto">
        <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
          <Settings className="text-white text-2xl h-8 w-8 animate-spin" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-3">Analyzing Your Website</h3>
        <p className="text-gray-600 mb-6">Our AI is performing a comprehensive CRO audit...</p>
        <div className="bg-gray-200 rounded-full h-2 mb-4">
          <div className="bg-primary h-2 rounded-full animate-pulse" style={{ width: "65%" }}></div>
        </div>
        <p className="text-sm text-gray-500">Estimated time remaining: 30 seconds</p>
      </div>
    </div>
  );
}
