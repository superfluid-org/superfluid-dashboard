import { useCallback } from "react";
import { superTokenAbi } from "@sfpro/sdk/abi";
import { Address, erc20Abi } from "viem";
import { ViemFeeOverrides } from "../transactions/viemFeeOverrides";
import { useSuperfluidWriteContract } from "../transactions/useSuperfluidWriteContract";
import {
  isWrapPausedOnChain,
  WRAP_PAUSED_MESSAGE,
} from "./optimismWrapPause";

interface TokenApproveArgs {
  chainId: number;
  /** The wrapper super token whose underlying allowance is approved (the spender). */
  superTokenAddress: string;
  underlyingTokenAddress: string;
  amountWei: string;
  transactionExtraData?: Record<string, unknown>;
  overrides?: ViemFeeOverrides;
}

/**
 * Approve the wrapper super token to spend the underlying ERC-20 (needed before wrapping).
 * Drop-in replacement for `rpcApi.useApproveMutation()` — returns `[trigger, result]`.
 */
export function useTokenApprove() {
  const { write, result } = useSuperfluidWriteContract();

  const approve = useCallback(
    (arg: TokenApproveArgs) =>
      write(() => ({
        chainId: arg.chainId,
        abi: erc20Abi,
        address: arg.underlyingTokenAddress as Address,
        functionName: "approve",
        args: [arg.superTokenAddress as Address, BigInt(arg.amountWei)],
        title: "Approve Allowance" as const,
        extraData: arg.transactionExtraData,
        overrides: arg.overrides,
      })),
    [write]
  );

  return [approve, result] as const;
}

interface TokenWrapArgs {
  chainId: number;
  superTokenAddress: string;
  /** When the underlying is the chain's native asset, wrap goes through `upgradeByETH` (payable). */
  isNativeAssetUnderlyingToken: boolean;
  amountWei: string;
  transactionExtraData?: Record<string, unknown>;
  overrides?: ViemFeeOverrides;
}

/**
 * Wrap (upgrade) an underlying token into its super token. Drop-in replacement for
 * `rpcApi.useSuperTokenUpgradeMutation()` — returns `[trigger, result]`.
 */
export function useTokenWrap() {
  const { write, result } = useSuperfluidWriteContract();

  const wrap = useCallback(
    (arg: TokenWrapArgs) => {
      // Backstop behind the disabled Wrap UI: never send a wrap on a paused chain.
      if (isWrapPausedOnChain(arg.chainId)) {
        return Promise.reject(new Error(WRAP_PAUSED_MESSAGE));
      }
      // Branch into separate `write` calls so each gets a single
      // functionName/args pair for the ABI-driven inference to check.
      const common = {
        chainId: arg.chainId,
        title: "Upgrade to Super Token" as const,
        extraData: arg.transactionExtraData,
        overrides: arg.overrides,
      };
      return arg.isNativeAssetUnderlyingToken
        ? write(() => ({
            ...common,
            abi: superTokenAbi,
            address: arg.superTokenAddress as Address,
            functionName: "upgradeByETH",
            args: [],
            value: BigInt(arg.amountWei),
          }))
        : write(() => ({
            ...common,
            abi: superTokenAbi,
            address: arg.superTokenAddress as Address,
            functionName: "upgrade",
            args: [BigInt(arg.amountWei)],
            // The macro's Upgrade pulls the underlying via the super token — the
            // payable native-asset path (`upgradeByETH`) is not macro-eligible.
            clearMacro: {
              kind: "upgrade" as const,
              superToken: arg.superTokenAddress as Address,
              amount: BigInt(arg.amountWei),
            },
          }));
    },
    [write]
  );

  return [wrap, result] as const;
}

type TokenUnwrapArgs = TokenWrapArgs;

/**
 * Unwrap (downgrade) a super token back to its underlying token. Drop-in replacement for
 * `rpcApi.useSuperTokenDowngradeMutation()` — returns `[trigger, result]`.
 */
export function useTokenUnwrap() {
  const { write, result } = useSuperfluidWriteContract();

  const unwrap = useCallback(
    (arg: TokenUnwrapArgs) =>
      write(() => ({
        chainId: arg.chainId,
        title: "Downgrade from Super Token" as const,
        extraData: arg.transactionExtraData,
        overrides: arg.overrides,
        ...(arg.isNativeAssetUnderlyingToken
          ? {
              abi: superTokenAbi,
              address: arg.superTokenAddress as Address,
              functionName: "downgradeToETH",
              args: [BigInt(arg.amountWei)],
            }
          : {
              abi: superTokenAbi,
              address: arg.superTokenAddress as Address,
              functionName: "downgrade",
              args: [BigInt(arg.amountWei)],
              clearMacro: {
                kind: "downgrade" as const,
                superToken: arg.superTokenAddress as Address,
                amount: BigInt(arg.amountWei),
              },
            }),
      })),
    [write]
  );

  return [unwrap, result] as const;
}
