import * as React from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, Home, ExternalLink } from "lucide-react"

export default function SurveySuccess() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle2 className="h-8 w-8 text-green-600" />
          </div>
          <CardTitle className="text-green-900">Survey Submitted Successfully!</CardTitle>
          <CardDescription>
            Your site survey has been uploaded and submitted to the council and Faces for review.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="font-medium text-green-900 mb-2">What happens next?</h4>
            <ul className="text-sm text-green-800 space-y-1">
              <li>• Survey files are securely stored</li>
              <li>• Council and Faces are notified</li>
              <li>• Survey will be reviewed for positioning</li>
              <li>• You may be contacted if additional information is needed</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => navigate('/')}
              className="flex-1"
              variant="secondary"
            >
              <Home className="h-4 w-4 mr-2" />
              Home
            </Button>
            <Button
              onClick={() => window.close()}
              className="flex-1"
              variant="secondary"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Close
            </Button>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Thank you for your professional survey work!
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
