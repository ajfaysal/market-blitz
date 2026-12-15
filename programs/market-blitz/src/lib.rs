// market-blitz Anchor program.
//
// Design: one PDA per game session. The session is created on Solana,
// delegated to a MagicBlock Ephemeral Rollup for fast, gasless
// predictions, committed back at round settlement, and undelegated at
// game end.
//
// Built against Anchor 0.32.1 + ephemeral-rollups-sdk 0.18 (the
// anchor-compat feature targets Anchor >=0.28,<1.0). The 0.18
// integration pattern: `#[ephemeral]` on the program module (injects
// the undelegation callback), `#[delegate]` on the delegation account
// context, `#[commit]` on commit contexts, and
// MagicIntentBundleBuilder for commit / commit-and-undelegate intents.

use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::anchor::{commit, delegate, ephemeral};
use ephemeral_rollups_sdk::cpi::DelegateConfig;
use ephemeral_rollups_sdk::ephem::MagicIntentBundleBuilder;

declare_id!("5EueNoTn2uWTwQPt9GHHRnufvR7h4y5WMHxrfeDUjAEj");

#[ephemeral]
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

    /// Delegate the session PDA to the Ephemeral Rollup (base layer).
    /// `validator` comes from the Magic Router's closest-validator
    /// lookup; `None` lets the delegation program pick.
    pub fn delegate_session(
        ctx: Context<DelegateSession>,
        commit_frequency_ms: u32,
        validator: Option<Pubkey>,
    ) -> Result<()> {
        let payer_key = ctx.accounts.payer.key();
        let seeds: &[&[u8]] = &[b"session", payer_key.as_ref()];
        ctx.accounts.delegate_session(
            &ctx.accounts.payer,
            seeds,
            DelegateConfig {
                commit_frequency_ms,
                validator,
            },
        )?;
        Ok(())
    }

    /// Record one prediction. Sent to the ER endpoint while the
    /// session is delegated (gasless, ~10-50ms blocks).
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

    /// Settle the round inside the ER: apply the outcome the
    /// (off-chain) price feed resolved, update score/bankroll, and
    /// commit the session state back to Solana. `won` and `points`
    /// come from the web app, which resolves rounds on live CoinGecko
    /// prices (see lib/game.ts). A production build would verify the
    /// price via a Pyth pull-feed inside the ER.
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

        MagicIntentBundleBuilder::new(
            ctx.accounts.payer.to_account_info(),
            ctx.accounts.magic_context.to_account_info(),
            ctx.accounts.magic_program.to_account_info(),
        )
        .commit(&[ctx.accounts.session.to_account_info()])
        .build_and_invoke()?;
        Ok(())
    }

    /// Final commit + undelegate the session back to its owner.
    /// Sent to the ER endpoint; the delegation program then runs the
    /// `process_undelegation` callback injected by `#[ephemeral]`.
    pub fn undelegate_session(ctx: Context<UndelegateSession>) -> Result<()> {
        MagicIntentBundleBuilder::new(
            ctx.accounts.payer.to_account_info(),
            ctx.accounts.magic_context.to_account_info(),
            ctx.accounts.magic_program.to_account_info(),
        )
        .commit_and_undelegate(&[ctx.accounts.session.to_account_info()])
        .build_and_invoke()?;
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

// `#[delegate]` injects the buffer / delegation-record /
// delegation-metadata accounts plus owner_program, delegation_program
// and system_program, and generates `delegate_session()`. The `del`
// account must be untyped: Anchor must not re-serialize it after its
// ownership moves to the delegation program.
#[delegate]
#[derive(Accounts)]
pub struct DelegateSession<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    /// CHECK: session PDA (seeds-checked), delegated via the
    /// generated helper; untyped on purpose (see above).
    #[account(mut, del, seeds = [b"session", payer.key().as_ref()], bump)]
    pub session: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct PlacePrediction<'info> {
    #[account(mut, seeds = [b"session", player.key().as_ref()], bump = session.bump)]
    pub session: Account<'info, GameSession>,
    pub player: Signer<'info>,
}

// `#[commit]` injects magic_context + magic_program.
#[commit]
#[derive(Accounts)]
pub struct SettleRound<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut, seeds = [b"session", payer.key().as_ref()], bump = session.bump)]
    pub session: Account<'info, GameSession>,
}

#[commit]
#[derive(Accounts)]
pub struct UndelegateSession<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut, seeds = [b"session", payer.key().as_ref()], bump = session.bump)]
    pub session: Account<'info, GameSession>,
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
