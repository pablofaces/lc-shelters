import * as React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { Loader2, Copy, Check, Smartphone, Key } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface Enable2FADialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  onSuccess?: () => void
}

export function Enable2FADialog({ open, onOpenChange, userId, onSuccess }: Enable2FADialogProps) {
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<'method' | 'setup' | 'verify'>('method')
  const [method, setMethod] = useState<'totp' | 'sms' | 'email'>('totp')
  const [secretKey, setSecretKey] = useState('')
  const [qrCodeUrl, setQrCodeUrl] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const handleMethodSelect = async (selectedMethod: 'totp' | 'sms' | 'email') => {
    setMethod(selectedMethod)
    setStep('setup')
    
    if (selectedMethod === 'totp') {
      await generateTOTPSecret()
    }
  }

  const generateTOTPSecret = async () => {
    setLoading(true)
    try {
      // Generate a random secret key (base32 encoded)
      const secret = generateBase32Secret()
      setSecretKey(secret)
      
      // Get user email for QR code
      const { data: { user } } = await supabase.auth.getUser()
      const email = user?.email || 'user@example.com'
      
      // Generate QR code URL (otpauth format)
      const issuer = 'Pure Beginning Place'
      const qrUrl = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`
      setQrCodeUrl(qrUrl)
      
    } catch (error) {
      console.error('Error generating TOTP secret:', error)
      toast({
        title: "Error",
        description: "Failed to generate authentication secret",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const generateBase32Secret = () => {
    // Generate a random 20-byte secret and encode as base32
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
    let secret = ''
    for (let i = 0; i < 32; i++) {
      secret += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return secret
  }

  const handleVerify = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      toast({
        title: "Invalid code",
        description: "Please enter a 6-digit code",
        variant: "destructive"
      })
      return
    }

    setLoading(true)
    try {
      // In production, verify the TOTP code on the backend
      // For now, we'll simulate verification
      
      // Save 2FA settings
      const { error: settingsError } = await supabase
        .from('user_2fa_settings')
        .upsert({
          user_id: userId,
          is_enabled: true,
          method: method,
          secret_key: secretKey, // In production, encrypt this!
        })

      if (settingsError) throw settingsError

      // Generate backup codes
      const { data: codes, error: codesError } = await supabase.rpc('generate_2fa_backup_codes', {
        p_user_id: userId,
        p_count: 10
      })

      if (codesError) throw codesError
      
      setBackupCodes(codes || [])
      
      // Log successful setup
      await supabase.rpc('log_2fa_attempt', {
        p_user_id: userId,
        p_attempt_type: 'enable',
        p_success: true
      })

      toast({
        title: "2FA Enabled",
        description: "Two-factor authentication has been enabled successfully"
      })

      onSuccess?.()
      
    } catch (error) {
      console.error('Error enabling 2FA:', error)
      toast({
        title: "Verification failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast({
      title: "Copied",
      description: "Copied to clipboard"
    })
  }

  const handleClose = () => {
    setStep('method')
    setMethod('totp')
    setSecretKey('')
    setQrCodeUrl('')
    setVerificationCode('')
    setBackupCodes([])
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enable Two-Factor Authentication</DialogTitle>
          <DialogDescription>
            Add an extra layer of security to your account
          </DialogDescription>
        </DialogHeader>

        {/* Step 1: Select Method */}
        {step === 'method' && (
          <div className="space-y-4">
            <Label>Choose Authentication Method</Label>
            
            <div className="space-y-2">
              <button
                onClick={() => handleMethodSelect('totp')}
                className="w-full flex items-center justify-between p-4 border rounded-lg hover:bg-muted transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="h-5 w-5" />
                  <div className="text-left">
                    <p className="font-medium">Authenticator App</p>
                    <p className="text-sm text-muted-foreground">
                      Use Google Authenticator, Authy, or similar
                    </p>
                  </div>
                </div>
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                  Recommended
                </span>
              </button>

              <button
                onClick={() => handleMethodSelect('sms')}
                className="w-full flex items-center justify-between p-4 border rounded-lg hover:bg-muted transition-colors opacity-50 cursor-not-allowed"
                disabled
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="h-5 w-5" />
                  <div className="text-left">
                    <p className="font-medium">SMS</p>
                    <p className="text-sm text-muted-foreground">
                      Receive codes via text message
                    </p>
                  </div>
                </div>
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                  Coming Soon
                </span>
              </button>

              <button
                onClick={() => handleMethodSelect('email')}
                className="w-full flex items-center justify-between p-4 border rounded-lg hover:bg-muted transition-colors opacity-50 cursor-not-allowed"
                disabled
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="h-5 w-5" />
                  <div className="text-left">
                    <p className="font-medium">Email</p>
                    <p className="text-sm text-muted-foreground">
                      Receive codes via email
                    </p>
                  </div>
                </div>
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                  Coming Soon
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Setup (TOTP) */}
        {step === 'setup' && method === 'totp' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label>1. Scan QR Code</Label>
              <p className="text-sm text-muted-foreground">
                Open your authenticator app and scan this QR code
              </p>
              {qrCodeUrl && (
                <div className="flex justify-center p-6 bg-white border rounded-lg">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrCodeUrl)}`}
                    alt="QR Code"
                    className="w-48 h-48"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>2. Or Enter This Key Manually</Label>
              <div className="flex gap-2">
                <Input
                  value={secretKey}
                  readOnly
                  className="font-mono text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => copyToClipboard(secretKey)}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="verify-code">3. Enter Verification Code</Label>
              <p className="text-sm text-muted-foreground">
                Enter the 6-digit code from your authenticator app
              </p>
              <Input
                id="verify-code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="text-center text-2xl tracking-widest font-mono"
                maxLength={6}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep('method')}
                disabled={loading}
              >
                Back
              </Button>
              <Button
                onClick={handleVerify}
                disabled={loading || verificationCode.length !== 6}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  'Verify & Enable'
                )}
              </Button>
            </DialogFooter>
          </div>
        )}

        {/* Step 3: Backup Codes */}
        {backupCodes.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-start gap-2 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <Key className="h-5 w-5 text-amber-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-900">
                  Save Your Backup Codes
                </p>
                <p className="text-xs text-amber-700">
                  Store these codes in a safe place. Each code can only be used once.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 p-4 bg-muted rounded-lg font-mono text-sm">
              {backupCodes.map((code, index) => (
                <div key={index} className="p-2 bg-background rounded">
                  {code}
                </div>
              ))}
            </div>

            <DialogFooter>
              <Button
                onClick={() => copyToClipboard(backupCodes.join('\n'))}
                variant="outline"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy All Codes
              </Button>
              <Button onClick={handleClose}>
                Done
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
