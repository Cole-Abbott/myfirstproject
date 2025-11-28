import type { Address } from 'gill'
import { useQuery, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useSolana } from '@/components/solana/use-solana'
import { LAMPORTS_PER_SOL } from '@solana/web3.js'

// import { useGetBalanceQueryKey } from './use-get-balance-query-key'

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
      },
    },
  })
}

// Create a default QueryClient instance for components that don't have a
// higher-level provider. In a full app it's better to provide a single
// QueryClientProvider at the root (e.g. _app.tsx or layout), but this keeps
// the component working standalone.
const defaultQueryClient = makeQueryClient()

export function useGetBalanceQueryKey({ address }: { address: Address }) {
    const { cluster } = useSolana()
    return ['get-balance', { cluster, address }]
}


export function useGetBalanceQuery({ address }: { address: Address }) {
    const { client } = useSolana()
    
    return useQuery({
        retry: false,
        queryKey: useGetBalanceQueryKey({ address }),
        queryFn: () => client.rpc.getBalance(address).send(),
    })
}


const WalletBalance = ({ address }: { address: string }) => {
    // `Address` from `gill` is a string alias (base58). Convert/cast the
    // incoming string to `Address`. Validate with PublicKey if you want to
    // ensure it's a valid Solana address before using it in RPC calls.
    const addressObj: Address = address as Address
  // Wrap the UI that uses react-query with a provider if one isn't present
  // higher in the tree.
  return (
    <QueryClientProvider client={defaultQueryClient}>
      <_WalletBalanceInner address={addressObj} />
    </QueryClientProvider>
  )
}

function _WalletBalanceInner({ address }: { address: Address }) {
  const { data: balance, isLoading, isError } = useGetBalanceQuery({ address })

  if (isLoading) {
    return <div>Loading balance...</div>
  }

  if (isError || !balance || typeof balance.value === 'undefined') {
    return <div>Error loading balance</div>
  }

  // `balance` is the RPC response shape returned by `client.rpc.getBalance`.
  // Normalize the returned shape to a plain number (lamports) because some
  // clients return a Lamports object instead of a raw number.
  const lamports = balance?.value

  const sol = Number(lamports) / LAMPORTS_PER_SOL

  return (
    <div>
      Balance: {lamports} Lamports, {sol.toFixed(6)} SOL
    </div>
  )
}

export { WalletBalance }