const { ethers } = require('ethers');
const db = require('../database');

const MNEMONIC = process.env.WALLET_MNEMONIC;

// Default values from env (can be overridden via DB settings)
const DEFAULT_BSC_RPC_URL = process.env.BSC_RPC_URL || 'https://data-seed-prebsc-1-s1.binance.org:8545';
const DEFAULT_USDT_ADDRESS = process.env.USDT_CONTRACT_ADDRESS || '0xC5e9e02A9Df870368D28dC71F50eb0e17A3a9F4c';

// Initialize DB defaults if not set
db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('bsc_rpc_url', ?)").run(DEFAULT_BSC_RPC_URL);
db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('usdt_contract_address', ?)").run(DEFAULT_USDT_ADDRESS);

function getSettingFromDb(key, fallback) {
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : fallback;
  } catch (e) { return fallback; }
}

// Mutable runtime config (loaded from DB on startup)
let BSC_RPC_URL = getSettingFromDb('bsc_rpc_url', DEFAULT_BSC_RPC_URL);
let USDT_CONTRACT_ADDRESS = ethers.getAddress(getSettingFromDb('usdt_contract_address', DEFAULT_USDT_ADDRESS).toLowerCase());

const USDT_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
];

// Service state variables
let walletCount = 5;
let transferWalletIndex = 0;
let quotaPausedUntil = 0; // timestamp when quota pause ends
let generatedWalletStartIndex = 10;
let autoTransferEnabled = true;
let monitoringInterval = null;
let provider = null;
let hdNode = null;

// Wallets being sponsored (waiting for BNB to arrive before sending USDT)
const pendingGasSponsors = new Set();

function getProvider() {
  if (!provider) {
    provider = new ethers.JsonRpcProvider(BSC_RPC_URL);
  }
  return provider;
}

function getHdNode() {
  if (!hdNode) {
    if (!MNEMONIC) {
      throw new Error('WALLET_MNEMONIC environment variable is not set');
    }
    hdNode = ethers.HDNodeWallet.fromPhrase(MNEMONIC);
  }
  return hdNode;
}

function getWalletByIndex(index) {
  const node = getHdNode();
  const derivedWallet = node.deriveChild(index);
  return new ethers.Wallet(derivedWallet.privateKey, getProvider());
}

async function getBnbBalance(address) {
  try {
    const bal = await getProvider().getBalance(address);
    return ethers.formatEther(bal);
  } catch (err) {
    console.error(`[WalletService] BNB balance error for ${address}:`, err.message);
    return '0';
  }
}

async function getUsdtBalance(address) {
  try {
    const contract = new ethers.Contract(USDT_CONTRACT_ADDRESS, USDT_ABI, getProvider());
    const decimals = await contract.decimals();
    const bal = await contract.balanceOf(address);
    return ethers.formatUnits(bal, decimals);
  } catch (err) {
    console.error(`[WalletService] USDT balance error for ${address}:`, err.message);
    return '0';
  }
}

async function sponsorGas(toAddress) {
  try {
    const masterWallet = process.env.MASTER_WALLET_PRIVATE_KEY
      ? new ethers.Wallet(process.env.MASTER_WALLET_PRIVATE_KEY, getProvider())
      : getWalletByIndex(transferWalletIndex);
    const feeData = await getProvider().getFeeData();
    const gasPrice = feeData.gasPrice || 1n;
    // Dynamically estimate gas for USDT transfer, fallback to 200000 units
    let gasUnits = 200000n;
    try {
      const contract = new ethers.Contract(USDT_CONTRACT_ADDRESS, USDT_ABI, getProvider());
      const estimated = await contract.transfer.estimateGas(masterWallet.address, 1n, { from: toAddress });
      gasUnits = estimated * 2n; // 2x buffer on actual estimate
    } catch (e) {
      console.log(`[WalletService] Gas estimation failed, using fallback 200000 units`);
    }
    const gasNeeded = gasPrice * gasUnits;
    console.log(`[WalletService] Sponsoring gas to ${toAddress}: ${ethers.formatEther(gasNeeded)} BNB (${gasUnits} units @ ${gasPrice} wei)`);
    const tx = await masterWallet.sendTransaction({
      to: toAddress,
      value: gasNeeded,
    });
    await tx.wait();
    console.log(`[WalletService] Gas sponsored, txHash: ${tx.hash}`);
    return tx.hash;
  } catch (err) {
    console.error(`[WalletService] Gas sponsor error:`, err.message);
    throw err;
  }
}

async function transferUsdt(fromIndex, toAddress) {
  try {
    const wallet = getWalletByIndex(fromIndex);
    const contract = new ethers.Contract(USDT_CONTRACT_ADDRESS, USDT_ABI, wallet);
    const decimals = await contract.decimals();
    const balance = await contract.balanceOf(wallet.address);
    if (balance === 0n) {
      console.log(`[WalletService] No USDT to transfer from index ${fromIndex}`);
      return null;
    }
    console.log(`[WalletService] Transferring ${ethers.formatUnits(balance, decimals)} USDT from index ${fromIndex} to ${toAddress}`);
    const tx = await contract.transfer(toAddress, balance);
    await tx.wait();
    console.log(`[WalletService] USDT transferred, txHash: ${tx.hash}`);
    return tx.hash;
  } catch (err) {
    console.error(`[WalletService] USDT transfer error:`, err.message);
    throw err;
  }
}

async function sweepBnb(fromIndex) {
  try {
    const wallet = getWalletByIndex(fromIndex);
    const balance = await getProvider().getBalance(wallet.address);
    if (balance === 0n) return;
    const feeData = await getProvider().getFeeData();
    const gasPrice = feeData.gasPrice || 1n;
    const gasLimit = 21000n;
    const gasCost = gasPrice * gasLimit;
    const sendAmount = balance - gasCost;
    if (sendAmount <= 0n) {
      console.log(`[WalletService] BNB too low to sweep at index ${fromIndex}`);
      return;
    }
    const masterAddress = process.env.MASTER_WALLET_PRIVATE_KEY
      ? new ethers.Wallet(process.env.MASTER_WALLET_PRIVATE_KEY).address
      : getWalletByIndex(transferWalletIndex).address;
    const tx = await wallet.sendTransaction({ to: masterAddress, value: sendAmount, gasLimit, gasPrice });
    await tx.wait();
    console.log(`[WalletService] BNB swept from index ${fromIndex}: ${ethers.formatEther(sendAmount)} BNB returned to master, txHash: ${tx.hash}`);
  } catch (err) {
    console.error(`[WalletService] BNB sweep error for index ${fromIndex}:`, err.message);
  }
}

function isQuotaError(err) {
  return err?.message?.includes('-32004') ||
    err?.message?.includes('quota limit') ||
    (err?.info?.error?.code === -32004);
}

async function checkForDeposits() {
  if (Date.now() < quotaPausedUntil) {
    const remainSec = Math.ceil((quotaPausedUntil - Date.now()) / 1000);
    console.log(`[WalletService] Quota pause active — resuming in ${remainSec}s`);
    return;
  }
  try {
    const assignments = db.prepare('SELECT * FROM wallet_assignments').all();
    if (assignments.length === 0) return;

    const CONCURRENCY = 20; // parallel RPC calls limit
    const needsTransfer = [];   // wallets with USDT, need gas + transfer
    const pendingWithBnb = [];  // wallets in pending that now have BNB

    // Phase 1: Check all balances in parallel (read-only, safe to parallelize)
    const checkBalance = async (assignment) => {
      const { wallet_index, wallet_address, site_code } = assignment;
      try {
        if (pendingGasSponsors.has(wallet_address)) {
          const bnbBal = parseFloat(await getBnbBalance(wallet_address));
          if (bnbBal > 0) pendingWithBnb.push(assignment);
          return;
        }
        const usdtBal = parseFloat(await getUsdtBalance(wallet_address));
        if (usdtBal > 0 && autoTransferEnabled) {
          needsTransfer.push({ ...assignment, usdtBal });
        }
      } catch (e) {
        console.error(`[WalletService] Balance check error for ${wallet_address}:`, e.message);
      }
    };

    for (let i = 0; i < assignments.length; i += CONCURRENCY) {
      await Promise.all(assignments.slice(i, i + CONCURRENCY).map(checkBalance));
    }

    console.log(`[WalletService] Checked ${assignments.length} wallets — deposits: ${needsTransfer.length}, pending+BNB: ${pendingWithBnb.length}`);

    // Phase 2: Process pending wallets that now have BNB (sequential — nonce safety)
    for (const { wallet_index, wallet_address, site_code } of pendingWithBnb) {
      pendingGasSponsors.delete(wallet_address);
      const siteData = db.prepare('SELECT evm_wallet_address FROM site_codes WHERE code = ?').get(site_code);
      if (siteData?.evm_wallet_address) {
        await transferUsdt(wallet_index, siteData.evm_wallet_address);
      }
    }

    // Phase 3: Gas sponsor + USDT transfer for new deposits (sequential — nonce safety)
    for (const { wallet_index, wallet_address, site_code, usdtBal } of needsTransfer) {
      console.log(`[WalletService] USDT deposit detected: ${usdtBal} USDT at index ${wallet_index} (${wallet_address})`);
      pendingGasSponsors.add(wallet_address);
      try {
        await sponsorGas(wallet_address);
        pendingGasSponsors.delete(wallet_address);
        const siteData = db.prepare('SELECT evm_wallet_address FROM site_codes WHERE code = ?').get(site_code);
        if (siteData?.evm_wallet_address) {
          await transferUsdt(wallet_index, siteData.evm_wallet_address);
          await sweepBnb(wallet_index);
        } else {
          console.log(`[WalletService] No evm_wallet_address for site_code: ${site_code}`);
        }
      } catch (e) {
        if (isQuotaError(e)) {
          quotaPausedUntil = Date.now() + 5 * 60 * 1000; // pause 5 minutes
          console.warn(`[WalletService] Tenderly quota exceeded — monitoring paused for 5 minutes`);
          pendingGasSponsors.delete(wallet_address);
          return;
        }
        console.error(`[WalletService] Transfer pipeline error for ${wallet_address}:`, e.message);
        pendingGasSponsors.delete(wallet_address); // retry next cycle
      }
    }

  } catch (err) {
    console.error('[WalletService] checkForDeposits error:', err.message);
  }
}

function startMonitoring() {
  if (monitoringInterval) {
    clearInterval(monitoringInterval);
  }
  console.log('[WalletService] Monitoring started (10s interval)');
  monitoringInterval = setInterval(checkForDeposits, 10000);
}

function stopMonitoring() {
  if (monitoringInterval) {
    clearInterval(monitoringInterval);
    monitoringInterval = null;
    console.log('[WalletService] Monitoring stopped');
  }
}

function assignWallet(siteCode, buyerName) {
  if (!buyerName) return null;
  // Check existing assignment
  const existing = db.prepare('SELECT * FROM wallet_assignments WHERE site_code = ? AND buyer_name = ?').get(siteCode, buyerName);
  if (existing) {
    console.log(`[WalletService] Reusing wallet index ${existing.wallet_index} for ${siteCode}/${buyerName}`);
    return { index: existing.wallet_index, address: existing.wallet_address };
  }
  // Get next available index
  const maxRow = db.prepare('SELECT MAX(wallet_index) as max_idx FROM wallet_assignments').get();
  const nextIndex = Math.max((maxRow?.max_idx ?? (generatedWalletStartIndex - 1)) + 1, generatedWalletStartIndex);
  const wallet = getWalletByIndex(nextIndex);
  db.prepare('INSERT INTO wallet_assignments (site_code, buyer_name, wallet_index, wallet_address) VALUES (?, ?, ?, ?)').run(siteCode, buyerName, nextIndex, wallet.address);
  console.log(`[WalletService] New wallet assigned: index ${nextIndex} (${wallet.address}) for ${siteCode}/${buyerName}`);
  return { index: nextIndex, address: wallet.address };
}

function getAllWallets() {
  const result = [];
  // Master wallet: external private key takes priority over mnemonic index 0
  if (process.env.MASTER_WALLET_PRIVATE_KEY) {
    try {
      const w = new ethers.Wallet(process.env.MASTER_WALLET_PRIVATE_KEY);
      result.push({ index: 0, address: w.address, isTransferWallet: true, label: 'Master (External)' });
    } catch (e) {}
  } else {
    try {
      const w = getWalletByIndex(0);
      result.push({ index: 0, address: w.address, isTransferWallet: true, label: 'Master (Mnemonic)' });
    } catch (e) {}
  }
  // Generated wallets
  const assignments = db.prepare('SELECT * FROM wallet_assignments ORDER BY wallet_index').all();
  for (const a of assignments) {
    try {
      const w = getWalletByIndex(a.wallet_index);
      result.push({ index: a.wallet_index, address: w.address, isTransferWallet: false, siteCode: a.site_code, buyerName: a.buyer_name });
    } catch (e) {}
  }
  return result;
}

async function sweepAllBnb() {
  const assignments = db.prepare('SELECT wallet_index, wallet_address FROM wallet_assignments').all();
  const masterAddress = process.env.MASTER_WALLET_PRIVATE_KEY
    ? new ethers.Wallet(process.env.MASTER_WALLET_PRIVATE_KEY).address
    : getWalletByIndex(transferWalletIndex).address;
  let swept = 0;
  let totalSwept = 0n;
  const results = [];
  for (const { wallet_index, wallet_address } of assignments) {
    try {
      const balance = await getProvider().getBalance(wallet_address);
      if (balance === 0n) { results.push({ wallet_address, status: 'skip', reason: 'zero balance' }); continue; }
      const feeData = await getProvider().getFeeData();
      const gasPrice = feeData.gasPrice || 1n;
      const gasLimit = 21000n;
      const sendAmount = balance - gasPrice * gasLimit;
      if (sendAmount <= 0n) { results.push({ wallet_address, status: 'skip', reason: 'too low' }); continue; }
      const wallet = getWalletByIndex(wallet_index);
      const tx = await wallet.sendTransaction({ to: masterAddress, value: sendAmount, gasLimit, gasPrice });
      await tx.wait();
      swept++;
      totalSwept += sendAmount;
      console.log(`[WalletService] SweepAll: ${ethers.formatEther(sendAmount)} BNB from index ${wallet_index}, txHash: ${tx.hash}`);
      results.push({ wallet_address, status: 'swept', amount: ethers.formatEther(sendAmount), txHash: tx.hash });
    } catch (err) {
      console.error(`[WalletService] SweepAll error for index ${wallet_index}:`, err.message);
      results.push({ wallet_address, status: 'error', reason: err.message });
    }
  }
  console.log(`[WalletService] SweepAll complete: ${swept} wallets, ${ethers.formatEther(totalSwept)} BNB total`);
  return { swept, totalSwept: ethers.formatEther(totalSwept), results };
}

function getNetworkSettings() {
  return { bscRpcUrl: BSC_RPC_URL, usdtContractAddress: USDT_CONTRACT_ADDRESS };
}

function updateNetworkSettings({ bscRpcUrl, usdtContractAddress }) {
  if (bscRpcUrl && bscRpcUrl !== BSC_RPC_URL) {
    BSC_RPC_URL = bscRpcUrl;
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('bsc_rpc_url', ?)").run(bscRpcUrl);
    provider = null;
    console.log(`[WalletService] BSC RPC URL updated: ${bscRpcUrl}`);
  }
  if (usdtContractAddress) {
    const checksummed = ethers.getAddress(usdtContractAddress.toLowerCase());
    if (checksummed !== USDT_CONTRACT_ADDRESS) {
      USDT_CONTRACT_ADDRESS = checksummed;
      db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('usdt_contract_address', ?)").run(checksummed);
      console.log(`[WalletService] USDT contract address updated: ${checksummed}`);
    }
  }
  return getNetworkSettings();
}

module.exports = {
  getWalletByIndex,
  getBnbBalance,
  getUsdtBalance,
  sponsorGas,
  transferUsdt,
  assignWallet,
  getAllWallets,
  startMonitoring,
  stopMonitoring,
  checkForDeposits,
  sweepAllBnb,
  getNetworkSettings,
  updateNetworkSettings,
  getState: () => ({ walletCount, transferWalletIndex, generatedWalletStartIndex, autoTransferEnabled, monitoring: !!monitoringInterval }),
  setState: (key, value) => {
    if (key === 'walletCount') walletCount = value;
    if (key === 'transferWalletIndex') transferWalletIndex = value;
    if (key === 'generatedWalletStartIndex') generatedWalletStartIndex = value;
    if (key === 'autoTransferEnabled') autoTransferEnabled = value;
  },
};
