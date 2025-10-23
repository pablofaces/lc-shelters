export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          changes: Json | null
          created_at: string | null
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: unknown
          project_id: string | null
          tenant_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changes?: Json | null
          created_at?: string | null
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: unknown
          project_id?: string | null
          tenant_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changes?: Json | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: unknown
          project_id?: string | null
          tenant_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      bus_stop_refs: {
        Row: {
          active: boolean | null
          created_at: string | null
          id: string
          lat: number | null
          lng: number | null
          locality: string
          notes: string | null
          priority: number | null
          street_name: string
          tenant_id: string
          tm_ref: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          locality: string
          notes?: string | null
          priority?: number | null
          street_name: string
          tenant_id: string
          tm_ref: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          locality?: string
          notes?: string | null
          priority?: number | null
          street_name?: string
          tenant_id?: string
          tm_ref?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bus_stop_refs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      document_versions: {
        Row: {
          archived: boolean | null
          created_at: string | null
          document_id: string
          file_path: string
          file_size_bytes: number
          id: string
          replaced_reason: string | null
          uploaded_by: string
          version_number: number
        }
        Insert: {
          archived?: boolean | null
          created_at?: string | null
          document_id: string
          file_path: string
          file_size_bytes: number
          id?: string
          replaced_reason?: string | null
          uploaded_by: string
          version_number: number
        }
        Update: {
          archived?: boolean | null
          created_at?: string | null
          document_id?: string
          file_path?: string
          file_size_bytes?: number
          id?: string
          replaced_reason?: string | null
          uploaded_by?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          category: string
          created_at: string | null
          file_name: string
          file_path: string
          file_size_bytes: number
          id: string
          metadata: Json | null
          mime_type: string
          project_id: string
          replaced_by: string | null
          tenant_id: string
          upload_status: string | null
          uploaded_by: string
          version_number: number | null
          virus_scan_status: string | null
        }
        Insert: {
          category: string
          created_at?: string | null
          file_name: string
          file_path: string
          file_size_bytes: number
          id?: string
          metadata?: Json | null
          mime_type: string
          project_id: string
          replaced_by?: string | null
          tenant_id: string
          upload_status?: string | null
          uploaded_by: string
          version_number?: number | null
          virus_scan_status?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          file_name?: string
          file_path?: string
          file_size_bytes?: number
          id?: string
          metadata?: Json | null
          mime_type?: string
          project_id?: string
          replaced_by?: string | null
          tenant_id?: string
          upload_status?: string | null
          uploaded_by?: string
          version_number?: number | null
          virus_scan_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_replaced_by_fkey"
            columns: ["replaced_by"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      failed_jobs: {
        Row: {
          created_at: string | null
          error_message: string | null
          id: string
          job_type: string
          max_retries: number | null
          next_retry_at: string | null
          payload: Json
          resolved: boolean | null
          resolved_at: string | null
          retry_count: number | null
          stack_trace: string | null
        }
        Insert: {
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_type: string
          max_retries?: number | null
          next_retry_at?: string | null
          payload: Json
          resolved?: boolean | null
          resolved_at?: string | null
          retry_count?: number | null
          stack_trace?: string | null
        }
        Update: {
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_type?: string
          max_retries?: number | null
          next_retry_at?: string | null
          payload?: Json
          resolved?: boolean | null
          resolved_at?: string | null
          retry_count?: number | null
          stack_trace?: string | null
        }
        Relationships: []
      }
      invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string | null
          created_by: string
          email: string
          expires_at: string
          id: string
          role: string
          tenant_id: string
          token: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string | null
          created_by: string
          email: string
          expires_at: string
          id?: string
          role: string
          tenant_id: string
          token: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string | null
          created_by?: string
          email?: string
          expires_at?: string
          id?: string
          role?: string
          tenant_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_log: {
        Row: {
          body: string
          delivery_status: string | null
          error_message: string | null
          id: string
          project_id: string | null
          recipient_email: string
          recipient_user_id: string | null
          retry_count: number | null
          sent_at: string | null
          subject: string
          tenant_id: string | null
          type: string
        }
        Insert: {
          body: string
          delivery_status?: string | null
          error_message?: string | null
          id?: string
          project_id?: string | null
          recipient_email: string
          recipient_user_id?: string | null
          retry_count?: number | null
          sent_at?: string | null
          subject: string
          tenant_id?: string | null
          type: string
        }
        Update: {
          body?: string
          delivery_status?: string | null
          error_message?: string | null
          id?: string
          project_id?: string | null
          recipient_email?: string
          recipient_user_id?: string | null
          retry_count?: number | null
          sent_at?: string | null
          subject?: string
          tenant_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_log_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      progress_log: {
        Row: {
          changed_by: string | null
          created_at: string | null
          id: string
          notes: string | null
          project_id: string
          status_from: string | null
          status_to: string
          tenant_id: string
        }
        Insert: {
          changed_by?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          project_id: string
          status_from?: string | null
          status_to: string
          tenant_id: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          project_id?: string
          status_from?: string | null
          status_to?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "progress_log_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progress_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      project_comments: {
        Row: {
          comment_text: string
          created_at: string | null
          edited: boolean | null
          id: string
          is_internal: boolean | null
          project_id: string
          tenant_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          comment_text: string
          created_at?: string | null
          edited?: boolean | null
          id?: string
          is_internal?: boolean | null
          project_id: string
          tenant_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          comment_text?: string
          created_at?: string | null
          edited?: boolean | null
          id?: string
          is_internal?: boolean | null
          project_id?: string
          tenant_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_comments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_comments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          architect_id: string | null
          bus_stop_id: string
          completed_at: string | null
          created_at: string | null
          created_by: string
          dno_reference: string | null
          eligibility: Json | null
          id: string
          install_scheduled_date: string | null
          next_action: string | null
          status: string
          tenant_id: string
          updated_at: string | null
          version: number | null
        }
        Insert: {
          architect_id?: string | null
          bus_stop_id: string
          completed_at?: string | null
          created_at?: string | null
          created_by: string
          dno_reference?: string | null
          eligibility?: Json | null
          id?: string
          install_scheduled_date?: string | null
          next_action?: string | null
          status: string
          tenant_id: string
          updated_at?: string | null
          version?: number | null
        }
        Update: {
          architect_id?: string | null
          bus_stop_id?: string
          completed_at?: string | null
          created_at?: string | null
          created_by?: string
          dno_reference?: string | null
          eligibility?: Json | null
          id?: string
          install_scheduled_date?: string | null
          next_action?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_bus_stop_id_fkey"
            columns: ["bus_stop_id"]
            isOneToOne: false
            referencedRelation: "bus_stop_refs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      shelters: {
        Row: {
          bus_stop_id: string
          created_at: string | null
          id: string
          install_date: string
          installer_name: string | null
          maintenance_notes: string | null
          project_id: string
          serial_number: string | null
          shelter_model: string | null
          tenant_id: string
          warranty_expires_at: string | null
        }
        Insert: {
          bus_stop_id: string
          created_at?: string | null
          id?: string
          install_date: string
          installer_name?: string | null
          maintenance_notes?: string | null
          project_id: string
          serial_number?: string | null
          shelter_model?: string | null
          tenant_id: string
          warranty_expires_at?: string | null
        }
        Update: {
          bus_stop_id?: string
          created_at?: string | null
          id?: string
          install_date?: string
          installer_name?: string | null
          maintenance_notes?: string | null
          project_id?: string
          serial_number?: string | null
          shelter_model?: string | null
          tenant_id?: string
          warranty_expires_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shelters_bus_stop_id_fkey"
            columns: ["bus_stop_id"]
            isOneToOne: false
            referencedRelation: "bus_stop_refs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shelters_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shelters_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_members: {
        Row: {
          active: boolean | null
          id: string
          joined_at: string | null
          role: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          active?: boolean | null
          id?: string
          joined_at?: string | null
          role: string
          tenant_id: string
          user_id: string
        }
        Update: {
          active?: boolean | null
          id?: string
          joined_at?: string | null
          role?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_visibility: {
        Row: {
          access_level: string | null
          id: string
          observer_tenant_id: string
          target_tenant_id: string
        }
        Insert: {
          access_level?: string | null
          id?: string
          observer_tenant_id: string
          target_tenant_id: string
        }
        Update: {
          access_level?: string | null
          id?: string
          observer_tenant_id?: string
          target_tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_visibility_observer_tenant_id_fkey"
            columns: ["observer_tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_visibility_target_tenant_id_fkey"
            columns: ["target_tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          active: boolean | null
          contact_email: string
          contact_phone: string | null
          created_at: string | null
          id: string
          name: string
          region: string | null
          settings: Json | null
          type: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          contact_email: string
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          name: string
          region?: string | null
          settings?: Json | null
          type: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          contact_email?: string
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          name?: string
          region?: string | null
          settings?: Json | null
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invite: { Args: { p_token: string }; Returns: Json }
      create_invite: {
        Args: { p_email: string; p_role: string; p_tenant_id: string }
        Returns: string
      }
      grant_master_admin: { Args: never; Returns: Json }
      log_activity: {
        Args: {
          p_action: string
          p_changes?: Json
          p_entity_id?: string
          p_entity_type: string
        }
        Returns: undefined
      }
      transition_project_status: {
        Args: { p_new_status: string; p_notes?: string; p_project_id: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
