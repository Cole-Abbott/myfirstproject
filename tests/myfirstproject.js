const anchor = require('@project-serum/anchor');
const fs = require('fs');
const { SystemProgram } = anchor.web3;

const TestFunc = async () => {
    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);
    
    // Load and normalize IDL so Anchor JS can build the Account coder correctly
    const idlPath = 'target/idl/myfirstproject.json';
    const idl = JSON.parse(fs.readFileSync(idlPath, 'utf8'));

    // If `accounts` entries are missing a `type`, try to attach the matching type from `types`.
    if (idl.accounts && idl.types) {
        const typesByName = new Map(idl.types.map(t => [t.name, t.type]));
        idl.accounts = idl.accounts.map(acc => {
            if (!acc.type) {
                const matched = typesByName.get(acc.name) || typesByName.get(acc.name[0].toUpperCase() + acc.name.slice(1));
                if (matched) acc.type = matched;
            }
            return acc;
        });
    }

    // Normalize instruction account flags: some IDL generators use `writable`/`signer`
    // while the Anchor JS client expects `isMut`/`isSigner`.
    if (idl.instructions) {
        idl.instructions.forEach(ix => {
            if (ix.accounts) {
                ix.accounts = ix.accounts.map(acc => {
                    if (acc.accounts) return acc; // nested account group, keep as-is
                    const normalized = Object.assign({}, acc);
                    if (acc.writable !== undefined) normalized.isMut = acc.writable;
                    if (acc.signer !== undefined) normalized.isSigner = acc.signer;
                    return normalized;
                });
            }
        });
    }

    const program = new anchor.Program(idl, new anchor.web3.PublicKey(idl.address), provider);
    const initAccount = anchor.web3.Keypair.generate();

    // Initialize the account
    let tx = await program.rpc.initialize({
        accounts: {
            init: initAccount.publicKey,
            user: provider.wallet.publicKey,
            system_program: SystemProgram.programId,
        },
        signers: [initAccount],
    });
    console.log("Initialization transaction signature:", tx);

    // Fetch and log the initialized account data
    let account = await program.account.init.fetch(initAccount.publicKey);
    console.log("Initialized account value:", account.value.toString());
}


const runTest = async () => {
    try {
        await TestFunc();
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

runTest();