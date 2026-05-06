---
date: 2026-04-30
topic: job-search-agents
---

# Automatización de Búsqueda Laboral con Agentes AI

## Problem Frame

Se quiere automatizar la búsqueda periódica de ofertas laborales en portales corporativos y bolsas de empleo ya identificadas, enfocándose en vacantes de cumplimiento, riesgo, debida diligencia y temas afines. El objetivo es reducir la revisión manual de múltiples sitios, aplicar criterios consistentes de filtrado, y entregar un archivo breve con vacantes priorizadas para revisión humana.

---

## Actors

- A1. Usuario principal: define criterios de búsqueda, revisa resultados y decide a cuáles vacantes postularse.
- A2. Agente recolector: recorre las fuentes configuradas, ejecuta búsquedas y reúne vacantes candidatas.
- A3. Agente evaluador: analiza título y descripción, descarta ofertas irrelevantes y asigna prioridad.

---

## Key Flows

- F1. Búsqueda periódica de vacantes
  - **Trigger:** llega la fecha de ejecución programada.
  - **Actors:** A2, A3
  - **Steps:** el sistema revisa las fuentes definidas, busca por palabra clave y ubicación cuando el portal lo permite, recoge vacantes recientes, evalúa coincidencias en título y descripción, asigna prioridad y consolida el archivo `main/job_postings_to_check.md`.
  - **Outcome:** existe un archivo `main/job_postings_to_check.md` actualizado con vacantes relevantes y priorizadas.
  - **Covered by:** R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, R11

- F2. Revisión humana de resultados
  - **Trigger:** el archivo de resultados ya fue generado.
  - **Actors:** A1
  - **Steps:** el usuario abre el archivo, revisa URL, título, fecha y prioridad, y usa esa salida para decidir qué vacantes inspeccionar o aplicar manualmente.
  - **Outcome:** el usuario puede actuar rápido sobre vacantes relevantes sin repetir la búsqueda manual.
  - **Covered by:** R10, R11, R12

---

## Requirements

**Cobertura de fuentes**
- R1. El sistema debe revisar las fuentes de vacantes definidas por el usuario, incluyendo páginas corporativas de empleo y plataformas generalistas de empleo.
- R2. El sistema debe ejecutar la revisión completa con una periodicidad de cada 3 días.
- R3. Cuando un sitio exponga campos o filtros de búsqueda, el sistema debe intentar usar búsqueda por palabra clave, ubicación y fecha de publicación antes de analizar resultados manualmente.
- R4. El sistema debe enfocarse en vacantes publicadas hoy, hace un día o hace dos días; si el portal no ofrece ese filtro, debe intentar inferirlo a partir de la fecha visible de la oferta.

**Criterios de selección**
- R5. Una vacante solo pasa a evaluación detallada si el título contiene al menos uno de los términos objetivo, incluyendo variantes en español e inglés relacionadas con compliance, cumplimiento, riesgo, due diligence, listas, continuidad de negocio, BCP, SAGRILAFT, SARLAFT, PTEE, matriz de riesgos, riesgos operacionales y auditorías.
- R6. Para las vacantes que superen el filtro de título, el sistema debe revisar la descripción y conservar únicamente aquellas que tengan al menos una coincidencia útil con los criterios de ubicación, experiencia, formación o modalidad definidos por el usuario.
- R7. El sistema debe considerar como coincidencias útiles referencias a Bogotá, Chía o Bogotá y alrededores; experiencia de 1 a 4 años; formación en ingeniería, ingeniería industrial o administración; y modalidad híbrida o presencial.
- R8. Si una vacante no presenta ninguna coincidencia útil en la descripción respecto de esos criterios, debe descartarse aunque su título sea relevante.

**Priorización y calidad**
- R9. El sistema debe clasificar cada vacante seleccionada en prioridad baja, media o alta según la cantidad y fuerza de coincidencias encontradas en título y descripción.
- R10. La prioridad alta debe quedar reservada para vacantes con señales fuertes y múltiples coincidencias; media para coincidencias parciales claras; y baja para coincidencias mínimas pero aún válidas.
- R11. El sistema debe evitar duplicados cuando la misma vacante aparezca en más de una fuente o ruta de navegación.
- R12. El sistema debe conservar evidencia suficiente para explicar por qué una vacante fue incluida y con qué prioridad, aunque esa evidencia no haga parte obligatoria del archivo `main/job_postings_to_check.md` en v1.

**Salida**
- R13. El entregable principal debe ser el archivo `main/job_postings_to_check.md`, con, como mínimo, la URL de la oferta, el título de la vacante, la fecha de publicación y la prioridad asignada.
- R14. Cada ejecución debe producir una salida revisable por una persona sin necesidad de abrir el sitio original para entender cuáles vacantes quedaron priorizadas.
- R15. Si una fuente específica no puede revisarse completamente por bloqueo, captcha, login o limitaciones similares, el sistema debe registrar ese estado sin hacer fallar toda la corrida.

---

## Acceptance Examples

- AE1. **Covers R5, R6, R7, R8.** Dada una vacante con título "Analista de Compliance" y descripción que menciona Bogotá, 2 años de experiencia y modalidad híbrida, cuando el sistema la evalúa, la vacante se conserva.
- AE2. **Covers R5, R8.** Dada una vacante con título "Coordinador de Riesgo" pero sin ninguna referencia útil en la descripción a ubicación, experiencia, formación o modalidad objetivo, cuando el sistema la evalúa, la vacante se descarta.
- AE3. **Covers R9, R10.** Dada una vacante con coincidencias en título, ubicación, experiencia y formación, cuando el sistema asigna prioridad, la vacante queda por encima de una oferta que solo coincide por título.
- AE4. **Covers R13, R14.** Dada una ejecución exitosa, cuando el usuario abre `main/job_postings_to_check.md`, puede ver de inmediato la URL, el título, la fecha y la prioridad de cada vacante seleccionada.

---

## Success Criteria

- El usuario deja de revisar manualmente decenas de portales y recibe una lista corta de vacantes realmente cercanas a su perfil objetivo.
- Cada corrida de búsqueda produce un resultado consistente, repetible y fácil de auditar.
- Un siguiente paso de planificación puede avanzar sin inventar criterios de filtrado, alcance de fuentes, frecuencia ni definición de prioridad.

---

## Scope Boundaries

- V1 solo cubre las fuentes listadas actualmente por el usuario y las rutas directas de vacantes que esas fuentes expongan.
- V1 no aplica automáticamente a las vacantes.
- V1 no adapta ni personaliza hoja de vida, carta de presentación o respuestas de aplicación.
- V1 no evalúa salario, beneficios o seniority más allá de los criterios definidos en este brainstorm.
- V1 se enfoca en vacantes de Bogotá, Chía y alrededores, no en una búsqueda nacional amplia.

---

## Key Decisions

- Se recomienda un enfoque híbrido: agentes para navegación y comprensión donde haga falta, pero no depender de un flujo 100% navegador-agente para todas las fuentes.
- El filtro principal debe empezar por coincidencias en el título y usar la descripción como validación secundaria, no al revés.
- La salida de v1 debe optimizarse para revisión humana rápida, no para automatizar la postulación.

---

## Dependencies / Assumptions

- Algunas fuentes relevantes pueden usar login, JavaScript dinámico, ATS externos o mecanismos anti-bot que limiten la automatización completa.
- La forma exacta de expresar fecha, ubicación, experiencia y modalidad cambia entre portales y requerirá normalización.
- Se asume que la mayoría de las vacantes relevantes exponen suficiente texto en listado o detalle para permitir una evaluación por título y descripción.
- Existe en el repo un prototipo de buscador de vacantes que puede servir como punto de partida funcional, aunque no está aún adaptado a este dominio.

---

## Outstanding Questions

### Deferred to Planning

- [Affects R13][Technical] Definir el formato exacto del archivo de salida de v1 para balancear facilidad de lectura y automatización futura.
- [Affects R15][Needs research] Determinar qué fuentes requieren navegación autenticada o manejo especial por protecciones anti-bot.
- [Affects R9][Technical] Definir la fórmula concreta de scoring para separar prioridad baja, media y alta de forma consistente.

---

## Next Steps

-> /ce-plan para bajar estos requisitos a una implementación concreta
