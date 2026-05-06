import { getPostLoginSearchConfig } from "../experiments/post-login-search-config.js";

const validatedPortalStrategies = {
  computrabajo: {
    portalKey: "computrabajo",
    sessionStrategy: "persistentProfile",
    authArtifactName: "computrabajo",
    ...getPostLoginSearchConfig("computrabajo"),
  },
  elempleo: {
    portalKey: "elempleo",
    sessionStrategy: "storageState",
    authArtifactName: "elempleo.json",
    ...getPostLoginSearchConfig("elempleo"),
  },
  linkedin: {
    portalKey: "linkedin",
    sessionStrategy: "storageState",
    authArtifactName: "linkedin.json",
    ...getPostLoginSearchConfig("linkedin"),
  },
};

export function listValidatedPortalKeys() {
  return Object.keys(validatedPortalStrategies).sort();
}

export function getPortalAuthStrategy(portalKey) {
  const strategy = validatedPortalStrategies[portalKey];

  if (!strategy) {
    throw new Error(
      `Unsupported auth strategy portal "${portalKey}". Supported portals: ${listValidatedPortalKeys().join(", ")}`
    );
  }

  return strategy;
}
