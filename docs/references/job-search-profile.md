---
title: Job Search Profile
type: reference
status: active
date: 2026-05-04
---

# Perfil de busqueda laboral

## Proposito

Este documento es la fuente de verdad para el perfil de busqueda que deben usar los agentes al recorrer URLs de empleo.

Desde aqui se definen:

- las palabras clave para buscar vacantes
- las variantes y terminos relacionados que tambien cuentan
- los datos de contexto que ayudan a validar una vacante
- las reglas practicas para usar esos criterios en los portales

Si una persona necesita ajustar la busqueda, debe cambiar este archivo antes de modificar codigo.

---

## Como editar este documento

Use este orden al hacer cambios:

- primero ajuste las palabras o criterios de negocio en este archivo
- despues revise si el plan o la implementacion necesitan adaptarse al cambio
- mantenga los cambios pequenos y especificos para que el motivo sea facil de auditar

Buenas practicas:

- agregue palabras nuevas en la seccion que corresponda
- no mezcle terminos de titulo con senales de descripcion si cumplen funciones distintas
- si elimina un termino importante, deje una nota corta en el commit o en el plan
- si una regla deja de aplicar para todos los portales, explique el cambio con una frase simple

---

## Objetivo de la busqueda

La busqueda se enfoca en vacantes relacionadas con cumplimiento, riesgo, debida diligencia y funciones afines.

El objetivo no es encontrar cualquier empleo administrativo, sino una lista corta de vacantes cercanas al perfil objetivo para revision humana.

---

## Estrategia de uso en portales

Cuando un portal permita usar buscador o filtros, los agentes deben intentar:

- buscar por palabras clave del bloque principal
- usar ubicacion objetivo cuando el portal lo permita
- limitar la fecha a hoy, ayer o hace dos dias cuando exista ese filtro
- revisar primero titulos y luego validar descripcion

Orden sugerido para probar terminos de busqueda:

- primero terminos nucleares de cumplimiento y riesgo
- despues terminos especificos de debida diligencia, continuidad y auditoria
- por ultimo variantes en ingles o siglas si el portal responde mejor a esas formas

---

## Palabras clave principales para el titulo

Estos terminos tienen la prioridad mas alta para iniciar la busqueda o decidir si una vacante pasa el filtro de titulo:

- compliance
- cumplimiento
- riesgo
- due diligence
- debida diligencia
- continuidad de negocio
- business continuity
- SAGRILAFT
- Ética
- PTEE

---

## Palabras clave relacionadas y variantes validas

Estos terminos tambien son utiles y pueden activar una vacante si aparecen en el titulo o refuerzan una coincidencia fuerte:

- risk
- operational risk
- riesgo operacional
- riesgos operacionales
- risk matrix
- matriz de riesgos
- business continuity plan
- bcp
- listas
- listas restrictivas
- listas vinculantes
- sanctions screening
- screening
- sarlaft
- sagrilaft
- ptee

---

## Senales utiles dentro de la descripcion

Una vacante no debe conservarse solo por tener un titulo atractivo. La descripcion debe contener al menos una senal util del perfil objetivo.

Las senales utiles se agrupan asi:

### Ubicacion objetivo

- bogota
- bogota d.c.
- chia
- bogota y alrededores
- sabana de bogota

### Experiencia objetivo

- 1 ano
- 2 anos
- 3 anos
- 4 anos
- entre 1 y 4 anos
- one year
- two years
- three years
- four years

### Formacion objetivo

- ingenieria
- ingenieria industrial
- administracion
- administracion de empresas
- professional in engineering
- industrial engineering
- business administration

### Modalidad objetivo

- hibrido
- hybrid
- presencial
- on-site
- onsite

---

## Fecha objetivo de publicacion

La busqueda debe priorizar vacantes publicadas:

- hoy
- ayer
- hace dos dias

Si el portal no expone un filtro directo, el agente debe intentar inferir la antiguedad desde la fecha visible de la vacante.

---

## Regla minima para conservar una vacante

Una vacante debe conservarse cuando cumpla estas dos condiciones:

- el titulo contiene al menos una palabra clave principal o una variante valida suficientemente fuerte
- la descripcion contiene al menos una senal util de ubicacion, experiencia, formacion o modalidad

Si solo cumple la primera condicion, la vacante debe descartarse.

---

## Orientacion para prioridad

La prioridad debe derivarse de la fuerza de las coincidencias:

- prioridad alta: titulo claramente alineado y multiples senales utiles en la descripcion
- prioridad media: titulo alineado y algunas senales utiles claras
- prioridad baja: titulo alineado y una senal util minima, pero suficiente para no descartar

---

## Terminos que requieren cuidado

Estos terminos pueden generar ruido si se usan solos y deben interpretarse con contexto:

- analyst
- coordinator
- specialist
- professional
- control
- operations
- SGSST
- Salud Ocupacional

No deben usarse como criterio suficiente sin una palabra del dominio objetivo.

---

## Casos de referencia

Se debe conservar:

- "Analista de Compliance" con descripcion que menciona Bogota, 2 anos y modalidad hibrida
- "Coordinador de Riesgo Operacional" con descripcion que menciona 3 anos y administracion o ingenieria

Se debe descartar:

- "Coordinador de Riesgo" si la descripcion no aporta ninguna senal util del perfil
- una vacante generica de operaciones o control si no muestra relacion clara con cumplimiento, riesgo o debida diligencia

---

## Nota de mantenimiento

Si en el futuro cambian los terminos principales, las ubicaciones objetivo o la experiencia objetivo, este archivo debe actualizarse antes de ajustar las reglas de filtrado o scoring en la implementacion.
