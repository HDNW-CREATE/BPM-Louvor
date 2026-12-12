// Tipos do banco no formato gerado por `supabase gen types typescript`.
// Depois de criar o projeto, regenere com:
//   npx supabase gen types typescript --project-id <ref> --schema public > src/types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Permite ao createClient deduzir as opções certas automaticamente
  __InternalSupabase: {
    PostgrestVersion: '12.2.3';
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          id: string;
          ministry: string | null;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id: string;
          ministry?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          ministry?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      songs: {
        Row: {
          artist: string | null;
          beat_offset_seconds: number | null;
          bpm: number;
          bpm_confidence: number | null;
          bpm_detected: number | null;
          bpm_source: Database['public']['Enums']['bpm_source'];
          created_at: string;
          duration_seconds: number | null;
          file_path: string;
          file_size_bytes: number | null;
          id: string;
          is_favorite: boolean;
          mime_type: string | null;
          musical_key: string | null;
          notes: string | null;
          tags: string[];
          time_signature: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          artist?: string | null;
          beat_offset_seconds?: number | null;
          bpm: number;
          bpm_confidence?: number | null;
          bpm_detected?: number | null;
          bpm_source?: Database['public']['Enums']['bpm_source'];
          created_at?: string;
          duration_seconds?: number | null;
          file_path: string;
          file_size_bytes?: number | null;
          id?: string;
          is_favorite?: boolean;
          mime_type?: string | null;
          musical_key?: string | null;
          notes?: string | null;
          tags?: string[];
          time_signature?: string;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          artist?: string | null;
          beat_offset_seconds?: number | null;
          bpm?: number;
          bpm_confidence?: number | null;
          bpm_detected?: number | null;
          bpm_source?: Database['public']['Enums']['bpm_source'];
          created_at?: string;
          duration_seconds?: number | null;
          file_path?: string;
          file_size_bytes?: number | null;
          id?: string;
          is_favorite?: boolean;
          mime_type?: string | null;
          musical_key?: string | null;
          notes?: string | null;
          tags?: string[];
          time_signature?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      bpm_source: 'auto' | 'tap' | 'manual';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database['public'];

export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T];
