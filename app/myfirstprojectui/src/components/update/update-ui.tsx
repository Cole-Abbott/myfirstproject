'use client'

import { Keypair, PublicKey } from '@solana/web3.js'
import { useMemo } from 'react'
import { ExplorerLink } from '../cluster/cluster-ui'
import { useUpdateProgram, useUpdateProgramAccount } from './update-data-access'
import { ellipsify } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'

export function UpdateCreate() {
  const { initialize } = useUpdateProgram()

  return (
    <Button onClick={() => initialize.mutateAsync(Keypair.generate())} disabled={initialize.isPending}>
      Create {initialize.isPending && '...'}
    </Button>
  )
}

export function UpdateList() {
  const { accounts, getProgramAccount } = useUpdateProgram()

  if (getProgramAccount.isLoading) {
    return <span className="loading loading-spinner loading-lg"></span>
  }
  if (!getProgramAccount.data?.value) {
    return (
      <div className="alert alert-info flex justify-center">
        <span>Program account not found. Make sure you have deployed the program and are on the correct cluster.</span>
      </div>
    )
  }
  return (
    <div className={'space-y-6'}>
      {accounts.isLoading ? (
        <span className="loading loading-spinner loading-lg"></span>
      ) : accounts.data?.length ? (
        <div className="grid md:grid-cols-2 gap-4">
          {accounts.data?.map((account) => (
            <UpdateCard key={account.publicKey.toString()} account={account.publicKey} />
          ))}
        </div>
      ) : (
        <div className="text-center">
          <h2 className={'text-2xl'}>No accounts</h2>
          No accounts found. Create one above to get started.
        </div>
      )}
    </div>
  )
}

function UpdateCard({ account }: { account: PublicKey }) {
  const { accountQuery, updateMutation } = useUpdateProgramAccount({
    account,
  })

  const value = useMemo(() => accountQuery.data?.value ?? 0, [accountQuery.data?.value])
  const question = useMemo(() => accountQuery.data?.question ?? '', [accountQuery.data?.question])

  return accountQuery.isLoading ? (
    <span className="loading loading-spinner loading-lg"></span>
  ) : (
    <Card>
      <CardHeader>
        <CardTitle>Value: {Number(value)}</CardTitle>
        <CardTitle>Question: {question}</CardTitle>
        <CardDescription>
          Account: <ExplorerLink path={`account/${account}`} label={ellipsify(account.toString())} />
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-4">
          <Button
            variant="outline"
            onClick={() => updateMutation.mutateAsync()}
            disabled={updateMutation.isPending}
          >
            Update
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
