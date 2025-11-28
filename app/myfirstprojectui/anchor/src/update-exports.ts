// Here we export some useful types and functions for interacting with the Anchor program.
import { AnchorProvider, Program } from '@coral-xyz/anchor'
import { Cluster, PublicKey } from '@solana/web3.js'
// import UpdateIDL from '../target/idl/counter.json'
import UpdateIDL from '../../../../target/idl/myfirstproject.json'
import type { Myfirstproject } from '../../../../target/types/myfirstproject'

// Re-export the generated IDL and type
export { Myfirstproject, UpdateIDL }

// The programId is imported from the program IDL.
export const UPDATE_PROGRAM_ID = new PublicKey(UpdateIDL.address)

// This is a helper function to get the Myfirstproject Anchor program.
export function getUpdateProgram(provider: AnchorProvider, address?: PublicKey): Program<Myfirstproject> {
  return new Program({ ...UpdateIDL, address: address ? address.toBase58() : UpdateIDL.address } as Myfirstproject, provider)
}

// This is a helper function to get the program ID for the Myfirstproject program depending on the cluster.
export function getUpdateProgramId(cluster: Cluster) {
  switch (cluster) {
    case 'devnet':
    case 'testnet':
      // This is the program ID for the Myfirstproject program on devnet and testnet.
      return UPDATE_PROGRAM_ID
    case 'mainnet-beta':
    default:
      return UPDATE_PROGRAM_ID
  }
}


