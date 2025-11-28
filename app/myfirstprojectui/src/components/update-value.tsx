import idl from '../../../../target/idl/myfirstproject.json'
import {Myfirstproject} from '../../../../target/types/myfirstproject.ts'
import { AnchorProvider, Program } from '@coral-xyz/anchor'
import { Connection, PublicKey, Transaction } from '@solana/web3.js'
import BN from 'bn.js'



const UpdateValue = () => {
    async function onClickUpdate() {
    if (!window.solana || !window.solana.isConnected) {
      alert('Please connect your Solana wallet first.')
      return
    }

    const initAddress = idl.address
    // const initAddress = prompt('Enter the Init account public key (base58)')
    // if (!initAddress) return
    const newValStr = prompt('Enter new u64 value')
    if (!newValStr) return
    const newVal = Number(newValStr)
    if (Number.isNaN(newVal)) { alert('Invalid number'); return }

    try {
      const network = 'https://api.devnet.solana.com'
      const connection = new Connection(network, 'processed')

      // Minimal Anchor wallet adapter
      const wallet = {
        publicKey: (window as any).solana?.publicKey,
        signTransaction: (tx: Transaction) => (window as any).solana.signTransaction(tx),
        signAllTransactions: (txs: Transaction[]) => (window as any).solana.signAllTransactions(txs),
      } as any
    //   const wallet = {
    //     publicKey: window.solana.publicKey,
    //     signTransaction: (tx: Transaction) => window.solana.signTransaction(tx),
    //     signAllTransactions: (txs: Transaction[]) => window.solana.signAllTransactions(txs),
    //   } as any

      const provider = new AnchorProvider(connection, wallet, AnchorProvider.defaultOptions())
      const programId = new PublicKey((idl as Myfirstproject).address)
    //   const program = new Program(idl as Myfirstproject, programId, provider)
 
    //   const provider = new AnchorProvider(connection, wallet, {});
 
      const program = new Program(idl as Myfirstproject, {
        connection,
        publicKey: programId,
      });

    //   const sig = await (program as any).methods.update(newVal).accounts({
    //     init: new PublicKey(initAddress),
    //     user: wallet.publicKey,
    //   }).rpc()
    // const sig = await program.methods
    //     .update(newVal)
    //     .accounts({})
    //     .signers([])
    //     .rpc();
    const sig = await program.methods
        .update(new BN(newVal))
        .accounts({
            init: new PublicKey(initAddress),
            user: wallet.publicKey,
        })
        .rpc();

      alert('Update tx signature: ' + sig)
    } catch (err) {
      console.error(err)
      alert('Update failed: ' + (err as any).message)
    }
  }
  return (<button
            onClick={onClickUpdate}
            className="px-4 py-2 bg-blue-600 text-white rounded"
          >
            Update Init Account
          </button>)

}

export { UpdateValue }

// import { Program, AnchorProvider, setProvider } from "@coral-xyz/anchor";
// import { useAnchorWallet, useConnection } from "@solana/wallet-adapter-react";
// import idl from '../../../../target/idl/myfirstproject.json'
// import {Myfirstproject} from '../../../../target/types/myfirstproject.ts'
 


// const UpdateValue = () => {
//     async function onClickUpdate() {
//     if (!wallet || !wallet.publicKey) {
//       alert('Please connect your Solana wallet first.')
//       return
//     }

//     const initAddress = "5g1d396izqzeispeJRY7KygEzNcHGrxficbbc4KMC7e3"
//     const newValStr = prompt('Enter new u64 value')
//     if (!newValStr) return
//     const newVal = Number(newValStr)
//     if (Number.isNaN(newVal)) { alert('Invalid number'); return }

//     try {
//       const sig = await program.methods.update(newVal).accounts({
//         init: new PublicKey(initAddress),
//         user: wallet.publicKey,
//       }).rpc()

//       alert('Update tx signature: ' + sig)
//     } catch (err) {
//       console.error(err)
//       alert('Update failed: ' + (err as any).message)
//     }
//   }
//   return (<button
//             onClick={onClickUpdate}
//             className="px-4 py-2 bg-blue-600 text-white rounded"
//           >
//             Update Init Account
//           </button>)

// }

// export { UpdateValue }