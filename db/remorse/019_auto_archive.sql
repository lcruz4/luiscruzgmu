-- Finished games already auto-archived for a player, so one they restore
-- stays restored
CREATE TABLE game_auto_archives (
  game_id int NOT NULL REFERENCES games (id) ON DELETE CASCADE,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (game_id, email)
);
