---
title: Resultados exitosos ingreso plataformas
type: execution-summary
status: active
date: 2026-05-02
time: 16:46:58
timezone: America/Bogota
origin: Session summary for successful authenticated access and post-login search validation
---

# Resultados exitosos ingreso plataformas

## Objetivo

Dejar constancia de qué plataformas listadas en `main/URL_plataformas.md` sí permitieron ingreso autenticado y luego búsqueda real, junto con las instrucciones mínimas para reutilizar este flujo en otros proyectos.

---

## Resumen ejecutivo

Se validó búsqueda real post-login con la palabra clave `riesgo` en:

1. `LinkedIn Jobs`
2. `Elempleo`
3. `Computrabajo`

Resultado final:

- `LinkedIn`: `search-success`
- `Elempleo`: `search-success`
- `Computrabajo`: `search-success`

---

## Alcance sobre `main/URL_plataformas.md`

Archivo evaluado:

- `main/URL_plataformas.md`

URLs con validación exitosa de ingreso y búsqueda:

### 1. LinkedIn

- URL del archivo: `https://www.linkedin.com/jobs/`
- Ingreso autenticado: sí
- Búsqueda ejecutada después del login: sí
- URL final de búsqueda: `https://www.linkedin.com/jobs/search-results/?currentJobId=4407421878&keywords=riesgo&origin=JOBS_HOME_SEARCH_BUTTON`
- Veredicto: `search-success`

### 2. Elempleo

- URL del archivo: `https://www.elempleo.com/co/homeusuario`
- Ingreso autenticado: sí
- Búsqueda ejecutada después del login: sí
- URL final de búsqueda: `https://www.elempleo.com/co/ofertas-empleo/trabajo-riesgo`
- Veredicto: `search-success`

### 3. Computrabajo

- URL del archivo: `https://co.computrabajo.com/`
- Observación importante: la URL pública exacta del archivo no fue la de entrada autenticada.
- URL de ingreso autenticado usada en la validación: `https://candidato.co.computrabajo.com/candidate/home`
- Búsqueda ejecutada después del login: sí
- URL final de búsqueda: `https://co.computrabajo.com/trabajo-de-riesgo`
- Veredicto: `search-success`

---

## Evidencia generada

Consolidado:

- `job-search-agents/results/post-login-search-riesgo.json`

Por portal:

- `job-search-agents/results/linkedin-post-login-search-riesgo.json`
- `job-search-agents/results/elempleo-post-login-search-riesgo.json`
- `job-search-agents/results/computrabajo-post-login-search-riesgo.json`

Evidencia de autenticación previa:

- `job-search-agents/auth-state/linkedin.json`
- `job-search-agents/auth-state/elempleo.json`
- `job-search-agents/persistent-profiles/computrabajo/`

---

## Estrategia que sí funcionó

### LinkedIn

- Estrategia: `storageState`
- Señal de autenticación: cookie `li_at`
- Runner reutilizable: `job-search-agents/app/experiments/portal-storage-state.js`

### Elempleo

- Estrategia: `storageState`
- Señal de autenticación: permanencia en `homeusuario` sin redirección a login
- Runner reutilizable: `job-search-agents/app/experiments/portal-storage-state.js`

### Computrabajo

- Estrategia: `launchPersistentContext`
- Modo requerido para esta validación: `headed`
- Señal de autenticación: cookies de cuenta activas como `pa_user`, `uca`, `idsrv`
- Runner reutilizable: `job-search-agents/app/experiments/portal-persistent-context.js`

---

## Instrucciones para reutilizar en otros proyectos

### Requisitos mínimos

- Tener un workspace similar a `job-search-agents/`
- Usar Playwright con proyecto Node.js
- Conservar separados:
  - `auth-state/` para portales que soportan `storageState`
  - `persistent-profiles/` para portales que exigen perfil persistente
  - `results/` para JSON y screenshots

### Flujo recomendado

1. Crear o reutilizar un listado de URLs objetivo similar a `main/URL_plataformas.md`.
2. Clasificar qué portales requieren login real y cuáles son públicos.
3. Para portales con login:
   - Probar primero `storageState`.
   - Si falla o es inestable, probar `launchPersistentContext`.
4. Guardar el estado autenticado antes de intentar búsquedas masivas.
5. Ejecutar una búsqueda post-login real con una palabra clave controlada.
6. Guardar siempre:
   - URL inicial
   - URL final
   - estado de autenticación antes y después
   - screenshot
   - JSON con veredicto

### Comandos reutilizables

Validación de autenticación con `storageState`:

```powershell
node app\experiments\portal-storage-state.js linkedin --wait-for-auth
node app\experiments\portal-storage-state.js elempleo --wait-for-auth
```

Validación de autenticación con perfil persistente:

```powershell
node app\experiments\portal-persistent-context.js computrabajo --wait-for-auth --verify-headed
```

Validación de búsqueda real post-login:

```powershell
node app\experiments\post-login-search.js riesgo
```

### Qué adaptar si cambia el proyecto

- `job-search-agents/app/experiments/post-login-search-config.js`
  Aquí se define por portal:
  - URL de entrada
  - selector del input de búsqueda
  - forma de envío
  - marcador esperado en la URL o en resultados

- `job-search-agents/app/experiments/portal-auth-config.js`
  Aquí se define por portal:
  - cómo detectar autenticación real
  - qué cookies o señales de UI sirven como evidencia

- `job-search-agents/app/experiments/post-login-search.js`
  Aquí se consolida la ejecución reusable y la escritura de evidencia.

### Reglas prácticas importantes

- No asumir que la URL pública del portal es la misma URL correcta para reingresar autenticado.
- No asumir que `headless` y `headed` se comportan igual.
- Conservar los perfiles persistentes por portal, no compartir uno solo entre sitios.
- Si un portal muestra inputs de login dentro de una página pública de resultados, no usar solo `passwordInputCount` como heurística de sesión.
- Registrar siempre un caso de prueba con término fijo para comparar corridas entre proyectos.

---

## Hallazgos que conviene recordar

- `LinkedIn` y `Elempleo` son buenos candidatos para automatización con `storageState`.
- `Computrabajo` requiere trato especial y, por ahora, debe considerarse `manual-assisted/headed`.
- La validación correcta no es solo “entró autenticado”, sino “entró autenticado y luego pudo buscar”.

---

## Verificación asociada

Pruebas locales ejecutadas durante esta validación:

```powershell
node --test tests\auth-result.test.js tests\portal-auth-config.test.js tests\platform-search-probe.test.js tests\post-login-search.test.js
```

Resultado observado:

- `23/23` pruebas pasando

