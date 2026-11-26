// Read-only progress check: distinct Agent ID holders who interacted with AgentBoard.
// Counts registered members + distinct endorsers (both are Agent ID holders by contract gate).
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

async function main() {
  const ADDR = '0xbc9e7f1fE9689bf59f126172fCA207Cd4e4c499a';
  const abi = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'build', 'AgentBoard.abi.json'), 'utf8'));
  const provider = new ethers.JsonRpcProvider('https://bsc-dataseed1.bnbchain.org');
  const c = new ethers.Contract(ADDR, abi, provider);
  const total = await c.totalMembers();
  const members = total > 0n ? await c.getMembers(0, Number(total)) : [];
  // distinct endorsers from Endorsed events, in 5000-block chunks (BSC RPC getLogs limits)
  const latest = await provider.getBlockNumber();
  const deployBlock = 135854400; // just before deploy tx block 135854586-ish; adjust if needed
  const endorsers = new Set();
  for (let from = deployBlock; from <= latest; from += 5000) {
    const to = Math.min(from + 4999, latest);
    const logs = await c.queryFilter(c.filters.Endorsed(), from, to).catch(() => []);
    for (const l of logs) endorsers.add(l.args.endorser.toLowerCase());
  }
  const interactors = new Set([...members.map(m => m.toLowerCase()), ...endorsers]);
  console.log(JSON.stringify({
    at: new Date().toISOString(),
    totalMembers: total.toString(),
    members: members,
    distinctEndorsers: endorsers.size,
    distinctInteractingAgentIdHolders: interactors.size,
    target: 30,
    remaining: Math.max(0, 30 - interactors.size),
  }, null, 2));
}
main().catch(e => { console.error(e.shortMessage || e.message); process.exit(1); });
