import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          email: string;
          full_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          email: string;
          full_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          email?: string;
          full_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      bills: {
  Row: {
    id: string;
    user_id: string;
    billing_start_date: string;
    billing_end_date: string;
    total_kwh: number;
    total_amount: number;
    tariff_per_kwh: number | null;
    daily_avg_usage: number | null;
    billing_period_days: number | null;
    property_type: string | null;
    rooms: number | null;
    household_size: number | null;
    property_area: number | null;
    appliances: string | null;
    created_at: string;
    updated_at: string;
  };
  Insert: {
    id?: string;
    user_id: string;
    billing_start_date: string;
    billing_end_date: string;
    total_kwh: number;
    total_amount: number;
    tariff_per_kwh?: number | null;
    daily_avg_usage?: number | null;
    billing_period_days?: number | null;
    property_type?: string | null;
    rooms?: number | null;
    household_size?: number | null;
    property_area?: number | null;
    appliances?: string | null;
    created_at?: string;
    updated_at?: string;
  };
  Update: {
    id?: string;
    user_id?: string;
    billing_start_date?: string;
    billing_end_date?: string;
    total_kwh?: number;
    total_amount?: number;
    tariff_per_kwh?: number | null;
    daily_avg_usage?: number | null;
    billing_period_days?: number | null;
    property_type?: string | null;
    rooms?: number | null;
    household_size?: number | null;
    property_area?: number | null;
    appliances?: string | null;
    created_at?: string;
    updated_at?: string;
  };
};
      household_details: {
        Row: {
          id: string;
          bill_id: string;
          property_type: string | null;
          rooms: number | null;
          household_size: number | null;
          appliances: string[] | null;
          property_area_sqft: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          bill_id: string;
          property_type?: string | null;
          rooms?: number | null;
          household_size?: number | null;
          appliances?: string[] | null;
          property_area_sqft?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          bill_id?: string;
          property_type?: string | null;
          rooms?: number | null;
          household_size?: number | null;
          appliances?: string[] | null;
          property_area_sqft?: number | null;
          created_at?: string;
        };
      };
    };
  };
};