import {
  Config,
  useClient,
  useConnectorClient,
} from "wagmi";
import { providers } from "ethers";
import { Client, Chain, Transport, Account } from "viem";
import { useMemo } from "react";
import FallbackProvider from "../libs/ethers-fallback-provider/FallbackProvider";
import { DEFAULT_TIMEOUT } from "../libs/ethers-fallback-provider/FallbackProvider/FallbackProvider";
import { useAccount } from "@/hooks/useAccount";
import { useQuery } from "@tanstack/react-query";

// Inspired by: https://wagmi.sh/react/ethers-adapters

export function publicClientToProvider(client: Client<Transport, Chain>) {
  const { chain, transport } = client
  const network = {
    chainId: chain.id,
    name: chain.name,
    ensAddress: chain.contracts?.ensRegistry?.address,
  }
  if (transport.type === 'fallback') {
    // Reown AppKit builds each chain's transport as [ours, Reown's RPC, ...]. viem only
    // falls back to Reown on errors, but the FallbackProvider below sends eth_chainId to
    // every URL up front, which burns the shared Reown project's RPC quota on every page load.
    const allUrls = [
      ...new Set(
        (transport.transports as ReturnType<Transport>[])
          .map(({ value }) => value?.url as string | undefined)
          .filter((url): url is string => !!url),
      ),
    ]
    const ownUrls = allUrls.filter((url) => !isReownRpcUrl(url))
    const urls = ownUrls.length > 0 ? ownUrls : allUrls
    // Keep the 3 s per-request bound the FallbackProvider applied (ethers defaults to 120 s).
    if (urls.length === 1) return new providers.JsonRpcProvider({ url: urls[0], timeout: DEFAULT_TIMEOUT }, network)
    return new FallbackProvider(urls.map((url) => new providers.JsonRpcProvider(url, network)))
  }
  return new providers.JsonRpcProvider({ url: transport.url, timeout: DEFAULT_TIMEOUT }, network)
}

const isReownRpcUrl = (url: string) => {
  try {
    return new URL(url).host === "rpc.walletconnect.org"
  } catch {
    return false
  }
}

/** Hook to convert a viem Client to an ethers.js Provider. */
export function useEthersProvider({
  chainId,
}: { chainId?: number | undefined } = {}) {
  const client = useClient<Config>({ chainId })
  return useMemo(() => (client ? publicClientToProvider(client) : undefined), [client])
}

export function walletClientToSigner(client: Client<Transport, Chain, Account>) {
  const { account, chain, transport } = client
  const network = {
    chainId: chain.id,
    name: chain.name,
    ensAddress: chain.contracts?.ensRegistry?.address,
  }
  const provider = new providers.Web3Provider(transport, network)
  const signer = provider.getSigner(account.address)
  return signer
}

/** Hook to convert a Viem Client to an ethers.js Signer. */
export function useEthersSigner({ chainId }: { chainId?: number } = {}) {
  const { data: client } = useConnectorClient<Config>({ chainId })
  
  const { data: signer } = useQuery({
    queryKey: ['ethersSigner', chainId, client?.account?.address],
    queryFn: () => (client ? walletClientToSigner(client) : undefined),
    enabled: !!client && !!client?.account?.address,
  });

  return signer;
}