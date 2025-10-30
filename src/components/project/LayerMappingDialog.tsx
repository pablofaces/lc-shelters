import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select-radix"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Info, CheckCircle2, ArrowRight } from "lucide-react"

interface LayerMappingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  detectedLayers: string[]
  onConfirm: (mapping: Record<string, string>) => void
}

interface StandardLayer {
  key: string
  name: string
  description: string
  required: boolean
  aliases: string[]
}

const STANDARD_LAYERS: StandardLayer[] = [
  {
    key: 'pavement',
    name: 'Pavement/Footway',
    description: 'Pavement boundaries for width calculation',
    required: true,
    aliases: ['pavement', 'footway', 'footpath', 'sidewalk', 'pedestrian', 'paving']
  },
  {
    key: 'road',
    name: 'Road/Carriageway',
    description: 'Road or carriageway boundaries',
    required: true,
    aliases: ['road', 'carriageway', 'highway', 'street', 'roadway']
  },
  {
    key: 'kerb',
    name: 'Kerb',
    description: 'Kerb lines with height information',
    required: true,
    aliases: ['kerb', 'curb', 'edge', 'kerb_line', 'curb_line']
  },
  {
    key: 'tree',
    name: 'Trees',
    description: 'Tree locations (point features)',
    required: true,
    aliases: ['tree', 'trees', 'vegetation', 'planting', 'greenery']
  },
  {
    key: 'utility',
    name: 'Utilities',
    description: 'Utility locations and services',
    required: false,
    aliases: ['utility', 'utilities', 'services', 'infrastructure']
  },
  {
    key: 'building',
    name: 'Buildings',
    description: 'Building footprints',
    required: false,
    aliases: ['building', 'buildings', 'structure', 'structures']
  },
  {
    key: 'boundary',
    name: 'Boundary',
    description: 'Site or property boundaries',
    required: false,
    aliases: ['boundary', 'site', 'property', 'limit', 'extent']
  },
  {
    key: 'drainage',
    name: 'Drainage',
    description: 'Manholes, gullies, drainage pipes',
    required: false,
    aliases: ['drainage', 'drain', 'sewer', 'manhole', 'gully']
  }
]

export function LayerMappingDialog({
  open,
  onOpenChange,
  detectedLayers,
  onConfirm
}: LayerMappingDialogProps) {
  const [mapping, setMapping] = React.useState<Record<string, string>>({})
  const [autoMapped, setAutoMapped] = React.useState<string[]>([])

  // Auto-map layers on mount
  React.useEffect(() => {
    if (detectedLayers.length === 0) return

    const newMapping: Record<string, string> = {}
    const mapped: string[] = []

    STANDARD_LAYERS.forEach(standardLayer => {
      // Try to find a matching layer
      const match = detectedLayers.find(detectedLayer => {
        const normalized = detectedLayer.toLowerCase().trim()
        return standardLayer.aliases.some(alias => 
          normalized.includes(alias) || alias.includes(normalized)
        )
      })

      if (match) {
        newMapping[standardLayer.key] = match
        mapped.push(standardLayer.key)
      }
    })

    setMapping(newMapping)
    setAutoMapped(mapped)
  }, [detectedLayers])

  const handleMappingChange = (standardKey: string, detectedLayer: string) => {
    setMapping(prev => ({
      ...prev,
      [standardKey]: detectedLayer
    }))
  }

  const requiredMapped = STANDARD_LAYERS
    .filter(l => l.required)
    .every(l => mapping[l.key])

  const mappedCount = Object.keys(mapping).length
  const totalRequired = STANDARD_LAYERS.filter(l => l.required).length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Map Your GIS Layers</DialogTitle>
          <DialogDescription>
            We detected {detectedLayers.length} layers in your file. 
            Map them to our standard layer names for automatic data extraction.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Auto-mapping success message */}
          {autoMapped.length > 0 && (
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-900">
                <strong>{autoMapped.length} layers auto-mapped!</strong> Review and adjust if needed.
              </AlertDescription>
            </Alert>
          )}

          {/* Progress indicator */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium">
              Mapping Progress: {mappedCount} / {STANDARD_LAYERS.length} layers
            </span>
            <Badge variant={requiredMapped ? "default" : "outline"}>
              {mappedCount} of {totalRequired} required
            </Badge>
          </div>

          {/* Mapping interface */}
          <div className="space-y-4">
            {STANDARD_LAYERS.map(standardLayer => (
              <div
                key={standardLayer.key}
                className={`p-4 border rounded-lg ${
                  standardLayer.required && !mapping[standardLayer.key]
                    ? 'border-red-200 bg-red-50'
                    : mapping[standardLayer.key]
                    ? 'border-green-200 bg-green-50'
                    : 'border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Label className="font-semibold">
                        {standardLayer.name}
                      </Label>
                      {standardLayer.required && (
                        <Badge variant="outline" className="text-xs">Required</Badge>
                      )}
                      {autoMapped.includes(standardLayer.key) && (
                        <Badge variant="default" className="text-xs bg-green-600">
                          Auto-mapped
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {standardLayer.description}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      <strong>Common names:</strong> {standardLayer.aliases.join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    <Select
                      value={mapping[standardLayer.key] || ''}
                      onValueChange={(value) => handleMappingChange(standardLayer.key, value)}
                    >
                      <SelectTrigger className="w-[200px]">
                        <SelectValue placeholder="Select layer..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">
                          <span className="text-muted-foreground">None / Skip</span>
                        </SelectItem>
                        {detectedLayers.map(layer => (
                          <SelectItem key={layer} value={layer}>
                            {layer}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Unmapped layers warning */}
          {detectedLayers.length > mappedCount && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <strong>{detectedLayers.length - mappedCount} layers</strong> in your file are not mapped. 
                They will be ignored during extraction.
              </AlertDescription>
            </Alert>
          )}

          {/* Missing required layers warning */}
          {!requiredMapped && (
            <Alert className="bg-amber-50 border-amber-200">
              <Info className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-900">
                Please map all required layers to continue. Missing layers will result in incomplete data extraction.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={() => {
              // Filter out "none" selections
              const finalMapping = Object.entries(mapping)
                .filter(([_, value]) => value && value !== '__none__')
                .reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {})
              
              onConfirm(finalMapping)
              onOpenChange(false)
            }}
            disabled={!requiredMapped}
          >
            Confirm Mapping & Extract Data
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
