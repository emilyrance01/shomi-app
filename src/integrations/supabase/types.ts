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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      admin_users: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          role: Database["public"]["Enums"]["admin_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["admin_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["admin_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      direct_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          read: boolean
          recipient_id: string
          sender_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          read?: boolean
          recipient_id: string
          sender_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      event_analytics: {
        Row: {
          check_ins: number | null
          created_at: string
          date: string
          hosted_event_id: string
          id: string
          registrations: number | null
          revenue: number | null
          updated_at: string
          views: number | null
        }
        Insert: {
          check_ins?: number | null
          created_at?: string
          date: string
          hosted_event_id: string
          id?: string
          registrations?: number | null
          revenue?: number | null
          updated_at?: string
          views?: number | null
        }
        Update: {
          check_ins?: number | null
          created_at?: string
          date?: string
          hosted_event_id?: string
          id?: string
          registrations?: number | null
          revenue?: number | null
          updated_at?: string
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_event_analytics_hosted_event_id"
            columns: ["hosted_event_id"]
            isOneToOne: false
            referencedRelation: "hosted_events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_attendees: {
        Row: {
          event_id: string
          id: string
          joined_at: string
          status: string
          user_id: string
        }
        Insert: {
          event_id: string
          id?: string
          joined_at?: string
          status?: string
          user_id: string
        }
        Update: {
          event_id?: string
          id?: string
          joined_at?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      event_group_members: {
        Row: {
          group_id: string
          id: string
          joined_at: string
          user_id: string
        }
        Insert: {
          group_id: string
          id?: string
          joined_at?: string
          user_id: string
        }
        Update: {
          group_id?: string
          id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "event_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      event_groups: {
        Row: {
          created_at: string
          creator_id: string
          event_id: string
          id: string
          name: string | null
        }
        Insert: {
          created_at?: string
          creator_id: string
          event_id: string
          id?: string
          name?: string | null
        }
        Update: {
          created_at?: string
          creator_id?: string
          event_id?: string
          id?: string
          name?: string | null
        }
        Relationships: []
      }
      event_invitations: {
        Row: {
          created_at: string
          event_id: string
          id: string
          invited_by_user_id: string
          invited_user_id: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          invited_by_user_id: string
          invited_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          invited_by_user_id?: string
          invited_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_invite_claims: {
        Row: {
          claimed_at: string
          id: string
          token: string
          user_id: string
        }
        Insert: {
          claimed_at?: string
          id?: string
          token: string
          user_id: string
        }
        Update: {
          claimed_at?: string
          id?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      event_invite_links: {
        Row: {
          created_at: string
          created_by: string
          event_id: string
          expires_at: string | null
          id: string
          max_uses: number | null
          token: string
          use_count: number
        }
        Insert: {
          created_at?: string
          created_by: string
          event_id: string
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          token?: string
          use_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string
          event_id?: string
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          token?: string
          use_count?: number
        }
        Relationships: []
      }
      group_messages: {
        Row: {
          created_at: string
          group_id: string
          id: string
          message: string
          user_id: string
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          message: string
          user_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          message?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "event_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      host_applications: {
        Row: {
          application_notes: string | null
          application_status: string
          business_address: string | null
          business_email: string
          business_phone: string | null
          business_registration_number: string | null
          business_type: Database["public"]["Enums"]["business_type"] | null
          capacity: number | null
          contact_person: string
          created_at: string
          description: string | null
          genres: string[] | null
          id: string
          operating_hours: Json | null
          organisation_name: string
          price_range: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          social_media_handles: Json | null
          submitted_at: string
          submitted_by: string | null
          target_audience: string[] | null
          updated_at: string
          venue_features: string[] | null
          website_url: string | null
        }
        Insert: {
          application_notes?: string | null
          application_status?: string
          business_address?: string | null
          business_email: string
          business_phone?: string | null
          business_registration_number?: string | null
          business_type?: Database["public"]["Enums"]["business_type"] | null
          capacity?: number | null
          contact_person: string
          created_at?: string
          description?: string | null
          genres?: string[] | null
          id?: string
          operating_hours?: Json | null
          organisation_name: string
          price_range?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          social_media_handles?: Json | null
          submitted_at?: string
          submitted_by?: string | null
          target_audience?: string[] | null
          updated_at?: string
          venue_features?: string[] | null
          website_url?: string | null
        }
        Update: {
          application_notes?: string | null
          application_status?: string
          business_address?: string | null
          business_email?: string
          business_phone?: string | null
          business_registration_number?: string | null
          business_type?: Database["public"]["Enums"]["business_type"] | null
          capacity?: number | null
          contact_person?: string
          created_at?: string
          description?: string | null
          genres?: string[] | null
          id?: string
          operating_hours?: Json | null
          organisation_name?: string
          price_range?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          social_media_handles?: Json | null
          submitted_at?: string
          submitted_by?: string | null
          target_audience?: string[] | null
          updated_at?: string
          venue_features?: string[] | null
          website_url?: string | null
        }
        Relationships: []
      }
      host_gallery: {
        Row: {
          caption: string | null
          created_at: string
          host_id: string
          id: string
          image_type: string
          image_url: string
          updated_at: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          host_id: string
          id?: string
          image_type?: string
          image_url: string
          updated_at?: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          host_id?: string
          id?: string
          image_type?: string
          image_url?: string
          updated_at?: string
        }
        Relationships: []
      }
      hosted_events: {
        Row: {
          approval_status: string
          category: string | null
          created_at: string
          currency: string | null
          description: string | null
          end_date: string
          event_id: string
          external_ticket_url: string | null
          host_id: string
          id: string
          image_url: string | null
          is_virtual: boolean
          latitude: number | null
          location: string | null
          longitude: number | null
          max_capacity: number | null
          start_date: string
          status: string
          tags: string[] | null
          ticket_price: number | null
          title: string
          updated_at: string
          venue_id: string | null
          virtual_url: string | null
        }
        Insert: {
          approval_status?: string
          category?: string | null
          created_at?: string
          currency?: string | null
          description?: string | null
          end_date: string
          event_id: string
          external_ticket_url?: string | null
          host_id: string
          id?: string
          image_url?: string | null
          is_virtual?: boolean
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          max_capacity?: number | null
          start_date: string
          status?: string
          tags?: string[] | null
          ticket_price?: number | null
          title: string
          updated_at?: string
          venue_id?: string | null
          virtual_url?: string | null
        }
        Update: {
          approval_status?: string
          category?: string | null
          created_at?: string
          currency?: string | null
          description?: string | null
          end_date?: string
          event_id?: string
          external_ticket_url?: string | null
          host_id?: string
          id?: string
          image_url?: string | null
          is_virtual?: boolean
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          max_capacity?: number | null
          start_date?: string
          status?: string
          tags?: string[] | null
          ticket_price?: number | null
          title?: string
          updated_at?: string
          venue_id?: string | null
          virtual_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_hosted_events_host_id"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_hosted_events_venue_id"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      hosts: {
        Row: {
          business_address: string | null
          business_email: string
          business_phone: string | null
          business_registration_number: string | null
          business_type: Database["public"]["Enums"]["business_type"] | null
          capacity: number | null
          contact_person: string
          created_at: string
          description: string | null
          genres: string[] | null
          id: string
          location_coordinates: unknown
          operating_hours: Json | null
          organization_name: string
          price_range: string | null
          social_media_handles: Json | null
          subscription_plan: string | null
          target_audience: string[] | null
          updated_at: string
          user_id: string
          venue_features: string[] | null
          verification_status: string
          website_url: string | null
        }
        Insert: {
          business_address?: string | null
          business_email: string
          business_phone?: string | null
          business_registration_number?: string | null
          business_type?: Database["public"]["Enums"]["business_type"] | null
          capacity?: number | null
          contact_person: string
          created_at?: string
          description?: string | null
          genres?: string[] | null
          id?: string
          location_coordinates?: unknown
          operating_hours?: Json | null
          organization_name: string
          price_range?: string | null
          social_media_handles?: Json | null
          subscription_plan?: string | null
          target_audience?: string[] | null
          updated_at?: string
          user_id: string
          venue_features?: string[] | null
          verification_status?: string
          website_url?: string | null
        }
        Update: {
          business_address?: string | null
          business_email?: string
          business_phone?: string | null
          business_registration_number?: string | null
          business_type?: Database["public"]["Enums"]["business_type"] | null
          capacity?: number | null
          contact_person?: string
          created_at?: string
          description?: string | null
          genres?: string[] | null
          id?: string
          location_coordinates?: unknown
          operating_hours?: Json | null
          organization_name?: string
          price_range?: string | null
          social_media_handles?: Json | null
          subscription_plan?: string | null
          target_audience?: string[] | null
          updated_at?: string
          user_id?: string
          venue_features?: string[] | null
          verification_status?: string
          website_url?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          action_url: string | null
          created_at: string
          id: string
          message: string
          read: boolean
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          action_url?: string | null
          created_at?: string
          id?: string
          message: string
          read?: boolean
          title: string
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          action_url?: string | null
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profile_gallery: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          image_url: string
          updated_at: string
          user_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url: string
          updated_at?: string
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          birthday: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          interests: string[] | null
          location: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          interests?: string[] | null
          location?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          interests?: string[] | null
          location?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          entity_id: string
          entity_type: string
          helpful_count: number
          id: string
          rating: number
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          helpful_count?: number
          id?: string
          rating: number
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          helpful_count?: number
          id?: string
          rating?: number
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      "Shomi Login": {
        Row: {
          created_at: string
          id: number
        }
        Insert: {
          created_at?: string
          id?: number
        }
        Update: {
          created_at?: string
          id?: number
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          email: string
          id: string
          plan_name: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          email: string
          id?: string
          plan_name?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          email?: string
          id?: string
          plan_name?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_created_events: {
        Row: {
          category: string | null
          created_at: string
          creator_id: string
          currency: string | null
          description: string | null
          end_date: string
          event_id: string
          external_ticket_url: string | null
          id: string
          image_url: string | null
          is_private: boolean
          is_virtual: boolean
          latitude: number | null
          location: string
          longitude: number | null
          max_capacity: number | null
          start_date: string
          ticket_price: number | null
          title: string
          updated_at: string
          virtual_url: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string
          creator_id: string
          currency?: string | null
          description?: string | null
          end_date: string
          event_id: string
          external_ticket_url?: string | null
          id?: string
          image_url?: string | null
          is_private?: boolean
          is_virtual?: boolean
          latitude?: number | null
          location: string
          longitude?: number | null
          max_capacity?: number | null
          start_date: string
          ticket_price?: number | null
          title: string
          updated_at?: string
          virtual_url?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          creator_id?: string
          currency?: string | null
          description?: string | null
          end_date?: string
          event_id?: string
          external_ticket_url?: string | null
          id?: string
          image_url?: string | null
          is_private?: boolean
          is_virtual?: boolean
          latitude?: number | null
          location?: string
          longitude?: number | null
          max_capacity?: number | null
          start_date?: string
          ticket_price?: number | null
          title?: string
          updated_at?: string
          virtual_url?: string | null
        }
        Relationships: []
      }
      user_events: {
        Row: {
          created_at: string
          event_id: string
          id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      user_follow_hosts: {
        Row: {
          created_at: string
          host_id: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          host_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          host_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_follow_venues: {
        Row: {
          created_at: string
          id: string
          user_id: string
          venue_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          venue_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          venue_id?: string
        }
        Relationships: []
      }
      user_follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
          status: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
          status?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
          status?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          accessibility: string[] | null
          budget_max: number | null
          budget_min: number | null
          created_at: string
          crowd_size: string[] | null
          days: string[] | null
          genres: string[] | null
          id: string
          interests: string[] | null
          latitude: number | null
          location: string | null
          longitude: number | null
          max_distance_km: number | null
          notifications: Json | null
          time_of_day: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          accessibility?: string[] | null
          budget_max?: number | null
          budget_min?: number | null
          created_at?: string
          crowd_size?: string[] | null
          days?: string[] | null
          genres?: string[] | null
          id?: string
          interests?: string[] | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          max_distance_km?: number | null
          notifications?: Json | null
          time_of_day?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          accessibility?: string[] | null
          budget_max?: number | null
          budget_min?: number | null
          created_at?: string
          crowd_size?: string[] | null
          days?: string[] | null
          genres?: string[] | null
          id?: string
          interests?: string[] | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          max_distance_km?: number | null
          notifications?: Json | null
          time_of_day?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
      venue_posts: {
        Row: {
          content: string | null
          created_at: string
          host_id: string
          id: string
          image_urls: string[] | null
          is_featured: boolean | null
          post_type: string
          status: string
          title: string
          updated_at: string
          venue_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          host_id: string
          id?: string
          image_urls?: string[] | null
          is_featured?: boolean | null
          post_type?: string
          status?: string
          title: string
          updated_at?: string
          venue_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          host_id?: string
          id?: string
          image_urls?: string[] | null
          is_featured?: boolean | null
          post_type?: string
          status?: string
          title?: string
          updated_at?: string
          venue_id?: string
        }
        Relationships: []
      }
      venues: {
        Row: {
          address: string | null
          amenities: string[] | null
          capacity: number | null
          city: string | null
          contact_email: string | null
          contact_phone: string | null
          country: string | null
          created_at: string
          description: string | null
          host_id: string
          id: string
          image_urls: string[] | null
          name: string
          updated_at: string
          venue_type: string | null
          website_url: string | null
        }
        Insert: {
          address?: string | null
          amenities?: string[] | null
          capacity?: number | null
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          host_id: string
          id?: string
          image_urls?: string[] | null
          name: string
          updated_at?: string
          venue_type?: string | null
          website_url?: string | null
        }
        Update: {
          address?: string | null
          amenities?: string[] | null
          capacity?: number | null
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          host_id?: string
          id?: string
          image_urls?: string[] | null
          name?: string
          updated_at?: string
          venue_type?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_venues_host_id"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_distance: {
        Args: { lat1: number; lat2: number; lon1: number; lon2: number }
        Returns: number
      }
      get_admin_role: {
        Args: { _user_id?: string }
        Returns: Database["public"]["Enums"]["admin_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["user_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id?: string }; Returns: boolean }
      is_member_of_group: {
        Args: { _group_id: string; _user_id?: string }
        Returns: boolean
      }
    }
    Enums: {
      admin_role: "super_admin" | "admin" | "moderator"
      business_type: "venue" | "band" | "team" | "host"
      user_role: "user" | "host" | "admin"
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
    Enums: {
      admin_role: ["super_admin", "admin", "moderator"],
      business_type: ["venue", "band", "team", "host"],
      user_role: ["user", "host", "admin"],
    },
  },
} as const
