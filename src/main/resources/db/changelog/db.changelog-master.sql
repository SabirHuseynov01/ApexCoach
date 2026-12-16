--liquibase formatted sql

--changeset apexcoach:001-initial-schema
--comment: ApexCoach initial schema (mirrors the JPA entities; Hibernate runs in validate mode)
CREATE TABLE users (
                       id uuid PRIMARY KEY,
                       email varchar(255) NOT NULL UNIQUE,
                       password_hash varchar(255) NOT NULL,
                       display_name varchar(255) NOT NULL,
                       role varchar(255) NOT NULL CHECK (role IN ('USER', 'ADMIN')),
                       enabled boolean NOT NULL,
                       created_at timestamp(6) with time zone NOT NULL
);

CREATE TABLE telemetry_files (
                                 id uuid PRIMARY KEY,
                                 user_id uuid NOT NULL REFERENCES users (id),
                                 simulation_type varchar(255) NOT NULL CHECK (simulation_type IN (
                                                                                                  'IRACING',
                                                                                                  'ASSETTO_CORSA_COMPETIZIONE',
                                                                                                  'F1_25',
                                                                                                  'LE_MANS_ULTIMATE',
                                                                                                  'AUTOMOBILISTA_2',
                                                                                                  'RACE_ROOM',
                                                                                                  'RENNSPORT',
                                                                                                  'GENERIC_CSV'
                                     )),
                                 file_name varchar(255) NOT NULL,
                                 file_size_bytes bigint NOT NULL,
                                 uploaded_at timestamp(6) with time zone NOT NULL
);

CREATE TABLE laps (
                      id uuid PRIMARY KEY,
                      telemetry_file_id uuid NOT NULL REFERENCES telemetry_files (id) ON DELETE CASCADE,
                      lap_number integer NOT NULL,
                      lap_time double precision,
                      sector1_time double precision,
                      sector2_time double precision,
                      sector3_time double precision,
                      valid boolean NOT NULL,
                      CONSTRAINT uq_laps_file_lap UNIQUE (telemetry_file_id, lap_number)
);

CREATE TABLE telemetry_points (
                                  id uuid PRIMARY KEY,
                                  lap_id uuid NOT NULL REFERENCES laps (id) ON DELETE CASCADE,
                                  session_time double precision NOT NULL,
                                  lap_time double precision NOT NULL,
                                  lap_distance double precision NOT NULL,
                                  speed double precision NOT NULL,
                                  rpm double precision NOT NULL,
                                  gear integer NOT NULL,
                                  throttle double precision NOT NULL,
                                  brake double precision NOT NULL,
                                  clutch double precision NOT NULL,
                                  steering_angle double precision NOT NULL,
                                  lateralg double precision NOT NULL,
                                  longitudinalg double precision NOT NULL,
                                  verticalg double precision NOT NULL,
                                  posx double precision NOT NULL,
                                  posy double precision NOT NULL,
                                  posz double precision NOT NULL,
                                  yaw double precision NOT NULL,
                                  pitch double precision NOT NULL,
                                  roll double precision NOT NULL
);

-- lap_id is UNIQUE, so PostgreSQL already creates an index for it (no extra index needed).
CREATE TABLE lap_analyses (
                              id uuid PRIMARY KEY,
                              lap_id uuid NOT NULL UNIQUE,
                              status varchar(255) NOT NULL CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED')),
                              result_json text NOT NULL,
                              analyzed_at timestamp(6) with time zone NOT NULL
);

-- Spring Modulith JPA event publication registry.
-- serialized_event holds JSON and can exceed 255 chars, so it must be TEXT.
CREATE TABLE event_publication (
                                   id uuid PRIMARY KEY,
                                   listener_id text NOT NULL,
                                   event_type text NOT NULL,
                                   serialized_event text NOT NULL,
                                   publication_date timestamp(6) with time zone NOT NULL,
                                   completion_date timestamp(6) with time zone,
                                   status varchar(255) CHECK (status IN ('PUBLISHED', 'PROCESSING', 'COMPLETED', 'FAILED', 'RESUBMITTED')),
                                   completion_attempts integer NOT NULL,
                                   last_resubmission_date timestamp(6) with time zone
);

CREATE INDEX idx_telemetry_files_user_id ON telemetry_files (user_id);
-- (telemetry_file_id, lap_number) is covered by uq_laps_file_lap, so no separate laps index is needed.
-- Trace queries are always: WHERE lap_id = ? ORDER BY lap_distance
CREATE INDEX idx_telemetry_points_lap_distance ON telemetry_points (lap_id, lap_distance);
CREATE INDEX idx_event_publication_completion_date ON event_publication (completion_date);
--rollback DROP TABLE IF EXISTS event_publication;
--rollback DROP TABLE IF EXISTS lap_analyses;
--rollback DROP TABLE IF EXISTS telemetry_points;
--rollback DROP TABLE IF EXISTS laps;
--rollback DROP TABLE IF EXISTS telemetry_files;
--rollback DROP TABLE IF EXISTS users;