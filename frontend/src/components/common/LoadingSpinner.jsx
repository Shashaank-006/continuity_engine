import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ label = "Loading data..." }) {
  return (
    <div className="loading-state" role="status">
      <Loader2 size={26} className="spinner" />
      <span>{label}</span>
    </div>
  );
}
