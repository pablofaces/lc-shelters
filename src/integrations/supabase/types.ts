export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {}
    Functions: {}
    Enums: {}
    CompositeTypes: {}
  }
}

// Types will be regenerated from Supabase
// Run: npx supabase gen types typescript --project-id dmejdxjbvzltxwrafdub
