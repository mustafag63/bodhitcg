
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "categories": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"id": string,"image_path": string | null,"name_en": string,"name_nl": string,"parent_id": string | null,"position": number,"rule": string | null,"rule_option_id": string | null,"show_in_menu": boolean,"show_on_home": boolean,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"id"?: string,"image_path"?: string | null,"name_en"?: string,"name_nl": string,"parent_id"?: string | null,"position"?: number,"rule"?: string | null,"rule_option_id"?: string | null,"show_in_menu"?: boolean,"show_on_home"?: boolean,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"id"?: string,"image_path"?: string | null,"name_en"?: string,"name_nl"?: string,"parent_id"?: string | null,"position"?: number,"rule"?: string | null,"rule_option_id"?: string | null,"show_in_menu"?: boolean,"show_on_home"?: boolean,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "categories_rule_option_id_fkey"
      columns: ["rule_option_id"]
isOneToOne: false
      referencedRelation: "list_options"
      referencedColumns: ["id"]
    }
                  ]
                },"footer_columns": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"id": string,"position": number,"title_en": string,"title_nl": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"id"?: string,"position"?: number,"title_en"?: string,"title_nl"?: string
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"id"?: string,"position"?: number,"title_en"?: string,"title_nl"?: string
                  }
                  Relationships: [
                    
                  ]
                },"footer_links": {
                  Row: {
                    "column_id": string,"created_at": string,"deleted_at": string | null,"id": string,"label_en": string,"label_nl": string,"link": NonNullable<Json>,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "column_id": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"label_en"?: string,"label_nl": string,"link": NonNullable<Json>,"position"?: number
                  }
                  Update: {
                    "column_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"label_en"?: string,"label_nl"?: string,"link"?: NonNullable<Json>,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "footer_links_column_id_fkey"
      columns: ["column_id"]
isOneToOne: false
      referencedRelation: "footer_columns"
      referencedColumns: ["id"]
    }
                  ]
                },"hero_slides": {
                  Row: {
                    "active": boolean,"button_en": string,"button_nl": string,"created_at": string,"deleted_at": string | null,"id": string,"image_path": string | null,"link": NonNullable<Json>,"position": number,"subtitle_en": string,"subtitle_nl": string,"title_en": string,"title_nl": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"button_en"?: string,"button_nl"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"image_path"?: string | null,"link"?: NonNullable<Json>,"position"?: number,"subtitle_en"?: string,"subtitle_nl"?: string,"title_en"?: string,"title_nl"?: string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"button_en"?: string,"button_nl"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"image_path"?: string | null,"link"?: NonNullable<Json>,"position"?: number,"subtitle_en"?: string,"subtitle_nl"?: string,"title_en"?: string,"title_nl"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"home_sections": {
                  Row: {
                    "active": boolean,"body_en": Json | null,"body_nl": Json | null,"button_en": string,"button_nl": string,"created_at": string,"deleted_at": string | null,"id": string,"image_path": string | null,"link": NonNullable<Json>,"position": number,"title_en": string,"title_nl": string,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"body_en"?: Json | null,"body_nl"?: Json | null,"button_en"?: string,"button_nl"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"image_path"?: string | null,"link"?: NonNullable<Json>,"position"?: number,"title_en"?: string,"title_nl"?: string,"type": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"body_en"?: Json | null,"body_nl"?: Json | null,"button_en"?: string,"button_nl"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"image_path"?: string | null,"link"?: NonNullable<Json>,"position"?: number,"title_en"?: string,"title_nl"?: string,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"jersey_badges": {
                  Row: {
                    "badge_id": string,"jersey_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "badge_id": string,"jersey_id": string
                  }
                  Update: {
                    "badge_id"?: string,"jersey_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "jersey_badges_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "list_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "jersey_badges_jersey_id_fkey"
      columns: ["jersey_id"]
isOneToOne: false
      referencedRelation: "jerseys"
      referencedColumns: ["id"]
    }
                  ]
                },"jersey_categories": {
                  Row: {
                    "category_id": string,"jersey_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"jersey_id": string
                  }
                  Update: {
                    "category_id"?: string,"jersey_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "jersey_categories_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "jersey_categories_jersey_id_fkey"
      columns: ["jersey_id"]
isOneToOne: false
      referencedRelation: "jerseys"
      referencedColumns: ["id"]
    }
                  ]
                },"jersey_images": {
                  Row: {
                    "created_at": string,"height": number,"id": string,"jersey_id": string,"position": number,"preview_path": string | null,"storage_path": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"height": number,"id"?: string,"jersey_id": string,"position"?: number,"preview_path"?: string | null,"storage_path": string,"width": number
                  }
                  Update: {
                    "created_at"?: string,"height"?: number,"id"?: string,"jersey_id"?: string,"position"?: number,"preview_path"?: string | null,"storage_path"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "jersey_images_jersey_id_fkey"
      columns: ["jersey_id"]
isOneToOne: false
      referencedRelation: "jerseys"
      referencedColumns: ["id"]
    }
                  ]
                },"jerseys": {
                  Row: {
                    "club_id": string,"condition_id": string | null,"condition_notes_en": string,"condition_notes_nl": string,"created_at": string,"deleted_at": string | null,"description_en": string,"description_nl": string,"featured": boolean,"id": string,"is_retro": boolean,"player_name": string | null,"player_number": string | null,"price_eur": number | null,"sale_price_eur": number | null,"season_id": string | null,"size_id": string | null,"slug": string,"status": string,"type_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "club_id": string,"condition_id"?: string | null,"condition_notes_en"?: string,"condition_notes_nl"?: string,"created_at"?: string,"deleted_at"?: string | null,"description_en"?: string,"description_nl"?: string,"featured"?: boolean,"id"?: string,"is_retro"?: boolean,"player_name"?: string | null,"player_number"?: string | null,"price_eur"?: number | null,"sale_price_eur"?: number | null,"season_id"?: string | null,"size_id"?: string | null,"slug": string,"status"?: string,"type_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "club_id"?: string,"condition_id"?: string | null,"condition_notes_en"?: string,"condition_notes_nl"?: string,"created_at"?: string,"deleted_at"?: string | null,"description_en"?: string,"description_nl"?: string,"featured"?: boolean,"id"?: string,"is_retro"?: boolean,"player_name"?: string | null,"player_number"?: string | null,"price_eur"?: number | null,"sale_price_eur"?: number | null,"season_id"?: string | null,"size_id"?: string | null,"slug"?: string,"status"?: string,"type_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "jerseys_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "jerseys_condition_id_fkey"
      columns: ["condition_id"]
isOneToOne: false
      referencedRelation: "list_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "jerseys_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "list_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "jerseys_size_id_fkey"
      columns: ["size_id"]
isOneToOne: false
      referencedRelation: "list_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "jerseys_type_id_fkey"
      columns: ["type_id"]
isOneToOne: false
      referencedRelation: "list_options"
      referencedColumns: ["id"]
    }
                  ]
                },"list_options": {
                  Row: {
                    "color": string | null,"created_at": string,"deleted_at": string | null,"id": string,"list": string,"name_en": string,"name_nl": string,"position": number,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"list": string,"name_en"?: string,"name_nl": string,"position"?: number,"slug": string
                  }
                  Update: {
                    "color"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"list"?: string,"name_en"?: string,"name_nl"?: string,"position"?: number,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"login_attempts": {
                  Row: {
                    "created_at": string,"id": number,"ip_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"ip_hash": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"ip_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"menu_items": {
                  Row: {
                    "active": boolean,"created_at": string,"deleted_at": string | null,"id": string,"label_en": string,"label_nl": string,"link": NonNullable<Json>,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"label_en"?: string,"label_nl": string,"link": NonNullable<Json>,"position"?: number
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"label_en"?: string,"label_nl"?: string,"link"?: NonNullable<Json>,"position"?: number
                  }
                  Relationships: [
                    
                  ]
                },"pages": {
                  Row: {
                    "active": boolean,"body_en": Json | null,"body_nl": Json | null,"created_at": string,"deleted_at": string | null,"id": string,"meta_description_en": string,"meta_description_nl": string,"meta_title_en": string,"meta_title_nl": string,"og_image_path": string | null,"slug": string,"system_key": string | null,"title_en": string,"title_nl": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"body_en"?: Json | null,"body_nl"?: Json | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"meta_description_en"?: string,"meta_description_nl"?: string,"meta_title_en"?: string,"meta_title_nl"?: string,"og_image_path"?: string | null,"slug": string,"system_key"?: string | null,"title_en"?: string,"title_nl": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"body_en"?: Json | null,"body_nl"?: Json | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"meta_description_en"?: string,"meta_description_nl"?: string,"meta_title_en"?: string,"meta_title_nl"?: string,"og_image_path"?: string | null,"slug"?: string,"system_key"?: string | null,"title_en"?: string,"title_nl"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_settings": {
                  Row: {
                    "accent_color": string,"announcement_active": boolean,"announcement_en": string,"announcement_nl": string,"copyright_en": string,"copyright_nl": string,"default_og_image_path": string | null,"display_font": string,"email": string,"favicon_path": string | null,"footer_contact_en": string,"footer_contact_nl": string,"id": boolean,"instagram_handle": string,"logo_path": string | null,"message_template_en": string,"message_template_nl": string,"new_in_days": number,"site_name": string,"social_links": NonNullable<Json>,"updated_at": string,"whatsapp_number": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accent_color"?: string,"announcement_active"?: boolean,"announcement_en"?: string,"announcement_nl"?: string,"copyright_en"?: string,"copyright_nl"?: string,"default_og_image_path"?: string | null,"display_font"?: string,"email"?: string,"favicon_path"?: string | null,"footer_contact_en"?: string,"footer_contact_nl"?: string,"id"?: boolean,"instagram_handle"?: string,"logo_path"?: string | null,"message_template_en"?: string,"message_template_nl"?: string,"new_in_days"?: number,"site_name"?: string,"social_links"?: NonNullable<Json>,"updated_at"?: string,"whatsapp_number"?: string
                  }
                  Update: {
                    "accent_color"?: string,"announcement_active"?: boolean,"announcement_en"?: string,"announcement_nl"?: string,"copyright_en"?: string,"copyright_nl"?: string,"default_og_image_path"?: string | null,"display_font"?: string,"email"?: string,"favicon_path"?: string | null,"footer_contact_en"?: string,"footer_contact_nl"?: string,"id"?: boolean,"instagram_handle"?: string,"logo_path"?: string | null,"message_template_en"?: string,"message_template_nl"?: string,"new_in_days"?: number,"site_name"?: string,"social_links"?: NonNullable<Json>,"updated_at"?: string,"whatsapp_number"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "purge_trash":
{ Args: { "p_days": number }; Returns: number
                           },
"register_login_attempt":
{ Args: { "p_ip_hash": string,"p_per_ip": number,"p_site_wide": number,"p_window": string }; Returns: boolean
                           },
"save_jersey":
{ Args: { "p_badge_ids": (string)[],"p_category_ids": (string)[],"p_id": string,"p_images": Json,"p_jersey": Json }; Returns: string
                           },
"save_order":
{ Args: { "p_ids": (string)[],"p_table": string }; Returns: undefined
                           },
"unused_files":
{ Args: Record<PropertyKey, never>; Returns: string[]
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
