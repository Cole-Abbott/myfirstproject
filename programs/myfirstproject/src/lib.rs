use anchor_lang::prelude::*;

declare_id!("5g1d396izqzeispeJRY7KygEzNcHGrxficbbc4KMC7e3");

#[program]
pub mod myfirstproject {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        let init_account = &mut ctx.accounts.init;
        init_account.value = 42;
        Ok(())
    }

    pub fn update(ctx: Context<Update>, new_value: u64) -> Result<()> {
        let init_account = &mut ctx.accounts.init;
        init_account.value = new_value;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(init, payer = user, space = 9000)]
    pub init: Account<'info, Init>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Update<'info> {
    #[account(mut)]
    pub init: Account<'info, Init>,
    pub user: Signer<'info>,
}

#[account]
pub struct Init {
    pub value: u64,
}