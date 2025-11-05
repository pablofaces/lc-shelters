// Enhanced User Profile Types

export type UserTitle = 'Mr' | 'Ms' | 'Mrs' | 'Dr' | 'Eng' | 'Prof' | 'Hon'

export type PreferredContactMethod = 'email' | 'mobile' | 'phone'

export type LanguagePreference = 'en' | 'mt' | 'it'

export interface EnhancedUserProfile {
  user_id: string
  tenant_id: string
  tenant_name: string
  
  // Basic Info
  email: string
  title?: UserTitle
  first_name: string
  last_name: string
  role: string
  
  // Contact Information
  mobile_number?: string
  mobile_country_code: string
  mobile_verified: boolean
  mobile_verified_at?: string
  office_phone?: string
  secondary_email?: string
  
  // Professional Information
  job_title?: string
  department?: string
  office_location?: string
  start_date?: string
  
  // Profile
  profile_photo_url?: string
  bio?: string
  
  // Preferences
  preferred_contact_method: PreferredContactMethod
  best_contact_time?: string
  language_preference: LanguagePreference
  timezone: string
  
  // System
  active: boolean
  last_login?: string
  created_at: string
  updated_at: string
}

export interface UpdateUserProfileParams {
  user_id: string
  title?: UserTitle
  first_name?: string
  last_name?: string
  mobile_number?: string
  mobile_country_code?: string
  office_phone?: string
  secondary_email?: string
  job_title?: string
  department?: string
  office_location?: string
  bio?: string
  preferred_contact_method?: PreferredContactMethod
  best_contact_time?: string
  language_preference?: LanguagePreference
  timezone?: string
}

export interface TenantMemberSummary {
  user_id: string
  email: string
  title?: UserTitle
  first_name: string
  last_name: string
  role: string
  mobile_number?: string
  mobile_country_code: string
  mobile_verified: boolean
  office_phone?: string
  job_title?: string
  department?: string
  active: boolean
  last_login?: string
  created_at: string
}

// Helper functions
export function formatFullName(profile: EnhancedUserProfile | TenantMemberSummary): string {
  const parts = []
  if (profile.title) parts.push(profile.title)
  if (profile.first_name) parts.push(profile.first_name)
  if (profile.last_name) parts.push(profile.last_name)
  return parts.join(' ')
}

export function formatMobileNumber(countryCode: string, number?: string): string {
  if (!number) return 'Not set'
  return `${countryCode} ${number}`
}

export function getContactMethodLabel(method: PreferredContactMethod): string {
  switch (method) {
    case 'email':
      return 'Email'
    case 'mobile':
      return 'Mobile Phone'
    case 'phone':
      return 'Office Phone'
  }
}

export function getLanguageLabel(lang: LanguagePreference): string {
  switch (lang) {
    case 'en':
      return 'English'
    case 'mt':
      return 'Maltese'
    case 'it':
      return 'Italian'
  }
}

// Constants
export const USER_TITLES: { value: UserTitle; label: string }[] = [
  { value: 'Mr', label: 'Mr' },
  { value: 'Ms', label: 'Ms' },
  { value: 'Mrs', label: 'Mrs' },
  { value: 'Dr', label: 'Dr' },
  { value: 'Eng', label: 'Eng' },
  { value: 'Prof', label: 'Prof' },
  { value: 'Hon', label: 'Hon' }
]

export const CONTACT_METHODS: { value: PreferredContactMethod; label: string; icon: string }[] = [
  { value: 'email', label: 'Email', icon: '📧' },
  { value: 'mobile', label: 'Mobile Phone', icon: '📱' },
  { value: 'phone', label: 'Office Phone', icon: '☎️' }
]

export const LANGUAGES: { value: LanguagePreference; label: string; flag: string }[] = [
  { value: 'en', label: 'English', flag: '🇬🇧' },
  { value: 'mt', label: 'Maltese', flag: '🇲🇹' },
  { value: 'it', label: 'Italian', flag: '🇮🇹' }
]

export const COUNTRY_CODES = [
  { value: '+356', label: 'Malta (+356)', flag: '🇲🇹' },
  { value: '+44', label: 'UK (+44)', flag: '🇬🇧' },
  { value: '+39', label: 'Italy (+39)', flag: '🇮🇹' },
  { value: '+1', label: 'USA/Canada (+1)', flag: '🇺🇸' },
  { value: '+49', label: 'Germany (+49)', flag: '🇩🇪' },
  { value: '+33', label: 'France (+33)', flag: '🇫🇷' },
  { value: '+34', label: 'Spain (+34)', flag: '🇪🇸' }
]
