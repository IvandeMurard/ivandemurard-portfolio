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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      link_clicks: {
        Row: {
          created_at: string
          href: string
          id: string
          kind: string
          label: string
          page: string | null
          referrer: string | null
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          href: string
          id?: string
          kind: string
          label: string
          page?: string | null
          referrer?: string | null
          session_id?: string | null
        }
        Update: {
          created_at?: string
          href?: string
          id?: string
          kind?: string
          label?: string
          page?: string | null
          referrer?: string | null
          session_id?: string | null
        }
        Relationships: []
      }
      mcp_calls: {
        Row: {
          created_at: string
          id: string
          ok: boolean
          tool: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ok: boolean
          tool: string
        }
        Update: {
          created_at?: string
          id?: string
          ok?: boolean
          tool?: string
        }
        Relationships: []
      }
      mcp_events: {
        Row: {
          created_at: string
          id: string
          slug: string | null
          tool: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          slug?: string | null
          tool: string
        }
        Update: {
          created_at?: string
          id?: string
          slug?: string | null
          tool?: string
        }
        Relationships: []
      }
      rose_events: {
        Row: {
          booking_source: string | null
          created_at: string
          id: string
          kind: string
          label_or_question: string | null
          listen_entry: string | null
          listen_source: string | null
          outcome: string | null
          path: string
          request_id: string | null
          section_id: string | null
          session_id: string
          target_path: string | null
          used_chip: boolean
        }
        ComputedFields: never
        Insert: {
          booking_source?: string | null
          created_at?: string
          id?: string
          kind: string
          label_or_question?: string | null
          listen_entry?: string | null
          listen_source?: string | null
          outcome?: string | null
          path: string
          request_id?: string | null
          section_id?: string | null
          session_id: string
          target_path?: string | null
          used_chip?: boolean
        }
        Update: {
          booking_source?: string | null
          created_at?: string
          id?: string
          kind?: string
          label_or_question?: string | null
          listen_entry?: string | null
          listen_source?: string | null
          outcome?: string | null
          path?: string
          request_id?: string | null
          section_id?: string | null
          session_id?: string
          target_path?: string | null
          used_chip?: boolean
        }
        Relationships: []
      }
      rose_listen_usage: {
        Row: {
          cached: boolean
          chars: number
          created_at: string
          id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          cached?: boolean
          chars?: number
          created_at?: string
          id?: string
          session_id: string
        }
        Update: {
          cached?: boolean
          chars?: number
          created_at?: string
          id?: string
          session_id?: string
        }
        Relationships: []
      }
      rose_sessions: {
        Row: {
          booking_clicked: boolean
          created_at: string
          id: string
          intent: string | null
          page: string | null
          referrer: string | null
          session_id: string | null
          transcript: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          booking_clicked?: boolean
          created_at?: string
          id?: string
          intent?: string | null
          page?: string | null
          referrer?: string | null
          session_id?: string | null
          transcript?: NonNullable<Json>
        }
        Update: {
          booking_clicked?: boolean
          created_at?: string
          id?: string
          intent?: string | null
          page?: string | null
          referrer?: string | null
          session_id?: string | null
          transcript?: NonNullable<Json>
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_mcp_metrics: { Args: { days_window?: number }; Returns: Json }
      get_rose_metrics: { Args: { days_window?: number }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      log_mcp_call: {
        Args: { _slug?: string; _tool: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
