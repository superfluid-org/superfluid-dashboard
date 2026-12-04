import config from "../../utils/config";
import { networkDefinition } from "../network/networks";

/**
 * Temporary pause on moving assets into Optimism Super Tokens: wrapping, new Auto-Wrap
 * setups, Clear Macro pay-with-USDC and LI.FI routes on Optimism.
 * Lift with NEXT_PUBLIC_LIFT_OPTIMISM_WRAP_PAUSE=true (see config.ts).
 */
export const isOptimismWrapPauseActive = !config.isOptimismWrapPauseLifted;

export const isWrapPausedOnChain = (chainId: number) =>
  isOptimismWrapPauseActive && chainId === networkDefinition.optimism.id;

export const WRAP_PAUSED_MESSAGE = "Wrapping on Optimism is temporarily paused.";

export const AUTO_WRAP_PAUSED_MESSAGE =
  "Auto-Wrap setup on Optimism is temporarily paused.";
