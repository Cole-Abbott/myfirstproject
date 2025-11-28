// src/App.tsx
import React, { useMemo, useState } from "react";
import { PublicKey, SystemProgram, Keypair } from "@solana/web3.js";
import { useWallet, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider, WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { getProgram } from "./solana/anchor";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-wallets";
import { ConnectionProvider } from "@solana/wallet-adapter-react";
import "@solana/wallet-adapter-react-ui/styles.css";
import "./App.css";

function AppInner() {
  const wallet = useWallet();
  const [initKeypair] = useState(Keypair.generate()); // new account for init
  const [txSig, setTxSig] = useState<string | null>(null);
  const [value, setValue] = useState<number | null>(null);

  const network = "http://127.0.0.1:8899";
  const program = useMemo(() => {
    if (!wallet || !wallet.publicKey) return null;
    return getProgram(wallet as any, network);
  }, [wallet]);

  async function onInitialize() {
    if (!program || !wallet || !wallet.publicKey) {
      console.warn("onInitialize: wallet or program not ready");
      return;
    }

    const initPubkey = initKeypair.publicKey;
    try {
      const sig = await (program as any).methods
        .initialize()
        .accounts({
          init: initPubkey,
          user: wallet.publicKey!,
          system_program: SystemProgram.programId,
        })
        .signers([initKeypair])
        .rpc();
      setTxSig(sig);
      // fetch account
      const acct = await (program as any).account.init.fetch(initPubkey);
      setValue(acct.value.toNumber ? acct.value.toNumber() : acct.value);
    } catch (err) {
      console.error("Initialize error", err);
    }
  }

  async function onUpdate(newVal: number) {
    if (!program || !wallet || !wallet.publicKey) {
      console.warn("onUpdate: wallet or program not ready");
      return;
    }
    try {
      const initPubkey = initKeypair.publicKey;
      const sig = await (program as any).methods
        .update(newVal)
        .accounts({
          init: initPubkey,
          user: wallet.publicKey!,
        })
        .rpc();
      setTxSig(sig);
      const acct = await (program as any).account.init.fetch(initPubkey);
      setValue(acct.value.toNumber ? acct.value.toNumber() : acct.value);
    } catch (err) {
      console.error("Update error", err);
    }
  }

  return (
    <div>
      <h1>MyFirstProject UI</h1>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <WalletMultiButton />
        <p style={{ margin: 0 }}>Connected wallet: {wallet.publicKey?.toBase58()}</p>
      </div>
      <button onClick={onInitialize} disabled={!wallet.connected || !program}>
        Initialize account (create)
      </button>
      <button
        onClick={() => {
          const n = Math.floor(Math.random() * 1000);
          onUpdate(n);
        }}
        disabled={!wallet.connected || !program}
      >
        Update to random value
      </button>
      <div>Last tx: {txSig}</div>
      <div>Stored value: {value}</div>
      <div>Init pubkey: {initKeypair.publicKey.toBase58()}</div>
    </div>
  );
}

export default function App() {
  const endpoint = "http://127.0.0.1:8899";
  const wallets = useMemo(() => [new PhantomWalletAdapter()], []);
  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <AppInner />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}