const postLoginSearchConfigs = {
  computrabajo: {
    key: "computrabajo",
    displayName: "Computrabajo",
    sessionStrategy: "persistentProfile",
    defaultHeaded: true,
    targetUrl: "https://candidato.co.computrabajo.com/candidate/home",
    keywordInputSelector: "#prof-cat-search-input",
    submitAction: "click",
    submitButtonSelector: 'button:has-text("Buscar empleos")',
    expectedUrlKeyword: "/trabajo-de-",
    resultsMarker: "ofertas de trabajo",
  },
  elempleo: {
    key: "elempleo",
    displayName: "Elempleo",
    sessionStrategy: "storageState",
    defaultHeaded: false,
    targetUrl: "https://www.elempleo.com/co/homeusuario",
    keywordInputSelector: "input.js-searchbox-input.tt-input",
    submitAction: "click",
    submitButtonSelector: "button.js-searchHeader",
    expectedUrlKeyword: "/ofertas-empleo/",
    resultsMarker: "ofertas de empleo",
  },
  linkedin: {
    key: "linkedin",
    displayName: "LinkedIn Jobs",
    sessionStrategy: "storageState",
    defaultHeaded: false,
    targetUrl: "https://www.linkedin.com/jobs/",
    keywordInputSelector: 'input[placeholder*="empleo" i]',
    submitAction: "enter",
    submitButtonSelector: null,
    expectedUrlKeyword: "/jobs/search-results/",
    resultsMarker: "resultados",
  },
};

export function getPostLoginSearchConfig(portalKey) {
  const config = postLoginSearchConfigs[portalKey];

  if (!config) {
    throw new Error(
      `Unsupported post-login search portal "${portalKey}". Supported portals: ${listPostLoginSearchPortals().join(", ")}`
    );
  }

  return config;
}

export function listPostLoginSearchPortals() {
  return Object.keys(postLoginSearchConfigs).sort();
}
