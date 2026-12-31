
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "badges": {
                  Row: {
                    "id": number,"name": string,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id": number,"name": string,"weight": number
                  }
                  Update: {
                    "id"?: number,"name"?: string,"weight"?: number
                  }
                  Relationships: [
                    
                  ]
                },"departments": {
                  Row: {
                    "code": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"sort_order": number
                  }
                  Update: {
                    "code"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"hashtags": {
                  Row: {
                    "id": number,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": number,"name": string
                  }
                  Update: {
                    "id"?: number,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"kudo_hashtags": {
                  Row: {
                    "hashtag_id": number,"kudo_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hashtag_id": number,"kudo_id": string
                  }
                  Update: {
                    "hashtag_id"?: number,"kudo_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "kudo_hashtags_hashtag_id_fkey"
      columns: ["hashtag_id"]
isOneToOne: false
      referencedRelation: "hashtags"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudo_hashtags_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "kudo_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudo_hashtags_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "kudo_heart_credit_owners"
      referencedColumns: ["kudo_id"]
    },{
      foreignKeyName: "kudo_hashtags_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "kudos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudo_hashtags_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "spotlight_receivers"
      referencedColumns: ["kudo_id"]
    }
                  ]
                },"kudo_hearts": {
                  Row: {
                    "created_at": string,"credit": number,"kudo_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"credit": number,"kudo_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"credit"?: number,"kudo_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "kudo_hearts_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "kudo_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudo_hearts_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "kudo_heart_credit_owners"
      referencedColumns: ["kudo_id"]
    },{
      foreignKeyName: "kudo_hearts_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "kudos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudo_hearts_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "spotlight_receivers"
      referencedColumns: ["kudo_id"]
    },{
      foreignKeyName: "kudo_hearts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudo_hearts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "kudo_hearts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"kudo_images": {
                  Row: {
                    "kudo_id": string,"position": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "kudo_id": string,"position": number,"storage_path": string
                  }
                  Update: {
                    "kudo_id"?: string,"position"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "kudo_images_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "kudo_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudo_images_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "kudo_heart_credit_owners"
      referencedColumns: ["kudo_id"]
    },{
      foreignKeyName: "kudo_images_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "kudos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudo_images_kudo_id_fkey"
      columns: ["kudo_id"]
isOneToOne: false
      referencedRelation: "spotlight_receivers"
      referencedColumns: ["kudo_id"]
    }
                  ]
                },"kudos": {
                  Row: {
                    "anonymous_nickname": string | null,"body_json": NonNullable<Json>,"body_text": string,"created_at": string,"id": string,"is_anonymous": boolean,"receiver_id": string,"sender_id": string,"status": string,"title": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "anonymous_nickname"?: string | null,"body_json": NonNullable<Json>,"body_text": string,"created_at"?: string,"id"?: string,"is_anonymous"?: boolean,"receiver_id": string,"sender_id": string,"status"?: string,"title"?: string | null
                  }
                  Update: {
                    "anonymous_nickname"?: string | null,"body_json"?: NonNullable<Json>,"body_text"?: string,"created_at"?: string,"id"?: string,"is_anonymous"?: boolean,"receiver_id"?: string,"sender_id"?: string,"status"?: string,"title"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "kudos_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudos_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "kudos_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudos_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudos_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "kudos_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"prize_draw_results": {
                  Row: {
                    "awarded_at": string,"description": string,"profile_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "awarded_at": string,"description": string,"profile_id": string
                  }
                  Update: {
                    "awarded_at"?: string,"description"?: string,"profile_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "prize_draw_results_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "prize_draw_results_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "prize_draw_results_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string,"created_at": string,"department_code": string,"full_name": string,"id": string,"is_synthetic": boolean,"role": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path": string,"created_at"?: string,"department_code": string,"full_name": string,"id": string,"is_synthetic"?: boolean,"role"?: string,"title": string
                  }
                  Update: {
                    "avatar_path"?: string,"created_at"?: string,"department_code"?: string,"full_name"?: string,"id"?: string,"is_synthetic"?: boolean,"role"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_department_code_fkey"
      columns: ["department_code"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["code"]
    }
                  ]
                },"secret_boxes": {
                  Row: {
                    "badge_id": number | null,"created_at": string,"id": string,"opened_at": string | null,"owner_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "badge_id"?: number | null,"created_at"?: string,"id"?: string,"opened_at"?: string | null,"owner_id": string,"status"?: string
                  }
                  Update: {
                    "badge_id"?: number | null,"created_at"?: string,"id"?: string,"opened_at"?: string | null,"owner_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "secret_boxes_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "secret_boxes_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "my_badges"
      referencedColumns: ["badge_id"]
    },{
      foreignKeyName: "secret_boxes_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "secret_boxes_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "secret_boxes_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"special_days": {
                  Row: {
                    "day": string,"label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"label": string
                  }
                  Update: {
                    "day"?: string,"label"?: string
                  }
                  Relationships: [
                    
                  ]
                },"star_level_events": {
                  Row: {
                    "profile_id": string,"reached_at": string,"star_level": number
                  }
                  ComputedFields: never
                  Insert: {
                    "profile_id": string,"reached_at"?: string,"star_level": number
                  }
                  Update: {
                    "profile_id"?: string,"reached_at"?: string,"star_level"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "star_level_events_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "star_level_events_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "star_level_events_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "star_level_events_star_level_fkey"
      columns: ["star_level"]
isOneToOne: false
      referencedRelation: "star_levels"
      referencedColumns: ["level"]
    }
                  ]
                },"star_levels": {
                  Row: {
                    "kudos_required": number,"level": number
                  }
                  ComputedFields: never
                  Insert: {
                    "kudos_required": number,"level": number
                  }
                  Update: {
                    "kudos_required"?: number,"level"?: number
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "kudo_cards": {
                  Row: {
                    "anonymous_nickname": string | null,"body_json": NonNullable<Json>,"body_text": string,"created_at": string,"hashtag_ids": (number)[],"heart_count": number | null,"hearted_by_viewer": boolean | null,"id": string,"image_paths": (string)[] | null,"is_anonymous": boolean,"receiver_avatar_path": string,"receiver_department_code": string,"receiver_id": string,"receiver_name": string,"sender_avatar_path": string | null,"sender_department_code": string | null,"sender_id": string | null,"sender_name": string | null,"status": string,"title": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "kudos_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudos_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "kudos_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profiles_department_code_fkey"
      columns: ["receiver_department_code"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "profiles_department_code_fkey"
      columns: ["sender_department_code"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["code"]
    }
                  ]
                },"kudo_heart_credit_owners": {
                  Row: {
                    "kudo_id": string,"owner_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                           "kudo_id"?: string | null,"owner_id"?: string | null,"status"?: string | null
                         }
                        Update: {
                           "kudo_id"?: string | null,"owner_id"?: string | null,"status"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "kudos_sender_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudos_sender_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "kudos_sender_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"latest_prize_recipients": {
                  Row: {
                    "avatar_path": string,"awarded_at": string,"description": string,"full_name": string,"profile_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "prize_draw_results_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "prize_draw_results_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "prize_draw_results_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"latest_star_level_changes": {
                  Row: {
                    "avatar_path": string,"full_name": string,"profile_id": string,"reached_at": string,"star_level": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "star_level_events_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "star_level_events_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "star_level_events_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "star_level_events_star_level_fkey"
      columns: ["star_level"]
isOneToOne: false
      referencedRelation: "star_levels"
      referencedColumns: ["level"]
    }
                  ]
                },"my_badges": {
                  Row: {
                    "badge_id": number,"badge_name": string,"opened_at": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"my_stats": {
                  Row: {
                    "boxes_opened": number | null,"boxes_unopened": number | null,"hearts_received": number | null,"kudos_received": number | null,"kudos_sent": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"profile_public": {
                  Row: {
                    "avatar_path": string,"department_code": string,"full_name": string,"id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                           "avatar_path"?: string | null,"department_code"?: string | null,"full_name"?: string | null,"id"?: string | null,"title"?: string | null
                         }
                        Update: {
                           "avatar_path"?: string | null,"department_code"?: string | null,"full_name"?: string | null,"id"?: string | null,"title"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "profiles_department_code_fkey"
      columns: ["department_code"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["code"]
    }
                  ]
                },"profile_stars": {
                  Row: {
                    "profile_id": string,"received_count": number,"star_level": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"spotlight_receivers": {
                  Row: {
                    "created_at": string,"kudo_id": string,"receiver_avatar_path": string,"receiver_id": string,"receiver_name": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "kudos_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profile_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kudos_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profile_stars"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "kudos_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "heart_credit_owner":
{ Args: { "kudo": string }; Returns: string
                           },
"open_secret_box":
{ Args: Record<PropertyKey, never>; Returns: {
              "badge_name": string,"boxes_left": number
            }[]
                           },
"pick_badge":
{ Args: { "roll": number }; Returns: number
                           },
"search_sunners":
{ Args: { "term": string }; Returns: {
              "avatar_path": string,"full_name": string,"id": string
            }[]
                           },
"send_kudo":
{ Args: { "body_json": Json,"body_text": string,"hashtag_ids": (number)[],"image_paths": (string)[],"is_anonymous": boolean,"nickname": string,"receiver": string,"title": string }; Returns: string
                           },
"toggle_heart":
{ Args: { "kudo": string }; Returns: {
              "heart_count": number,"hearted": boolean
            }[]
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
