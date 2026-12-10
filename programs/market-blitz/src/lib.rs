// market-blitz Anchor program — DRAFT, NOT compiled, NOT deployed.
// See programs/market-blitz/README.md. Written from the MagicBlock
// docs (docs.magicblock.gg) and the public ephemeral-rollups-sdk
// patterns. Requires Anchor 0.32.1 + Rust 1.85.0 to build; neither was
// available on the machine this was prepared on.
//
// Design: one PDA per game session. The session is created on Solana,
// delegated to an Ephemeral Rollup for fast, gasless predictions,
// committed back at round settlement, and undelegated at game end.

use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::anchor::{commit_accounts, delegate_account, ephemeral};
use ephemeral_rollups_sdk::cpi::DelegationProgram;

// Placeholder program ID — replaced by the real one on `anchor deploy`.
// It is NOT a deployed program; nothing is on-chain in this build.
declare_id!("MktB1itz1111111111111111111111111111111111111");

#[program]
pub mod market_blitz {
    use super::*;

    /// Create the game-session PDA on the Solana base layer.
    pub fn initialize_session(ctx: Context<InitializeSession>) -> Result<()> {
        let session = &mut ctx.accounts.session;
        session.player = ctx.accounts.player.key();
        session.bankroll = 10_000;
        session.score = 0;
        session.rounds_played = 0;
        session.rounds_won = 0;
        session.bump = ctx.bumps.session;
        Ok(())
    }

    /// Delegate the session PDA to the Ephemeral Rollup.
    pub fn delegate_session(ctx: Context<DelegateSession>) -> Result<()> {
        delegate_account(
            &ctx.accounts.payer,
            &ctx.accounts.session,
            &ctx.accounts.validator,
            &ctx.accounts.delegation_program,
            &ctx.accounts.system_program,
        )?;
        Ok(())
    }

    /// Record one prediction. Runs inside the ER only (gasless, ~10-50ms).
    #[ephemeral]
    pub fn place_prediction(
        ctx: Context<PlacePrediction>,
        direction_up: bool,
        stake: u64,
    ) -> Result<()> {
        let session = &mut ctx.accounts.session;
        require!(stake <= session.bankroll, MarketBlitzError::StakeExceedsBankroll);
        require!(stake >= 100, MarketBlitzError::StakeTooSmall);
        session.pending_direction_up = direction_up;
        session.pending_stake = stake;
        session.has_pending_prediction = true;
        Ok(())
    }

    /// Settle the round: apply the outcome the (off-chain) price feed
    /// resolved, update score/bankroll, and commit state back to Solana.
    /// `won` and `points` come from the web app, which resolves rounds
    /// on live CoinGecko prices (see lib/game.ts). A production build
    /// would verify the price via a Pyth pull-feed inside the ER.
    #[ephemeral]
    pub fn settle_round(ctx: Context<SettleRound>, won: bool, points: u64) -> Result<()> {
        let session = &mut ctx.accounts.session;
        require!(session.has_pending_prediction, MarketBlitzError::NoPendingPrediction);
        let stake = session.pending_stake;
        if won {
            session.bankroll = session.bankroll.saturating_add(stake);
            session.score = session.score.saturating_add(points);
            session.rounds_won += 1;
        } else {
            session.bankroll = session.bankroll.saturating_sub(stake);
        }
        session.rounds_played += 1;
        session.has_pending_prediction = false;
        commit_accounts(
            &ctx.accounts.payer,
            vec![&ctx.accounts.session.to_account_info()],
            &ctx.accounts.magic_context,
            &ctx.accounts.magic_program,
        )?;
        Ok(())
    }

    /// Final commit + undelegate the session back to its owner.
    pub fn undelegate_session(ctx: Context<UndelegateSession>) -> Result<()> {
        ephemeral_rollups_sdk::anchor::undelegate_account(
            &ctx.accounts.payer,
            &ctx.accounts.session,
            &ctx.accounts.validator,
            &ctx.accounts.delegation_program,
            &ctx.accounts.system_program,
        )?;
        Ok(())
    }
}

#[account]
pub struct GameSession {
    pub player: Pubkey,
    pub bankroll: u64,
    pub score: u64,
    pub rounds_played: u8,
    pub rounds_won: u8,
    pub pending_direction_up: bool,
    pub pending_stake: u64,
    pub has_pending_prediction: bool,
    pub bump: u8,
}

#[derive(Accounts)]
pub struct InitializeSession<'info> {
    #[account(
        init,
        payer = player,
        space = 8 + 32 + 8 + 8 + 1 + 1 + 1 + 8 + 1 + 1,
        seeds = [b"session", player.key().as_ref()],
        bump
    )]
    pub session: Account<'info, GameSession>,
    #[account(mut)]
    pub player: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct DelegateSession<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut, seeds = [b"session", session.player.as_ref()], bump = session.bump)]
    pub session: Account<'info, GameSession>,
    /// CHECK: validator identity from the Magic Router (devnet-router.magicblock.app).
    pub validator: AccountInfo<'info>,
    pub delegation_program: Program<'info, DelegationProgram>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct PlacePrediction<'info> {
    #[account(mut, seeds = [b"session", session.player.as_ref()], bump = session.bump)]
    pub session: Account<'info, GameSession>,
    pub player: Signer<'info>,
}

#[derive(Accounts)]
pub struct SettleRound<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut, seeds = [b"session", session.player.as_ref()], bump = session.bump)]
    pub session: Account<'info, GameSession>,
    /// CHECK: MagicBlock ephemeral context accounts, per the SDK.
    pub magic_context: AccountInfo<'info>,
    /// CHECK: MagicBlock program.
    pub magic_program: AccountInfo<'info>,
}

#[derive(Accounts)]
pub struct UndelegateSession<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut, seeds = [b"session", session.player.as_ref()], bump = session.bump)]
    pub session: Account<'info, GameSession>,
    /// CHECK: validator identity from the Magic Router.
    pub validator: AccountInfo<'info>,
    pub delegation_program: Program<'info, DelegationProgram>,
    pub system_program: Program<'info, System>,
}

#[error_code]
pub enum MarketBlitzError {
    #[msg("Stake is larger than the virtual bankroll.")]
    StakeExceedsBankroll,
    #[msg("Minimum stake is $100 (virtual).")]
    StakeTooSmall,
    #[msg("No prediction is pending for this round.")]
    NoPendingPrediction,
}
