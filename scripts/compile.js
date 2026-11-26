// Compile AgentBoard.sol with solc-js and write ABI + bytecode to build/
const fs = require('fs');
const path = require('path');
const solc = require('solc');

const src = fs.readFileSync(path.join(__dirname, '..', 'contracts', 'AgentBoard.sol'), 'utf8');
const input = {
  language: 'Solidity',
  sources: { 'AgentBoard.sol': { content: src } },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } },
  },
};
const out = JSON.parse(solc.compile(JSON.stringify(input)));
if (out.errors) {
  for (const e of out.errors) {
    console.log(e.severity.toUpperCase(), e.formattedMessage);
    if (e.severity === 'error') process.exit(1);
  }
}
const c = out.contracts['AgentBoard.sol'].AgentBoard;
fs.mkdirSync(path.join(__dirname, '..', 'build'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'build', 'AgentBoard.abi.json'), JSON.stringify(c.abi, null, 2));
fs.writeFileSync(path.join(__dirname, '..', 'build', 'bytecode.txt'), '0x' + c.evm.bytecode.object);
console.log('ABI entries:', c.abi.length);
console.log('Creation bytecode bytes:', c.evm.bytecode.object.length / 2);
console.log('Runtime bytes:', c.evm.deployedBytecode.object.length / 2);
console.log('solc version:', solc.version());
