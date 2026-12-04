const segmentWriteKeyForDeployPreview =
  process.env.NEXT_PUBLIC_SEGMENT_WRITE_KEY_FOR_DEPLOY_PREVIEW ||
  "axUnL2Cp3F4qstRzkmmstaeNBdMfoo56";

const segmentWriteKeyForProduction =
  process.env.NEXT_PUBLIC_SEGMENT_WRITE_KEY_FOR_PRODUCTION ||
  "U00hhAgEO5bL8vb5OdhFYsIYTDwI04ei"; // This will be exposed client-side anyways.

// Netlify environment detection
const netlifyContext = process.env.NEXT_PUBLIC_NETLIFY_CONTEXT;
const isNetlifyProduction = netlifyContext === "production";
const isNetlifyDeployPreview = netlifyContext === "deploy-preview";

// Vercel environment detection
// NEXT_PUBLIC_VERCEL_ENV: "production", "preview", or "development"
const vercelEnv = process.env.NEXT_PUBLIC_VERCEL_ENV;
const isVercelProduction = vercelEnv === "production";
const isVercelDeployPreview = vercelEnv === "preview";

// Combined detection for both platforms
export const isProduction = isNetlifyProduction || isVercelProduction;
const isDeployPreview = isNetlifyDeployPreview || isVercelDeployPreview;

const config = {
  appUrl: (process.env.NEXT_PUBLIC_APP_URL || "").trim(),
  intercom: {
    appId: process.env.NEXT_PUBLIC_INTERCOM_APP_ID || "",
  },
  hotjar: {
    id: process.env.NEXT_PUBLIC_HJID,
    sv: process.env.NEXT_PUBLIC_HJSV,
  },
  tokenIconUrl:
    "https://raw.githubusercontent.com/superfluid-finance/assets/master/public/",
  api: {
    faucetApiUrl:
      process.env.NEXT_PUBLIC_FAUCET_API ||
      "https://967h1q725d.execute-api.eu-west-2.amazonaws.com",
  },
  accountingApi:
    process.env.NEXT_PUBLIC_ACCOUNTING_API ||
    "https://accounting.superfluid.dev/v1",
  // Defaults to a same-origin rewrite (see next.config.ts) so browser calls
  // stay same-origin. The rewrite forwards to BALANCE_API_REWRITE_TARGET
  // (default https://balances.superfluid.dev) at the Next.js layer.
  balanceApi:
    process.env.NEXT_PUBLIC_BALANCE_API ||
    "/balance-api",
  segmentWriteKey: isProduction
    ? segmentWriteKeyForProduction
    : isDeployPreview
    ? segmentWriteKeyForDeployPreview
    : undefined,
  walletConnectProjectId:
    process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ??
    "8fcff23b035b115b5c1324ad717589ab",
  allowlistApiUrl:
    process.env.NEXT_PUBLIC_ALLOWLIST_API ??
    "https://allowlist.superfluid.dev",
  // Kill switch for the Clear Macro gasless relay. Unset = enabled.
  isClearMacroDisabled:
    process.env.NEXT_PUBLIC_DISABLE_CLEAR_MACRO === "true",
  // Temporary pause on wrapping into Optimism Super Tokens (see
  // features/tokenWrapping/optimismWrapPause.ts). Unset = paused.
  isOptimismWrapPauseLifted:
    process.env.NEXT_PUBLIC_LIFT_OPTIMISM_WRAP_PAUSE === "true",
} as const;

export default Object.freeze(config);
