/**
 * Deployment script for EventTicketing.sol on Hardhat / Ganache local network.
 * Run with: npx hardhat run scripts/deploy.ts --network localhost
 */
async function main() {
  // Dynamic import so root TypeScript checks don't require hardhat installed in cloud preview
  const hre = await import('hardhat' as string);
  const ethers = hre.ethers;

  const [deployer] = await ethers.getSigners();
  console.log('Deploying EventTicketing contract with account:', deployer.address);

  const EventTicketing = await ethers.getContractFactory('EventTicketing');
  const contract = await EventTicketing.deploy();
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log('EventTicketing deployed to:', contractAddress);

  // Seed initial 3 demo events on-chain matching platform defaults
  const tx1 = await contract.createEvent('Tech Innovation Summit', 100, 499);
  await tx1.wait();
  const tx2 = await contract.createEvent('AI & Machine Learning Workshop', 50, 299);
  await tx2.wait();
  const tx3 = await contract.createEvent('College Cultural Fest', 200, 199);
  await tx3.wait();

  console.log('Seeded 3 initial events on-chain (IDs 1, 2, 3).');
  console.log('Add to your .env file:');
  console.log(`EVENT_CONTRACT_ADDRESS=${contractAddress}`);
  console.log('BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
