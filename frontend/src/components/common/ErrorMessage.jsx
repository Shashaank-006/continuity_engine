import { AlertCircle, RefreshCw } from "lucide-react";
import Button from "./Button";

export default function ErrorMessage({
  title = "Unable to load data",
  message,
  onRetry,
}) {
  if (!message) return null;

  return (
    <div className="alert alert-error" role="alert">
      <AlertCircle size={18} className="alert-icon" />
      <div className="alert-content">
        <div className="alert-title">{title}</div>
        <div>{message}</div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw size={13} />
          Retry
        </Button>
      )}
    </div>
  );
}
