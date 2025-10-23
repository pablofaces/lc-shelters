
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface ShowErrorProps {
  message: string;
  title?: string;
}

export function ShowError({ message, title = "Error" }: ShowErrorProps) {
  return (
    <Alert variant="default" className="w-full border-gray-100">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Error: {title}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
