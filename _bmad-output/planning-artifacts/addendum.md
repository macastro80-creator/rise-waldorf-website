---
title: "PRD Addendum: RISE Waldorf School Website & Ecosystem (crwaldorf.org)"
status: final
created: 2026-11-18
updated: 2026-11-18
---

# PRD Addendum: Especificaciones de Datos, Flujos de Automatización y Contenido de Amanda

Este documento complementa el [prd.md](file:///Users/alejandracastro/Desktop/RWS/_bmad-output/planning-artifacts/prds/prd-RWS-2026-11-18/prd.md) preservando el modelo de datos sugerido para la Arquitectura (`bmad-architecture`), la estructura del menú lateral del **Hub de Administración (`/admin-hub/`)**, el esquema de las **10 Cartas Aspiracionales** y el contenido íntegro de la directora Amanda ([Amanda's comments.pdf](file:///Users/alejandracastro/Desktop/RWS/Amanda's comments.pdf)).

---

## 1. Modelo de Datos Clave para la Arquitectura

### 1.1 Familias (`family_leads`) y Niños (`family_children`)
- **`family_leads`**:
  - `id` (UUID)
  - `parent_names` (Texto — nombre de los padres)
  - `email` (Texto)
  - `whatsapp_phone` (Texto)
  - `locale` (`'en'` | `'es'`)
  - `intent_visit_school` (Booleano — *Visitar la escuela*)
  - `intent_trial` (Booleano — *Tener un trial*)
  - `intent_community_lots` (Booleano — *Conocer lotes en la comunidad*)
  - `lot_crm_notified_at` (Timestamp — confirmación de envío a `sales@risecostarica.com`)
  - `stage` (`'new'` | `'visit_scheduled'` | `'visited'` | `'trial_active'` | `'enrolled'` | `'waitlist_future_grade'` | `'declined_by_family'` | `'declined_by_school'`)
  - `visited_at` (Timestamp — fecha en que se marcó `Visitó la Escuela`, dispara el correo post-visita y token de feedback)
  - `amanda_interview_completed_at` (Timestamp NULL — entrevista de 45 min vía Calendly completada)
  - `visit_approved_at` (Timestamp NULL — aprobación de Amanda para avanzar a *Two-Day Trial* y facturar)
  - `trial_start_date` / `trial_end_date` (Date NULL — fechas del *Two-Day Trial*, validadas contra `holiday_break` y `field_trip`)
  - `invoice_sent_at` (Timestamp NULL — marcado por Anastasia tras enviar factura de Trial/aplicación)
  - `payment_confirmed_at` / `payment_confirmed_by` (Timestamp NULL / Texto — marcado por Justin al recibir pago)
  - `teachers_notified_at` / `kitchen_notified_at` / `faculty_agenda_added_at` (Timestamps NULL — seguimiento SOP pre-trial)
  - `day_of_checklist_jsonb` (JSONB — estado de los 9 ítems del *Day-of Visit Preparation Checklist*)
  - `next_followup_alert_at` (Date — fecha seleccionada en el calendario para disparar la alerta de follow-up)
  - `visit_feedback_token` (Texto único para `/visit/feedback/?token=...`)
  - `visit_feedback_jsonb` (`{ rating, what_they_liked, child_experience, questions, interested_in_trial, interested_in_lot, submitted_at }`)
  - `current_letter_step` (`0..10` — progreso en la secuencia mensual de las 10 cartas aspiracionales)
  - `next_letter_due_at` (Timestamp — programado a +30 días por defecto entre cada carta)
  - `unsubscribed_at` (Timestamp NULL — al desuscribirse con el enlace de 1 clic, detiene el envío de cartas posteriores)
  - `notes` (Texto)
  - `created_at`, `updated_at`
- **`family_children`** (Relación `1:N` con `family_leads`):
  - `id` (UUID)
  - `family_id` (UUID -> `family_leads.id`)
  - `child_name` (Texto)
  - `child_birth_date` (Date — fecha de nacimiento exacta)
  - `enrollment_status` (`'prospect'` | `'in_trial'` | `'enrolled'` | `'future_grade_waitlist'`)
  - `grade_group_id` (UUID NULL -> referencia a `school_grade_groups.id`, permitiendo asignarlo a grupos combinados o individuales)
  - `allergies_dietary` (Texto — alergias y restricciones dietéticas destacadas para **Cocina** y seguridad del aula)
  - `student_background_notes` (Texto — contexto académico/emocional capturado en `/application/` para revisión docente)
  - `application_completed_at` (Timestamp NULL — fecha en que se completó la aplicación nativa `/application/`)
- **`teacher_observations`** (Formulario nativo de observación docente `/trial/observation/?token=...`, reemplaza el Google Form externo):
  - `id` (UUID)
  - `family_id` (UUID -> `family_leads.id`)
  - `child_id` (UUID -> `family_children.id`)
  - `teacher_name` (Texto)
  - `observation_jsonb` (`{ engagement, social_readiness, academic_fit, notes, recommendation }`)
  - `submitted_at` (Timestamp)
- **`school_grade_groups`** (Grados dinámicos que la directora puede armar, combinar o separar desde `/admin-hub/`, incluyendo sus costos asociados):
  - `id` (UUID)
  - `slug` (ej. `'kindergarten'`, `'grades-1-2'`, `'grades-3-4'`, `'grades-5-6'`, o individuales `'grade-1'`, `'grade-2'`, `'grade-7'`, etc.)
  - `name_en` / `name_es` (ej. `"Grades 1–2"` / `"Primero y Segundo"`)
  - `min_age_years` / `max_age_years` (Rango de edad calculado usando la fecha de corte anual configurable `age_cutoff_month_day` en `site_config`)
  - `annual_tuition_usd` (Numérico/Texto — costo anual del grado)
  - `semester_tuition_usd` (Numérico/Texto — costo semestral del grado)
  - `materials_fee_usd` (Numérico/Texto — costo de materiales del grado)
  - `is_active_open` (Booleano — `true` si el grado está abierto actualmente; `false` si es un grado futuro en lista de espera)
  - `sort_order` (Entero)
- **`tuition_general_config`** (dentro de `site_config` o tabla dedicada, editable en `6. Costos y Colegiatura`):
  - `trial_fee_usd` (Numérico/Texto — **Costo del Trial** / días de prueba)
  - `trial_notes_en` / `trial_notes_es` (Notas sobre duración e inclusiones del *Trial*)
  - `materials_notes_en` / `materials_notes_es` (Notas sobre lo que cubre el costo de materiales)
- **`grade_teacher_assignments`** (Relación `M:N` para que la directora asigne docentes titulares y de especialidad a cada grado o grupo combinado):
  - `grade_group_id` (UUID -> `school_grade_groups.id`)
  - `teacher_profile_id` (UUID -> `teacher_profiles.id`)
  - `assignment_role` (`'lead'` | `'co_teacher'` | `'subject_specialist'`)

### 1.2 Usuarios de los Hubs (`hub_users`) y Perfiles de Maestros (`teacher_profiles` para Capítulo 3 `/our-teachers/`)
- **`hub_users`** (Altas y bajas gestionadas desde `/admin-hub/`):
  - `id` (UUID)
  - `email` (Texto único — credencial de acceso)
  - `password_hash` / `magic_invite_token` (para activar cuenta al recibir el correo de alta)
  - `full_name` (Texto)
  - `role` (`'admin'` | `'parent'` | `'teacher'`)
  - `family_id` (UUID opcional -> vincula al usuario Padre con sus hijos y grados en `family_leads` / `family_children`)
  - `teacher_profile_id` (UUID opcional -> vincula al usuario Maestro con su perfil en `teacher_profiles`)
  - `is_active` (Booleano — al desactivar por rotación docente o egreso familiar, revoca inmediatamente el acceso a `/teachers-hub/` o `/parents-hub/`)
- **`teacher_profiles`**:
  - `id` (UUID), `slug`, `name`, `email`, `photo_url`, `sort_order`, `is_active` (Booleano para manejar rotación tanto en `/our-teachers/` como en su usuario de `/teachers-hub/`).
  - `translations_jsonb` (`en` y `es`):
    - `role` (Rol / Grado que acompaña)
    - `training` (**Formación académica y mentoría Waldorf**)
    - `origin` (**De dónde es**)
    - `inspiration` (**Qué lo inspiró a convertirse en maestro de esta escuela**)

### 1.3 Cartas Mensuales por Mes Calendario y Plantillas Automáticas (`aspirational_letters`)
- `letter_type` (`'welcome_immediate'` | `'monthly_calendar'` | `'post_visit'`)
- `calendar_month` (`1..12` — mes del año al que pertenece la carta: `5 = Mayo (Maypole)`, `10 = Octubre (Enchanted Forest)`, `12 = Diciembre (Advent Spiral / Nativity Play)`, etc.; `NULL` para `welcome_immediate` y `post_visit`).
- `send_day_of_month` (Día del mes en que se despacha automáticamente la carta de ese mes, ej. día `5` de cada mes).
- `is_active` (Booleano).
- `translations_jsonb` (`en` y `es`):
  - `subject` (Asunto de la carta)
  - `preview_text`
  - `what_happens_and_why_markdown` (Cuerpo narrativo *storytelling* enfocado en **qué ocurre ese mes en la escuela y por qué se hace así pedagógicamente**)
  - `cta_label` y `cta_url`

### 1.4 Eventos y Períodos del Calendario Escolar (`school_calendar_events`)
- `id` (UUID)
- `start_date` (Date — fecha de inicio)
- `end_date` (Date — fecha de fin; igual a `start_date` si es de un solo día)
- `category` (`'academic_term'` | `'holiday_break'` | `'field_trip'` | `'festival'` | `'visit_trial_window'` | `'internal_community'`)
- `is_school_open_for_visits` (Booleano — `false` durante vacaciones/feriados/*field trips* para avisar en `/visit/` y alertar cruces de *Trial* en `/admin-hub/`)
- `visibility` (`'public'` | `'hubs_only'`)
- `translations_jsonb` (`en` y `es`):
  - `title` (ej. `"Mid-Year Break (No Classes)"` / `"Vacaciones de Medio Año (Sin Clases)"` o `"Advent Spiral Festival"`)
  - `description` (Nota breve para familias que planifican su visita o para padres actuales)

---

## 2. Mapa de las Cartas Mensuales del Ritmo del Año (Qué Pasa en RISE Ese Mes y Por Qué Sucede)

Además de la **Carta de Bienvenida Inmediata** (al llenar `/visit/`) y la **Carta Post-Visita** (al marcar que visitaron), las **10 Cartas Mensuales del Ciclo Escolar** están asociadas a cada mes del calendario para que toda familia suscrita reciba lo que realmente se vive en ese momento en RISE:

1. **Febrero (Inicio del Ciclo y el Ritmo del Día):** *Qué pasa:* El reencuentro, el *Morning Circle* y el inicio de los bloques de *Main Lesson* de 8:00 a.m. a 2:00 p.m. *Por qué sucede:* Cómo el ritmo predecible da seguridad interior al niño y libera su energía para aprender con alegría.
2. **Marzo (Manos en la Tierra — La Huerta Escolar):** *Qué pasa:* Siembra y cuidado de la huerta, juego descalzo y horneado de pan en Kínder y primaria. *Por qué sucede:* Por qué el trabajo práctico (*willing / hands*) desarrolla la voluntad, la paciencia y la conexión real con la naturaleza antes de la abstracción.
3. **Abril (El Aprendizaje Académico Vivo — Lengua, Números e Imaginación):** *Qué pasa:* Los niños crean sus propios libros de *Main Lesson* ilustrados mientras aprenden lectura, escritura, ortografía y matemáticas. *Por qué sucede:* Cómo unir el pensamiento con la emoción y el arte logra una comprensión académica profunda sin necesidad de rankings.
4. **Mayo (La Celebración del *Maypole Dance*):** *Qué pasa:* La comunidad se reúne para la Danza del Palo de Mayo (*Maypole Dance*) con música en vivo, cantos y cintas tejidas en grupo. *Por qué sucede:* Por qué tejer el Maypole en conjunto cultiva la armonía social, la coordinación espacial, el ritmo musical y la geometría viva.
5. **Junio (Música, Flauta Dulce y Acuarela en el Aula):** *Qué pasa:* Práctica diaria de flauta dulce (*recorders*), canto coral y pintura húmedo-sobre-húmedo con acuarela. *Por qué sucede:* Cómo el color y la música afinan la sensibilidad emocional (*feeling / heart*) y la capacidad de escucha entre compañeros.
6. **Julio (Aprender a Reparar Vínculos y Grupos Pequeños):** *Qué pasa:* El acompañamiento cercano en grupos de 4 a 10 niños y las conversaciones de cierre de medio año. *Por qué sucede:* Por qué en RISE los conflictos se abordan mediante conversación, respeto y reparación del vínculo en lugar de castigos mecánicos.
7. **Agosto (Nuestros Maestros y la Comunidad que Crece Junta):** *Qué pasa:* Espacios de mentoría docente, formación Waldorf y talleres de educación para padres. *Por qué sucede:* Por qué educar a los niños requiere nutrir y acompañar a los adultos (maestros locales y padres) que los rodean.
8. **Septiembre (Cosechar y Compartir en Comunidad — De la Huerta a la Mesa):** *Qué pasa:* Los niños cosechan lo que sembraron meses atrás y cocinan/comparten el alimento en la escuela. *Por qué sucede:* El ciclo completo de gratitud, responsabilidad ecológica y pertenencia a un pueblo caminable en Santa Elena.
9. **Octubre (El Festival del *Enchanted Forest*):** *Qué pasa:* Las familias y maestros dan vida al Bosque Encantado (*Enchanted Forest*) en los senderos de RISE. *Por qué sucede:* Cómo celebrar la imaginación, el asombro y la valentía a través del teatro y la naturaleza sin recurrir al miedo comercial.
10. **Noviembre / Diciembre (*Advent Spiral* y *Nativity Play*):** *Qué pasa:* La Espiral de Adviento a la luz de las velas, el *Nativity Play* y los reportes colaborativos de desarrollo. *Por qué sucede:* Por qué cerrar el año cultivando la luz interior, la reverencia y una mirada integral del crecimiento físico, emocional, social y académico de cada niño.

---

## 3. Estructura del Menú Lateral (`Sidebar`) del Hub de Administración (`/admin-hub/`)

```
[Logo RISE Waldorf — Admin Hub (Cuentas: Amanda, Jaky, Anastasia y Justin)]
├── 🔔 ALERTAS PENDIENTES (Banner superior: "¿La familia X visitó la escuela?" -> [Sí, visitaron] [Aún no] [No asistieron])
├── 1. Familias en Proceso (Ingresos / Leads / Visiting Students)
│      ├── Todos los prospectos (Búsqueda + Filtros: Intención Visita / Trial / Lote RISE / Aplicación /application/)
│      ├── Visitó la Escuela / En Trial (Checklist Pre-Trial: Amanda entrevista/grado, Anastasia factura, Justin pago, Maestros, Cocina + alergias, Day-of 9 ítems)
│      ├── Observaciones de Maestros (/trial/observation/) + Feedbacks Familiares (/visit/feedback/)
│      └── Filtro por Fecha de Nacimiento / Edad (Lista de espera para Apertura de Nuevo Grado)
├── 2. Familias en la Escuela (Por Grados)
│      ├── Kindergarten
│      ├── Grado 1 · Grado 2 · Grado 3 · Grado 4 · Grado 5 · Grado 6
│      └── [+ Abrir / Gestionar Grados]
├── 3. Maestros (/our-teachers/)
│      ├── Maestros Activos (Editar formación, de dónde son, qué los inspiró, orden)
│      └── [+ Agregar Maestro] / Maestros Anteriores (Rotación)
├── 4. Seguimiento y Comunicaciones
│      ├── Secuencia de Cartas Mensuales del Ritmo del Año (Editor EN/ES y días de envío)
│      ├── Plantillas SOP Trial (Confirmación CC Anastasia, Resumen de Jueves, Recordatorio 1 día antes, Post-Visita) + Bandeja Feedbacks/Observaciones
│      └── Enviar Aviso por Apertura de Nuevo Grado / Segmento
├── 5. Calendario Escolar (Editable para Web Pública /visit/ y Hubs)
│      ├── Ciclos Lectivos, Vacaciones / Recesos y Field Trips (valida cruces con Two-Day Trials)
│      └── Festivales (Enchanted Forest, Nativity Play, Maypole, Advent Spiral) y Eventos
├── 6. Costos y Colegiatura (Editable por Amanda para /admissions-tuition/)
│      ├── Costos por Grado: Anual + Semestral + Costo de Materiales
│      └── Costo del Trial (Días de Prueba) y Notas Bilingües (EN/ES)
└── [Espacio extensible para Versión 2: Recursos Hub de Padres y Hub de Maestros]
```
