import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { chromium } from "playwright";
import {
  buildPersistentProfilePaths,
  classifyExperiment,
  resolveManualLoginMode,
  resolveVerifyMode,
} from "./auth-result.js";
import { getPortalConfig } from "./portal-auth-config.js";

const authWaitTimeoutMs = 300000;

function parseArgs(argv) {
  const positional = [];
  const flags = new Set();

  for (const token of argv) {
    if (token.startsWith("--")) {
      flags.add(token);
    } else {
      positional.push(token);
    }
  }

  return {
    portalKey: positional[0] || "linkedin",
    flags,
  };
}

async function ensureDirs(paths) {
  await fs.mkdir(paths.persistentProfilesDir, { recursive: true });
  await fs.mkdir(path.dirname(paths.resultPath), { recursive: true });
}

async function waitForManualLogin(displayName, page) {
  const rl = readline.createInterface({ input, output });
  output.write(
    [
      "",
      `Se abrio ${displayName} en un navegador Playwright con perfil persistente.`,
      "Inicie sesion manualmente si quiere probar `launchPersistentContext` autenticado.",
      "Cuando termine, vuelva a esta terminal y presione Enter.",
      "",
    ].join("\n")
  );

  try {
    await rl.question("");
  } finally {
    rl.close();
  }

  await page.waitForLoadState("domcontentloaded");
}

async function collectSignals(page, context) {
  const cookies = await context.cookies();
  const cookieNames = cookies.map((cookie) => cookie.name).sort();
  const currentUrl = page.url();
  const title = await page.title().catch(() => "");
  const passwordInputCount = await page
    .locator('input[type="password"]')
    .count()
    .catch(() => 0);

  return {
    currentUrl,
    title,
    cookieNames,
    passwordInputCount,
  };
}

async function waitForAuthenticatedSession(displayName, detectAuthenticated, page, context) {
  const startedAt = Date.now();

  output.write(
    [
      "",
      `Se abrio ${displayName} en un navegador Playwright con perfil persistente.`,
      "Inicie sesion manualmente en Chromium visible.",
      "El script seguira automaticamente cuando detecte autenticacion real o cuando venza el tiempo de espera.",
      "",
    ].join("\n")
  );

  while (Date.now() - startedAt < authWaitTimeoutMs) {
    const signals = await collectSignals(page, context);

    if (detectAuthenticated(signals)) {
      await page.waitForTimeout(1500);
      return {
        detected: true,
        waitedMs: Date.now() - startedAt,
      };
    }

    await page.waitForTimeout(2000);
  }

  return {
    detected: false,
    waitedMs: Date.now() - startedAt,
  };
}

async function inspectPortal(page, context, config, phase) {
  await page.goto(config.targetUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(3000);

  const signals = await collectSignals(page, context);
  const authenticated = config.detectAuthenticated(signals);

  return {
    phase,
    checkedAt: new Date().toISOString(),
    currentUrl: signals.currentUrl,
    title: signals.title,
    authenticated,
    passwordInputCount: signals.passwordInputCount,
    cookieNames: signals.cookieNames,
  };
}

async function openPersistentContext(userDataDir, headed) {
  return chromium.launchPersistentContext(userDataDir, {
    headless: !headed,
    viewport: { width: 1440, height: 1100 },
    locale: "es-CO",
  });
}

async function runBootstrap(config, paths, headed, manualLoginMode, manualLogin) {
  const context = await openPersistentContext(paths.userDataDir, headed);
  const page = context.pages()[0] || (await context.newPage());

  try {
    const beforeLogin = await inspectPortal(page, context, config, "bootstrap-before-close");
    let waitOutcome = null;

    if (manualLogin && !beforeLogin.authenticated) {
      if (manualLoginMode === "wait-for-auth") {
        waitOutcome = await waitForAuthenticatedSession(
          config.displayName,
          config.detectAuthenticated,
          page,
          context
        );
      } else {
        await waitForManualLogin(config.displayName, page);
      }
    }

    const beforeClose = await inspectPortal(page, context, config, "bootstrap-before-close");

    return {
      beforeLogin,
      beforeClose,
      waitOutcome,
      userDataDir: paths.userDataDir,
      manualLoginAttempted: manualLogin,
      manualLoginMode,
    };
  } finally {
    await context.close();
  }
}

async function runVerify(config, paths, verifyMode) {
  const context = await openPersistentContext(paths.userDataDir, verifyMode === "headed");
  const page = context.pages()[0] || (await context.newPage());

  try {
    return await inspectPortal(page, context, config, "verify-reopened-profile");
  } finally {
    await context.close();
  }
}

export async function main(argv = process.argv.slice(2)) {
  const { portalKey, flags } = parseArgs(argv);
  const config = getPortalConfig(portalKey);
  const rootDir = path.resolve(path.join(import.meta.dirname, "..", ".."));
  const paths = buildPersistentProfilePaths(rootDir, portalKey);
  const manualLoginMode = resolveManualLoginMode(flags);
  const verifyMode = resolveVerifyMode(flags);
  const manualLogin = manualLoginMode !== "skip-login";
  const headed = !flags.has("--headless");

  await ensureDirs(paths);

  const bootstrap = await runBootstrap(
    config,
    paths,
    headed,
    manualLoginMode,
    manualLogin
  );
  const verify = await runVerify(config, paths, verifyMode);
  const verdict = classifyExperiment({
    bootstrapAuthenticated: bootstrap.beforeClose.authenticated,
    verifyAuthenticated: verify.authenticated,
    manualLoginAttempted: bootstrap.manualLoginAttempted,
  });

  const result = {
    portal: config.key,
    displayName: config.displayName,
    targetUrl: config.targetUrl,
    mode: manualLogin ? manualLoginMode : "baseline-no-login",
    strategy: "launchPersistentContext",
    verifyMode,
    verdict,
    bootstrap,
    verify,
    completedAt: new Date().toISOString(),
  };

  await fs.writeFile(paths.resultPath, JSON.stringify(result, null, 2));

  output.write(
    `${JSON.stringify(
      {
        portal: config.key,
        strategy: "launchPersistentContext",
        verifyMode,
        verdict,
        userDataDir: path.relative(process.cwd(), paths.userDataDir),
        resultPath: path.relative(process.cwd(), paths.resultPath),
        bootstrapAuthenticated: bootstrap.beforeClose.authenticated,
        verifyAuthenticated: verify.authenticated,
        verifyUrl: verify.currentUrl,
      },
      null,
      2
    )}\n`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
