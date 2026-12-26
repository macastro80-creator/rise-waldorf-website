---
title: "Addendum: RISE Waldorf School Website (crwaldorf.org)"
status: final
created: 2026-11-18
updated: 2026-11-18
---

# Product Brief Addendum: RISE Waldorf School (`crwaldorf.org`)

Este addendum preserva los insumos detallados aportados durante la sesión de descubrimiento y coaching para alimentar los siguientes pasos del flujo BMad (`bmad-prd`, `bmad-ux`, `bmad-architecture` y `bmad-create-epics-and-stories`).

---

## 1. Síntesis de los Comentarios de la Directora Amanda (`Amanda's comments.pdf`)

### 1.1 Seis Pilares que el Storytelling del Sitio Debe Transmitir
1. **El enfoque Waldorf — Educar al ser humano completo:**
   - Nutrir *thinking, feeling, and willing (doing)* más allá de lo puramente académico.
   - Base académica sólida en lectura, escritura, ortografía y matemáticas integrada con narrativa oral (*storytelling*), imaginación, trabajo manual (*handwork*), movimiento, música, huerta (*gardening*) y español.
2. **El ritmo del día y la experiencia real en RISE (8:00 a.m. – 2:00 p.m.):**
   - *Morning Circle* y *Main Lesson* matutino inmersivo como corazón del día.
   - Niños jugando con alegría, corriendo descalzos, apoyándose mutuamente, trabajando en la huerta (sembrando, regando, cosechando y comiendo lo que cultivan), cantando, tocando flauta dulce (*recorders*), pintando con acuarela, horneando pan y viviendo experiencias prácticas diarias.
3. **Una comunidad viva y participativa:**
   - Escuela apoyada por la comunidad donde los padres participan leyendo en clase, haciendo voluntariado, apoyando a los maestros y dando vida a los festivales (*Enchanted Forest, Nativity Play, Maypole Dance, celebraciones musicales, Advent Spiral*).
4. **Relaciones sanas y comunicación auténtica:**
   - Vínculos auténticos entre maestros, padres y niños.
   - Educación para padres (*Parent Education*) para que los adultos crezcan y modelen relaciones saludables.
5. **Desarrollo y mentoría docente:**
   - Formación continua, mentoría y acompañamiento pedagógico dentro de la comunidad escolar para desarrollar educadores Waldorf.
6. **Conexión con la comunidad local:**
   - Contratación intencional de maestros locales para apoyar y desarrollar el talento de la comunidad de Pérez Zeledón / Santa Elena.

### 1.2 Las 10 Preguntas Frecuentes Oficiales para la Página Dedicada `/faq/` (y Temas Sugeridos para Videos)
1. **¿RISE es una escuela acreditada?** No está acreditada por una organización externa actualmente; opera como un *learning center*, reflejando su filosofía de comunidad donde toda la familia participa.
2. **¿Cómo prepara la educación Waldorf a los niños académicamente?** Base integral en lengua y matemáticas inspirada en Waldorf; desde 1.º y 2.º grado desarrollan conciencia fonémica, sonidos, letras, lectura y escritura combinadas con narrativa, arte y resolución práctica de problemas.
3. **¿Cómo evalúan el progreso académico?** Evaluaciones de lectura, ortografía y matemáticas como herramienta interna para que el docente entienda las necesidades de desarrollo de cada niño —nunca para clasificar (*rank*) ni para reportes externos.
4. **¿Cómo es un día escolar típico?** De 8:00 a.m. a 2:00 p.m.: *Morning Circle, Main Lesson*, merienda, recreo, clases de especialidad (música, movimiento, español, huerta, trabajo manual + refuerzo de lengua y matemáticas) y almuerzo. Kínder tiene un ritmo basado en el juego, aire libre, canto, pan, acuarela y huerta.
5. **¿Cómo manejan la disciplina y los retos de comportamiento?** Basado en el respeto mutuo; los errores son parte del aprendizaje. Ante conflictos se prioriza la conversación, la comprensión y la **reparación del vínculo** en estrecha comunicación con los padres.
6. **¿De qué tamaño son los grupos?** Kínder tiene aprox. 14 niños con 2 maestras. Grados 1–6 tienen generalmente entre 4 y 10 niños.
7. **¿Cuál es el rol de los padres en la escuela?** Miembros esenciales: participan en festivales, lectura en aula, excursiones, preparación de aulas, comidas para docentes y educación para padres.
8. **¿Mi hijo estará preparado para hacer la transición a una escuela tradicional?** Aunque el modelo no está diseñado para encajar en sistemas convencionales sino para honrar el desarrollo humano integral, los niños desarrollan resiliencia, curiosidad y confianza. Se apoya a las familias con conferencias anuales y reportes colaborativos de desarrollo de fin de año (físico, emocional, social y académico).
9. **¿Cómo apoyan a niños con diferentes estilos de aprendizaje y habilidades académicas?** Aprendizaje diferenciado natural respetando el ritmo propio de cada niño, recursos prácticos y creativos, y cultura de apoyo mutuo entre compañeros.
10. **¿Cómo apoya RISE a las familias para comprender la educación Waldorf?** A través de educación para padres, conferencias, comunicación con maestros y participación activa en la vida escolar.

---

## 2. Especificaciones Funcionales del Backend Sencillo y CRM Escolar

1. **Ruteo Dual Escuela + Lotes (`sales@risecostarica.com`):**
   - Campo en formulario `/visit/`: interés en *Solo Escuela* vs. *Escuela + Mudarse a la Comunidad RISE / Lotes*.
   - Si selecciona *Escuela + Lote*, el backend envía notificación/payload inmediato a `sales@risecostarica.com` además de registrar el lead en el panel escolar, y la pantalla de confirmación + Carta 1 presentan el enlace a `www.risecostarica.com`.
2. **Secuencia Automatizada de hasta 10 Cartas Aspiracionales ("Cartas desde RISE"):**
   - El backend permite gestionar hasta 10 cartas en inglés y español (asunto, cuerpo narrativo, días de espera desde el registro o desde el correo anterior, estado activo/pausado).
   - Enfoque editorial: historias de vida en el campus, infancia en la naturaleza, pedagogía Waldorf y vida comunitaria en RISE (no correos promocionales fríos).
3. **Segmentación por Edad / Grado Futuro (Lista de Espera de Grados No Abiertos):**
   - Al registrar una consulta, se guardan las edades o años de nacimiento de los hijos (y el grado de interés, aunque hoy no esté abierto).
   - El backend incluye un filtro por edad/grado futuro para que, cuando la escuela abra un nuevo grado, pueda visualizar a todas las familias con niños en ese rango de edad y enviarles un aviso de apertura de grado.
4. **Control de Visitas Realizadas y Follow-up Post-Visita:**
   - Estados claros del lead: `Nuevo` → `Contactado` → `Visita Agendada` → `Visitó la Escuela` → `En Proceso de Admisión / Inscrito` / `Lista de Espera por Edad`.
   - Vista o filtro específico de **"Familias que ya visitaron"** con recordatorio automático y opción de disparar una secuencia/correo de seguimiento post-visita.
5. **Gestor de Perfiles de Maestros (`/our-teachers/`):**
   - CRUD sencillo en el backend para soportar la rotación docente sin intervención técnica.
   - Campos de cada maestro (bilingüe EN/ES):
     - Nombre y fotografía verificada.
     - Rol / Grado que acompaña.
     - **Formación y preparación** (credenciales, mentoría Waldorf).
     - **De dónde es** (origen local en Costa Rica o internacional).
     - **Qué lo inspiró a convertirse en maestro de RISE** (historia personal breve).
     - Orden de aparición y switch `Activo / Inactivo`.

---

## 3. Decisiones de Diseño y Alternativas Descartadas

- **Descartado: Botones de CTA en el Hero.** Se eliminan del Hero para evitar que el visitante abandone la página antes de leer el recorrido de storytelling.
- **Descartado: Acordeones de FAQs repartidos en el Home u otras páginas.** Toda la información esencial se integra en la narrativa de los capítulos; las FAQs viven exclusivamente en una página dedicada (`/faq/`).
- **Descartado: Enviar tráfico en frío a `www.risecostarica.com` antes de capturar el lead.** Primero se captura el contacto en `/visit/` y se rutea a `sales@risecostarica.com`; luego se ofrece el enlace a `www.risecostarica.com`.
- **Descartado: Depender solo de newsletters manuales.** Dado que el equipo escolar no tiene perfil comercial ni técnico, el corazón del seguimiento es la secuencia automatizada de hasta 10 cartas aspiracionales editables.


---

## 4. Arquitectura de los 3 Hubs y Conexión con los 15 Lotes de RISE

1. **El Rol de "Probar la Escuela" (*Trial Days*) en la Venta de los 15 Lotes Restantes:**
   - Para los clientes de RISE (`sales@risecostarica.com`), la decisión de comprar uno de los 15 lotes restantes pasa por ver a sus hijos felices en la escuela.
   - El flujo de conversión en la web y en el Hub de Administración contempla explícitamente el paso **"Probar la escuela" (*Trial*)** después de la visita, permitiendo coordinar entre Admisiones de la escuela y Ventas de RISE (`sales@risecostarica.com`) a las familias que vienen a vivir la experiencia escolar mientras evalúan su lote.
2. **Los 3 Hubs Planificados en la Arquitectura Global:**
   - **Hub 1 — Hub de Administración (`/admin-hub/`):** Panel operativo sencillo para dirección/admisiones (CRM de leads y estado de visitas/pruebas, filtro de niños por edad para apertura de nuevos grados, editor de las 10 cartas aspiracionales, editor de maestros `/our-teachers/` y en Versión 2 administración de enlaces de los hubs).
   - **Hub 2 — Hub de Padres (`/parents-hub/`):** Portal protegido por contraseña para padres actuales (menús, calendarios, horarios, waivers, actualizaciones por grado, recursos).
   - **Hub 3 — Hub de Maestros (`/teachers-hub/`):** Portal protegido por contraseña para docentes (carpetas por grado, especialidades, notas de reuniones, necesidades de aula en Google Workspace).
