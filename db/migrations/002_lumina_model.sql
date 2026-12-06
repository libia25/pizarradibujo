-- Migración 002 · Modelo de datos de Lumina (Sprint 2 · H10.1 y H10.2).
--
-- Cinco tablas y una relación muchos a muchos:
--   users 1 ──< boards 1 ──< strokes
--   boards >──< tags   (la tabla puente board_tags)
--
-- Reglas de la historia H10.2:
--   * Claves primarias (PRIMARY KEY).
--   * Claves foráneas (REFERENCES ... ON DELETE CASCADE).
--   * Columnas obligatorias (NOT NULL).
--   * Valores repetidos controlados (UNIQUE).
--   * Datos imposibles rechazados (CHECK).
--
-- No se edita 001_init.sql: cada cambio a la base es una migración nueva.

CREATE TABLE users (
  id         integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  email      text        NOT NULL UNIQUE CHECK (email ~ '^[^@ ]+@[^@ ]+\.[^@ ]+$'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE boards (
  id         integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id   integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title      text        NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  background text        NOT NULL DEFAULT '#FFFFFF' CHECK (background ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE strokes (
  id         integer      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  board_id   integer      NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
  position   integer      NOT NULL CHECK (position >= 0),
  tool       text         NOT NULL CHECK (tool IN ('pencil', 'highlighter', 'line', 'rectangle', 'ellipse', 'eraser')),
  points     jsonb        NOT NULL CHECK (jsonb_typeof(points) = 'array' AND points <> '[]'::jsonb),
  color      text         NOT NULL CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  width      numeric(5,2) NOT NULL CHECK (width > 0 AND width <= 100),
  created_at timestamptz  NOT NULL DEFAULT now(),
  UNIQUE (board_id, position)
);

CREATE TABLE tags (
  id         integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text        NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 1 AND 40),
  color      text        NOT NULL DEFAULT '#5B4BFF' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Tabla puente: una pizarra tiene muchas etiquetas y una etiqueta pertenece a
-- muchas pizarras. La clave primaria compuesta impide repetir la misma pareja.
CREATE TABLE board_tags (
  board_id   integer     NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
  tag_id     integer     NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (board_id, tag_id)
);

-- Índices pensados para las búsquedas reales de la aplicación:
-- listar las pizarras recientes de un usuario, cargar los trazos en orden y
-- encontrar las pizarras que comparten una etiqueta.
CREATE INDEX boards_owner_updated_idx ON boards (owner_id, updated_at DESC);
CREATE INDEX boards_title_idx ON boards (lower(title));
CREATE INDEX strokes_board_position_idx ON strokes (board_id, position);
CREATE INDEX board_tags_tag_idx ON board_tags (tag_id, board_id);

-- La funcionalidad de ejemplo de la plantilla se reemplaza por Lumina (H2.1).
-- Se elimina con una migración NUEVA, nunca editando 001_init.sql.
DROP TABLE IF EXISTS tasks;
