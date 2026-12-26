---
title: "RISE Waldorf School Website & Ecosystem (crwaldorf.org)"
status: final
created: 2026-11-18
updated: 2026-11-18
---

# PRD: RISE Waldorf School Website & Ecosystem (`crwaldorf.org`)

## 0. Document Purpose

Este Documento de Requisitos de Producto (PRD) define la visión, los usuarios, los recorridos de usuario (`UJ-1` a `UJ-5`), el glosario de dominio, los requisitos funcionales (`FR-1` a `FR-25`), las métricas de éxito y la estrategia de versiones para el sitio web bilingüe (`EN`/`ES`) y ecosistema de **3 Hubs** (`Hub de Administración`, `Hub de Padres` y `Hub de Maestros`) de **RISE Waldorf School** (`crwaldorf.org`). Está escrito para **Alejandra** (Product Owner, Dirección Comercial de RISE y Ventas de Lotes), **Directora Amanda** (Dirección Pedagógica y Admisiones de RISE Waldorf School) y los siguientes flujos del método BMad (`bmad-ux`, `bmad-architecture`, `bmad-create-epics-and-stories` y `bmad-sprint-planning`). Se construye directamente sobre el Product Brief finalizado ([brief.md](file:///Users/alejandracastro/Desktop/RWS/_bmad-output/planning-artifacts/briefs/brief-RWS-2026-11-18/brief.md) y [addendum.md](file:///Users/alejandracastro/Desktop/RWS/_bmad-output/planning-artifacts/briefs/brief-RWS-2026-11-18/addendum.md)), los comentarios y 10 FAQs oficiales de la directora Amanda ([Amanda's comments.pdf](file:///Users/alejandracastro/Desktop/RWS/Amanda's comments.pdf)) y la línea estética aprobada en `http://localhost:4321/` ([src/site/index.html](file:///Users/alejandracastro/Desktop/RWS/src/site/index.html)).

---

## 1. Vision

RISE Waldorf School, ubicada en el corazón de la comunidad RISE en Santa Elena de General Viejo, Pérez Zeledón, Costa Rica, ofrece una educación Waldorf centrada en el desarrollo integral del ser humano (*thinking, feeling, and willing / Head, Heart, and Hands*), combinando una base académica sólida en lectura, escritura y matemáticas con la narrativa oral, el arte, la música, la huerta y la vida en comunidad. Para las familias que viven en la zona, RISE es una alternativa educativa profundamente humana; para las familias que buscan mudarse a Costa Rica y evalúan comprar uno de los **15 lotes restantes en la comunidad RISE**, conocer, visitar y **probar la escuela (*Trial*)** con sus hijos es una parte decisiva de su decisión de compra.

El nuevo `crwaldorf.org` transforma el sitio escolar en un **libro digital interactivo en 5 capítulos** con la estética cálida y orgánica de `http://localhost:4321/` (*Warm Paper*, tipografía *Cormorant Garamond*, notas manuscritas en *Caveat*, acuarelas e ilustraciones botánicas). Elimina los botones del Hero que expulsan prematuramente al visitante, guía la lectura de principio a fin con botones de *"Siguiente capítulo"* al pie de cada página (manteniendo libre el menú superior), dedica un capítulo propio a la historia humana y formación de **Nuestros Maestros**, y concentra todas las dudas puntuales en una página independiente de **Preguntas Frecuentes (`/faq/`)**.

Detrás del sitio público, el ecosistema resuelve la falta de cultura comercial y de sistemas propia de una escuela Waldorf mediante un **Hub de Administración (`/admin-hub/`) con menú lateral escalable** que asegura que ningún lead se pierda: captura en `/visit/` los datos de los padres, los **nombres y fechas de nacimiento de cada hijo** y sus **intenciones** (*Visitar la escuela*, *Tener un trial*, *Conocer lotes en la comunidad*); deriva al instante los leads interesados en lotes a **`sales@risecostarica.com`**; nutre automáticamente a cada familia con una secuencia editable de **hasta 10 cartas aspiracionales**; dispara un correo automático con solicitud de **Feedback de Visita** cuando una familia visita el campus; permite filtrar niños por fecha de nacimiento para avisar cuando se abre un nuevo grado; organiza a las familias y niños ya inscritos por grados; y se complementa en la Versión 2 con el **Hub de Padres (`/parents-hub/`)** y el **Hub de Maestros (`/teachers-hub/`)**.

---

## 2. Target User

### 2.1 Jobs To Be Done

- **Familia que Busca Mudarse a Costa Rica y Comprar un Lote en RISE (Cliente Inmobiliario + Escolar):**
  - *Funcional:* Entender cómo es la educación y el día a día de sus hijos en RISE, conocer la formación de los maestros, y solicitar en un solo paso una **visita a la escuela**, un **período de prueba (*Trial*)** para sus hijos y un **recorrido por los lotes disponibles en la comunidad RISE**.
  - *Emocional:* Sentir la tranquilidad de que sus hijos caminarán por senderos seguros a una escuela con alma y rigor académico antes de tomar la decisión de comprar uno de los 15 lotes restantes en RISE.
- **Familia Local (Pérez Zeledón / Santa Elena y alrededores):**
  - *Funcional:* Leer de principio a fin la propuesta pedagógica Waldorf, el horario de 8:00 a.m. a 2:00 p.m., los tamaños de grupo (Kínder ~14 niños con 2 maestras; Grados 1–6 de 4 a 10 niños) y la colegiatura, y registrar a sus hijos con su fecha de nacimiento —incluso si hoy tienen una edad para un grado que la escuela abrirá más adelante.
- **Directora Amanda y Equipo Escolar (Amanda, Jaky, Anastasia y Justin):**
  - *Funcional:* Entrar al **Hub de Administración (`/admin-hub/`)** con cuentas individuales (`role = 'admin'`) y un menú lateral claro donde puedan ver a las familias y niños en proceso de ingreso (ya sea vía `/visit/` o la aplicación directa de Trial `/application/`), gestionar el checklist operativo pre-trial (entrevista Calendly de Amanda, factura de Anastasia, pago confirmado de Justin, aviso a maestros y cocina con alergias), marcar quién ya visitó o completó su *Trial* (disparando el formulario de observación docente `/trial/observation/` y la encuesta familiar `/visit/feedback/`), pasar a los niños inscritos a la vista de familias por grados, filtrar niños por fecha de nacimiento, editar las cartas mensuales y actualizar los perfiles de maestros.
- **Alejandra y Equipo Comercial de RISE (`sales@risecostarica.com`):**
  - *Funcional:* Recibir automáticamente en su CRM cada familia que marque la intención de *"Conocer lotes en la comunidad"*, con los nombres de los padres, email, WhatsApp/teléfono, nombres y fechas de nacimiento de los hijos, y enterarse del feedback cuando la familia visita y prueba la escuela.
- **Padres Actuales y Maestros de RISE (Versión 2):**
  - *Funcional:* Acceder a `/parents-hub/` y `/teachers-hub/` para consultar horarios, menús, calendarios, actualizaciones por grado y documentos de trabajo en Google Workspace sin enlaces duplicados.

### 2.2 Non-Users (v1)

- **Familias que buscan pago en línea de matrícula o reserva automatizada de lotes con tarjeta:** Tanto la admisión escolar (que requiere visita y *Trial*) como la compra de lotes son procesos relacionales guiados por personas.
- **Estudiantes:** No existe un portal de alumnos; los usuarios de los Hubs son administración, padres y maestros.

### 2.3 Key User Journeys

- **UJ-1. Familia Internacional (Marco y Laura) Busca Mudarse a RISE, Probar la Escuela y Comprar un Lote.**
  - **Persona + contexto:** Marco y Laura tienen dos hijos (Maya, nacida en mayo de 2019, y Leo, nacido en agosto de 2021) y están evaluando mudarse a Costa Rica y comprar uno de los 15 lotes de la comunidad RISE.
  - **Entry state:** Visitantes públicos en `crwaldorf.org` desde móvil o laptop (`EN` o `ES`).
  - **Path:**
    1. Aterrizan en la **Portada (`/`)** con la estética de `http://localhost:4321/`. Como no hay botones en el Hero que los saquen de la página, leen la historia completa (*Head, Heart, Hands*, el aula sin paredes, las dos formas de unirse a RISE) y al final hacen clic en el botón del **Capítulo 1 (`Nuestro Enfoque`)**.
    2. Recorren los capítulos secuencialmente (**Cap. 1 `Nuestro Enfoque`** → **Cap. 2 `Un Día en RISE`** → **Cap. 3 `Nuestros Maestros`**, donde leen la formación, origen e inspiración de cada docente → **Cap. 4 `La Comunidad y Vida en RISE`** → **Cap. 5 `Admisiones y Colegiatura`**) y consultan un par de dudas puntuales en la página dedicada **`/faq/`**.
    3. Entran a **`/visit/`**, ingresan sus nombres, email y WhatsApp/teléfono, agregan a sus dos hijos con **nombre y fecha de nacimiento**, y marcan las tres intenciones: `[x] Visitar la escuela`, `[x] Tener un trial` y `[x] Conocer lotes en la comunidad`.
  - **Climax:** El servidor guarda la familia y sus hijos en la base de datos, envía de inmediato el lead completo a **`sales@risecostarica.com`** y a Admisiones, inicia la secuencia de las **10 Cartas Aspiracionales** (enviando la Carta 1 de inmediato) y muestra una pantalla de confirmación cálida con invitación directa a explorar **`www.risecostarica.com`**.
  - **Resolution:** Marco y Laura quedan registrados en el Hub de Administración bajo *"Familias y Niños en Proceso de Ingreso"* y en el CRM de RISE para coordinar su visita combinada y sus días de prueba (*Trial*).

- **UJ-2. Familia Local (Sofía) con un Hijo en Edad de un Grado Futuro Queda en Lista de Espera Activa por Fecha de Nacimiento.**
  - **Persona + contexto:** Sofía vive en Pérez Zeledón y tiene un hijo cuya fecha de nacimiento corresponde a un grado superior que RISE aún no ha abierto este año.
  - **Entry state:** Visitante en `/es/visit/`.
  - **Path:**
    1. Sofía llena `/es/visit/` con su nombre, email, WhatsApp y el nombre y **fecha de nacimiento** de su hijo, marcando `[x] Visitar la escuela`.
    2. El sistema calcula automáticamente la edad y el grado correspondiente del niño y lo registra en *"Familias y Niños en Proceso de Ingreso"* con etiqueta de **Grado Futuro / Lista de Espera por Edad**, mientras Sofía recibe las **10 Cartas Aspiracionales** para mantener vivo el vínculo con RISE.
    3. Meses después, cuando RISE decide abrir ese nuevo grado, Amanda entra al menú lateral del **Hub de Administración (`/admin-hub/`)**, filtra niños por ese rango de fecha de nacimiento/edad y envía desde la sección de **Seguimiento** el aviso de apertura del nuevo grado.
  - **Climax:** Sofía recibe el correo personalizado avisándole que RISE abrió el grado para la edad de su hijo y la invita a agendar su visita y *Trial*.
  - **Resolution:** Un lead que antes se habría olvidado en un cuaderno se convierte en matrícula para el nuevo grado.

- **UJ-3. Amanda Responde una Alerta de 1 Clic ("¿La familia X visitó la escuela?"), Recibe el Feedback de la Familia y Mueve un Niño Inscrito a su Grado.**
  - **Persona + contexto:** Como los docentes y la dirección están dedicados a los niños de 8:00 a.m. a 2:00 p.m. y no van a entrar por iniciativa propia a llenar un CRM, el sistema les ayuda con **alertas proactivas**.
  - **Entry state:** A las 2:15 p.m. del día de la visita (o a las 72 horas de que una familia solicitó visitar), Amanda recibe una alerta por correo (y la ve destacada arriba de todo si abre `/admin-hub/`): *"¿La familia Marco y Laura realizó su visita a RISE?"* con botones de un solo clic: **`[ Sí, ya visitaron ]`**, **`[ Aún no / Reprogramar ]`** y **`[ No asistieron ]`**.
  - **Path:**
    1. Desde su celular, sin tener que buscar en tablas ni llenar formularios, Amanda toca **`[ Sí, ya visitaron ]`**.
    2. Ese único clic actualiza automáticamente a la familia a **`Visitó la Escuela`** en el `Admin Hub`, envía de inmediato el correo **Post-Visita** a los padres (agradeciendo la visita, invitándolos a programar su **Trial** e incluyendo el enlace para dejar el **Feedback de su Visita**) y notifica a `sales@risecostarica.com` si la familia tenía interés en lote.
    3. Los padres responden el breve formulario de **Feedback de Visita**; la respuesta llega por correo a Amanda (y a `sales@risecostarica.com` si aplica) y queda guardada en la ficha de la familia.
    4. Del mismo modo, tras los días de prueba (*Trial*), el sistema envía una alerta de 1 clic (*"¿Cómo concluyó el Trial de [Nombre del niño]?"*) con las 4 opciones reales: **`[ ✅ Se inscribe ]`**, **`[ ⏳ Sigue en conversación ]`**, **`[ 🚫 La familia descartó la escuela ]`** o **`[ 🛑 La escuela descartó el ingreso ]`**. Si se inscribe, los niños pasan a **2. Familias y Niños en la Escuela (por Grados)** y se da de alta en 1 clic el usuario de los Padres para `/parents-hub/`; si cualquiera de las dos partes descarta, el sistema archiva el caso con ese motivo, detiene de inmediato futuros correos/alertas de admisión y avisa a `sales@risecostarica.com` si tenía interés en lote.
  - **Climax:** El CRM se mantiene 100% actualizado gracias a alertas de `Sí / No` de un solo clic, sin exigir que los maestros "completen un CRM", y la transición de prospecto a usuario Padre activo es automática.
  - **Resolution:** El proceso entre visita escolar, prueba (*Trial*), inscripción, alta de usuario Padre y venta de lote queda 100% conectado sin carga administrativa para los docentes.

- **UJ-4. Alta de Usuario Maestro, Rotación Docente y Ajuste de las 10 Cartas Aspiracionales desde el Menú Lateral del Hub de Administración.**
  - **Persona + contexto:** Se incorpora una nueva maestra local a RISE y Amanda quiere darle de alta su usuario para el Hub de Maestros (`/teachers-hub/`), publicar su perfil en `/our-teachers/`, dar de baja al maestro saliente y afinar el texto de la Carta #3 de la secuencia aspiracional.
  - **Entry state:** Autenticada en `/admin-hub/`.
  - **Path:**
    1. Hace clic en **3. Maestros** en el menú lateral, da de **alta a la nueva maestra** con su email/acceso de usuario para `/teachers-hub/`, su foto, grado/rol, **formación**, **de dónde es** y **qué la inspiró a convertirse en maestra de RISE** (en inglés y español), y desactiva al docente saliente (lo que retira su perfil de `/our-teachers/` y revoca su acceso de usuario a `/teachers-hub/`).
    2. Hace clic en **4. Seguimiento** en el menú lateral, abre la Carta #3 de las **10 Cartas Aspiracionales** y actualiza un párrafo de la historia.
  - **Climax:** Tanto el alta/baja del usuario en `/teachers-hub/` como el Capítulo 3 (`/our-teachers/`) y la secuencia de correos quedan actualizados desde un solo lugar sin intervención de un programador.
  - **Resolution:** El sitio público, los accesos de usuarios (padres y maestros) y el seguimiento por correo se mantienen siempre vivos y seguros.

- **UJ-5. Padres Actuales y Maestros Usan sus Hubs Diarios (`/parents-hub/` y `/teachers-hub/` — Versión 2).**
  - **Persona + contexto:** Un padre actual lunes por la mañana y un maestro preparando su bloque de *Main Lesson*.
  - **Entry state:** Ingresan la contraseña correspondiente en `/parents-hub/` o `/teachers-hub/`.
  - **Path & Resolution:** El padre consulta en segundos el menú semanal, calendario, horario e información de su grado; el maestro abre su carpeta de grado, recursos de especialidad y hoja de solicitud de materiales en Google Workspace en dos clics.

---

## 3. Glossary

- **Chapter Page (Capítulo del Libro)** — Cada una de las páginas narrativas del sitio público que siguen a la Portada (`/`): Cap. 1 `Nuestro Enfoque` (`/waldorf-education/`), Cap. 2 `Un Día en RISE` (`/programs/`), Cap. 3 `Nuestros Maestros` (`/our-teachers/`), Cap. 4 `La Comunidad y Vida en RISE` (`/rise-community/`) y Cap. 5 `Admisiones y Colegiatura` (`/admissions-tuition/`).
- **Zero-Button Hero** — Regla de diseño donde el bloque Hero superior de la Portada y de cada *Chapter Page* contiene únicamente imagen/arte, título y subtítulo poético, sin botones que saquen al usuario de la lectura de la página.
- **Chapter Footer Navigation** — Bloque de navegación situado al final de cada página pública que guía al lector al siguiente capítulo del libro y ofrece el acceso directo a `/visit/` y `/faq/`.
- **Standalone FAQ Page (`/faq/`)** — Página independiente donde residen todas las preguntas frecuentes de la escuela (basadas en las 10 FAQs oficiales de la directora Amanda) y de la comunidad/lotes; ninguna *Chapter Page* ni la Portada incluyen acordeones de FAQs incrustados.
- **Family Lead (Familia en Proceso de Ingreso)** — Registro de una familia prospecto creado desde `/visit/` que contiene los datos de los padres (`parent_names`, `email`, `whatsapp_phone`), uno o más `Child Records`, sus `Visit Intentions`, su etapa en el proceso de admisión y su historial de seguimiento.
- **Child Record (Registro de Niño)** — Hijo asociado a una familia con su `child_name`, `child_birth_date` (fecha de nacimiento exacta), edad/grado calculado y grado asignado cuando pasa a alumno inscrito.
- **Visit Intentions (Intenciones de Contacto)** — Selección múltiple en `/visit/` donde la familia indica una o varias de las tres intenciones: (1) `visit_school` (*Visitar la escuela*), (2) `trial_request` (*Tener un trial*), (3) `community_lots` (*Conocer lotes en la comunidad*).
- **Lot Lead Routing** — Regla de negocio que detecta cuando un `Family Lead` incluye la intención `community_lots`, envía automáticamente todos los datos de la familia y sus hijos al CRM inmobiliario (`sales@risecostarica.com`) y presenta el enlace a `www.risecostarica.com` en la pantalla de confirmación y en la Carta 1.
- **Aspirational Letter Sequence (Las Cartas Mensuales del Ritmo del Año)** — Colección de cartas narrativas (*storytelling*, bilingües `EN`/`ES`) editables desde el `Admin Hub` donde cada carta está vinculada a un **mes del calendario escolar** (además de la carta de bienvenida inmediata), contando **qué está sucediendo ese mes en RISE (ej. en Mayo el *Maypole Dance*, en Adviento la *Espiral de Adviento*) y el sentido profundo de por qué se hace así en la pedagogía Waldorf**, enviándose automáticamente la carta correspondiente al mes en curso hasta que la familia se desuscriba.
- **Trial Application (`/application/` y `/es/application/`)** — Formulario nativo bilingüe (*Experience Day / Two-Day Trial Registration*) que reemplaza la aplicación externa y la pestaña *Potential Students* del Google Sheet, capturando antecedentes del estudiante, alergias y restricciones dietéticas directamente en el `Admin Hub`.
- **Pre-Trial Operational Checklist** — Checklist operativo integrado en la ficha de cada familia en etapa de *Trial* dentro de `/admin-hub/` (entrevista Calendly de Amanda y ubicación de grado, factura enviada por Anastasia, pago confirmado por Justin, verificación de feriados/*field trips*, aviso a maestros y cocina con alergias destacadas, y lista de 9 pasos *Day-of Visit Preparation*).
- **Teacher Observation Form (`/trial/observation/?token=...`)** — Formulario nativo tokenizado enviado al maestro titular el día del *Two-Day Trial*; sus observaciones se guardan junto al `Visit Feedback` familiar en la ficha del niño para que Amanda decida con ambas miradas.
- **Visit Feedback (Feedback de Visita)** — Breve formulario/respuesta enviado automáticamente a los padres cuando concluyen su visita o *Two-Day Trial* (CC automático a Anastasia y Amanda), cuyas respuestas se guardan en la ficha de la familia y se notifican a admisiones (y a `sales@risecostarica.com` si aplica).
- **Admin Hub (`/admin-hub/`)** — Panel administrativo sencillo con **Menú Lateral (Sidebar)** extensible para la dirección y administración escolar, compuesto inicialmente por: (1) *Familias y Niños en Proceso de Ingreso*, (2) *Familias y Niños en la Escuela por Grados*, (3) *Maestros*, y (4) *Seguimiento y Comunicaciones*.
- **Parents Hub (`/parents-hub/`)** — Portal privado protegido por contraseña para familias inscritas en la escuela (Versión 2).
- **Teachers Hub (`/teachers-hub/`)** — Portal privado protegido por contraseña para el cuerpo docente de RISE (Versión 2).

---

## 4. Features & Functional Requirements

### 4.1 Estética `http://localhost:4321/`, Regla Zero-Button Hero y Navegación como Capítulos de un Libro

**Description:** Todo el sitio público mantiene la dirección de arte cálida, literaria y orgánica de `http://localhost:4321/` (`tokens.css` paleta *Warm Paper* `#F4EFE4`, *Forest* `#405747`, *Sage* `#849477`, *Ochre* `#C89B58`, *Terracotta* `#B76F58`, *Dusty Rose* `#BD9490`; tipografía *Cormorant Garamond* + *Inter* + notas manuscritas en *Caveat*; hojas botánicas y divisores en acuarela). El recorrido respeta la lectura continua: arriba hay un menú libre para saltar a cualquier sección, el Hero no tiene botones, y al final de cada página los botones llevan al siguiente capítulo o a `/visit/`. Realiza `UJ-1`, `UJ-2`.

#### FR-1: Sistema Visual Basado en `http://localhost:4321/`
El sitio web debe renderizar la Portada (`/`), las 5 *Chapter Pages*, `/visit/` y `/faq/` utilizando el sistema de diseño y componentes visuales establecidos en `http://localhost:4321/` (`tokens.css`, `base.css`, `components.css`).
**Consequences (testable):**
- Todas las páginas comparten la paleta *Warm Paper*, las tipografías *Cormorant Garamond*, *Inter* y *Caveat*, las ilustraciones botánicas y los contenedores editoriales sin desbordamiento horizontal en `360px`, `390px`, `768px` y `1440px`.

#### FR-2: Regla `Zero-Button Hero` en Todas las Páginas Narrativas
Cada página narrativa (Portada `/` y los 5 Capítulos) debe presentar su sección Hero sin botones de llamado a la acción ni enlaces que saquen al lector hacia otras páginas antes de leer el contenido.
**Consequences (testable):**
- El DOM del `.rws-scenic-hero` (o Hero de página) en `/` y en las 5 *Chapter Pages* contiene `0` elementos `<a>` o `<button>` de salida a otras rutas.

#### FR-3: Menú Superior Libre + Navegación Secuencial por Capítulos al Final de Página (`Chapter Footer Navigation`)
El encabezado global permite navegar libremente a cualquier capítulo, a `/faq/` o a `/visit/`, mientras que el cierre de cada página presenta el bloque de transición al **Siguiente Capítulo** del libro junto con los botones hacia otras áreas clave (`/visit/` y `/faq/`).
**Consequences (testable):**
- Al final de la Portada y de cada uno de los 5 Capítulos existe el bloque de navegación con el enlace explícito al capítulo siguiente en la secuencia (`Home` → `Cap. 1 Nuestro Enfoque` → `Cap. 2 Un Día en RISE` → `Cap. 3 Nuestros Maestros` → `Cap. 4 La Comunidad y Vida en RISE` → `Cap. 5 Admisiones y Colegiatura` → `/visit/`) más enlace a `/faq/`.

#### FR-4: Paridad Bilingüe Completa (`EN` en `/` y `ES` en `/es/`)
Toda página pública debe existir en inglés (`/`) y en español (`/es/`) con cambio de idioma en un clic desde el encabezado sin mezclar idiomas en la misma vista.
**Consequences (testable):**
- Cambiar entre `EN` y `ES` lleva a la ruta equivalente exacta (`/` ↔ `/es/`, `/our-teachers/` ↔ `/es/our-teachers/`, `/faq/` ↔ `/es/faq/`, etc.) con etiquetas `hreflang` válidas.

---

### 4.2 Portada (`/`) y los 5 Capítulos de Storytelling Público

**Description:** La historia de RISE se cuenta a lo largo de la Portada y 5 capítulos que integran las 6 áreas temáticas de la directora Amanda ([Amanda's comments.pdf](file:///Users/alejandracastro/Desktop/RWS/Amanda's comments.pdf)) y la conexión con vivir y comprar un lote en la comunidad RISE, sin incluir acordeones de FAQs dentro de estas páginas. Realiza `UJ-1`, `UJ-2`.

#### FR-5: Portada (`/` y `/es/`) — "Childhood, fully lived" Sin Botones en el Hero y Sin FAQs Incrustadas
La Portada presenta el Hero escénico (*"Childhood, fully lived"* sin botones), la introducción *"A school rooted in life"*, las 3 tarjetas interactivas de *Head, Heart, Hands*, *"The classroom has no walls"*, *"Learning begins with relationship"*, la tira de mosaico fotográfico de 6 momentos, la sección de las **dos formas de unirse a RISE** (vivir en la zona o comprar un lote en la comunidad RISE y caminar a la escuela) y el banner final en acuarela *Dusty Rose* con navegación al Capítulo 1 y a `/visit/`.
**Consequences (testable):**
- Se eliminan del Home los botones del Hero y el acordeón de FAQs incrustado (trasladado a `/faq/`), manteniendo la estética de `http://localhost:4321/` y añadiendo al pie el paso al Capítulo 1 (`/waldorf-education/`).

#### FR-6: Capítulo 1 (`/waldorf-education/`) — Nuestro Enfoque: Educar al Ser Humano Completo
El Capítulo 1 narra la filosofía educativa de RISE según la visión de Amanda: educar al niño completo (*thinking, feeling, and willing / doing*), explicando cómo la base académica sólida en lectura, escritura, ortografía y matemáticas se integra con la narración oral, la imaginación, el trabajo manual, el movimiento, la música, la huerta y el español, junto con la progresión Waldorf de 8 años frente a los grados activos.
**Consequences (testable):**
- Presenta las dimensiones *Head, Heart, Hands*, el enfoque de progreso académico y reportes narrativos de desarrollo sin rankings, y cierra con navegación al Capítulo 2 (`/programs/`).

#### FR-7: Capítulo 2 (`/programs/`) — Un Día en RISE (8:00 a.m. – 2:00 p.m.)
El Capítulo 2 sumerge al lector en cómo se siente realmente un día en RISE de **8:00 a.m. a 2:00 p.m.**: *Morning Circle*, el bloque matutino inmersivo de *Main Lesson*, el recreo corriendo descalzos en la naturaleza, el trabajo diario en la huerta (sembrar, regar, cosechar y comer lo cultivado), las clases de música, flauta dulce (*recorders*), acuarela, horneado de pan, movimiento y español, diferenciando el ritmo basado en el juego de **Kindergarten (~14 niños con 2 maestras)** y **Grados 1–6 (4 a 10 niños)**.
**Consequences (testable):**
- Refleja fielmente el horario 8:00 a.m. – 2:00 p.m. y los tamaños de grupo reales confirmados por Amanda, cerrando con transición al Capítulo 3 (`/our-teachers/`).

#### FR-8: Capítulo 3 (`/our-teachers/`) — Nuestros Maestros (Formación, Origen e Inspiración)
El Capítulo 3 está dedicado exclusivamente a los maestros de RISE y a la cultura de mentoría docente y contratación de talento local. Cada perfil de maestro muestra su foto, nombre, rol/grado, **su formación y preparación pedagógica**, **de dónde es** y **qué lo inspiró a convertirse en maestro de esta escuela**, alimentándose dinámicamente de los registros editables en el `Admin Hub`.
**Consequences (testable):**
- Cualquier alta, edición o desactivación de un maestro en el sección *Maestros* del `Admin Hub` se refleja automáticamente en `/our-teachers/` y `/es/our-teachers/`.

#### FR-9: Capítulo 4 (`/rise-community/`) — La Comunidad, los Festivales y Vivir en RISE (Lotes)
El Capítulo 4 cuenta la historia de RISE como una escuela apoyada por la comunidad y rodeada de una comunidad residencial caminable: la vida de festivales (*Enchanted Forest, Nativity Play, Maypole Dance, celebraciones musicales, Advent Spiral*), la participación activa y educación para padres, la comunicación auténtica y reparación de vínculos, y cómo las familias que se mudan a Costa Rica pueden **adquirir uno de los lotes de la comunidad RISE** para que sus hijos crezcan caminando a la escuela entre vecinos que comparten sus valores.
**Consequences (testable):**
- Integra la narrativa de comunidad escolar con la visión de vivir en la comunidad RISE sin sacar al usuario prematuramente del sitio, cerrando con transición al Capítulo 5 (`/admissions-tuition/`).

#### FR-10: Capítulo 5 (`/admissions-tuition/`) — Admisiones (Visita Exploratoria y Two-Day Trial) y Costos Visibles (Anual, Semestral, Trial y Materiales)
El Capítulo 5 explica con calidez y transparencia ambas vías de ingreso: la **visita exploratoria / lotes (`/visit/`)** y el proceso formal de **Two-Day Trial** (1. Aplicación en línea `/application/` → 2. Entrevista de 45 min con Amanda vía Calendly `calendly.com/director-crwaldorf/45min` → 3. *Two-Day Trial* con snack y almuerzo incluidos → 4. Inscripción), muestra de forma clara y legible en móvil todos los **costos de la escuela** alimentados dinámicamente desde el `Admin Hub` (**por grado: costo Anual y costo Semestral + Costo del Trial + Costo de Materiales**), detalla el rol de participación familiar y conduce a **`/visit/`** y **`/application/`**.
**Consequences (testable):**
- Las tablas/tarjetas de costos muestran para cada grado activo su monto **Anual**, **Semestral**, **Costo de Materiales** y el **Costo del Trial** sin corte horizontal en `360px`/`390px`, actualizándose automáticamente cuando Amanda los edita en `/admin-hub/`.

---

### 4.3 Página Independiente de Preguntas Frecuentes (`/faq/`)

**Description:** Concentra todas las dudas frecuentes en un solo lugar limpio para no recargar los capítulos narrativos. Realiza `UJ-1`, `UJ-2`.

#### FR-11: Página Dedicada `/faq/` (`/es/faq/`) con las 10 FAQs Oficiales de Amanda y Preguntas de Lotes/Trial
El sitio debe contar con una página independiente `/faq/` (accesible desde el menú superior y el pie de página) que responda en formato claro y accesible las **10 preguntas oficiales de la directora Amanda** (1. Estatus de *learning center* / acreditación; 2. Preparación académica en lectura, escritura y matemáticas; 3. Evaluación del progreso sin rankings; 4. Día escolar típico 8am–2pm; 5. Disciplina y reparación de conflictos; 6. Tamaño de grupos K~14 y G1–6 de 4–10; 7. Rol de los padres; 8. Transición a escuela tradicional y reportes de desarrollo; 9. Apoyo a diferentes estilos de aprendizaje; 10. Apoyo a las familias para comprender Waldorf) más una sección de preguntas sobre **cómo funciona el Trial escolar y cómo conocer los lotes disponibles en la comunidad RISE**.
**Consequences (testable):**
- Ninguna de las páginas de capítulos (`/`, `/waldorf-education/`, `/programs/`, `/our-teachers/`, `/rise-community/`, `/admissions-tuition/`) contiene acordeones de FAQs; todos residen en `/faq/` y `/es/faq/` con marcado `FAQPage` JSON-LD válido.

---

### 4.4 Formulario de Conversión `/visit/`, Hijos con Fecha de Nacimiento, 3 Intenciones y Ruteo a `sales@risecostarica.com`

**Description:** El formulario en `/visit/` es el punto de captura unificado para familias locales y familias que buscan mudarse y comprar uno de los 15 lotes restantes en RISE. Realiza `UJ-1`, `UJ-2`.

#### FR-12: Doble Vía de Captura (`/visit/` y `/application/` Nativo), Hijos con Fecha de Nacimiento, Alergias y Calendario Escolar Público
El ecosistema ofrece dos puertas de entrada bilingües (`EN`/`ES`) que alimentan directamente `/admin-hub/` (reemplazando el formulario externo y las pestañas de Google Sheets *Potential Students* / *Trial students*):
- **Vía A — Visita Exploratoria / Lotes (`/visit/` y `/es/visit/`):** Muestra el **Calendario Escolar de RISE** (clases activas, vacaciones/recesos, *field trips* y festivales) para planificar la visita y captura: (1) Datos de los padres (`parent_names`, `email`, `whatsapp_phone`); (2) Lista repetible de `1..N` hijos (`child_name` y `child_birth_date`); (3) Intenciones (`visit_school`, `trial_request`, `community_lots`); y (4) Mensaje/fechas tentativas opcionales (`notes`).
- **Vía B — Aplicación Directa de Two-Day Trial (`/application/` y `/es/application/`):** Reemplaza el formulario externo de *Experience Day Registration*, capturando datos completos de la familia y de cada niño —incluyendo **alergias / restricciones dietéticas** (`allergies_dietary`) y notas de contexto para revisión docente— con enlace inmediato al **Calendly de Amanda** (`calendly.com/director-crwaldorf/45min`).
**Consequences (testable):**
- El visitante puede consultar el Calendario Escolar bilingüe (`EN`/`ES`) en el sitio público y en `/visit/` (distinguiendo clases activas, vacaciones/*field trips* donde no hay visitas y festivales comunitarios), y cualquier cambio realizado al calendario en el `Admin Hub` se refleja de inmediato en la web pública.
- El padre puede agregar dinámicamente 1, 2 o más hijos con su nombre y fecha de nacimiento exacta antes de enviar `/visit/` o `/application/`.
- El sistema calcula automáticamente la edad actual de cada niño y determina si corresponde a un grado actual (*Kindergarten o Grados 1–6*) o a un **grado futuro aún no abierto** (etiquetándolo automáticamente para futuros avisos de apertura de grado).

#### FR-13: Persistencia en Base de Datos y Ruteo Automático de Leads de Lotes a `sales@risecostarica.com`
Al enviarse `/visit/`, el backend debe guardar primero el `Family Lead` y sus `Child Records` en la base de datos antes de responder al navegador, notificar a Admisiones de la escuela, y **si la intención `community_lots` (*Conocer lotes en la comunidad*) fue seleccionada**, enviar automáticamente una notificación/payload estructurado a **`sales@risecostarica.com`** con todos los datos de los padres, los nombres y fechas de nacimiento de los niños y sus intenciones.
**Consequences (testable):**
- Todo envío con `community_lots = true` genera un envío inmediato a `sales@risecostarica.com` (con registro de estado de entrega en el `Admin Hub`) y muestra en la pantalla de confirmación (y en la Carta #1) el enlace directo a **`www.risecostarica.com`** para explorar los lotes mientras se coordina su visita y *Trial*.

#### FR-14: Carta de Bienvenida Inmediata + Suscripción Automática a las Cartas Mensuales por Mes Calendario (Qué Pasa Ese Mes en RISE y Por Qué)
Todo nuevo `Family Lead` registrado desde `/visit/` recibe de inmediato su **Carta de Bienvenida** en el idioma (`EN` o `ES`) en que completó el formulario y queda suscrito automáticamente a las **Cartas Mensuales del Ritmo del Año**: cada mes del calendario escolar tiene asignada su propia carta (por ejemplo, en **Mayo** la carta trata sobre el *Maypole Dance*), orientada a contar **qué está viviendo la escuela ese mes y por qué sucede desde el sentido pedagógico Waldorf**, enviándose automáticamente la carta del mes correspondiente hasta que la familia se desuscriba mediante el enlace de baja (`unsubscribe`) de 1 clic.
**Consequences (testable):**
- Al registrarse, la familia recibe la bienvenida inmediata y, en cada mes del año, el sistema envía a todos los leads suscritos la carta asignada a ese mes calendario (`target_month`); hacer clic en `unsubscribe` marca `unsubscribed_at` y detiene los envíos futuros.

---

### 4.5 Hub de Administración (`/admin-hub/`) con Menú Lateral Escalable

**Description:** Un backend sencillo y amigable para un equipo escolar Waldorf sin experiencia en sistemas ni ventas, diseñado con un **Menú Lateral (Sidebar)** donde se gestiona el ciclo completo de las familias, los maestros y el seguimiento aspiracional, permitiendo agregar nuevas secciones en el futuro. Realiza `UJ-2`, `UJ-3`, `UJ-4`.

#### FR-15: Arquitectura de Menú Lateral Escalable (`Sidebar Navigation`) en `/admin-hub/`
El `Admin Hub` (`/admin-hub/`) debe contar con autenticación protegida por contraseña/sesión y una interfaz limpia gobernada por un **Menú Lateral izquierdo extensible** (no pestañas superiores) que organiza la operación en módulos claros y permite incorporar nuevos módulos en futuras versiones.
**Consequences (testable):**
- El menú lateral muestra desde la Versión 1 las secciones:
  1. **Familias y Niños en Proceso de Ingreso**
  2. **Familias y Niños en la Escuela (por Grados)**
  3. **Maestros**
  4. **Seguimiento y Comunicaciones**
  5. **Calendario Escolar**
  6. **Costos y Colegiatura**

#### FR-16: Sección 1 del Menú Lateral — Familias y Niños en Proceso de Ingreso (CRM de Admisiones y Filtro por Fecha de Nacimiento)
Esta sección muestra todas las familias prospecto y sus hijos con:
- Sus datos de contacto (`nombre de padres`, `email`, enlace directo a `WhatsApp/teléfono`).
- Los hijos registrados con su **nombre, fecha de nacimiento, edad calculada y grado estimado**.
- Etiquetas visuales de sus **Intenciones** (`Visitar la escuela`, `Tener un trial`, `Conocer lotes en la comunidad` -> sincronizado con `sales@risecostarica.com`).
- Selector de estado del proceso: `Nuevo` → `Visita Agendada` → **`Visitó la Escuela`** → **`En Trial (Probando)`** → **`Inscrito`** / **`En Espera (Futuro Grado)`** / **`Descartado por la Familia`** / **`Descartado por la Escuela`**.
- **Checklist Operativo Pre-Trial y Day-of Visit (SOP Amanda):** Dentro de la ficha de cada familia/niño se reemplazan las pestañas de Google Sheets (*Potential Students*, *Visiting Student list*, *Trial students*) con controles simples: entrevista con Amanda y ubicación de grado (*Student Placement*) / aprobación de visita, toggle **`[ Factura enviada ]`** (Anastasia), toggle **`[ Pago confirmado ]`** (Justin), aviso a maestra titular y especialistas con enlace al perfil del niño, **alerta a Cocina con alergias / restricciones dietéticas destacadas**, validación automática contra feriados y **`field_trip`** del Calendario Escolar, y checklist de 9 pasos *Day-of Visit Preparation*.
- **Filtro por Fecha de Nacimiento / Edad / Grado Futuro:** Permite filtrar a todos los niños en determinada edad o rango de nacimiento para identificar qué familias están listas cuando la escuela abre un nuevo grado.
**Consequences (testable):**
- La administración puede filtrar en un clic a las familias que tienen intención de *Lote*, a las familias que *Ya visitaron la escuela*, o a los niños nacidos en un rango de fechas para la apertura de un nuevo grado.

#### FR-17: Alertas Proactivas de 1 Clic para Docentes/Dirección ("¿La Familia X Visitó o No?") y Captura de Feedback de Visita (`Visit Feedback`)
Dado que los docentes y la dirección no entrarán por iniciativa propia a llenar un CRM, el sistema debe impulsar la actualización mediante **Alertas Proactivas de 1 Clic**:
1. **Alerta Automática de Confirmación de Visita:** En la fecha tentativa de visita (después de las 2:00 p.m., al terminar la jornada escolar) o a las 72 horas de haberse registrado un `Family Lead` con intención de visita/trial sin actualización, el sistema envía una alerta por correo a dirección/admisiones (y muestra una tarjeta prioritaria de **"Alertas Pendientes"** en la parte superior de `/admin-hub/`) preguntando: *"¿La familia [Nombre] ya visitó la escuela?"* con tres botones de acción de 1 clic:
   - **`[ Sí, ya visitaron ]`**: Marca automáticamente a la familia como `Visitó la Escuela` sin requerir llenar campos en el CRM.
   - **`[ Aún no / Reprogramaron ]`**: Pospone la alerta y vuelve a preguntar automáticamente 3 días después para que el lead nunca quede en el olvido.
   - **`[ No asistieron ]`**: Envía un mensaje cálido automático a la familia para ayudarles a reagendar su visita.
2. **Disparo Automático Post-Visita y Solicitud de Feedback:** Al confirmarse **`[ Sí, ya visitaron ]`** (desde la alerta de 1 clic o desde `/admin-hub/`):
   - El sistema envía automáticamente a los padres el correo cálido post-visita invitándolos al siguiente paso (**Tener un Trial / Probar la escuela**) e incluyendo el enlace único (`/visit/feedback/?token=...`) para que den el **Feedback de su Visita**.
   - Si la familia tenía marcada la intención `community_lots`, el sistema avisa automáticamente a **`sales@risecostarica.com`** que la familia ya realizó su visita escolar.
3. **Captura y Notificación del Feedback de Visita:** Cuando los padres envían su **Feedback de Visita** (cómo se sintieron ellos y sus hijos, qué les gustó, dudas e interés en *Trial* / lote), la respuesta se guarda en la ficha de la familia en el `Admin Hub` y se envía por correo a admisiones y a `sales@risecostarica.com` (si aplica).
4. **Automatizaciones del Two-Day Trial y Formulario Nativo de Observación Docente (SOP Amanda):**
   - **Correo de Confirmación de Two-Day Trial (CC automático a Anastasia):** Incluye bienvenida, enlace al Calendly de Amanda (si falta agendar), detalles del aula, recordatorio de traer botella de agua y muda de ropa, aviso de que la escuela provee snack y almuerzo, y confirmación de alergias/restricciones dietéticas.
   - **Resumen Automático de Jueves (*Faculty Agenda Digest*):** Cada jueves previo a un *Trial*, envía a Jaky y Amanda la lista de niños que visitan la siguiente semana (nombre, grado/aula, fechas, validación sin *field trips*) y alerta si Justin aún no marcó `[ Pago confirmado ]`.
   - **Recordatorio 1 Día Antes del Trial:** Envío automático cordial a la familia confirmando su llegada.
   - **Formulario Nativo de Observación Docente (`/trial/observation/?token=...`):** El día del *Trial*, el sistema envía el enlace tokenizado al maestro titular; sus observaciones se guardan junto al *Feedback de la Familia* (`/visit/feedback/?token=...`, CC automático a Anastasia y Amanda) dentro de la ficha del niño.
5. **Alerta de 1 Clic Post-Trial (Con Opción de Descarte Bilateral y Doble Mirada):** Al concluir los días de prueba (*Trial*), el sistema envía a dirección la alerta *"¿Cómo concluyó el Trial de [Nombre del niño]?"* adjuntando **Observación del Maestro + Feedback de la Familia** con botones de 1 clic para:
   - **`[ ✅ Se inscribe ]`**: Pasa a la familia a *Familias y Niños en la Escuela por Grados* y habilita el alta del usuario Padre.
   - **`[ ⏳ Sigue en conversación ]`**: Abre únicamente un **selector de calendario** para elegir la fecha exacta en que desea recibir la próxima alerta de follow-up; cuando llega esa fecha, el sistema dispara la alerta por correo y la muestra en el banner de *Alertas Pendientes* de `/admin-hub/`.
   - **`[ 🚫 La familia descartó la escuela ]`** o **`[ 🛑 La escuela descartó el ingreso ]`**: Registra el cierre del proceso (disponible también tras la visita inicial), detiene inmediatamente el envío de recordatorios/cartas de admisión para no incomodar a la familia, y notifica el resultado a `sales@risecostarica.com` si la familia había marcado interés en lote.
**Consequences (testable):**
- Si una familia cumple 72 horas desde su solicitud (o llega su fecha de visita) sin cambio de estado, el sistema genera la alerta *"¿La familia X visitó la escuela?"* y hacer clic en **`[ Sí, ya visitaron ]`** actualiza el estado, dispara el correo post-visita con enlace de feedback y notifica a `sales@risecostarica.com` en un solo paso.

#### FR-18: Sección 2 del Menú Lateral — Configuración Flexible de Grados (Combinar/Separar), Asignación de Estudiantes y Docentes, y Alta de Usuarios Padres
Dado que actualmente existen grados combinados en un mismo grupo (*Kindergarten*, *Primero y Segundo / Grados 1–2*, *Tercero y Cuarto / Grados 3–4*, *Quinto y Sexto / Grados 5–6*) y que la escuela irá separando grados o abriendo nuevos conforme crece la matrícula, esta sección del `Admin Hub` debe permitir a la directora:
1. **Configurar la Fecha de Corte de Edad (`Age Cutoff Date`):** Definir la fecha de corte anual para el cálculo automático de edades y grados sugeridos a partir de la fecha de nacimiento (`child_birth_date`).
2. **Armar, Combinar y Separar Grados/Grupos:** Crear grupos combinados (ej. *Grados 1–2*), separarlos en grados individuales (*Grado 1* y *Grado 2*) cuando crezca el grupo, o abrir nuevos grados (*Grado 7*, *Grado 8*).
3. **Asignar Estudiantes y Docentes a cada Grado/Grupo:** Asignar o mover a cada niño inscrito y a cada maestro titular o de especialidad al grado o grupo combinado correspondiente.
4. **Alta de Usuarios Padres:** Dar de alta (o desactivar) desde esta misma sección las cuentas de usuario de los **Padres** vinculadas a sus hijos y grados para que accedan a `/parents-hub/`.
**Consequences (testable):**
- La directora puede separar un grupo combinado (ej. dividir *Grados 1–2* en *Grado 1* y *Grado 2*), reasignar a los estudiantes y maestros a cada grado, ajustar la fecha de corte de cálculo de edad y dar de alta/baja el usuario Padre para `/parents-hub/` sin intervención técnica.

#### FR-19: Sección 3 del Menú Lateral — Gestión y Alta de Usuarios Maestros (`/our-teachers/` y `/teachers-hub/`)
Esta sección unifica en un solo paso el **alta de usuario del Maestro** (para acceder a `/teachers-hub/`) y su perfil público para el Capítulo 3 (`/our-teachers/`). Cada registro incluye:
- **Datos de Usuario Maestro:** Email de acceso, credenciales/invitación al `/teachers-hub/`, rol/permisos y estado `Activo / Inactivo`.
- **Perfil Público Bilingüe (`EN`/`ES`):** Nombre completo, fotografía, grado o materia que acompaña, **formación académica y pedagógica Waldorf**, **de dónde es** (origen local o internacional) y **qué lo inspiró a convertirse en maestro de RISE Waldorf School**.
**Consequences (testable):**
- Dar de alta a un maestro en la sección *Maestros* crea su usuario para `/teachers-hub/` y publica su perfil en `/our-teachers/`; desactivarlo cuando hay rotación docente oculta su perfil público y revoca automáticamente su acceso al `/teachers-hub/`.

#### FR-20: Sección 4 del Menú Lateral — Seguimiento y Comunicaciones (Cartas Mensuales por Mes Calendario, Post-Visita y Avisos de Nuevo Grado)
Esta sección centraliza toda la comunicación automatizada y relacional con las familias:
1. **Editor de las Cartas Mensuales del Ritmo del Año (Asignadas por Mes):** Permite ver y editar (en `EN` y `ES`) la carta correspondiente a cada mes del ciclo escolar (ej. *Febrero, Marzo, Abril, Mayo — Maypole Dance, Junio, Julio, Agosto, Septiembre, Octubre — Enchanted Forest, Noviembre, Diciembre — Advent Spiral & Nativity Play*, más la *Carta de Bienvenida*), explicando **qué sucede en la escuela ese mes y por qué tiene sentido en el desarrollo del niño**, y definir el día del mes en que sale automáticamente.
2. **Plantillas del Proceso de Trial, Post-Visita y Bandeja de Feedbacks/Observaciones:** Permite editar en `EN`/`ES` el mensaje automático de **Confirmación de Two-Day Trial** (CC Anastasia), el **Recordatorio 1 día antes**, el **Resumen de Jueves (*Faculty Agenda*)** y el **Post-Visita / Post-Trial**, además de consultar juntos todos los **Feedbacks de Visita** y **Observaciones de Maestros**.
3. **Aviso de Apertura de Nuevo Grado / Comunicado por Segmento:** Permite elegir un grupo filtrado (por ejemplo, familias con niños en la edad de un nuevo grado que se abre o familias que ya visitaron) y enviarles una carta anunciando la novedad.
**Consequences (testable):**
- El administrador puede seleccionar cualquier mes del año en `/admin-hub/`, editar el texto bilingüe de la carta de ese mes y el sistema despachará en ese mes exactamente la carta asignada a dicho mes.

#### FR-20B: Sección 5 del Menú Lateral — Gestor del Calendario Escolar (`Calendario Escolar` Editable para Web Pública y Hubs)
Esta sección del menú lateral del `Admin Hub` permite a la dirección o administración crear, editar, ordenar o eliminar fechas y períodos del **Calendario Escolar** (en inglés y español):
- **Tipos de evento/período:** Inicio/cierre de ciclo o bloque escolar, semanas de vacaciones/receso escolar, **excursiones escolares (`field_trip`)** (indicando cuándo no conviene agendar visitas o *Trials* para evitar cruces), festivales y celebraciones de la comunidad (*Enchanted Forest, Nativity Play, Maypole Dance, Advent Spiral*) y eventos para padres.
- **Visibilidad:** Permite marcar si un evento es **Público** (visible en el sitio web público / `/visit/` y también en los Hubs) o **Solo Interno** (visible únicamente en `/parents-hub/` y `/teachers-hub/`).
**Consequences (testable):**
- Crear o editar una fecha o período de vacaciones/festival en la sección *5. Calendario Escolar* de `/admin-hub/` actualiza de inmediato el Calendario Escolar visible en el sitio público (`/visit/`, `/rise-community/`) y en los Hubs de Padres y Maestros.

#### FR-20C: Sección 6 del Menú Lateral — Gestor de Costos y Colegiatura (`Costos y Colegiatura` Editable por Amanda)
Esta sección del menú lateral del `Admin Hub` permite a la directora Amanda consultar y editar en cualquier momento los costos públicos de la escuela (con notas bilingües `EN`/`ES` si aplica):
1. **Costos por Grado / Grupo Activo:** Monto **Anual** (`annual_tuition`), monto **Semestral** (`semester_tuition`) y **Costo de Materiales** (`materials_fee`) para cada grado o grupo (*Kindergarten, Grados 1–2, Grados 3–4, Grados 5–6*, o los grados que estén armados).
2. **Costo del Trial (Días de Prueba):** Monto del período de prueba (`trial_fee`) y descripción breve de lo que incluye (en `EN` y `ES`).
**Consequences (testable):**
- Cuando Amanda modifica un monto anual, semestral, de materiales o del *Trial* en `/admin-hub/`, la tabla de costos del Capítulo 5 (`/admissions-tuition/` y `/es/admissions-tuition/`) muestra los nuevos valores inmediatamente sin tocar código.

---

### 4.6 Hub de Padres (`/parents-hub/`) y Hub de Maestros (`/teachers-hub/`) — Versión 2

**Description:** Portales internos protegidos por contraseña para la operación diaria de las familias inscritas y el cuerpo docente, conectados con el `Admin Hub`. Realiza `UJ-5`.

#### FR-21: Autenticación de Usuarios por Rol (Equipo Administrativo: Amanda, Jaky, Anastasia y Justin; Padres y Maestros) Gestionada desde `/admin-hub/`
El acceso a `/admin-hub/`, `/parents-hub/` y `/teachers-hub/` utiliza las cuentas de usuario dadas de alta desde el `Admin Hub` (con roles estrictamente aislados: `admin` —con cuentas dedicadas para **Amanda Easton**, **Jakelin "Jaky" Jiron Arias**, **Anastasia** y **Justin**—, `parent` y `teacher`), cookies de sesión firmadas (`HttpOnly; Secure; SameSite=Lax`), cabeceras `X-Robots-Tag: noindex, nofollow`, `Cache-Control: private, no-store` y cierre de sesión seguro (**Lock hub**).
**Consequences (testable):**
- Solo los usuarios Padres activos dados de alta en el `Admin Hub` pueden acceder a `/parents-hub/`, solo los usuarios Maestros activos pueden acceder a `/teachers-hub/`, y desactivar un usuario en `/admin-hub/` invalida su acceso de inmediato.

#### FR-22: Hub de Padres (`/parents-hub/` — Versión 2)
Presenta navegación lateral, las 4 tarjetas principales (*Calendario escolar, Menú semanal, Horarios de clase, Waivers*), avisos de la semana, actualizaciones de aula por pestañas de grado (*Kindergarten, Grados 1–2, 3–4, 5–6*) y recursos familiares con formato limpio de impresión (`@media print`).
**Consequences (testable):**
- Un padre autenticado puede consultar e imprimir el menú o horario semanal en una sola hoja limpia.

#### FR-23: Hub de Maestros (`/teachers-hub/` — Versión 2)
Presenta navegación lateral con acceso en dos clics a carpetas de aula por grado, carpetas de materias especiales (*Gardening, Music, Spanish, Handwork, Movement*), notas de reuniones, registro de horas familiares y selector de necesidades de aula vinculadas a Google Workspace, cuyos enlaces pueden actualizarse desde una sección adicional del menú lateral del `Admin Hub`.
**Consequences (testable):**
- Cada recurso abre el documento de Google Workspace correspondiente conservando sus permisos nativos.

---

### 4.7 Requisitos No Funcionales Transversales (Velocidad Móvil, Accesibilidad y Propiedad de Datos)

#### FR-24: Velocidad Mobile-First y Accesibilidad (`200%` Zoom y Contraste WCAG AA)
Todas las páginas públicas y los 3 Hubs deben cargar con un Largest Contentful Paint (`LCP`) `<= 2.5s` en móvil, mantener contraste WCAG AA (`#405747` sobre `#F4EFE4`), anillos de foco de `3px` para teclado, áreas táctiles `>= 48x48px` y cero texto cortado al `200%` de zoom.
**Consequences (testable):**
- Ninguna página presenta scroll horizontal involuntario ni superposición de texto en `360px`, `390px`, `768px` y `1440px`.

#### FR-25: Propiedad Total de Datos, Exportación CSV/JSON y Respaldo
Todos los registros de familias, niños, feedbacks de visitas, maestros y las 10 cartas aspiracionales son propiedad exclusiva de RISE y deben poder exportarse en 1 clic a CSV/JSON desde el `Admin Hub` para respaldo o cruce con el CRM de `sales@risecostarica.com`.
**Consequences (testable):**
- El `Admin Hub` incluye un botón de exportación que descarga los leads, niños por edad y feedbacks de visita en formato CSV/JSON.

---

## 5. Non-Goals (Explicit)

- **No botones en el Hero:** Nunca se colocarán botones en el Hero de las páginas narrativas que interrumpan la lectura de la página.
- **No FAQs incrustadas dentro de los capítulos:** Ningún capítulo de storytelling tendrá acordeones de preguntas frecuentes; todas las FAQs viven en `/faq/`.
- **No cobros con tarjeta en línea ni e-commerce:** El sitio convierte hacia relaciones humanas (visitar la escuela, hacer un *Trial* y conocer los 15 lotes disponibles en RISE).
- **No CRM corporativo complejo:** El `Admin Hub` se diseña específicamente para educadores Waldorf, mostrando solo lo esencial en su menú lateral.

---

## 6. Release & Versioning Scope

Todo el proyecto queda contemplado en la arquitectura y base de datos desde el día 1, dividiendo la entrega en dos versiones limpias:

### 6.1 Versión 1 (Foco Inmediato: Conversión Pública + Hub de Administración)
- **Frontend Público Bilingüe (`EN`/`ES`) con estética `http://localhost:4321/`:**
  - Portada (`/`) sin botones en el Hero y sin FAQs incrustadas.
  - Los 5 Capítulos con navegación secuencial al final de cada página:
    - Cap. 1: `/waldorf-education/` (*Nuestro Enfoque*)
    - Cap. 2: `/programs/` (*Un Día en RISE: 8am–2pm*)
    - Cap. 3: `/our-teachers/` (*Nuestros Maestros: formación, de dónde son, qué los inspiró*)
    - Cap. 4: `/rise-community/` (*La Comunidad, Festivales y Vivir/Comprar Lote en RISE*)
    - Cap. 5: `/admissions-tuition/` (*Admisiones: Visitar → Trial → Aplicar y Colegiatura*)
  - Página dedicada `/faq/` con las 10 FAQs oficiales de Amanda + preguntas de *Trial* y lotes.
  - Página `/visit/` con formulario de padres (`nombre`, `email`, `WhatsApp/teléfono`), hijos (`nombre` y `fecha de nacimiento`) y 3 intenciones (`Visitar la escuela`, `Tener un trial`, `Conocer lotes en la comunidad`), más página `/visit/feedback/` para el feedback post-visita.
- **Hub de Administración (`/admin-hub/`) con Menú Lateral Escalable:**
  - Ruteo automático a `sales@risecostarica.com` cuando se marca *Conocer lotes en la comunidad*.
  - **Menú Lateral 1 — Familias y Niños en Proceso de Ingreso:** Estados (`Nuevo`, `Visita Agendada`, `Visitó la Escuela`, `En Trial`, `Inscrito`, `En Espera`), cálculo automático de edad/grado por fecha de nacimiento y filtro para nuevos grados.
  - **Menú Lateral 2 — Familias y Niños en la Escuela por Grados:** Vista de alumnos y familias inscritos organizados por grado (*Kindergarten, Grados 1–6* y futuros grados).
  - **Menú Lateral 3 — Maestros:** Editor bilingüe de perfiles de maestros (formación, origen, inspiración, activo/inactivo por rotación).
  - **Menú Lateral 4 — Seguimiento y Comunicaciones:** Editor de las **hasta 10 Cartas Aspiracionales**, disparo automático del correo post-visita con solicitud de **Feedback de Visita**, visualización de feedbacks recibidos y avisos por apertura de nuevo grado.

### 6.2 Versión 2 (Operación Diaria para Padres y Maestros)
- **Hub de Padres (`/parents-hub/` y `/es/parents-hub/`):** Calendario, menú semanal, horarios, waivers, avisos y actualizaciones por grado.
- **Hub de Maestros (`/teachers-hub/` y `/es/teachers-hub/`):** Carpetas por grado, materias especiales, notas de reuniones, necesidades de aula y enlaces a Google Workspace.
- **Nuevo ítem en el Menú Lateral del `Admin Hub`:** Gestión de recursos y enlaces de los Hubs de Padres y Maestros.

---

## 7. Success Metrics

**Primary**
- **SM-1 (Conversión hacia los 15 Lotes de RISE y Escuela):** 100% de las familias que marcan *"Conocer lotes en la comunidad"* en `/visit/` llegan en `< 60 segundos` a `sales@risecostarica.com` con los nombres, fechas de nacimiento de sus hijos e interés de visita/trial, contribuyendo directamente al cierre de los **15 lotes restantes**. Valida `FR-12`, `FR-13`, `FR-16`.
- **SM-2 (Cero Leads Perdidos y Nutrición Aspiracional):** 100% de las familias registradas en `/visit/` reciben automáticamente la secuencia activa de hasta **10 Cartas Aspiracionales**, y el 100% de las familias marcadas como `Visitó la Escuela` reciben el correo automático post-visita con invitación a *Trial* y formulario de **Feedback de Visita**. Valida `FR-14`, `FR-17`, `FR-20`.
- **SM-3 (Activación de Nuevos Grados por Fecha de Nacimiento):** 100% de los niños prospecto quedan registrados con su fecha de nacimiento exacta, permitiendo filtrar en `< 10 segundos` a todos los niños en edad cuando RISE abre un nuevo grado. Valida `FR-12`, `FR-16`, `FR-20`.

**Secondary**
- **SM-4 (Autonomía Docente y Editorial):** La dirección escolar actualiza un perfil de maestro en `/our-teachers/` o edita una de las 10 cartas aspiracionales desde el menú lateral de `/admin-hub/` en `< 3 minutos` sin ayuda técnica. Valida `FR-8`, `FR-19`, `FR-20`.

**Counter-metrics (do not optimize)**
- **SM-C1 (No sacrificar la lectura narrativa por clics impulsivos en el Hero):** No agregar botones en el Hero ni pop-ups agresivos para inflar clics superficiales; el objetivo es que la familia lea los capítulos y llegue a `/visit/` con convicción real. Contrapesa `SM-1`.

---

## 8. Open Questions & Assumptions Index

Todos los supuestos fueron revisados y resueltos con Alejandra durante la sesión de descubrimiento:
- **Resuelto (antes `ASSUMPTION-1` → incorporado en `FR-16` y `FR-18`):** La fecha de corte para el cálculo de edad por fecha de nacimiento queda como un parámetro configurable por la directora en `/admin-hub/`, y los grados son 100% dinámicos: la directora puede armar grados combinados (como actualmente *Grados 1–2*, *Grados 3–4*, *Grados 5–6*), separarlos en grados individuales, abrir grados nuevos y asignar tanto a los estudiantes como a los docentes a cada grado.
- **Resuelto (antes `ASSUMPTION-2` → incorporado en `FR-14` y `FR-20`):** Las 10 Cartas Aspiracionales bilingües (`EN`/`ES`) se envían con una cadencia de **1 carta al mes** (cada 30 días por defecto, configurable en `/admin-hub/`) hasta completar las 10 cartas o hasta que la familia se desuscriba mediante el enlace de baja (`unsubscribe`) incluido en cada correo.
