# Modelo de datos — Sistema de Gestión de Solicitudes

Decisiones y diseño del modelo. Objetivo: simple de programar, simple de explicar en la entrevista.

## Entidades (mínimo pedido por el reto: 3)

| Entidad | Tabla | Rol en el dominio |
|---------|-------|-------------------|
| Solicitud | `solicitudes` | El corazón del sistema: un pedido de soporte que se registra y se gestiona. |
| HistorialEstado | `historial_estados` | Auditoría de cada cambio de estado: quién, cuándo y de qué estado a qué estado. |
| Usuario | `usuarios` | Agentes/admins de la mesa de ayuda que gestionan las solicitudes. |

## Diagrama entidad-relación

```text
usuarios 1 ────< solicitudes >──── 1 historial_estados
   │                  │                      │
   │                  │ usuario_asignado_id  │ usuario_id (autor)
   └──────────────────┴──────────────────────┘
```

- Un usuario puede tener muchas solicitudes asignadas (opcional: una solicitud puede estar sin asignar).
- Una solicitud tiene muchos registros de historial (uno por cada transición de estado).
- Un usuario puede ser el autor de muchos registros de historial.

## Atributos

### usuarios
| Campo | Tipo | Notas |
|-------|------|-------|
| id | INT PK autoincremental | |
| email | VARCHAR UNIQUE | login del agente |
| password_hash | VARCHAR | bcrypt (nunca la contraseña en claro) |
| nombre | VARCHAR | |
| rol | ENUM (`ADMIN`, `AGENTE`) | por defecto `AGENTE` |
| activo | BOOLEAN | permite desactivar sin borrar (auditoría) |
| created_at | DATETIME | |

### solicitudes
| Campo | Tipo | Notas |
|-------|------|-------|
| id | INT PK autoincremental | base del código de seguimiento |
| codigo | VARCHAR UNIQUE | formato `SOL-2026-000123` |
| titulo | VARCHAR | |
| descripcion | TEXT | |
| categoria | ENUM | `ACCESO_USUARIOS`, `HARDWARE`, `SOFTWARE`, `RED_INTERNET`, `IMPRESORAS` |
| estado | ENUM | `RECIBIDA`, `EN_PROCESO`, `RESUELTA`, `RECHAZADA` — default `RECIBIDA` |
| prioridad | ENUM | `BAJA`, `MEDIA`, `ALTA` — default `MEDIA` |
| nombre_solicitante | VARCHAR | quien registra (público, sin login) |
| email_solicitante | VARCHAR | contacto de respuesta |
| usuario_asignado_id | INT FK NULLABLE | agente responsable |
| created_at / updated_at | DATETIME | |

### historial_estados
| Campo | Tipo | Notas |
|-------|------|-------|
| id | INT PK autoincremental | |
| solicitud_id | INT FK | `ON DELETE CASCADE` |
| estado_anterior | ENUM NULLABLE | `NULL` en la creación |
| estado_nuevo | ENUM | |
| usuario_id | INT FK NULLABLE | autor del cambio; `NULL` si lo hizo el sistema (alta pública) |
| comentario | VARCHAR NULLABLE | motivo del cambio (útil al rechazar) |
| created_at | DATETIME | |

## Código de seguimiento (`SOL-2026-000123`)

Decisión: se genera a partir del `id` de la fila: `SOL-{año}-{id con 6 dígitos}`, dentro de la MISMA transacción del alta (insert → update del código → fila de historial). La columna es nullable solo porque el `id` no existe antes del insert; el service garantiza que ninguna fila quede sin código.

- No puede duplicarse: deriva de la clave primaria, no hay estado extra ni condiciones de carrera.
- Alternativa descartada: tabla de contadores por año con `UPDATE ... SELECT` dentro de una transacción. Da correlativo anual real, pero agrega una entidad y complejidad de concurrencia que no hace falta para el volumen del reto.
- Tradeoff asumido: el correlativo es global, no anual (en 2027 seguiría donde quedó). El formato pedido se cumple igual. Si el evaluador pide correlativo anual, el cambio es acotado.

## Máquina de estados

```text
RECIBIDA ──> EN_PROCESO ──> RESUELTA
    │              │
    │              └────> RECHAZADA
    └───────────────────> RECHAZADA

RESUELTA y RECHAZADA = finales (no admiten más transiciones).
```

Reglas:
1. Solo transiciones válidas de la máquina (se valida en el service, no solo en la UI).
2. Toda transición escribe una fila en `historial_estados` en la MISMA transacción de base de datos que actualiza el estado (o todo o nada).
3. El registro público crea la solicitud con estado `RECIBIDA` y una fila de historial con `estado_anterior = NULL`.

## Índices

- `solicitudes.codigo` — UNIQUE (búsqueda por tracking).
- `solicitudes.estado`, `categoria`, `email_solicitante`, `created_at` — filtros del panel admin.
- `historial_estados.solicitud_id` — carga del historial de una solicitud.

## Decisiones y tradeoffs

- **Sin borrado de solicitudes en v1**: el historial es la auditoría; no se borra, se cambia de estado. Se documenta como mejora futura (soft delete / archivado).
- **`ON DELETE CASCADE` solo en historial**: si una solicitud se eliminara (futuro), su historial no queda huérfano. En usuarios, `SET NULL` conserva el historial aunque se desactive/borre un agente.
- **Nombres en español** (`solicitudes`, `titulo`, `estado`): el reto define las entidades así ("solicitudes, historial_estados, usuarios") y la explicación en entrevista es directa.
- **Contraseñas**: solo `password_hash` (bcrypt). Nunca se persiste ni se loguea la contraseña.
