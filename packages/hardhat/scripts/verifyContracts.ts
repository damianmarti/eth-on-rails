import { network, run } from "hardhat";
import * as fs from "fs";
import * as path from "path";

/**
 * Verifies every contract deployed to the selected network on the block explorer.
 *
 * hardhat-deploy's `etherscan-verify` task still calls Etherscan's V1 API, which has
 * been shut down, so this drives `@nomicfoundation/hardhat-verify` (V2) instead,
 * reading each address and its constructor args from the deployment artifacts.
 */
async function main() {
  const deploymentsDir = path.join(__dirname, "..", "deployments", network.name);
  if (!fs.existsSync(deploymentsDir)) {
    console.log(`🚫️ No deployments found for network ${network.name}. Run \`yarn deploy\` first`);
    return;
  }

  const files = fs.readdirSync(deploymentsDir).filter(file => file.endsWith(".json") && !file.startsWith("."));

  for (const file of files) {
    const deployment = JSON.parse(fs.readFileSync(path.join(deploymentsDir, file), "utf8"));
    if (!deployment.address) continue;

    const contractName = file.replace(/\.json$/, "");
    console.log(`verifying ${contractName} (${deployment.address}) ...`);
    try {
      await run("verify:verify", {
        address: deployment.address,
        constructorArguments: deployment.args ?? [],
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.toLowerCase().includes("already verified")) {
        console.log(`   ✅ ${contractName} is already verified`);
      } else {
        console.log(`   ❌ ${contractName} failed to verify: ${message}`);
        process.exitCode = 1;
      }
    }
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
