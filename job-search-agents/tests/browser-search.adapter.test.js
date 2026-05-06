import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPublicSearchUrl,
  extractCachedCandidates,
  parseAdeccoListingsFromText,
  parseComputrabajoListingsFromText,
  parseElempleoListingsFromText,
  parseMagnetoListingsFromText,
  parseMichaelPageListingsFromText,
} from "../app/adapters/browser-search.adapter.js";

test("extractCachedCandidates returns recent Elempleo listings from cached post-login evidence", () => {
  const candidates = extractCachedCandidates({
    portal: "elempleo",
    finalUrl: "https://www.elempleo.com/co/ofertas-empleo/trabajo-riesgo",
    afterSignals: {
      bodyText: `Ofertas de Empleo Riesgo
6163 ofertas de empleo
Auxiliar de operaciones - riesgos laborales | bogotá
Empresa confidencial
 Hace 2 días
$3,5 a $4 millones
Indefinido
Bogotá
Híbrido
Analista de riesgo operativo
Empresa confidencial
 Hace 1 día
$4 a $4,5 millones
Indefinido
Bogotá
Presencial`,
    },
  });

  assert.equal(candidates.length, 2);
  assert.equal(candidates[0].title, "Auxiliar de operaciones - riesgos laborales | bogotá");
  assert.equal(candidates[1].publicationDateRaw, "Hace 1 día");
});

test("extractCachedCandidates returns Computrabajo listings from cached post-login evidence", () => {
  const candidates = extractCachedCandidates({
    portal: "computrabajo",
    finalUrl: "https://co.computrabajo.com/trabajo-de-riesgo",
    afterSignals: {
      bodyText: `3.696 Ofertas de trabajo de riesgo
Analista de riesgo/lugar de trabajo chia
4,4
Productividad Empresarial SAS
Chía, Cundinamarca
Hace 6 horas
Profesional de Administración de Riesgo LAFT
4,7
Redeban
Bogotá, D.C., Bogotá, D.C.
$ 6.131.300,00 (Mensual)  Presencial y remoto
Hace 12 horas`,
    },
  });

  assert.equal(candidates.length, 2);
  assert.equal(candidates[0].company, "Productividad Empresarial SAS");
  assert.equal(candidates[1].title, "Profesional de Administración de Riesgo LAFT");
});

test("parseMagnetoListingsFromText extracts title, company, location, and publication date", () => {
  const listings = parseMagnetoListingsFromText(`Hace 1 día
Analista De Riesgos
Confidencial | Término indefinido
$ 3.600.000,
Bogotá, D.C.
Hace 3 días
Guarda De Seguridad Privada (Control y Prevención de Riesgos) - Bogotá
LISTOS S.A.S | Por obra o labor
$ 1.750.000,
Bogotá, D.C.`);

  assert.equal(listings.length, 2);
  assert.equal(listings[0].company, "Confidencial");
  assert.equal(listings[1].publicationDateRaw, "Hace 3 días");
});

test("parseAdeccoListingsFromText extracts card listings from the public search page", () => {
  const listings = parseAdeccoListingsFromText(`PROFESIONAL SST
Actividades financieras y de seguros
Cuidado de la salud
CO_Obra o labor
Neiva, Huila
73 Hace día
TECNOLOGO SST
Actividades financieras y de seguros
Cuidado de la salud
CO_Obra o labor
Bogotá, Cundinamarca
4 Hace día`);

  assert.equal(listings.length, 2);
  assert.equal(listings[1].location, "Bogotá, Cundinamarca");
});

test("parseElempleoListingsFromText extracts list rows from post-login result text", () => {
  const listings = parseElempleoListingsFromText(`Auxiliar de operaciones - riesgos laborales | bogotá
Empresa confidencial
 Hace 2 días
$3,5 a $4 millones
Indefinido
Bogotá
Híbrido
Auditor interno-sector salud
Empresa confidencial
 Hace 2 semanas
$4 a $4,5 millones
Indefinido
Bogotá
Presencial`);

  assert.equal(listings.length, 2);
  assert.equal(listings[0].modality, "Híbrido");
});

test("parseComputrabajoListingsFromText extracts listing rows from search result text", () => {
  const listings = parseComputrabajoListingsFromText(`Analista de riesgo/lugar de trabajo chia
4,4
Productividad Empresarial SAS
Chía, Cundinamarca
Hace 6 horas
Profesional de Administración de Riesgo LAFT
4,7
Redeban
Bogotá, D.C., Bogotá, D.C.
$ 6.131.300,00 (Mensual)  Presencial y remoto
Hace 12 horas`);

  assert.equal(listings.length, 2);
  assert.equal(listings[1].company, "Redeban");
});

test("buildPublicSearchUrl returns the expected result URL for supported public portals", () => {
  assert.equal(
    buildPublicSearchUrl({
      portalKey: "magneto365",
      sourceUrl: "https://www.magneto365.com/co/trabajos/buscar",
      keyword: "riesgo",
    }),
    "https://www.magneto365.com/co/trabajos/buscar/riesgo"
  );

  assert.equal(
    buildPublicSearchUrl({
      portalKey: "adecco",
      sourceUrl: "https://www.adecco.com/es-co/candidatos",
      keyword: "riesgo",
    }),
    "https://www.adecco.com/es-co/job-search?jobTitle=riesgo"
  );

  assert.equal(
    buildPublicSearchUrl({
      portalKey: "michael-page",
      sourceUrl: "https://www.michaelpage.com.co/jobs/bogot%C3%A1",
      keyword: "riesgo",
    }),
    "https://www.michaelpage.com.co/jobs/bogot%C3%A1"
  );
});

test("parseMichaelPageListingsFromText extracts listing cards from the Bogota jobs page", () => {
  const listings = parseMichaelPageListingsFromText(`Líder de Gestión de Ciberseguridad
Bogotá
Permanente
El rol de Líder de Gestión de Ciberseguridad consiste en diseñar y supervisar estrategias para proteger los activos digitales de la organización.
Analista de Ciberseguridad- SOC Bilingue
Bogotá
Temporal
Profesional bilingue, con experiencia mínima 3 años en Ciberseguridad, monitoreo y revisión de eventos SOC, con manejo SOAR y SIEM.`);

  assert.equal(listings.length, 2);
  assert.equal(listings[0].location, "Bogotá");
  assert.equal(listings[1].contractType, "Temporal");
});
