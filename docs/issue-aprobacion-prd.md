## Solicitud de aprobación · H0.3 PRD de Lumina

Profesor / compañero revisor: por favor revisen y aprueben el PRD del Sprint 0 del proyecto
**Lumina · Pizarra de Dibujo Digital** (proyecto n.º 27, Libia Berrío, C.I. 27.545.345).

- PRD completo: [`docs/PRD.md`](docs/PRD.md)
- Sitio de referencia estudiado: Excalidraw
- Ingeniería inversa con 14 hallazgos y capturas: [`docs/ingenieria-inversa.md`](docs/ingenieria-inversa.md)

### Resumen para aprobar

**Problema:** falta una herramienta de dibujo ligera, accesible y usable desde móvil o escritorio
para bocetar ideas rápidas sin configuración.

**MVP (6 funcionalidades):** lienzo con trazos y selección de color/grosor, guardado de pizarras
en PostgreSQL, borrador y limpieza, exportación PNG, control de versiones con PR y autenticación básica.

**Métrica de éxito:** un usuario dibuja y guarda un trazo en menos de 15 segundos.

### Modelo de datos inicial

```mermaid
erDiagram
  USUARIO ||--o{ PIZARRA : crea
  PIZARRA ||--o{ TRAZO : contiene
  USUARIO {
    bigint id PK
    text nombre
    text correo UK
  }
  PIZARRA {
    bigint id PK
    bigint usuario_id FK
    text titulo
    jsonb metadata
    timestamptz actualizado_en
  }
  TRAZO {
    bigint id PK
    bigint pizarra_id FK
    integer orden
    text tipo
    jsonb puntos
    text color
    numeric grosor
  }
```

Detalle de tipos, restricciones, índices y decisiones en la sección 8 del PRD.

### Checklist de revisión

- [ ] El problema y los usuarios están claros.
- [ ] El MVP tiene entre 5 y 8 funcionalidades.
- [ ] La métrica de éxito es medible.
- [ ] Los requisitos funcionales tienen prioridad.
- [ ] El modelo de datos cubre usuario → pizarra → trazo.
- [ ] Se respeta SQL manual parametrizado y nueva migración (`002_lumina_board_model.sql`).
- [ ] La carpeta `src/shared/structures/` y `src/shared/algorithms/` queda para el estudiante.

Por favor dejen un comentario con **✅ Aprobado** o los cambios que debo hacer antes de seguir con H2.1.
Gracias.
