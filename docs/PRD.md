# PRD · Lumina (Pizarra de Dibujo Digital)

> Documento de requisitos del producto (Product Requirements Document).
> Complétalo en el Sprint 0 (historia H0.3) y pide la aprobación del profesor en un Issue.
> Cada requisito funcional (RF) se convierte en un Issue con la plantilla "Historia de usuario".
> Issue de aprobación de este PRD: [#47](https://github.com/libia25/pizarradibujo/issues/47).

| Campo | Valor |
| --- | --- |
| Alumno |libia berrios .C.I:27.545.345 |
| Proyecto n.º |27 |
| Sitio de referencia |Excalidraw |
| Compañero revisor | |
| URL desplegada | (se completa en el Sprint 5) |

## 1. Problema

Falta de herramientas de dibujo colaborativas,ligeras y accesibles en la web que permiten a estudiantes y equipos de trabajo plasmar ideas visuales, esquemas y diagramas rápidamente desde cualquier dispositivo sin fricciones ni configuraciones complejas.


## 2. Usuarios

- **Usuario principal:**Estudiantes, niños, desarrolladores que necesitan realizar bocetos rápidos de arquitecturas de software, flujos o notas visuales desde laptops o PCs de escritorio ..
- **Usuario secundario:**Equipos de trabajo para lluvias de ideas visuales.


## 3. Objetivo y métrica de éxito

«Un usuario dibujó y guarda un trazo en el lienzo en menos de 15 segundos .».

## 4. Alcance del MVP

Entre 5 y 8 funcionalidades que SÍ entran este semestre.

1 . Lienzo interactivo web para trazos libres con selección de color y grosor.
2 . Guardado de pizarras y proyectos en la base de datos relacional.
3 . Herramienta de borrador y limpieza del lienzo.
4 . Exportación del dibujo a imagen (PNG/JPEG).
5 . Control de versiones con Git y Pull Requests.
6 . Autenticación básica de usuarios.

### Funcionalidades → carpetas de `src/` (screaming architecture)

Cada funcionalidad del alcance será una carpeta en `src/`. Nómbralas en inglés y en plural.

| Funcionalidad | Carpeta |
| pizarras |  ` src/boards `  |
| trazos / dibujos |  ` src/dibujos `  |
| usuarios |  ` src/users `  |

## 5. Fuera de alcance

Salas de chat de voz o videollamada.
- Sincronización multiusuario simultánea en tiempo - real con WebSockets complejos.

## 6. Requisitos funcionales

| identificación | Requisito | Prioridad (alta, media, baja) |
| RF-01 | Crear, editar y guardar nuevas pizarras de dibujo. | Alta |
| RF-02 | Registrar trazos fluidos con diferentes grosores. | Alta |
| RF-03 | Exportar el lienzo activo como imagen descargable. | Media |

## 7. Requisitos no funcionales

- Responsive, móvil primero (375 px y 1280 px).
- Lighthouse ≥ 90 en Accesibilidad y Buenas prácticas.
- 0 errores en la consola del navegador.
- Funciona con 10.000 registros sin congelarse.

## 8. Modelo de datos (inicial)

Tres entidades cubren el MVP: un **usuario** crea **pizarras** y cada pizarra contiene **trazos**.
Se guarda el trazo como datos vectoriales (no como PNG), para poder deshacer, rehacer y re-renderizar.

```mermaid
erDiagram
  USUARIO ||--o{ PIZARRA : crea
  PIZARRA ||--o{ TRAZO : contiene

  USUARIO {
    bigint id PK
    text nombre
    text correo UK
    timestamptz creado_en
  }

  PIZARRA {
    bigint id PK
    bigint usuario_id FK
    text titulo
    jsonb metadata
    timestamptz creado_en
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
    timestamptz creado_en
  }
```

### Tablas PostgreSQL propuestas

| Tabla | Columna | Tipo | Restricción | Para qué sirve |
| --- | --- | --- | --- | --- |
| `usuarios` | `id` | `BIGSERIAL` | `PRIMARY KEY` | Identificador del autor |
| | `nombre` | `TEXT` | `NOT NULL`, longitud ≤ 80 | Nombre visible |
| | `correo` | `TEXT` | `NOT NULL`, `UNIQUE` | Inicio de sesión (RF-06) |
| | `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Auditoría |
| `pizarras` | `id` | `BIGSERIAL` | `PRIMARY KEY` | Identificador de la pizarra |
| | `usuario_id` | `BIGINT` | `REFERENCES usuarios(id) ON DELETE CASCADE` | Dueño |
| | `titulo` | `TEXT` | `NOT NULL`, longitud ≤ 120 | Título en el listado |
| | `metadata` | `JSONB` | `NOT NULL DEFAULT '{}'` | Preferencias: color de fondo, zoom, herramienta |
| | `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Auditoría |
| | `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Ordenar "recientes" |
| `trazos` | `id` | `BIGSERIAL` | `PRIMARY KEY` | Identificador del trazo |
| | `pizarra_id` | `BIGINT` | `REFERENCES pizarras(id) ON DELETE CASCADE` | Pizarra a la que pertenece |
| | `orden` | `INTEGER` | `NOT NULL` | Reconstruir el dibujo en orden |
| | `tipo` | `TEXT` | `CHECK (tipo IN ('lapiz', 'linea', 'rectangulo', 'borrador'))` | Herramienta usada |
| | `puntos` | `JSONB` | `NOT NULL` | Arreglo `[{x, y}, ...]` con coordenadas del canvas |
| | `color` | `TEXT` | `NOT NULL`, formato `#RRGGBB` | Color del trazo |
| | `grosor` | `NUMERIC(5,2)` | `NOT NULL`, `> 0` | Grosor en píxeles |
| | `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Auditoría |

**Índices previstos:** `pizarras(usuario_id, actualizado_en DESC)` para el listado reciente y
`trazos(pizarra_id, orden)` para cargar una pizarra sin ordenar en memoria.

**Decisiones:** se usa `JSONB` para los puntos porque el número de vértices varía por trazo;
la validación de forma se hará en el esquema Zod antes de insertar (regla 4 de `AGENTS.md`).
La exportación PNG no guarda la imagen: se genera desde los trazos cuando el usuario la pide.
La migración `002_lumina_board_model.sql` se creará en el Sprint 2; **no se editará** la `001_init.sql` de la plantilla.

## 9. Reto técnico distintivo

El reto técnico seleccionado es la ** Pila de deshacer y rehacer (Undo-Redo) combinada con la exportación a PNG ** , implementando una estructura lineal propia de pila en ` src/shared/structures/ ` para administrar el historial de trazos en memoria de forma eficiente antes de vaciarlo al lienzo o exportarlo como imagen final.

## 10. Riesgos y preguntas abiertas

- Asegurar el rendimiento óptimo del renderizado en lienzo al acumular una gran cantidad de trazos complejos.
