# Job Search Agents

Batch workspace para buscar vacantes alineadas con `docs/references/job-search-profile.md`, priorizarlas y escribir un reporte humano en `main/job_postings_to_check.md`.

## Estado actual

- La carga de fuentes, perfil, filtro, scoring, deduplicación y escritura de artefactos ya están implementadas y cubiertas por pruebas.
- La adquisición en esta iteración usa degradación elegante: reutiliza evidencia cacheada de búsquedas autenticadas validadas y marca el resto de fuentes como bloqueadas o pendientes.
- La primera ejecución real en vivo sigue requiriendo confirmación explícita antes de habilitar adapters interactivos por portal.

## Comandos

```powershell
node --test
node app/run.js --cached --keyword riesgo
powershell -ExecutionPolicy Bypass -File .\scripts\run-job-search.ps1 --cached --keyword riesgo
```

## Artefactos

- Reporte humano: `main/job_postings_to_check.md`
- Evidencia JSON por corrida: `job-search-agents/data/runs/<run-id>.json`
- Última corrida: `job-search-agents/data/runs/latest.json`

## Scheduling

Para registrar el job en el Programador de tareas de Windows:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-scheduled-task.ps1
```

El instalador usa el mismo `run-job-search.ps1` que una corrida manual para evitar drift entre ambos caminos.
