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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          description: string | null
          hero_description: string | null
          hero_title: string | null
          id: string
          illustration_path: string | null
          is_featured: boolean
          is_visible: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          hero_description?: string | null
          hero_title?: string | null
          id?: string
          illustration_path?: string | null
          is_featured?: boolean
          is_visible?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          hero_description?: string | null
          hero_title?: string | null
          id?: string
          illustration_path?: string | null
          is_featured?: boolean
          is_visible?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      product_highlights: {
        Row: {
          body: string
          id: string
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          body: string
          id?: string
          product_id: string
          sort_order?: number
        }
        Update: {
          body?: string
          id?: string
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_highlights_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string
          asset_path: string
          id: string
          is_primary: boolean
          presentation: Database["public"]["Enums"]["image_presentation"]
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          alt_text: string
          asset_path: string
          id?: string
          is_primary?: boolean
          presentation?: Database["public"]["Enums"]["image_presentation"]
          product_id: string
          sort_order?: number
        }
        Update: {
          alt_text?: string
          asset_path?: string
          id?: string
          is_primary?: boolean
          presentation?: Database["public"]["Enums"]["image_presentation"]
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_option_values: {
        Row: {
          id: string
          label: string
          option_id: string
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          label: string
          option_id: string
          product_id: string
          sort_order?: number
        }
        Update: {
          id?: string
          label?: string
          option_id?: string
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_option_values_product_id_option_id_fkey"
            columns: ["product_id", "option_id"]
            isOneToOne: false
            referencedRelation: "product_options"
            referencedColumns: ["product_id", "id"]
          },
        ]
      }
      product_options: {
        Row: {
          code: string
          id: string
          name: string
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          code: string
          id?: string
          name: string
          product_id: string
          sort_order?: number
        }
        Update: {
          code?: string
          id?: string
          name?: string
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_options_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_specifications: {
        Row: {
          id: string
          label: string
          product_id: string
          sort_order: number
          value: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          label: string
          product_id: string
          sort_order?: number
          value: string
        }
        Update: {
          id?: string
          label?: string
          product_id?: string
          sort_order?: number
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_specifications_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variant_values: {
        Row: {
          option_id: string
          option_value_id: string
          product_id: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          option_id: string
          option_value_id: string
          product_id: string
          variant_id: string
        }
        Update: {
          option_id?: string
          option_value_id?: string
          product_id?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variant_values_product_id_option_id_option_value_i_fkey"
            columns: ["product_id", "option_id", "option_value_id"]
            isOneToOne: false
            referencedRelation: "product_option_values"
            referencedColumns: ["product_id", "option_id", "id"]
          },
          {
            foreignKeyName: "product_variant_values_product_id_variant_id_fkey"
            columns: ["product_id", "variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["product_id", "id"]
          },
        ]
      }
      product_variants: {
        Row: {
          availability:
            | Database["public"]["Enums"]["catalog_availability"]
            | null
          created_at: string
          id: string
          image_id: string | null
          is_active: boolean
          option_value_ids: string[]
          product_id: string
          promotional_price_xof: number | null
          reference: string | null
          regular_price_xof: number | null
          stock_quantity: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability?:
            | Database["public"]["Enums"]["catalog_availability"]
            | null
          created_at?: string
          id?: string
          image_id?: string | null
          is_active?: boolean
          option_value_ids?: string[]
          product_id: string
          promotional_price_xof?: number | null
          reference?: string | null
          regular_price_xof?: number | null
          stock_quantity?: number | null
          updated_at?: string
        }
        Update: {
          availability?:
            | Database["public"]["Enums"]["catalog_availability"]
            | null
          created_at?: string
          id?: string
          image_id?: string | null
          is_active?: boolean
          option_value_ids?: string[]
          product_id?: string
          promotional_price_xof?: number | null
          reference?: string | null
          regular_price_xof?: number | null
          stock_quantity?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_product_id_image_id_fkey"
            columns: ["product_id", "image_id"]
            isOneToOne: false
            referencedRelation: "product_images"
            referencedColumns: ["product_id", "id"]
          },
        ]
      }
      products: {
        Row: {
          availability: Database["public"]["Enums"]["catalog_availability"]
          care_instructions: string[] | null
          category_id: string
          created_at: string
          description: string[] | null
          effective_price_xof: number | null
          id: string
          is_featured: boolean
          is_new: boolean
          limited_availability: boolean
          merchandising_order: number
          name: string
          promotional_price_xof: number | null
          publication: Database["public"]["Enums"]["product_publication"]
          published_at: string | null
          reference: string
          regular_price_xof: number
          short_description: string | null
          slug: string
          stock_quantity: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability?: Database["public"]["Enums"]["catalog_availability"]
          care_instructions?: string[] | null
          category_id: string
          created_at?: string
          description?: string[] | null
          effective_price_xof?: never
          id?: string
          is_featured?: boolean
          is_new?: boolean
          limited_availability?: boolean
          merchandising_order?: number
          name: string
          promotional_price_xof?: number | null
          publication?: Database["public"]["Enums"]["product_publication"]
          published_at?: string | null
          reference: string
          regular_price_xof: number
          short_description?: string | null
          slug: string
          stock_quantity?: number | null
          updated_at?: string
        }
        Update: {
          availability?: Database["public"]["Enums"]["catalog_availability"]
          care_instructions?: string[] | null
          category_id?: string
          created_at?: string
          description?: string[] | null
          effective_price_xof?: never
          id?: string
          is_featured?: boolean
          is_new?: boolean
          limited_availability?: boolean
          merchandising_order?: number
          name?: string
          promotional_price_xof?: number | null
          publication?: Database["public"]["Enums"]["product_publication"]
          published_at?: string | null
          reference?: string
          regular_price_xof?: number
          short_description?: string | null
          slug?: string
          stock_quantity?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          contact_email: string | null
          country_code: string
          created_at: string
          delivery_enabled: boolean
          delivery_information: string | null
          instagram_username: string | null
          ordering_enabled: boolean
          pickup_enabled: boolean
          pickup_information: string | null
          singleton: boolean
          snapchat_username: string | null
          store_name: string
          updated_at: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          country_code?: string
          created_at?: string
          delivery_enabled?: boolean
          delivery_information?: string | null
          instagram_username?: string | null
          ordering_enabled?: boolean
          pickup_enabled?: boolean
          pickup_information?: string | null
          singleton?: boolean
          snapchat_username?: string | null
          store_name?: string
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          contact_email?: string | null
          country_code?: string
          created_at?: string
          delivery_enabled?: boolean
          delivery_information?: string | null
          instagram_username?: string | null
          ordering_enabled?: boolean
          pickup_enabled?: boolean
          pickup_information?: string | null
          singleton?: boolean
          snapchat_username?: string | null
          store_name?: string
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_admin: { Args: { account_id: string }; Returns: boolean }
      admin_access: { Args: { account_id: string }; Returns: string }
    }
    Enums: {
      catalog_availability: "confirmation" | "available" | "unavailable"
      image_presentation: "photo" | "cutout" | "detail"
      product_publication: "draft" | "published" | "archived"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  shop_private: {
    Tables: {
      admin_users: {
        Row: {
          activated_at: string | null
          created_at: string
          is_active: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          created_at?: string
          is_active?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          is_active?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
      catalog_availability: ["confirmation", "available", "unavailable"],
      image_presentation: ["photo", "cutout", "detail"],
      product_publication: ["draft", "published", "archived"],
    },
  },
  shop_private: {
    Enums: {},
  },
} as const
