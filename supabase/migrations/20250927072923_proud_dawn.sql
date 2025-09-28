/*
  # Energy Bills Analysis Schema

  1. New Tables
    - `bills`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `billing_period_start` (date)
      - `billing_period_end` (date)
      - `energy_consumption_kwh` (numeric)
      - `total_amount` (numeric)
      - `tariff_per_kwh` (numeric, nullable)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `household_details`
      - `id` (uuid, primary key)  
      - `bill_id` (uuid, foreign key to bills)
      - `property_type` (text, nullable)
      - `rooms` (integer, nullable)
      - `household_size` (integer, nullable)
      - `appliances` (text[], nullable)
      - `property_area_sqft` (numeric, nullable)

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users to manage their own data

  3. Indexes
    - Index on user_id for efficient bill queries
    - Index on billing_period_start for timeline sorting
*/

CREATE TABLE IF NOT EXISTS bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  billing_period_start date NOT NULL,
  billing_period_end date NOT NULL,
  energy_consumption_kwh numeric NOT NULL CHECK (energy_consumption_kwh >= 0),
  total_amount numeric NOT NULL CHECK (total_amount >= 0),
  tariff_per_kwh numeric CHECK (tariff_per_kwh >= 0),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS household_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id uuid REFERENCES bills(id) ON DELETE CASCADE NOT NULL UNIQUE,
  property_type text,
  rooms integer CHECK (rooms > 0),
  household_size integer CHECK (household_size > 0),
  appliances text[],
  property_area_sqft numeric CHECK (property_area_sqft > 0),
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE household_details ENABLE ROW LEVEL SECURITY;

-- Policies for bills table
CREATE POLICY "Users can read own bills"
  ON bills
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own bills"
  ON bills
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bills"
  ON bills
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own bills"
  ON bills
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policies for household_details table
CREATE POLICY "Users can read own household details"
  ON household_details
  FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM bills WHERE bills.id = household_details.bill_id AND bills.user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own household details"
  ON household_details
  FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM bills WHERE bills.id = household_details.bill_id AND bills.user_id = auth.uid()
  ));

CREATE POLICY "Users can update own household details"
  ON household_details
  FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM bills WHERE bills.id = household_details.bill_id AND bills.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM bills WHERE bills.id = household_details.bill_id AND bills.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete own household details"
  ON household_details
  FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM bills WHERE bills.id = household_details.bill_id AND bills.user_id = auth.uid()
  ));

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_bills_user_id ON bills(user_id);
CREATE INDEX IF NOT EXISTS idx_bills_period ON bills(billing_period_start DESC);
CREATE INDEX IF NOT EXISTS idx_household_details_bill_id ON household_details(bill_id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for bills table
CREATE TRIGGER update_bills_updated_at 
  BEFORE UPDATE ON bills 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();