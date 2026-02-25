-- Winday initial schema per TRD §4

-- User profile & preferences
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  wake_time time NOT NULL DEFAULT '07:00',
  work_start time NOT NULL DEFAULT '12:30',
  work_end time NOT NULL DEFAULT '20:30',
  sleep_time time NOT NULL DEFAULT '23:15',
  is_pro boolean DEFAULT false,
  notifications_prefs jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- User-defined goal blocks
CREATE TABLE IF NOT EXISTS blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL,
  label text NOT NULL,
  duration int NOT NULL,
  order_index int NOT NULL,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Daily completion records
CREATE TABLE IF NOT EXISTS completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  block_id uuid REFERENCES blocks(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  completed boolean DEFAULT false,
  completed_at timestamptz,
  UNIQUE(user_id, block_id, date)
);

-- Streak tracking [Pro]
CREATE TABLE IF NOT EXISTS streaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  block_id uuid REFERENCES blocks(id) ON DELETE CASCADE NOT NULL,
  current_streak int DEFAULT 0,
  longest_streak int DEFAULT 0,
  last_completed date,
  in_recovery boolean DEFAULT false,
  UNIQUE(user_id, block_id)
);

-- RLS policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own profile" ON profiles
  FOR ALL USING (auth.uid() = id);

CREATE POLICY "Users can CRUD own blocks" ON blocks
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can CRUD own completions" ON completions
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can CRUD own streaks" ON streaks
  FOR ALL USING (auth.uid() = user_id);
