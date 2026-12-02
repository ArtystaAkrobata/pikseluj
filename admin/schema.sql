CREATE TABLE IF NOT EXISTS daily_counts (
  day TEXT NOT NULL,
  edition TEXT NOT NULL CHECK (edition IN ('family','commercial')),
  event TEXT NOT NULL CHECK (event IN ('visit','install','standalone','drawing','minigame','map','collection','magic','qr')),
  count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  PRIMARY KEY (day, edition, event)
);
