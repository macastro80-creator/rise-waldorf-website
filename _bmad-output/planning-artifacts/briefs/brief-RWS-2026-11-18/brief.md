---
title: "Product Brief: RISE Waldorf School Website & Ecosystem (crwaldorf.org)"
status: final
created: 2026-11-18
updated: 2026-11-18
---

# Product Brief: RISE Waldorf School Website & Ecosystem (`crwaldorf.org`)

## 1. Executive Summary

El sitio web bilingüe (`EN`/`ES`) y ecosistema digital de **RISE Waldorf School** (`crwaldorf.org`) es una plataforma de conversión guiada por *storytelling* con un doble propósito estratégico: **hacer crecer la matrícula de la escuela** (con familias locales y familias que se mudan a la zona) y **acelerar la venta de los 15 lotes residenciales restantes de la comunidad RISE**, reconociendo que **visitar y probar la escuela es una parte decisiva del proceso de compra** de las familias que eligen vivir en RISE.

Anclado en la estética orgánica y editorial establecida en el Home (`http://localhost:4321/`: paleta *Warm Paper*, tipografía *Cormorant Garamond* con notas manuscritas en *Caveat*, acuarelas e ilustraciones botánicas) y en la visión pedagógica de la directora Amanda, el sitio público se estructura **como los capítulos de un libro**: sin botones en el Hero que interrumpan la lectura, con menú superior libre, enlaces de *"Siguiente capítulo"* al final de cada página y todas las preguntas frecuentes en una página dedicada (`/faq/`).

Para resolver la realidad operativa de una escuela Waldorf —donde el equipo pedagógico no es experto en sistemas ni en ventas— el proyecto planea el ecosistema completo desde el inicio, integrando el sitio público con **tres Hubs especializados**:
1. **Hub de Administración (Backend Sencillo y CRM Escolar):** Captura cada lead sin pérdidas, deriva automáticamente a `sales@risecostarica.com` a las familias interesadas en mudarse/comprar lote, automatiza una secuencia editable de **hasta 10 cartas aspiracionales**, da seguimiento a las familias que **visitaron o están probando la escuela**, filtra niños por **edad para avisar cuando se abre un nuevo grado**, y permite **editar los perfiles de maestros** ante la rotación docente.
2. **Hub de Padres (`/parents-hub/`):** Portal privado para familias actuales con calendario, menú semanal, horarios, actualizaciones por grado y recursos comunitarios.
3. **Hub de Maestros (`/teachers-hub/`):** Portal privado para docentes con carpetas de aula, especialidades, solicitudes de materiales y acceso directo a Google Workspace.

---

## 2. The Problem

1. **La escuela es el ancla emocional para vender los 15 lotes restantes, pero hoy la web no convierte:** Para las familias que evalúan comprar un lote en RISE, ver, visitar y **probar la escuela** con sus hijos es un paso determinante. Una web fragmentada o con botones en el Hero que sacan al lector antes de conectar con la historia desperdicia ese motor de conversión.
2. **Desconexión entre prospectos escolares e inmobiliarios:** Cuando una familia busca escuela para mudarse a Costa Rica, si se la envía fuera antes de capturar sus datos o si no se identifica su interés en un lote dentro del formulario escolar, el contacto se pierde tanto para la escuela como para `sales@risecostarica.com`.
3. **Fuga de leads en un equipo escolar sin cultura de ventas ni sistemas:** La prioridad de Amanda y los maestros son los niños, no operar un CRM complejo. Sin automatización, ocurren tres pérdidas críticas:
   - Prospectos que no reciben seguimiento cálido y aspiracional tras su primer contacto.
   - Familias que **visitan o prueban la escuela** y quedan sin seguimiento estructurado para cerrar su inscripción (y su decisión de lote).
   - Familias con niños en edades de **grados que la escuela aún no ofrece**, a quienes no se vuelve a contactar cuando ese nuevo grado finalmente se abre.
4. **Rotación docente y operación diaria dispersa:** Actualizar en la web a los maestros (su formación, origen e inspiración) requiere tocar código si no hay un panel simple, mientras que padres y docentes necesitan portales claros (*Parents Hub* y *Teachers Hub*) para sus recursos cotidianos.

---

## 3. The Solution

### 3.1 Frontend Público de Conversión: Un Libro en 5 Capítulos + `/visit/` + `/faq/`

Todo el sitio público respeta la estética de `http://localhost:4321/` bajo cuatro reglas: **(a)** cero botones en el Hero para no sacar al público de la lectura; **(b)** menú superior libre para navegar a voluntad; **(c)** botones al final de cada página para avanzar al siguiente capítulo o agendar visita; y **(d)** cero acordeones de FAQs dentro de los capítulos (todas las FAQs viven en `/faq/`).

- **Portada (`/` — Home):** *"Childhood, fully lived"* — visión integral (*Head, Heart, Hands*), el aula sin paredes en Santa Elena, aprendizaje relacional, mosaico de comunidad y los dos caminos para unirse a RISE: matricularse viviendo en la zona o comprar uno de los lotes de la comunidad para que los niños caminen por senderos seguros a la escuela.
- **Capítulo 1 (`/waldorf-education/` — Nuestro Enfoque):** Educar al ser humano completo (*thinking, feeling, willing*), integrando una base académica sólida (lectura, escritura, ortografía, matemáticas) con narrativa, arte, música y movimiento.
- **Capítulo 2 (`/programs/` — Un Día en RISE):** El ritmo real de **8:00 a.m. a 2:00 p.m.** (*Morning Circle, Main Lesson*, juego descalzo, huerta de la semilla a la mesa, flauta dulce, acuarela, horneado de pan) y la atención cercana en grupos pequeños (Kínder: ~14 niños con 2 maestras; Grados 1–6: 4 a 10 niños).
- **Capítulo 3 (`/our-teachers/` — Nuestros Maestros):** Capítulo propio dedicado al equipo docente: quiénes son, su **formación y mentoría Waldorf**, **de dónde son** (valorando el talento local e internacional) y **qué los inspiró a convertirse en maestros de RISE** (administrable desde el Hub de Administración).
- **Capítulo 4 (`/rise-community/` — La Comunidad y Vida en RISE):** Los festivales (*Enchanted Forest, Nativity Play, Maypole Dance, Advent Spiral*), la participación y educación para padres, y la experiencia de **vivir dentro de la comunidad RISE, adquirir un lote y probar la escuela en familia**.
- **Capítulo 5 (`/admissions-tuition/` — Admisiones y Colegiatura):** El camino claro en 3 pasos (**1. Visitar → 2. Probar la escuela (*Trial*) → 3. Aplicar**), tablas de colegiatura legibles en móvil y compromiso comunitario.
- **Páginas de Conversión y Consulta:**
  - **`/visit/` (Visítanos y Prueba la Escuela):** Captura datos de la familia, edades/años de nacimiento de cada hijo (incluyendo grados futuros) y si buscan **Solo Escuela** o **Escuela + Conocer Lotes en RISE** (disparando el lead a `sales@risecostarica.com` y mostrando `www.risecostarica.com` en la pantalla de confirmación).
  - **`/faq/` (Preguntas Frecuentes):** Página independiente con las 10 respuestas oficiales de la directora Amanda y preguntas clave sobre el proceso de prueba escolar y vida en la comunidad RISE.

### 3.2 Los 3 Hubs del Ecosistema (`Administración`, `Padres` y `Maestros`)

1. **Hub de Administración (`/admin-hub/` — Backend Sencillo y CRM Escolar):**
   - **Listado y Embudo de Leads (Visitas y Pruebas):** Estados visuales simples (`Nuevo` → `Contactado` → `Visita Agendada` → **`Visitó la Escuela`** → **`Probando la Escuela (Trial)`** → `Inscrito` / `En Espera por Grado`). Incluye vista dedicada de familias que ya visitaron o están en días de prueba, alertas de seguimiento y etiqueta de interés en lote (`sales@risecostarica.com`).
   - **Secuencia de hasta 10 Cartas Aspiracionales:** Editor bilingüe (`EN`/`ES`) para modificar las 10 cartas automáticas de *storytelling* (y correos de seguimiento post-visita) que enamoran a la familia sin intervención manual.
   - **Aviso por Apertura de Nuevo Grado (Filtro por Edad):** Permite filtrar a todos los niños registrados según su edad/año de nacimiento para avisar a sus familias cuando la escuela abre un nuevo grado.
   - **Gestor de Maestros y Contenido Clave:** Alta, baja y edición sencilla de perfiles de maestros (`/our-teachers/`) para responder a la rotación docente.
2. **Hub de Padres (`/parents-hub/`):**
   - Portal con acceso por contraseña para familias de la escuela: calendario escolar, menú semanal, horarios, waivers, avisos de la semana, actualizaciones por grado y formulario de retroalimentación.
3. **Hub de Maestros (`/teachers-hub/`):**
   - Portal con acceso por contraseña para docentes: carpetas por grado (*Kínder, Grados 1–2, 3–4, 5–6*), materias especiales (*Huerta, Música, Español, Trabajo Manual, Movimiento*), notas de staff, registro de horas familiares y hojas de necesidades de aula en Google Workspace.

---

## 4. What Makes This Different

- **La escuela como experiencia de prueba para decidir vivir en RISE:** Conecta explícitamente el recorrido escolar (*Visitar → Probar la escuela*) con la decisión familiar de mudarse y adquirir uno de los 15 lotes restantes en la comunidad RISE.
- **Narrativa de libro sin distracciones:** Cero botones en el Hero y FAQs en página separada (`/faq/`) para que el visitante lea la historia completa antes de elegir su siguiente capítulo.
- **Sistema comercial pensado para educadores Waldorf:** Automatiza el ruteo a `sales@risecostarica.com`, las 10 cartas aspiracionales, los recordatorios post-visita y las alertas de apertura de nuevo grado para que ningún lead dependa de habilidades de venta del equipo escolar.

---

## 5. Who This Serves

1. **Clientes de RISE / Familias que buscan mudarse y comprar un lote:** Familias para quienes visitar y probar la escuela de sus hijos es el factor decisivo para comprar uno de los 15 lotes restantes en RISE.
2. **Familias de la Zona (Pérez Zeledón / Santa Elena):** Padres locales que buscan educación Waldorf auténtica, bilingüe y en la naturaleza.
3. **Directora Amanda y Administración Escolar:** Gestionan leads, visitas, días de prueba, apertura de nuevos grados, las 10 cartas aspiracionales y los perfiles de maestros desde un Hub de Administración simple.
4. **Alejandra y Equipo Comercial de RISE (`sales@risecostarica.com`):** Reciben en tiempo real cada lead escolar con interés inmobiliario y acompañan su paso por la visita y prueba de la escuela.
5. **Padres Actuales y Maestros de RISE:** Cuentan con sus respectivos Hubs (`/parents-hub/` y `/teachers-hub/`) para la vida escolar diaria.

---

## 6. Success Criteria

1. **Impacto en Venta de Lotes RISE:** Contribuir directamente a la venta de los **15 lotes restantes** de la comunidad RISE convirtiendo el sitio web, la visita y los días de prueba escolar en un puente fluido hacia `sales@risecostarica.com`.
2. **Crecimiento de Matrícula y Apertura de Grados:** Incrementar las visitas, días de prueba (*trial*) e inscripciones de familias locales y reubicadas, contando con una base activa de niños segmentados por edad lista para llenar nuevos grados apenas se abran.
3. **Cero Leads Perdidos (100% de Trazabilidad):**
   - 100% de las familias que llenan `/visit/` entran automáticamente a la secuencia de hasta 10 cartas aspiracionales.
   - 100% de los leads con interés en mudarse/lote llegan al instante a `sales@risecostarica.com`.
   - 100% de las familias marcadas como *"Visitó la Escuela"* o *"Probando la Escuela"* quedan registradas en el Hub de Administración con seguimiento post-visita.
4. **Autonomía Operativa de la Escuela:** El equipo escolar puede actualizar perfiles de maestros (ante rotación), editar las 10 cartas aspiracionales y consultar los leads sin tocar código.

---

## 7. Scope & Versioning Strategy

Se planifica **todo el proyecto completo** en la arquitectura y las historias de usuario, organizando su construcción en versiones incrementales claras:

### Versión 1 (Foco Inmediato): Frontend Público de Conversión + Hub de Administración (Backend Sencillo)
- **Frontend Público Bilingüe (`EN`/`ES`):**
  - Estética `http://localhost:4321/` aplicada a todo el sitio, sin botones en el Hero y con navegación por capítulos al final de cada página.
  - Portada (`/`) + 5 Capítulos (`/waldorf-education/`, `/programs/`, `/our-teachers/`, `/rise-community/`, `/admissions-tuition/`).
  - Página dedicada de Preguntas Frecuentes (`/faq/`) con las 10 FAQs de Amanda + preguntas de lotes/comunidad.
  - Página y formulario de conversión (`/visit/`) con captura de edades/grados futuros y selector *Solo Escuela* vs. *Escuela + Lote en RISE* (con enlace post-captura a `www.risecostarica.com`).
- **Hub de Administración (`/admin-hub/` — Backend Sencillo):**
  - Ruteo automático de leads con interés en lote a `sales@risecostarica.com`.
  - Mini-CRM con listado y estados de familias (`Nuevo`, `Visita Agendada`, `Visitó la Escuela`, `Probando la Escuela`, `Inscrito`, `En Espera por Edad`) y alertas de seguimiento post-visita.
  - Filtro por edad de los niños para notificar a familias cuando se abre un nuevo grado.
  - Gestor editable de la secuencia automatizada de **hasta 10 cartas aspiracionales**.
  - Gestor editable de **Perfiles de Maestros** (`/our-teachers/`: formación, origen, inspiración).

### Versión 2: Hub de Padres y Hub de Maestros
- **Hub de Padres (`/parents-hub/`):** Acceso con contraseña, calendario, menú semanal, horarios, waivers, avisos semanales, pestañas por grado y recursos para familias.
- **Hub de Maestros (`/teachers-hub/`):** Acceso con contraseña, carpetas de aula por grado, materias especiales, notas de reuniones, necesidades de aula y enlaces a Google Workspace.
- **Extensión del Hub de Administración:** Gestión sencilla de los recursos y enlaces que alimentan el Hub de Padres y el Hub de Maestros.

### Explícitamente Fuera de Alcance
- Pagos de colegiatura o reserva de lotes con tarjeta de crédito en línea dentro de `crwaldorf.org`.
- Portal para estudiantes (los usuarios son padres, maestros y administración).
- Constructores visuales complejos tipo WordPress/Elementor que puedan romper la estética bloqueada del sitio.

---

## 8. Vision

En los próximos 1 a 3 años, `crwaldorf.org` será mucho más que el sitio web de una escuela: será la puerta de entrada emocional a la comunidad RISE en Santa Elena. Cada familia que sueñe con otra infancia para sus hijos —ya sea que viva en Pérez Zeledón o esté buscando mudarse a Costa Rica— recorrerá los capítulos del sitio como quien lee una historia viva, agendará su visita, probará la escuela, comprará uno de los 15 lotes para echar raíces en la comunidad, y luego usará los mismos Hubs del sitio para acompañar el crecimiento diario de sus hijos a medida que RISE abre nuevos grados.
