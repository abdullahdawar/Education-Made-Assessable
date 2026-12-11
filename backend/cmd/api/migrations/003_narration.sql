CREATE TABLE IF NOT EXISTS v2_narrators (
  id VARCHAR(64) PRIMARY KEY,
  language VARCHAR(16) NOT NULL,
  label VARCHAR(100) NOT NULL,
  config_hash CHAR(64) NOT NULL,
  experimental BOOLEAN NOT NULL
);
CREATE TABLE IF NOT EXISTS v2_narration (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  unit_id BIGINT NOT NULL,
  section_id VARCHAR(130) NOT NULL,
  narrator_id VARCHAR(64) NOT NULL,
  source_hash CHAR(64) NOT NULL,
  config_hash CHAR(64) NOT NULL,
  model_version VARCHAR(128) NOT NULL,
  dictionary_hash CHAR(64) NOT NULL,
  settings JSON NOT NULL,
  path VARCHAR(512) NOT NULL,
  audio_hash CHAR(64) NOT NULL,
  duration DOUBLE NOT NULL CHECK (duration > 0),
  status VARCHAR(16) NOT NULL CHECK (status IN ('generated','under-review','approved','published','experimental','stale','failed','queued')),
  reviewer VARCHAR(100),
  UNIQUE (unit_id, section_id, narrator_id, config_hash, source_hash),
  INDEX (unit_id, status),
  FOREIGN KEY (unit_id) REFERENCES v2_units(id),
  FOREIGN KEY (narrator_id) REFERENCES v2_narrators(id)
);
