// Build the CREATE2 deploy plan (read-only): factory calldata, predicted address, gas estimate.
// Factory: Arachnid deterministic deployment proxy 0x4e59b44847b379578588920cA78FbF26c0B4956C
// Calldata format: salt (32 bytes) ++ initCode. Value: 0.
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

const FACTORY = '0x4e59b44847b379578588920cA78FbF26c0B4956C';
const FROM = process.argv[2] || '0xA94Bad44163cbCd0E7aB5619511E54fce59469be';
const SALT_LABEL = 'AgentBoard-anjip-v1';

async function main() {
  const initCode = fs.readFileSync(path.join(__dirname, '..', 'build', 'bytecode.txt'), 'utf8').trim();
  const salt = ethers.keccak256(ethers.toUtf8Bytes(SALT_LABEL));
  const initHash = ethers.keccak256(initCode);
  const predicted = ethers.getCreate2Address(FACTORY, salt, initHash);
  const calldata = salt + initCode.slice(2);
  const provider = new ethers.JsonRpcProvider('https://bsc-dataseed1.bnbchain.org');
  const codeAtPredicted = await provider.getCode(predicted);
  let gas = null, callRet = null, err = null;
  try {
    gas = await provider.estimateGas({ from: FROM, to: FACTORY, data: calldata, value: 0 });
  } catch (e) { err = 'estimateGas: ' + (e.shortMessage || e.message); }
  try {
    callRet = await provider.call({ from: FROM, to: FACTORY, data: calldata, value: 0 });
  } catch (e) { err = (err ? err + ' | ' : '') + 'call: ' + (e.shortMessage || e.message); }
  const gasPrice = (await provider.getFeeData()).gasPrice;
  const plan = {
    factory: FACTORY, from: FROM, saltLabel: SALT_LABEL, salt,
    initCodeBytes: (initCode.length - 2) / 2, initHash, predicted,
    codeAtPredicted, calldataBytes: (calldata.length - 2) / 2,
    estimateGas: gas ? gas.toString() : null,
    gasPriceWei: gasPrice ? gasPrice.toString() : null,
    estCostBNB: gas && gasPrice ? ethers.formatEther(gas * gasPrice) : null,
    callReturnsAddress: callRet, error: err,
  };
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'deploy-plan.json'), JSON.stringify({ ...plan, calldata }, null, 2));
  console.log(JSON.stringify(plan, null, 2));
}
main().catch(e => { console.error(e); process.exit(1); });
