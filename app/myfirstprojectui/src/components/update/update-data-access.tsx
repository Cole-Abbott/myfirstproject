'use client'

// import { getCounterProgram, getCounterProgramId } from '@project/anchor'
import { getUpdateProgram, getUpdateProgramId } from '@project/anchor'
import { useConnection } from '@solana/wallet-adapter-react'
import { Cluster, Keypair, PublicKey } from '@solana/web3.js'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useCluster } from '../cluster/cluster-data-access'
import { useAnchorProvider } from '../solana/solana-provider'
import { useTransactionToast } from '../use-transaction-toast'
import { toast } from 'sonner'
import BN from 'bn.js'


export function useUpdateProgram() {
  const { connection } = useConnection()
  const { cluster } = useCluster()
  const transactionToast = useTransactionToast()
  const provider = useAnchorProvider()
  const programId = useMemo(() => getUpdateProgramId(cluster.network as Cluster), [cluster])
  const program = useMemo(() => getUpdateProgram(provider, programId), [provider, programId])

  const accounts = useQuery({
    queryKey: ['init', 'all', { cluster }],
    queryFn: () => program.account.init.all(),
    // queryFn: () => program.account.counter.all(),
  })

  const getProgramAccount = useQuery({
    queryKey: ['get-program-account', { cluster }],
    queryFn: () => connection.getParsedAccountInfo(programId),
  })

  const initialize = useMutation({
    mutationKey: ['init', 'initialize', { cluster }],
    mutationFn: (keypair: Keypair) =>
      program.methods.initialize(new BN(12), String("New question after update")).accounts({ init: keypair.publicKey }).signers([keypair]).rpc(),
    onSuccess: async (signature) => {
      transactionToast(signature)
      await accounts.refetch()
    },
    onError: () => {
      toast.error('Failed to initialize account')
    },
  })

  return {
    program,
    programId,
    accounts,
    getProgramAccount,
    initialize,
  }
}

export function useUpdateProgramAccount({ account }: { account: PublicKey }) {
  const { cluster } = useCluster()
  const transactionToast = useTransactionToast()
  const { program, accounts } = useUpdateProgram()

  const accountQuery = useQuery({
    queryKey: ['counter', 'fetch', { cluster, account }],
    queryFn: () => program.account.init.fetch(account),
  })

  const value = useMemo(() => accountQuery.data?.value ?? 0, [accountQuery.data?.value])
  const newVal = new BN(Number(value) + 1);
  const newQuestion = `Updated value to ${newVal.toString()}`;

  const updateMutation = useMutation({
    mutationKey: ['counter', 'close', { cluster, account }],
    // mutationFn: () => program.methods.update().accounts({ counter: account }).rpc(),
    mutationFn: () => program.methods.update(newVal, newQuestion).accounts({ init: account }).rpc(),
    onSuccess: async (tx) => {
      transactionToast(tx)
      await accounts.refetch()
    },
  })


  return {
    accountQuery,
    updateMutation
  }
}