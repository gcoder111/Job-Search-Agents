import test from "node:test";
import assert from "node:assert/strict";
import {
  isComputrabajoAuthenticated,
  getPortalConfig,
  isElempleoAuthenticated,
  isLinkedInAuthenticated,
  listSupportedPortals,
} from "../app/experiments/portal-auth-config.js";

test("listSupportedPortals exposes the reusable auth flow targets", () => {
  assert.deepEqual(listSupportedPortals(), ["computrabajo", "elempleo", "linkedin"]);
});

test("getPortalConfig returns the right target URL", () => {
  assert.equal(
    getPortalConfig("linkedin").targetUrl,
    "https://www.linkedin.com/jobs/"
  );
  assert.equal(
    getPortalConfig("elempleo").targetUrl,
    "https://www.elempleo.com/co/homeusuario"
  );
  assert.equal(
    getPortalConfig("computrabajo").targetUrl,
    "https://candidato.co.computrabajo.com/acceso/"
  );
});

test("isLinkedInAuthenticated depends on the li_at cookie", () => {
  assert.equal(isLinkedInAuthenticated({ cookieNames: ["li_at"] }), true);
  assert.equal(isLinkedInAuthenticated({ cookieNames: ["bcookie"] }), false);
});

test("isElempleoAuthenticated accepts the authenticated home and rejects login redirect", () => {
  assert.equal(
    isElempleoAuthenticated({
      currentUrl: "https://www.elempleo.com/co/homeusuario",
      passwordInputCount: 0,
      title: "Inicio - Elempleo.com",
    }),
    true
  );

  assert.equal(
    isElempleoAuthenticated({
      currentUrl:
        "https://www.elempleo.com/co/iniciar-sesion?__error__=Unauthorized",
      passwordInputCount: 1,
      title: "Iniciar Sesión - Elempleo.com",
    }),
    false
  );
});

test("isComputrabajoAuthenticated accepts post-login candidate home and rejects secure login", () => {
  assert.equal(
    isComputrabajoAuthenticated({
      currentUrl: "https://candidato.co.computrabajo.com/",
      passwordInputCount: 0,
      title: "Mi cuenta - Computrabajo Colombia",
    }),
    true
  );

  assert.equal(
    isComputrabajoAuthenticated({
      currentUrl:
        "https://secure.computrabajo.com/Account/Login?ReturnUrl=%2Fconnect",
      passwordInputCount: 1,
      title: "Alta de Hoja de Vida - Computrabajo Colombia",
    }),
    false
  );
});

test("isComputrabajoAuthenticated keeps authenticated public search results when account navigation is visible", () => {
  assert.equal(
    isComputrabajoAuthenticated({
      currentUrl: "https://co.computrabajo.com/trabajo-de-riesgo",
      passwordInputCount: 2,
      title: "Trabajo de riesgo | Portal de Empleo Computrabajo",
      bodyText:
        "Buscar empleos 10 Notificaciones Gabriel Castañeda Mi área Hoja de Vida Aplicaciones Mis alertas",
    }),
    true
  );
});

test("isComputrabajoAuthenticated accepts public search results when auth cookies survive", () => {
  assert.equal(
    isComputrabajoAuthenticated({
      currentUrl: "https://co.computrabajo.com/trabajo-de-riesgo",
      passwordInputCount: 2,
      title: "Trabajo de riesgo | Portal de Empleo Computrabajo",
      cookieNames: ["ASP.NET_SessionId", "idsrv", "pa_user", "uca"],
      bodyText: "Buscar empleos 10 Notificaciones Ordenar Fecha Categoría Lugar de trabajo",
    }),
    true
  );
});
