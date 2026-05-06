export function isLinkedInAuthenticated({ cookieNames = [] }) {
  return cookieNames.includes("li_at");
}

export function isElempleoAuthenticated({
  currentUrl = "",
  passwordInputCount = 0,
  title = "",
}) {
  const lowerUrl = currentUrl.toLowerCase();
  const lowerTitle = title.toLowerCase();

  if (lowerUrl.includes("/iniciar-sesion") || lowerUrl.includes("unauthorized")) {
    return false;
  }

  if (lowerTitle.includes("iniciar sesión") || lowerTitle.includes("iniciar sesion")) {
    return false;
  }

  return passwordInputCount === 0;
}

export function isComputrabajoAuthenticated({
  currentUrl = "",
  cookieNames = [],
  passwordInputCount = 0,
  title = "",
  bodyText = "",
}) {
  const lowerUrl = currentUrl.toLowerCase();
  const lowerTitle = title.toLowerCase();
  const lowerBodyText = bodyText.toLowerCase();
  const lowerCookieNames = cookieNames.map((cookieName) => cookieName.toLowerCase());
  const hasAuthenticatedNavigation =
    (lowerBodyText.includes("mi área") || lowerBodyText.includes("mi area")) &&
    (lowerBodyText.includes("hoja de vida") || lowerBodyText.includes("notificaciones"));
  const hasAuthenticatedCookie =
    lowerCookieNames.includes("pa_user") ||
    lowerCookieNames.includes("uca") ||
    lowerCookieNames.includes("idsrv");

  if (
    lowerUrl.includes("secure.computrabajo.com/account/login") ||
    lowerUrl.includes("/acceso/") ||
    lowerUrl.includes("returnurl=")
  ) {
    return false;
  }

  if (
    lowerTitle.includes("alta de hoja de vida") ||
    lowerTitle.includes("ingresa y aplica")
  ) {
    return false;
  }

  if (hasAuthenticatedNavigation) {
    return true;
  }

  if (hasAuthenticatedCookie) {
    return true;
  }

  return passwordInputCount === 0;
}

const portalConfigs = {
  computrabajo: {
    key: "computrabajo",
    displayName: "Computrabajo",
    targetUrl: "https://candidato.co.computrabajo.com/acceso/",
    detectAuthenticated: isComputrabajoAuthenticated,
  },
  elempleo: {
    key: "elempleo",
    displayName: "Elempleo",
    targetUrl: "https://www.elempleo.com/co/homeusuario",
    detectAuthenticated: isElempleoAuthenticated,
  },
  linkedin: {
    key: "linkedin",
    displayName: "LinkedIn Jobs",
    targetUrl: "https://www.linkedin.com/jobs/",
    detectAuthenticated: isLinkedInAuthenticated,
  },
};

export function getPortalConfig(portalKey) {
  const config = portalConfigs[portalKey];

  if (!config) {
    throw new Error(
      `Unsupported portal "${portalKey}". Supported portals: ${listSupportedPortals().join(", ")}`
    );
  }

  return config;
}

export function listSupportedPortals() {
  return Object.keys(portalConfigs).sort();
}
