
import { Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface ShowLoadingProps {
  message?: string;
}

export function ShowLoading({ message = "Loading..." }: ShowLoadingProps) {
  return (
    <Card className="w-full">
      <CardContent className="flex flex-col items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">{message}</p>
      </CardContent>
    </Card>
  );
}
