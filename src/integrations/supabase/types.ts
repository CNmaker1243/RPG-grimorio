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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      campaign_members: {
        Row: {
          campaign_id: string
          can_create_characters: boolean
          id: string
          joined_at: string
          max_characters: number | null
          role: Database["public"]["Enums"]["campaign_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          can_create_characters?: boolean
          id?: string
          joined_at?: string
          max_characters?: number | null
          role?: Database["public"]["Enums"]["campaign_role"]
          user_id: string
        }
        Update: {
          campaign_id?: string
          can_create_characters?: boolean
          id?: string
          joined_at?: string
          max_characters?: number | null
          role?: Database["public"]["Enums"]["campaign_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_members_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          created_at: string
          description: string
          id: string
          invite_code: string
          max_characters_per_player: number
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          invite_code?: string
          max_characters_per_player?: number
          name: string
          owner_id?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          invite_code?: string
          max_characters_per_player?: number
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      character_items: {
        Row: {
          campaign_id: string
          character_id: string
          created_at: string
          id: string
          item_id: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          character_id: string
          created_at?: string
          id?: string
          item_id: string
          quantity?: number
        }
        Update: {
          campaign_id?: string
          character_id?: string
          created_at?: string
          id?: string
          item_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "character_items_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_items_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      characters: {
        Row: {
          campaign_id: string
          created_at: string
          data: NonNullable<Json>
          id: string
          name: string
          notes: string
          owner_id: string
          template_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          name: string
          notes?: string
          owner_id?: string
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          name?: string
          notes?: string
          owner_id?: string
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "characters_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "characters_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "sheet_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      combats: {
        Row: {
          attack_highest: number | null
          attack_results: number[]
          attacker_attribute_id: string
          attacker_attribute_name: string
          attacker_character_id: string | null
          attacker_name: string
          attacker_value: number
          campaign_id: string
          created_at: string
          created_by: string
          crit_multiplier: number | null
          crit_threshold: number | null
          damage_formula: string
          damage_roll_id: string | null
          damage_total: number | null
          defender_attribute_id: string | null
          defender_attribute_name: string | null
          defender_character_id: string | null
          defender_name: string
          defender_value: number | null
          defense_highest: number | null
          defense_results: number[]
          id: string
          is_critical: boolean
          item_id: string | null
          item_name: string
          round: number
          status: string
          tiebreak: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attack_highest?: number | null
          attack_results?: number[]
          attacker_attribute_id: string
          attacker_attribute_name: string
          attacker_character_id?: string | null
          attacker_name: string
          attacker_value: number
          campaign_id: string
          created_at?: string
          created_by: string
          crit_multiplier?: number | null
          crit_threshold?: number | null
          damage_formula?: string
          damage_roll_id?: string | null
          damage_total?: number | null
          defender_attribute_id?: string | null
          defender_attribute_name?: string | null
          defender_character_id?: string | null
          defender_name: string
          defender_value?: number | null
          defense_highest?: number | null
          defense_results?: number[]
          id?: string
          is_critical?: boolean
          item_id?: string | null
          item_name?: string
          round?: number
          status?: string
          tiebreak?: string
          updated_at?: string
        }
        Update: {
          attack_highest?: number | null
          attack_results?: number[]
          attacker_attribute_id?: string
          attacker_attribute_name?: string
          attacker_character_id?: string | null
          attacker_name?: string
          attacker_value?: number
          campaign_id?: string
          created_at?: string
          created_by?: string
          crit_multiplier?: number | null
          crit_threshold?: number | null
          damage_formula?: string
          damage_roll_id?: string | null
          damage_total?: number | null
          defender_attribute_id?: string | null
          defender_attribute_name?: string | null
          defender_character_id?: string | null
          defender_name?: string
          defender_value?: number | null
          defense_highest?: number | null
          defense_results?: number[]
          id?: string
          is_critical?: boolean
          item_id?: string | null
          item_name?: string
          round?: number
          status?: string
          tiebreak?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "combats_attacker_character_id_fkey"
            columns: ["attacker_character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combats_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combats_defender_character_id_fkey"
            columns: ["defender_character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combats_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      dice_rolls: {
        Row: {
          campaign_id: string
          character_id: string | null
          character_name: string
          combat_data: Json | null
          created_at: string
          dice_groups: NonNullable<Json>
          expression: string
          id: string
          item_use_data: Json | null
          label: string
          modifier: number
          results: number[]
          roll_mode: string
          roller_name: string
          success_data: Json | null
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          character_id?: string | null
          character_name?: string
          combat_data?: Json | null
          created_at?: string
          dice_groups?: NonNullable<Json>
          expression: string
          id?: string
          item_use_data?: Json | null
          label?: string
          modifier?: number
          results: number[]
          roll_mode?: string
          roller_name?: string
          success_data?: Json | null
          total: number
          user_id: string
        }
        Update: {
          campaign_id?: string
          character_id?: string | null
          character_name?: string
          combat_data?: Json | null
          created_at?: string
          dice_groups?: NonNullable<Json>
          expression?: string
          id?: string
          item_use_data?: Json | null
          label?: string
          modifier?: number
          results?: number[]
          roll_mode?: string
          roller_name?: string
          success_data?: Json | null
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dice_rolls_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      items: {
        Row: {
          attributes: NonNullable<Json>
          bonuses: NonNullable<Json>
          campaign_id: string
          category: string
          category_type: string
          consumable_mode: string
          created_at: string
          crit_multiplier: number | null
          crit_threshold: number | null
          damage_formula: string
          damage_type: string
          damage_type_custom: string
          deals_damage: boolean
          description: string
          effect_description: string
          id: string
          name: string
          properties: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attributes?: NonNullable<Json>
          bonuses?: NonNullable<Json>
          campaign_id: string
          category?: string
          category_type?: string
          consumable_mode?: string
          created_at?: string
          crit_multiplier?: number | null
          crit_threshold?: number | null
          damage_formula?: string
          damage_type?: string
          damage_type_custom?: string
          deals_damage?: boolean
          description?: string
          effect_description?: string
          id?: string
          name: string
          properties?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          attributes?: NonNullable<Json>
          bonuses?: NonNullable<Json>
          campaign_id?: string
          category?: string
          category_type?: string
          consumable_mode?: string
          created_at?: string
          crit_multiplier?: number | null
          crit_threshold?: number | null
          damage_formula?: string
          damage_type?: string
          damage_type_custom?: string
          deals_damage?: boolean
          description?: string
          effect_description?: string
          id?: string
          name?: string
          properties?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "items_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      member_template_limits: {
        Row: {
          id: string
          max_characters: number
          member_id: string
          template_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          max_characters?: number
          member_id: string
          template_id: string
        }
        Update: {
          id?: string
          max_characters?: number
          member_id?: string
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_template_limits_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "campaign_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_template_limits_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "sheet_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      sheet_skills: {
        Row: {
          attribute_id: string
          description: string
          id: string
          max_level: number
          name: string
          template_id: string
        }
        ComputedFields: never
        Insert: {
          attribute_id: string
          description?: string
          id?: string
          max_level?: number
          name: string
          template_id: string
        }
        Update: {
          attribute_id?: string
          description?: string
          id?: string
          max_level?: number
          name?: string
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sheet_skills_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "sheet_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      sheet_templates: {
        Row: {
          campaign_id: string
          created_at: string
          fields: NonNullable<Json>
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          fields?: NonNullable<Json>
          id?: string
          name: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          fields?: NonNullable<Json>
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "sheet_templates_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      skill_test_requests: {
        Row: {
          campaign_id: string
          character_id: string | null
          character_name: string
          created_at: string
          difficulty: number | null
          id: string
          requester_id: string
          requester_name: string
          resolved_at: string | null
          roll_id: string | null
          skill_id: string | null
          skill_name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          character_id?: string | null
          character_name?: string
          created_at?: string
          difficulty?: number | null
          id?: string
          requester_id: string
          requester_name?: string
          resolved_at?: string | null
          roll_id?: string | null
          skill_id?: string | null
          skill_name?: string
          status?: string
        }
        Update: {
          campaign_id?: string
          character_id?: string | null
          character_name?: string
          created_at?: string
          difficulty?: number | null
          id?: string
          requester_id?: string
          requester_name?: string
          resolved_at?: string | null
          roll_id?: string | null
          skill_id?: string | null
          skill_name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_test_requests_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_test_requests_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_test_requests_roll_id_fkey"
            columns: ["roll_id"]
            isOneToOne: false
            referencedRelation: "dice_rolls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_test_requests_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "sheet_skills"
            referencedColumns: ["id"]
          },
        ]
      }
      success_tests: {
        Row: {
          campaign_id: string
          difficulty: number
          id: string
          name: string
          skill_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          difficulty?: number
          id?: string
          name: string
          skill_id: string
        }
        Update: {
          campaign_id?: string
          difficulty?: number
          id?: string
          name?: string
          skill_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "success_tests_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "success_tests_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "sheet_skills"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_see_item: { Args: { _item: string; _user: string }; Returns: boolean }
      character_attribute: {
        Args: {
          _attr: string
          _character: Omit<
            Database["public"]["Tables"]["characters"]["Row"],
            Database["public"]["Tables"]["characters"]["ComputedFields"]
          >
        }
        Returns: Record<string, unknown>
      }
      combat_attack: {
        Args: {
          _attacker: string
          _attribute: string
          _defender: string
          _item?: string
        }
        Returns: {
          attack_highest: number | null
          attack_results: number[]
          attacker_attribute_id: string
          attacker_attribute_name: string
          attacker_character_id: string | null
          attacker_name: string
          attacker_value: number
          campaign_id: string
          created_at: string
          created_by: string
          crit_multiplier: number | null
          crit_threshold: number | null
          damage_formula: string
          damage_roll_id: string | null
          damage_total: number | null
          defender_attribute_id: string | null
          defender_attribute_name: string | null
          defender_character_id: string | null
          defender_name: string
          defender_value: number | null
          defense_highest: number | null
          defense_results: number[]
          id: string
          is_critical: boolean
          item_id: string | null
          item_name: string
          round: number
          status: string
          tiebreak: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "combats"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      combat_cancel: {
        Args: { _combat: string }
        Returns: {
          attack_highest: number | null
          attack_results: number[]
          attacker_attribute_id: string
          attacker_attribute_name: string
          attacker_character_id: string | null
          attacker_name: string
          attacker_value: number
          campaign_id: string
          created_at: string
          created_by: string
          crit_multiplier: number | null
          crit_threshold: number | null
          damage_formula: string
          damage_roll_id: string | null
          damage_total: number | null
          defender_attribute_id: string | null
          defender_attribute_name: string | null
          defender_character_id: string | null
          defender_name: string
          defender_value: number | null
          defense_highest: number | null
          defense_results: number[]
          id: string
          is_critical: boolean
          item_id: string | null
          item_name: string
          round: number
          status: string
          tiebreak: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "combats"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      combat_damage: {
        Args: { _combat: string }
        Returns: {
          attack_highest: number | null
          attack_results: number[]
          attacker_attribute_id: string
          attacker_attribute_name: string
          attacker_character_id: string | null
          attacker_name: string
          attacker_value: number
          campaign_id: string
          created_at: string
          created_by: string
          crit_multiplier: number | null
          crit_threshold: number | null
          damage_formula: string
          damage_roll_id: string | null
          damage_total: number | null
          defender_attribute_id: string | null
          defender_attribute_name: string | null
          defender_character_id: string | null
          defender_name: string
          defender_value: number | null
          defense_highest: number | null
          defense_results: number[]
          id: string
          is_critical: boolean
          item_id: string | null
          item_name: string
          round: number
          status: string
          tiebreak: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "combats"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      combat_defend: {
        Args: { _combat: string }
        Returns: {
          attack_highest: number | null
          attack_results: number[]
          attacker_attribute_id: string
          attacker_attribute_name: string
          attacker_character_id: string | null
          attacker_name: string
          attacker_value: number
          campaign_id: string
          created_at: string
          created_by: string
          crit_multiplier: number | null
          crit_threshold: number | null
          damage_formula: string
          damage_roll_id: string | null
          damage_total: number | null
          defender_attribute_id: string | null
          defender_attribute_name: string | null
          defender_character_id: string | null
          defender_name: string
          defender_value: number | null
          defense_highest: number | null
          defense_results: number[]
          id: string
          is_critical: boolean
          item_id: string | null
          item_name: string
          round: number
          status: string
          tiebreak: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "combats"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      combat_reroll_attack: {
        Args: { _combat: string }
        Returns: {
          attack_highest: number | null
          attack_results: number[]
          attacker_attribute_id: string
          attacker_attribute_name: string
          attacker_character_id: string | null
          attacker_name: string
          attacker_value: number
          campaign_id: string
          created_at: string
          created_by: string
          crit_multiplier: number | null
          crit_threshold: number | null
          damage_formula: string
          damage_roll_id: string | null
          damage_total: number | null
          defender_attribute_id: string | null
          defender_attribute_name: string | null
          defender_character_id: string | null
          defender_name: string
          defender_value: number | null
          defense_highest: number | null
          defense_results: number[]
          id: string
          is_critical: boolean
          item_id: string | null
          item_name: string
          round: number
          status: string
          tiebreak: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "combats"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      combat_roll_d20: {
        Args: {
          _cb: Omit<
            Database["public"]["Tables"]["combats"]["Row"],
            Database["public"]["Tables"]["combats"]["ComputedFields"]
          >
          _character: string
          _count: number
          _label: string
          _phase: string
        }
        Returns: {
          campaign_id: string
          character_id: string | null
          character_name: string
          combat_data: Json | null
          created_at: string
          dice_groups: NonNullable<Json>
          expression: string
          id: string
          item_use_data: Json | null
          label: string
          modifier: number
          results: number[]
          roll_mode: string
          roller_name: string
          success_data: Json | null
          total: number
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "dice_rolls"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      combat_roster: {
        Args: { _campaign: string }
        Returns: {
          id: string
          name: string
          owner_id: string
        }[]
      }
      combat_set_defense: {
        Args: { _attribute: string; _combat: string }
        Returns: {
          attack_highest: number | null
          attack_results: number[]
          attacker_attribute_id: string
          attacker_attribute_name: string
          attacker_character_id: string | null
          attacker_name: string
          attacker_value: number
          campaign_id: string
          created_at: string
          created_by: string
          crit_multiplier: number | null
          crit_threshold: number | null
          damage_formula: string
          damage_roll_id: string | null
          damage_total: number | null
          defender_attribute_id: string | null
          defender_attribute_name: string | null
          defender_character_id: string | null
          defender_name: string
          defender_value: number | null
          defense_highest: number | null
          defense_results: number[]
          id: string
          is_critical: boolean
          item_id: string | null
          item_name: string
          round: number
          status: string
          tiebreak: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "combats"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      is_member: {
        Args: { _campaign: string; _user: string }
        Returns: boolean
      }
      is_mestra: {
        Args: { _campaign: string; _user: string }
        Returns: boolean
      }
      join_campaign: { Args: { _code: string }; Returns: string }
      parse_damage_formula: { Args: { _formula: string }; Returns: Json }
      regenerate_invite: { Args: { _campaign: string }; Returns: string }
      request_skill_test: {
        Args: { _character: string; _request: string; _skill: string }
        Returns: {
          campaign_id: string
          character_id: string | null
          character_name: string
          created_at: string
          difficulty: number | null
          id: string
          requester_id: string
          requester_name: string
          resolved_at: string | null
          roll_id: string | null
          skill_id: string | null
          skill_name: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "skill_test_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      resolve_skill_test: {
        Args: { _difficulty: number; _request: string }
        Returns: {
          campaign_id: string
          character_id: string | null
          character_name: string
          combat_data: Json | null
          created_at: string
          dice_groups: NonNullable<Json>
          expression: string
          id: string
          item_use_data: Json | null
          label: string
          modifier: number
          results: number[]
          roll_mode: string
          roller_name: string
          success_data: Json | null
          total: number
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "dice_rolls"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      roll_dice: {
        Args: {
          _campaign: string
          _count: number
          _label?: string
          _modifier?: number
          _sides: number
        }
        Returns: {
          campaign_id: string
          character_id: string | null
          character_name: string
          combat_data: Json | null
          created_at: string
          dice_groups: NonNullable<Json>
          expression: string
          id: string
          item_use_data: Json | null
          label: string
          modifier: number
          results: number[]
          roll_mode: string
          roller_name: string
          success_data: Json | null
          total: number
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "dice_rolls"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      roll_dice_combined: {
        Args: {
          _campaign: string
          _character?: string
          _dice: Json
          _label?: string
          _mode?: string
          _modifier?: number
        }
        Returns: {
          campaign_id: string
          character_id: string | null
          character_name: string
          combat_data: Json | null
          created_at: string
          dice_groups: NonNullable<Json>
          expression: string
          id: string
          item_use_data: Json | null
          label: string
          modifier: number
          results: number[]
          roll_mode: string
          roller_name: string
          success_data: Json | null
          total: number
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "dice_rolls"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      roll_success_test: {
        Args: { _character: string; _test: string }
        Returns: {
          campaign_id: string
          character_id: string | null
          character_name: string
          combat_data: Json | null
          created_at: string
          dice_groups: NonNullable<Json>
          expression: string
          id: string
          item_use_data: Json | null
          label: string
          modifier: number
          results: number[]
          roll_mode: string
          roller_name: string
          success_data: Json | null
          total: number
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "dice_rolls"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      shares_campaign: { Args: { _a: string; _b: string }; Returns: boolean }
      use_consumable: {
        Args: { _link: string; _request: string }
        Returns: {
          campaign_id: string
          character_id: string | null
          character_name: string
          combat_data: Json | null
          created_at: string
          dice_groups: NonNullable<Json>
          expression: string
          id: string
          item_use_data: Json | null
          label: string
          modifier: number
          results: number[]
          roll_mode: string
          roller_name: string
          success_data: Json | null
          total: number
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "dice_rolls"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      validate_sheet_values: {
        Args: { _data: Json; _template: string }
        Returns: undefined
      }
    }
    Enums: {
      campaign_role: "mestra" | "jogador"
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
      campaign_role: ["mestra", "jogador"],
    },
  },
} as const
