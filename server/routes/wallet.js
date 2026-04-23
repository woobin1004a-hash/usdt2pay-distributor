const express = require('express');
const router = express.Router();
const walletService = require('../services/walletService');
const db = require('../database');

// GET /api/wallet/balance/ - All wallet balances
router.get('/balance/', async (req, res) => {
  try {
    const wallets = walletService.getAllWallets();
    const result = [];
    for (const w of wallets) {
      const bnb = await walletService.getBnbBalance(w.address);
      const usdt = await walletService.getUsdtBalance(w.address);
      result.push({ index: w.index, address: w.address, bnbBalance: bnb, usdtBalance: usdt, unit: 'tBNB/USDT', isTransferWallet: w.isTransferWallet });
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/wallet/balance?index=N - Single wallet balance
router.get('/balance', async (req, res) => {
  try {
    const index = parseInt(req.query.index ?? 0);
    const wallet = walletService.getWalletByIndex(index);
    const bnb = await walletService.getBnbBalance(wallet.address);
    const usdt = await walletService.getUsdtBalance(wallet.address);
    res.json({ index, address: wallet.address, bnbBalance: bnb, usdtBalance: usdt });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/wallet/sweep - Transfer all from wallet 0 to wallet 1
router.get('/sweep', async (req, res) => {
  try {
    const wallet0 = walletService.getWalletByIndex(0);
    const wallet1 = walletService.getWalletByIndex(1);
    const txHash = await walletService.transferUsdt(0, wallet1.address);
    res.json({ success: true, from: wallet0.address, to: wallet1.address, txHash });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/wallet/send - Manual send { from, to, amount }
router.post('/send', async (req, res) => {
  try {
    const { from, to, amount } = req.body;
    if (from === undefined || !to || !amount) {
      return res.status(400).json({ error: 'from, to, amount are required' });
    }
    const { ethers } = require('ethers');
    const wallet = walletService.getWalletByIndex(parseInt(from));
    const tx = await wallet.sendTransaction({ to, value: ethers.parseEther(String(amount)) });
    const receipt = await tx.wait();
    res.json({ success: true, txHash: tx.hash, blockNumber: receipt.blockNumber, amount, status: 'success' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/wallet/wallet-count
router.get('/wallet-count', (req, res) => {
  const state = walletService.getState();
  res.json({ walletCount: state.walletCount });
});

// POST /api/wallet/wallet-count { count }
router.post('/wallet-count', (req, res) => {
  const { count } = req.body;
  if (!count || count < 1) return res.status(400).json({ error: 'Invalid count' });
  walletService.setState('walletCount', parseInt(count));
  res.json({ success: true, walletCount: parseInt(count) });
});

// GET /api/wallet/wallets
router.get('/wallets', (req, res) => {
  try {
    const wallets = walletService.getAllWallets();
    res.json(wallets.map(w => ({ index: w.index, address: w.address, isTransferWallet: w.isTransferWallet, siteCode: w.siteCode, buyerName: w.buyerName })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/wallet/transfer-wallet
router.get('/transfer-wallet', (req, res) => {
  res.json({ transferWalletIndex: walletService.getState().transferWalletIndex });
});

// POST /api/wallet/transfer-wallet { index }
router.post('/transfer-wallet', (req, res) => {
  const { index } = req.body;
  if (index === undefined) return res.status(400).json({ error: 'index is required' });
  walletService.setState('transferWalletIndex', parseInt(index));
  res.json({ success: true, transferWalletIndex: parseInt(index) });
});

// GET /api/wallet/generated-wallet-start
router.get('/generated-wallet-start', (req, res) => {
  res.json({ generatedWalletStartIndex: walletService.getState().generatedWalletStartIndex });
});

// POST /api/wallet/generated-wallet-start { index }
router.post('/generated-wallet-start', (req, res) => {
  const { index } = req.body;
  if (index === undefined) return res.status(400).json({ error: 'index is required' });
  walletService.setState('generatedWalletStartIndex', parseInt(index));
  res.json({ success: true, generatedWalletStartIndex: parseInt(index) });
});

// POST /api/wallet/restart-monitoring
router.post('/restart-monitoring', (req, res) => {
  walletService.stopMonitoring();
  walletService.startMonitoring();
  res.json({ success: true, message: 'Monitoring restarted' });
});

// GET /api/wallet/auto-transfer
router.get('/auto-transfer', (req, res) => {
  res.json({ autoTransferEnabled: walletService.getState().autoTransferEnabled });
});

// POST /api/wallet/auto-transfer { enabled: boolean }
router.post('/auto-transfer', (req, res) => {
  const { enabled } = req.body;
  if (enabled === undefined) return res.status(400).json({ error: 'enabled is required' });
  walletService.setState('autoTransferEnabled', Boolean(enabled));
  res.json({ success: true, autoTransferEnabled: Boolean(enabled) });
});

// GET /api/wallet/wallet-addresses
router.get('/wallet-addresses', (req, res) => {
  try {
    const wallets = walletService.getAllWallets();
    res.json(wallets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/wallet/assignments - buyer-wallet assignment list
router.get('/assignments', (req, res) => {
  try {
    const assignments = db.prepare('SELECT * FROM wallet_assignments ORDER BY id DESC').all();
    res.json(assignments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/wallet/state - full state
router.get('/state', (req, res) => {
  res.json(walletService.getState());
});

// GET /api/wallet/network-settings
router.get('/network-settings', (req, res) => {
  res.json(walletService.getNetworkSettings());
});

// POST /api/wallet/network-settings { bscRpcUrl, usdtContractAddress }
router.post('/network-settings', (req, res) => {
  try {
    const { bscRpcUrl, usdtContractAddress } = req.body;
    if (!bscRpcUrl && !usdtContractAddress) {
      return res.status(400).json({ error: 'At least one field required' });
    }
    const updated = walletService.updateNetworkSettings({ bscRpcUrl, usdtContractAddress });
    res.json({ success: true, ...updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/wallet/sweep-bnb — sweep all leftover BNB from generated wallets back to master
router.post('/sweep-bnb', async (req, res) => {
  try {
    const result = await walletService.sweepAllBnb();
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
