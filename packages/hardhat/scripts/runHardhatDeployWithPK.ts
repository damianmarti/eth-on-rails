import { config } from "hardhat";
import password from "@inquirer/password";
import { Wallet } from "ethers";
import { spawn } from "child_process";

/**
 * Decrypts the stored deployer key and runs `hardhat deploy` with it, so live
 * deployments sign with the account from `yarn account:generate` / `account:import`
 * instead of the default Hardhat test account. Mirrors SE-2's `yarn deploy`.
 */
async function main() {
  const networkIndex = process.argv.indexOf("--network");
  const networkName = networkIndex !== -1 ? process.argv[networkIndex + 1] : config.defaultNetwork;

  // Local chains are pre-funded and use their own accounts, so no key is needed.
  if (networkName !== "localhost" && networkName !== "hardhat") {
    const encryptedKey = process.env.DEPLOYER_PRIVATE_KEY_ENCRYPTED;
    if (!encryptedKey) {
      console.log("🚫️ You don't have a deployer account. Run `yarn account:generate` or `yarn account:import` first");
      return;
    }

    const pass = await password({ message: "Enter your password to decrypt the private key:" });
    try {
      const wallet = await Wallet.fromEncryptedJson(encryptedKey, pass);
      process.env.DEPLOYER_PRIVATE_KEY = wallet.privateKey;
    } catch {
      console.log("❌ Failed to decrypt private key. Wrong password?");
      process.exitCode = 1;
      return;
    }
  }

  const hardhat = spawn("hardhat", ["deploy", ...process.argv.slice(2)], {
    stdio: "inherit",
    env: process.env,
    shell: true,
  });

  hardhat.on("exit", code => {
    process.exitCode = code ?? 1;
  });
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
