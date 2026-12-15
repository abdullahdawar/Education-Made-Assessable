CREATE TABLE IF NOT EXISTS v3_learners (
 id CHAR(36) PRIMARY KEY,
 last_seq BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS v3_invites (
 digest BINARY(32) PRIMARY KEY,
 learner CHAR(36) NOT NULL,
 expires BIGINT NOT NULL,
 consumed BOOLEAN NOT NULL DEFAULT FALSE,
 FOREIGN KEY (learner) REFERENCES v3_learners(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS v3_devices (
 id CHAR(36) PRIMARY KEY,
 learner CHAR(36) NOT NULL,
 pub BINARY(32) NOT NULL,
 access_hash BINARY(32) NOT NULL UNIQUE,
 refresh_hash BINARY(32) NOT NULL UNIQUE,
 access_until BIGINT NOT NULL,
 refresh_until BIGINT NOT NULL,
 platform VARCHAR(20),
 challenge VARCHAR(64),
 challenge_until BIGINT,
 active BOOLEAN NOT NULL DEFAULT FALSE,
 revoked BOOLEAN NOT NULL DEFAULT FALSE,
 UNIQUE(learner,id),
 FOREIGN KEY (learner) REFERENCES v3_learners(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS v3_recovery (
 device CHAR(36) PRIMARY KEY,
 spent BINARY(32) NOT NULL UNIQUE,
 rotation BOOLEAN NOT NULL,
 expires BIGINT NOT NULL,
 FOREIGN KEY (device) REFERENCES v3_devices(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS v3_nonces (
 device CHAR(36) NOT NULL,
 nonce BINARY(32) NOT NULL,
 PRIMARY KEY(device,nonce),
 FOREIGN KEY (device) REFERENCES v3_devices(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS v3_grants (
 learner CHAR(36) NOT NULL,
 course VARCHAR(80) NOT NULL,
 PRIMARY KEY(learner,course),
 FOREIGN KEY (learner) REFERENCES v3_learners(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS v3_practice (
 course VARCHAR(80) NOT NULL,
 revision INT NOT NULL,
 unit VARCHAR(80) NOT NULL,
 form VARCHAR(80) NOT NULL,
 version INT NOT NULL,
 options_json JSON NOT NULL,
 PRIMARY KEY(course,revision,unit,form,version),
 CHECK(revision>0 AND version>0)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS v3_events (
 learner CHAR(36) NOT NULL,
 device CHAR(36) NOT NULL,
 event_id CHAR(36) NOT NULL,
 seq BIGINT NOT NULL,
 digest BINARY(32) NOT NULL,
 payload JSON NOT NULL,
 result JSON NOT NULL,
 PRIMARY KEY(learner,event_id),
 UNIQUE(learner,seq),
 FOREIGN KEY(learner,device) REFERENCES v3_devices(learner,id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS v3_credit (
 learner CHAR(36) NOT NULL,
 course VARCHAR(80) NOT NULL,
 unit VARCHAR(80) NOT NULL,
 form VARCHAR(80) NOT NULL,
 event_id CHAR(36) NOT NULL,
 PRIMARY KEY(learner,course,unit,form),
 FOREIGN KEY(learner,event_id) REFERENCES v3_events(learner,event_id)
) ENGINE=InnoDB;
CREATE TRIGGER IF NOT EXISTS v3_keep_version BEFORE UPDATE ON v3_practice
 FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Practice versions are immutable';
CREATE TRIGGER IF NOT EXISTS v3_retain_version BEFORE DELETE ON v3_practice
 FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Practice versions are retained';
CREATE TRIGGER IF NOT EXISTS v3_keep_event BEFORE UPDATE ON v3_events
 FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Event receipts are immutable';
CREATE TRIGGER IF NOT EXISTS v3_retain_event BEFORE DELETE ON v3_events
 FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Event receipts are retained';

CREATE TABLE IF NOT EXISTS v3_membership (
 learner CHAR(36) PRIMARY KEY,
 institution BINARY(16) NOT NULL,
 FOREIGN KEY (learner) REFERENCES v3_learners(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS v3_staff (
 principal BINARY(16) PRIMARY KEY,
 institution BINARY(16) NOT NULL,
 authority ENUM('educator','institution_admin') NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS v3_assignments (
 principal BINARY(16) NOT NULL,
 learner CHAR(36) NOT NULL,
 PRIMARY KEY(principal,learner),
 FOREIGN KEY(principal) REFERENCES v3_staff(principal),
 FOREIGN KEY(learner) REFERENCES v3_learners(id)
) ENGINE=InnoDB;
