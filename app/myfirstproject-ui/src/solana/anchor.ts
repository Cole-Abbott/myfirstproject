// src/solana/anchor.ts
import { AnchorProvider, Program } from "@coral-xyz/anchor";
import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import idl from "../../../../target/idl/myfirstproject.json";
import type { Myfirstproject } from "../../../../target/types/myfirstproject";

// Minimal adapter so Anchor's AnchorProvider can use the wallet-adapter wallet
class AnchorWalletAdapter {
  wallet: any;
  constructor(wallet: any) {
    this.wallet = wallet;
  }

  get publicKey() {
    return this.wallet?.publicKey ?? null;
  }

  async signTransaction(tx: Transaction) {
    if (!this.wallet?.signTransaction) throw new Error("wallet missing signTransaction");
    return this.wallet.signTransaction(tx);
  }

  async signAllTransactions(txs: Transaction[]) {
    if (!this.wallet?.signAllTransactions) throw new Error("wallet missing signAllTransactions");
    return this.wallet.signAllTransactions(txs);
  }
}

export function getProgram(
  wallet: any,
  networkUrl = "http://127.0.0.1:8899"
): Program<Myfirstproject> | null {
  // Only attempt to build an Anchor provider/program if the wallet adapter
  // exposes the methods Anchor needs. This avoids runtime exceptions when the
  // wallet object exists but hasn't finished initializing (some adapters set
  // `publicKey` before `signTransaction` is ready).
  if (!wallet) return null;
  if (!wallet.publicKey) return null;
  if (typeof wallet.signTransaction !== "function" || typeof wallet.signAllTransactions !== "function") {
    // Not ready yet
    return null;
  }

  try {
    const connection = new Connection(networkUrl, "processed");
    const anchorWallet = new AnchorWalletAdapter(wallet);
    const provider = new AnchorProvider(connection, anchorWallet as any, AnchorProvider.defaultOptions());
    const programId = new PublicKey((idl as any).address);
    // Some generated IDLs omit the `type` on `accounts` and use `writable`/`signer`
    // keys. Anchor's JS Program expects `accounts` to include a `type` object and
    // to use `isMut`/`isSigner` flags. Clone and normalize the IDL at runtime to
    // avoid constructor errors (e.g. reading `size` of an undefined type).
    const idlClone: any = JSON.parse(JSON.stringify(idl));
    if (Array.isArray(idlClone.accounts) && Array.isArray(idlClone.types)) {
      // Normalize names to lowercase so instruction account refs (usually
      // lowercase) match the account/type entries which may be capitalized.
      idlClone.types = idlClone.types.map((t: any) => ({ ...t, name: String(t.name).toLowerCase() }));
      idlClone.accounts = idlClone.accounts.map((acc: any) => ({ ...acc, name: String(acc.name).toLowerCase() }));
      // map to the full type entry so accounts can reference { name, type }
      const typesByName = new Map(idlClone.types.map((t: any) => [t.name, t]));
      idlClone.accounts = idlClone.accounts.map((acc: any) => {
        const fixed = { ...acc };
        if (!fixed.type && typesByName.has(fixed.name)) {
          // set account.type to the full type entry (name + type) so Anchor's
          // AccountClient can access `.type.size` or `.type.fields` consistently.
          fixed.type = typesByName.get(fixed.name);
        }
        // Also mirror the inner type's fields/size at the top-level `type` so
        // both shapes (type and type.type) are supported by different Anchor
        // versions.
        try {
          const inner = fixed.type?.type ?? fixed.type;
          if (inner) {
            // ensure top-level keys exist for Anchor consumers
            if (!fixed.type.fields && inner.fields) fixed.type.fields = inner.fields;
            if (!fixed.type.size && typeof inner.size === 'number') fixed.type.size = inner.size;
            // also ensure inner.size exists if we estimated it earlier
            if (!inner.size && typeof fixed.type.size === 'number') inner.size = fixed.type.size;
          }
        } catch (e) {
          // ignore
        }
        // If the account type is a struct and missing a `size` property, try to
        // estimate a minimal size for common primitive fields to satisfy Anchor's
        // AccountClient which may expect a `size` value.
        try {
          const t = fixed.type?.type ?? fixed.type;
          if (t && t.kind === "struct" && (!t.size || typeof t.size !== "number")) {
            let estimated = 0;
            for (const f of (t.fields || [])) {
              const ty = f.type;
              // handle simple string types like "u64" or nested descriptors
              const name = typeof ty === "string" ? ty : (ty?.defined ?? (ty?.vec ? 'vec' : undefined));
              switch (name) {
                case "u8":
                case "i8":
                case "bool":
                  estimated += 1;
                  break;
                case "u16":
                case "i16":
                  estimated += 2;
                  break;
                case "u32":
                case "i32":
                  estimated += 4;
                  break;
                case "u64":
                case "i64":
                  estimated += 8;
                  break;
                default:
                  // fallback: assume 32 bytes for unknown/complex types (e.g., PublicKey)
                  estimated += 32;
              }
            }
            t.size = estimated;
          }
        } catch (e) {
          // ignore estimation failures
        }
        return fixed;
      });
    }
    if (Array.isArray(idlClone.instructions)) {
      idlClone.instructions = idlClone.instructions.map((ix: any) => {
        const instr = { ...ix };
        instr.accounts = (instr.accounts || []).map((a: any) => ({
          ...a,
          name: a.name ? String(a.name).toLowerCase() : a.name,
          isMut: a.isMut ?? a.writable ?? a.mutable ?? false,
          isSigner: a.isSigner ?? a.signer ?? false,
        }));
        return instr;
      });
    }

    // Runtime constructor cast to avoid TS overload mismatch, return typed Program
    console.log("provider: ", provider);
    console.log("programId: ", programId?.toBase58?.() ?? programId);
    console.log("idlClone.accounts: ", JSON.stringify(idlClone.accounts, null, 2));
    console.log("idlClone.types: ", JSON.stringify(idlClone.types, null, 2));

    // Sanity check: make sure each account has a resolved `type` with fields
    const badAccounts = (idlClone.accounts || []).filter((a: any) => {
      const t = a.type ?? null;
      const inner = t?.type ?? t;
      return !(inner && inner.fields);
    });
    if (badAccounts.length > 0) {
      console.warn("getProgram: IDL accounts missing type/fields:", JSON.stringify(badAccounts, null, 2));
    }

    const program = (new (Program as any)(idlClone as any, programId, provider)) as Program<Myfirstproject>;
    return program;
  } catch (err: any) {
    // If anything else fails, log the full error stack to help debugging and
    // return null so UI stays mounted.
    console.error("getProgram: failed to create program", err);
    return null;
  }
}