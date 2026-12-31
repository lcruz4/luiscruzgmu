CREATE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- uuid is chess.com's player id, which survives a username change
CREATE TABLE opponents (
  uuid uuid PRIMARY KEY,
  username text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX opponents_username ON opponents (lower(username));

-- One row per game, from my side of the board
CREATE TABLE games (
  uuid uuid PRIMARY KEY,
  url text NOT NULL UNIQUE,
  opponent_uuid uuid NOT NULL REFERENCES opponents (uuid),
  ended_at timestamptz NOT NULL,
  color text NOT NULL CHECK (color IN ('white', 'black')),
  result text NOT NULL CHECK (result IN ('win', 'loss', 'draw')),
  -- chess.com's code for how it ended: resigned, timeout, stalemate, ...
  termination text NOT NULL,
  my_rating int NOT NULL,
  opponent_rating int NOT NULL,
  -- null until the game has been reviewed on chess.com
  my_accuracy numeric(5, 2),
  opponent_accuracy numeric(5, 2),
  rated boolean NOT NULL,
  -- chess, chess960, ...
  rules text NOT NULL,
  -- bullet, blitz, rapid, daily
  time_class text NOT NULL,
  -- seconds+increment, or 1/seconds per move for daily
  time_control text NOT NULL,
  opening_url text,
  pgn text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX games_ended_at ON games (ended_at);
CREATE INDEX games_opponent_ended_at ON games (opponent_uuid, ended_at);

-- chess.com serves games in monthly archives; a finished month synced after it
-- closed is never fetched again
CREATE TABLE synced_months (
  month date PRIMARY KEY,
  synced_at timestamptz NOT NULL
);

CREATE TRIGGER opponents_set_updated_at BEFORE UPDATE ON opponents
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER games_set_updated_at BEFORE UPDATE ON games
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
