import * as React from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, CheckCircle, Info, MapPin } from "lucide-react"
import { PAZoningData, PAMaltaService } from "@/services/paMaltaService"

interface PAZoningInfoProps {
  zoningData: PAZoningData
  showDetails?: boolean
}

export function PAZoningInfo({ zoningData, showDetails = true }: PAZoningInfoProps) {
  const warningLevel = PAMaltaService.getWarningLevel(zoningData)
  const hasRestrictions = PAMaltaService.hasHeritageRestrictions(zoningData)

  const getAlertVariant = (): "default" => {
    // Alert only supports 'default' variant
    return 'default'
  }

  const getAlertIcon = () => {
    switch (warningLevel) {
      case 'high':
      case 'medium':
        return <AlertTriangle className="h-4 w-4" />
      case 'low':
        return <Info className="h-4 w-4" />
      default:
        return <CheckCircle className="h-4 w-4" />
    }
  }

  const getAlertTitle = () => {
    switch (warningLevel) {
      case 'high':
        return '⚠️ High Heritage Restrictions'
      case 'medium':
        return '⚠️ Heritage Restrictions Apply'
      case 'low':
        return 'ℹ️ Special Permits Required'
      default:
        return '✅ No Special Restrictions'
    }
  }

  if (!showDetails) {
    // Compact view
    return (
      <Alert variant={getAlertVariant()} className="mb-4">
        {getAlertIcon()}
        <AlertDescription>
          <strong>{getAlertTitle()}</strong>
          {hasRestrictions && (
            <div className="mt-2 text-sm">
              {zoningData.in_uca && <div>• Within UCA: {zoningData.uca_name}</div>}
              {zoningData.in_aca && <div>• Within ACA: {zoningData.aca_name}</div>}
              {zoningData.near_scheduled_property && <div>• Near Scheduled Property</div>}
            </div>
          )}
        </AlertDescription>
      </Alert>
    )
  }

  // Detailed view
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-blue-600" />
          PA Malta Planning Information
        </CardTitle>
        <CardDescription>
          Automatically checked from Malta INSPIRE Geoportal
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Development Zone */}
        {zoningData.development_zone && zoningData.development_zone !== 'Unknown' && (
          <div>
            <h4 className="font-medium text-sm mb-2">Development Zone</h4>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{zoningData.development_zone}</Badge>
              {zoningData.zone_description && (
                <span className="text-sm text-gray-600">{zoningData.zone_description}</span>
              )}
            </div>
            {zoningData.height_restriction && (
              <p className="text-sm text-gray-600 mt-1">
                Height Limit: {zoningData.height_restriction}m
              </p>
            )}
          </div>
        )}

        {/* Heritage Designations */}
        <div>
          <h4 className="font-medium text-sm mb-2">Heritage Designations</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant={zoningData.in_uca ? "default" : "outline"} className={zoningData.in_uca ? "bg-red-100 text-red-800" : ""}>
                {zoningData.in_uca ? "Within UCA" : "Not in UCA"}
              </Badge>
              {zoningData.in_uca && zoningData.uca_name && (
                <span className="text-sm text-gray-700">{zoningData.uca_name}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={zoningData.in_aca ? "default" : "outline"} className={zoningData.in_aca ? "bg-red-100 text-red-800" : ""}>
                {zoningData.in_aca ? "Within ACA" : "Not in ACA"}
              </Badge>
              {zoningData.in_aca && zoningData.aca_name && (
                <span className="text-sm text-gray-700">{zoningData.aca_name}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={zoningData.near_scheduled_property ? "default" : "outline"} className={zoningData.near_scheduled_property ? "bg-red-100 text-red-800" : ""}>
                {zoningData.near_scheduled_property ? "Near Scheduled Property" : "No Scheduled Properties Nearby"}
              </Badge>
              {zoningData.near_scheduled_property && zoningData.scheduled_distance && (
                <span className="text-sm text-gray-700">~{zoningData.scheduled_distance}m away</span>
              )}
            </div>
          </div>
        </div>

        {/* Special Permits */}
        {zoningData.special_permits.length > 0 && (
          <div>
            <h4 className="font-medium text-sm mb-2">Special Permits Required</h4>
            <ul className="space-y-1">
              {zoningData.special_permits.map((permit, index) => (
                <li key={index} className="text-sm text-gray-700 flex items-start gap-2">
                  <span className="text-orange-500 mt-0.5">•</span>
                  <span>{permit}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Checked timestamp */}
        <div className="text-xs text-gray-500 pt-2 border-t">
          Last checked: {new Date(zoningData.checked_at).toLocaleString()}
        </div>
      </CardContent>
    </Card>
  )
}
