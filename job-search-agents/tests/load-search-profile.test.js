import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  loadSearchProfile,
  parseSearchProfileMarkdown,
  resolveAllSearchKeywords,
  resolveRequestedSearchKeyword,
} from "../app/services/load-search-profile.js";

test("parseSearchProfileMarkdown returns the normalized business criteria from markdown", () => {
  const profile = parseSearchProfileMarkdown(`
# Perfil de busqueda laboral

## Palabras clave principales para el titulo

- Compliance
- Riesgo

## Palabras clave relacionadas y variantes validas

- Due Diligence
- SARLAFT

## Senales utiles dentro de la descripcion

### Ubicacion objetivo

- Bogota
- Chia

### Experiencia objetivo

- 2 anos
- 3 anos

### Formacion objetivo

- Ingenieria industrial
- Administracion

### Modalidad objetivo

- Hibrido
- Presencial

## Fecha objetivo de publicacion

- hoy
- ayer

## Terminos que requieren cuidado

- Analyst
- Operations
`);

  assert.deepEqual(profile.primaryTitleKeywords, ["compliance", "riesgo"]);
  assert.deepEqual(profile.relatedTitleKeywords, ["due diligence", "sarlaft"]);
  assert.deepEqual(profile.titleKeywords, [
    "compliance",
    "riesgo",
    "due diligence",
    "sarlaft",
  ]);
  assert.deepEqual(profile.locationSignals, ["bogota", "chia"]);
  assert.deepEqual(profile.experienceSignals, ["2 anos", "3 anos"]);
  assert.deepEqual(profile.educationSignals, [
    "ingenieria industrial",
    "administracion",
  ]);
  assert.deepEqual(profile.modalitySignals, ["hibrido", "presencial"]);
  assert.deepEqual(profile.recencySignals, ["hoy", "ayer"]);
  assert.deepEqual(profile.cautionTerms, ["analyst", "operations"]);
});

test("parseSearchProfileMarkdown fails clearly when a required section is missing", () => {
  assert.throws(
    () =>
      parseSearchProfileMarkdown(`
# Perfil de busqueda laboral

## Palabras clave principales para el titulo

- Compliance
`),
    /Missing required search profile section/i
  );
});

test("loadSearchProfile reads the repo reference file and exposes reusable criteria", async () => {
  const repoRoot = path.resolve(import.meta.dirname, "..", "..");
  const profile = await loadSearchProfile({ repoRoot });

  assert.ok(profile.documentPath.endsWith(path.join("docs", "references", "job-search-profile.md")));
  assert.ok(profile.primaryTitleKeywords.includes("compliance"));
  assert.ok(profile.primaryTitleKeywords.includes("riesgo"));
  assert.ok(profile.relatedTitleKeywords.includes("sagrilaft"));
  assert.ok(profile.locationSignals.includes("bogota"));
  assert.ok(profile.experienceSignals.includes("1 ano"));
  assert.ok(profile.educationSignals.includes("ingenieria"));
  assert.ok(profile.modalitySignals.includes("hibrido"));
  assert.ok(profile.cautionTerms.includes("operations"));
});

test("resolveRequestedSearchKeyword uses explicit input when present and falls back to the profile", () => {
  const profile = {
    primaryTitleKeywords: ["cumplimiento", "riesgo"],
  };

  assert.equal(resolveRequestedSearchKeyword("sarlaft", profile), "sarlaft");
  assert.equal(resolveRequestedSearchKeyword(undefined, profile), "cumplimiento");
});

test("resolveAllSearchKeywords returns a deduped ordered list from the profile title sections", () => {
  const profile = {
    primaryTitleKeywords: ["cumplimiento", "riesgo", "ptee"],
    relatedTitleKeywords: ["riesgo", "sarlaft", "ptee", "due diligence"],
  };

  assert.deepEqual(resolveAllSearchKeywords(profile), [
    "cumplimiento",
    "riesgo",
    "ptee",
    "sarlaft",
    "due diligence",
  ]);
});
