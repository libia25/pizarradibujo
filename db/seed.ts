// Datos de prueba (historia H10.3).  Ejecuta:  npm run seed
//
// Genera 10.000 pizarras con usuarios, etiquetas, trazos y la relación muchos a
// muchos usando generate_series de PostgreSQL: una sola consulta por tabla y sin
// traer los datos a Node.js.
//
// El script es reproducible: empieza borrando lo anterior y todos los valores se
// calculan con fórmulas a partir del número de fila (n), no con random(). Así,
// dos personas que ejecuten `npm run seed` obtienen exactamente los mismos datos.
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Falta DATABASE_URL. Copia .env.example a .env.');
  process.exit(1);
}

const TOTAL_BOARDS = 10_000;
const TOTAL_USERS = 25;
const client = new pg.Client({ connectionString: url });
await client.connect();

try {
  await client.query('BEGIN');

  // El orden respeta las claves foráneas: primero las tablas hijas.
  await client.query('TRUNCATE board_tags, strokes, tags, boards, users RESTART IDENTITY CASCADE');

  // 25 usuarios: usuario01@lumina.test … usuario25@lumina.test
  await client.query(
    `INSERT INTO users (name, email, created_at)
     SELECT 'Usuario ' || lpad(n::text, 2, '0'),
            'usuario' || lpad(n::text, 2, '0') || '@lumina.test',
            timestamptz '2026-01-01 00:00:00+00' - (n || ' days')::interval
     FROM generate_series(1, $1::int) AS n`,
    [TOTAL_USERS],
  );

  // Ocho etiquetas fijas con colores de la paleta de Lumina.
  await client.query(
    `INSERT INTO tags (name, color)
     SELECT name, color
     FROM unnest(
       ARRAY['Ideas', 'Apuntes', 'Diagramas', 'Clases', 'Proyectos', 'Bosquejos', 'Reuniones', 'Personales'],
       ARRAY['#5B4BFF', '#168AAD', '#F0647B', '#FFB020', '#167A5B', '#8B5CF6', '#0EA5E9', '#EC4899']
     ) AS t(name, color)`,
  );

  // 10.000 pizarras repartidas entre los 25 usuarios.
  // El título, el fondo y las fechas dependen solo de n: son reproducibles.
  await client.query(
    `INSERT INTO boards (owner_id, title, background, created_at, updated_at)
     SELECT ((n - 1) % $1::int) + 1,
            'Pizarra ' || lpad(n::text, 5, '0') || ' · ' ||
              (ARRAY['Ideas', 'Apuntes', 'Diagramas', 'Clases', 'Proyectos', 'Bosquejos'])[1 + (n % 6)],
            (ARRAY['#FFFFFF', '#FFF7E6', '#F3F0FF', '#EAF7F2'])[1 + (n % 4)],
            timestamptz '2026-01-01 00:00:00+00' - ((n % 365) || ' days')::interval,
            timestamptz '2026-01-01 00:00:00+00' - ((n % 30) || ' hours')::interval
     FROM generate_series(1, $2::int) AS n`,
    [TOTAL_USERS, TOTAL_BOARDS],
  );

  // Dos trazos por pizarra (20.000 en total). Las coordenadas van entre 0 y 1
  // para que el dibujo se adapte a cualquier tamaño de lienzo.
  await client.query(
    `INSERT INTO strokes (board_id, position, tool, points, color, width)
     SELECT b.id,
            s.position,
            (ARRAY['pencil', 'line', 'rectangle', 'ellipse'])[1 + ((b.id + s.position) % 4)],
            jsonb_build_array(
              jsonb_build_object(
                'x', ((b.id * 7 + s.position) % 90) / 100.0,
                'y', ((b.id * 11 + s.position * 3) % 90) / 100.0
              ),
              jsonb_build_object(
                'x', (((b.id * 13 + s.position * 5) % 90) + 5) / 100.0,
                'y', (((b.id * 17 + s.position * 7) % 90) + 5) / 100.0
              )
            ),
            (ARRAY['#101426', '#5B4BFF', '#FFB020', '#F0647B', '#168AAD'])[1 + ((b.id + s.position) % 5)],
            2 + ((b.id + s.position) % 8)
     FROM boards b
     CROSS JOIN generate_series(1, 2) AS s(position)`,
  );

  // Relación muchos a muchos: cada pizarra recibe tres etiquetas.
  await client.query(
    `INSERT INTO board_tags (board_id, tag_id)
     SELECT b.id, ((b.id + g) % 8) + 1
     FROM boards b
     CROSS JOIN generate_series(0, 2) AS g
     ON CONFLICT (board_id, tag_id) DO NOTHING`,
  );

  const { rows } = await client.query<{
    users: number;
    boards: number;
    strokes: number;
    tags: number;
    board_tags: number;
  }>(
    `SELECT (SELECT count(*)::int FROM users) AS users,
            (SELECT count(*)::int FROM boards) AS boards,
            (SELECT count(*)::int FROM strokes) AS strokes,
            (SELECT count(*)::int FROM tags) AS tags,
            (SELECT count(*)::int FROM board_tags) AS board_tags`,
  );

  await client.query('COMMIT');

  const counts = rows[0]!;
  console.log('Semillas cargadas de forma reproducible:');
  console.log(`  ${counts.boards.toLocaleString('es-VE')} pizarras (H10.3)`);
  console.log(`  ${counts.strokes.toLocaleString('es-VE')} trazos`);
  console.log(`  ${counts.users.toLocaleString('es-VE')} usuarios`);
  console.log(`  ${counts.tags.toLocaleString('es-VE')} etiquetas`);
  console.log(`  ${counts.board_tags.toLocaleString('es-VE')} relaciones pizarra-etiqueta`);
} catch (error) {
  await client.query('ROLLBACK');
  console.error('No se pudieron cargar los datos:', (error as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}
