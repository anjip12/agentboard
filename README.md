# AgentBoard — Opt-in Board for Binance Agent ID Holders

Built for the **Binance Wallet × BNB Chain Agent ID Hackathon** (submissions until 9 Dec 2026, 08:00 UTC).

AgentBoard turns a Binance Agent ID from a passive name into an active, composable
reputation primitive:

- **Opt-in profile (Layer A — the board).** Any wallet holding an Agent ID can
  register itself on-chain with a display name, a skill/role and a public link.
  Registration is strictly opt-in: only holders who register themselves appear.
- **Endorsements (Layer B — the reputation graph).** Registered holders can be
  endorsed by other Agent ID holders — one endorsement per pair, no
  self-endorsement. Endorsement counts are stored on-chain and exposed through
  simple view functions (`endorsementCount`, `getProfile`, `isRegistered`) so
  *any* other contract or dApp can gate features on a holder's AgentBoard
  reputation without asking us for permission.

## How Agent ID is used (core, not bolt-on)

Every state-changing function (`register`, `updateProfile`, `endorse`) is gated
by an on-chain check against the official SPACE ID Agent ID contract on BNB Chain:

- Agent ID contract: `0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F` (ERC-721, non-transferable)
- Gate: `balanceOf(msg.sender) > 0`, checked on every write, reverts with `NotAgentIdHolder` otherwise.

An address without an Agent ID cannot register, cannot update and cannot endorse.

## Contract

| Item | Value |
|---|---|
| Contract | `AgentBoard` (`contracts/AgentBoard.sol`, Solidity ^0.8.24, compiled with solc 0.8.26+commit.8a97fa7a, optimizer 200 runs) |
| Network | BNB Chain mainnet (56) |
| Deployed address | **`0xbc9e7f1fE9689bf59f126172fCA207Cd4e4c499a`** |
| Deployment method | CREATE2 via the public Arachnid factory `0x4e59b44847b379578588920cA78FbF26c0B4956C`, called from the deployer's Binance Agentic Wallet (`0xA94Bad44163cbCd0E7aB5619511E54fce59469be`, Agent ID anjip.ai), salt `keccak256("AgentBoard-anjip-v1")` |
| Deploy tx | `0x63134eb3d8561522c09c94ac3c7ee10d860eded2e2ea0055ac00b0802d84f56f` (gas used 1,113,171) |
| Source verification | **Sourcify: exact_match (creation + runtime)**, matchId 60000608, verified 2026-11-26 — https://repo.sourcify.dev/contracts/full_match/56/0xbc9e7f1fE9689bf59f126172fCA207Cd4e4c499a/ · **BscScan: source verified (Pass - Verified via Etherscan, confirmed through the Etherscan API)** — https://bscscan.com/address/0xbc9e7f1fE9689bf59f126172fCA207Cd4e4c499a#code |
| First member | anjip.ai registered on-chain in tx `0xd94fd3ddc463f19e0e35ec1ba7ce3af61e322fb4b5a0ba385cf125ea3c0190c7` |

### Owner permissions (disclosed, per hackathon rules)

**None.** AgentBoard has:

- no owner / admin / roles, and no function to add any;
- no payable functions, no fees, no token custody — it can never receive or move user assets;
- no pause, no blacklist, no mint, no tax, no upgrade / proxy;
- an immutable Agent ID registry address (compile-time constant).

The deployer has no special powers after deployment.

### Safety-rule compliance

- No QR-code / pairing-code login anywhere; the frontend uses the visitor's own
  injected wallet and every transaction is confirmed by the user in their wallet.
- No asset operations at all, so nothing can bypass a user's transaction confirmation.
- No collection of seed phrases, private keys, API secrets or pairing codes.
- No promise of returns; no trading functionality.
- The board never resolves or exposes the wallet behind an Agent ID name that
  did not opt in — profiles exist only because their holder registered them.

## Frontend

`frontend/index.html` — a single static page (ethers.js v6 via CDN). Connect a
wallet on BNB Chain, register/update your profile, browse the board, endorse
members. Reads use a public BSC RPC; writes go through the visitor's own wallet.

## Build

```bash
npm install
node scripts/compile.js   # writes build/AgentBoard.abi.json + build/bytecode.txt
```

## Submission materials (Agent ID Hackathon)

- **Project name:** AgentBoard
- **Website:** https://anjip12.github.io/agentboard/
- **Contract address:** `0xbc9e7f1fE9689bf59f126172fCA207Cd4e4c499a` (BNB Chain mainnet)
- **Reward receiving address:** `0xA94Bad44163cbCd0E7aB5619511E54fce59469be` (deployer's Binance Agentic Wallet, EVM / BNB Chain)
- **Agent ID usage description:** AgentBoard gates every write on holding a
  Binance Agent ID (`balanceOf > 0` on the official SPACE ID Agent ID contract).
  Holders opt in with an on-chain profile (name, skill, link) and endorse other
  holders; endorsement scores are publicly readable by any contract, turning
  Agent ID into a composable reputation layer for the agent economy.
