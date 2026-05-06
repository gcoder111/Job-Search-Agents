---
title: Acceso a portales con login
type: execution-summary
status: active
date: 2026-05-02
time: 14:56:20
timezone: America/Bogota
origin: Session summary for authenticated portal access experiments
---

# Acceso a portales con login

## Objetivo de la sesión

Validar estrategias reutilizables para acceder a portales con login desde automatización local, medir si la autenticación se conserva entre ejecuciones y dejar evidencia reproducible para reanudar el trabajo más adelante.

---

## Tareas ejecutadas

1. Se creó un workspace de experimentación en `job-search-agents/`.
2. Se implementó un experimento base con Playwright `storageState` para `LinkedIn Jobs`.
3. Se validó `LinkedIn Jobs` en modo guest y luego con login manual en Chromium visible.
4. Se ejecutó una prueba de búsqueda por palabra clave `riesgo` sobre todas las URLs de `main/URL_plataformas.md`.
5. Se generalizó el flujo a un runner reutilizable por portal con `portal-storage-state.js`.
6. Se añadió soporte reusable para `LinkedIn`, `Elempleo` y `Computrabajo`.
7. Se validó `Elempleo` con `storageState` y login manual.
8. Se validó `Computrabajo` con `storageState`.
9. Se implementó un segundo runner reusable con `launchPersistentContext` en `portal-persistent-context.js`.
10. Se validó `Computrabajo` con perfil persistente en modo `headless` y en modo `headed`.
11. Se añadió el flag `--verify-headed` al runner persistente para diferenciar verificación visible contra verificación headless.
12. Se actualizó el plan de investigación existente con hallazgos ejecutados y flujo reusable.
13. Se implementó y ejecutó una validación de búsqueda real post-login para `LinkedIn`, `Elempleo` y `Computrabajo` con el término `riesgo`.

---

## Archivos creados o modificados

### Workspace y runners

- `job-search-agents/app/experiments/auth-result.js`
- `job-search-agents/app/experiments/linkedin-storage-state.js`
- `job-search-agents/app/experiments/portal-auth-config.js`
- `job-search-agents/app/experiments/portal-storage-state.js`
- `job-search-agents/app/experiments/portal-persistent-context.js`
- `job-search-agents/app/experiments/platform-search-probe.js`
- `job-search-agents/app/experiments/platform-search-probe-helpers.js`
- `job-search-agents/app/experiments/post-login-search-config.js`
- `job-search-agents/app/experiments/post-login-search-helpers.js`
- `job-search-agents/app/experiments/post-login-search.js`
- `job-search-agents/package.json`
- `job-search-agents/.gitignore`

### Pruebas

- `job-search-agents/tests/auth-result.test.js`
- `job-search-agents/tests/post-login-search.test.js`
- `job-search-agents/tests/portal-auth-config.test.js`
- `job-search-agents/tests/platform-search-probe.test.js`

### Documentación y planes

- `plans/2026-04-30-001-research-authenticated-access-for-agent-scraping-plan.md`
- `plans/2026-05-02-145620-acceso-a-portales-con-login.md`

---

## Resultados por portal

### LinkedIn Jobs

**Prueba con `storageState`:**

- Sin login manual: `manual-login-required`
- Con login manual en Chromium visible: `supported`

**Hallazgo clave:**

- `storageState` sí conserva autenticación real después de un login manual previo.
- La señal de autenticación usada fue la presencia del cookie `li_at`.

**Evidencia:**

- `job-search-agents/results/linkedin-storage-state-result.json`
- `job-search-agents/auth-state/linkedin.json`

---

### Elempleo

**Prueba con `storageState`:**

- Antes del login: redirección a `iniciar-sesion?...Unauthorized`
- Después del login manual y segunda ejecución: `supported`

**Hallazgo clave:**

- `storageState` sí conserva autenticación real para `https://www.elempleo.com/co/homeusuario`.
- La señal de autenticación fue mantener el usuario dentro de `homeusuario` sin formulario de contraseña.

**Evidencia:**

- `job-search-agents/results/elempleo-storage-state-result.json`
- `job-search-agents/auth-state/elempleo.json`

---

### Computrabajo

**Prueba con `storageState`:**

- Primer arranque autenticado: sí
- Segundo arranque con estado guardado: no
- Veredicto: `unstable`

**Hallazgo clave:**

- Los cookies autenticados sí se guardan, pero el segundo arranque automatizado termina en `403 Forbidden`.

**Evidencia:**

- `job-search-agents/results/computrabajo-storage-state-result.json`
- `job-search-agents/auth-state/computrabajo.json`

**Prueba con `launchPersistentContext`:**

- Verificación `headless`: `unstable`
- Verificación `headed`: `supported`

**Hallazgo clave:**

- El perfil persistente sí conserva autenticación para `Computrabajo`, pero la reapertura automatizada en `headless` sigue disparando bloqueo.
- En `headed`, el perfil persistente vuelve autenticado a `https://candidato.co.computrabajo.com/candidate/home`.

**Evidencia:**

- `job-search-agents/results/computrabajo-persistent-context-result.json`
- `job-search-agents/persistent-profiles/computrabajo/`

---

## Resultado de búsqueda sobre `main/URL_plataformas.md`

Se probó el término `riesgo` sobre:

- `https://www.linkedin.com/jobs/`
- `https://www.magneto365.com/co/trabajos/buscar`
- `https://co.computrabajo.com/`
- `https://www.adecco.com/es-co/candidatos`
- `https://www.michaelpage.com.co/jobs/bogot%C3%A1`
- `https://www.elempleo.com/co/homeusuario`

**Resumen:**

- `Magneto365`: `search-success`
- `Adecco`: `search-success`
- `Computrabajo`: `error-blocked` (`403` en ese flujo)
- `Elempleo`: `auth-blocked`
- `LinkedIn Jobs`: `search-unavailable` sin sesión reutilizable en ese flujo
- `Michael Page`: `search-unavailable` desde esa URL exacta

**Evidencia consolidada:**

- `job-search-agents/results/platform-search-probe-riesgo.json`

---

## Validación de búsqueda real post-login

Se ejecutó un experimento adicional para confirmar no solo la presencia de autenticación, sino la capacidad de lanzar una búsqueda real autenticada con la palabra clave `riesgo`.

### LinkedIn Jobs

- Estrategia: `storageState`
- Resultado: `search-success`
- URL final: `https://www.linkedin.com/jobs/search-results/?...keywords=riesgo...`
- Señal observada: página autenticada de resultados con `Más de 99 resultados` y vacantes como `Analista de Riesgos y Cumplimiento`.

### Elempleo

- Estrategia: `storageState`
- Resultado: `search-success`
- URL final: `https://www.elempleo.com/co/ofertas-empleo/trabajo-riesgo`
- Señal observada: listado autenticado con `6163 ofertas de empleo` para `riesgo`.

### Computrabajo

- Estrategia: `launchPersistentContext` en modo `headed`
- Resultado: `search-success`
- URL final: `https://co.computrabajo.com/trabajo-de-riesgo`
- Señal observada: `3.696 Ofertas de trabajo de riesgo`.
- Hallazgo clave: la página de resultados expone inputs de login, por lo que la heurística original de autenticación daba falso negativo. Se ajustó la detección para aceptar cookies de cuenta (`pa_user`, `uca`, `idsrv`) y navegación pública con señales de sesión sobreviviente.

**Evidencia consolidada:**

- `job-search-agents/results/post-login-search-riesgo.json`
- `job-search-agents/results/linkedin-post-login-search-riesgo.json`
- `job-search-agents/results/elempleo-post-login-search-riesgo.json`
- `job-search-agents/results/computrabajo-post-login-search-riesgo.json`

---

## Flujos reutilizables disponibles

### 1. `storageState`

Runner:

- `job-search-agents/app/experiments/portal-storage-state.js`

Portales soportados actualmente:

- `linkedin`
- `elempleo`
- `computrabajo`

Comandos útiles:

```powershell
node app\experiments\portal-storage-state.js linkedin --wait-for-auth
node app\experiments\portal-storage-state.js elempleo --wait-for-auth
node app\experiments\portal-storage-state.js computrabajo --wait-for-auth
```

### 2. `launchPersistentContext`

Runner:

- `job-search-agents/app/experiments/portal-persistent-context.js`

Comandos útiles:

```powershell
node app\experiments\portal-persistent-context.js computrabajo --wait-for-auth
node app\experiments\portal-persistent-context.js computrabajo --wait-for-auth --verify-headed
```

### 3. Prueba de búsqueda por palabra clave

Runner:

- `job-search-agents/app/experiments/platform-search-probe.js`

Comando útil:

```powershell
node app\experiments\platform-search-probe.js riesgo
```

---

## Estado actual resumido

- `LinkedIn Jobs`: `storageState` validado y usable.
- `Elempleo`: `storageState` validado y usable.
- `Computrabajo`: `storageState` no es estable; perfil persistente sí funciona en `headed`.
- `LinkedIn`, `Elempleo` y `Computrabajo`: búsqueda real post-login validada para `riesgo`.
- `Magneto365`: flujo público usable.
- `Adecco`: flujo público usable.
- `Michael Page`: requiere adaptador específico si se quiere búsqueda por término desde esa URL.

---

## Verificación ejecutada

Última verificación local de pruebas:

- `node --test tests\auth-result.test.js tests\portal-auth-config.test.js tests\platform-search-probe.test.js tests\post-login-search.test.js`
- Resultado: `23/23` pruebas pasando

---

## Recomendaciones para la siguiente sesión

1. Actualizar el plan de investigación para dejar explícito que `Computrabajo` diferencia entre `headless` y `headed` bajo perfil persistente.
2. Decidir si `Computrabajo` se acepta como `manual-assisted/headed-only` o si vale la pena intentar CDP o mitigaciones anti-bot.
3. Si se quiere producción desatendida, favorecer primero `LinkedIn` y `Elempleo` con `storageState`.
4. Extender la matriz de validación post-login a más términos y, si hace falta, a filtros por ciudad o modalidad.

---

## Artefactos principales a revisar

- `job-search-agents/results/linkedin-storage-state-result.json`
- `job-search-agents/results/elempleo-storage-state-result.json`
- `job-search-agents/results/computrabajo-storage-state-result.json`
- `job-search-agents/results/computrabajo-persistent-context-result.json`
- `job-search-agents/results/platform-search-probe-riesgo.json`
- `plans/2026-04-30-001-research-authenticated-access-for-agent-scraping-plan.md`
