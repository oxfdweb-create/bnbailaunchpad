
document.addEventListener('DOMContentLoaded', function () {
  // Toast notification
  const toast = document.getElementById('toast');
  let toastTimer;

  function showToast(message) {
    if (!toast) {
      alert(message);
      return;
    }

    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);

    toastTimer = setTimeout(function () {
      toast.classList.remove('show');
    }, 3000);
  }

  // Token preview
  const previewButton = document.getElementById('previewToken');

  if (previewButton) {
    previewButton.addEventListener('click', function () {
      const name = document.getElementById('tokenName')?.value.trim();
      const symbol = document.getElementById('tokenSymbol')?.value.trim();
      const supplyValue = document.getElementById('tokenSupply')?.value.trim();
      const output = document.getElementById('tokenPreview');

      if (!output) return;

      const supply = Number(supplyValue);

      if (
        !name ||
        !/^[a-zA-Z0-9]{2,11}$/.test(symbol) ||
        !/^\d+$/.test(supplyValue) ||
        !Number.isSafeInteger(supply) ||
        supply <= 0
      ) {
        output.textContent = 'Please enter valid token details.';
        return;
      }

      output.textContent =
        'Token: ' + name +
        ' (' + symbol.toUpperCase() + ')' +
        ' | Supply: ' + supply.toLocaleString('en-US');
    });
  }

  // Wallet connection
  const walletButton = document.getElementById('walletButton');
  const walletLabel = document.getElementById('walletLabel');
const disconnectButton = document.getElementById('disconnectButton');

  function shortAddress(address) {
    return address.slice(0, 6) + '...' + address.slice(-4);
  }

  // Read-only BNB balance
  async function updateWalletBalance(address) {
    const balanceElement = document.getElementById('walletBalance');
    if (!balanceElement) return;

    try {
      const balance = await window.ethereum.request({
        method: 'eth_getBalance',
        params: [address, 'latest']
      });

      const wei = BigInt(balance);
      const whole = wei / (10n ** 18n);
      const fraction = (wei % (10n ** 18n))
        .toString()
        .padStart(18, '0')
        .slice(0, 4);

      balanceElement.textContent = `${whole}.${fraction} BNB`;
      balanceElement.style.display = 'inline';
    } catch (error) {
      balanceElement.textContent = 'Balance unavailable';
      balanceElement.style.display = 'inline';
    }
  }

  // Refresh balance every 30 seconds
  let balanceRefreshTimer;

  function startBalanceRefresh(address) {
    if (balanceRefreshTimer) {
      clearInterval(balanceRefreshTimer);
    }

    updateWalletBalance(address);

    balanceRefreshTimer = setInterval(function () {
      updateWalletBalance(address);
    }, 30000);
  }

  // Connect wallet
  async function connectWallet() {
    if (!window.ethereum) {
      showToast('No wallet detected. Install MetaMask or another compatible wallet.');
      return;
    }

    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      if (!accounts || !accounts.length) return;

      const chainId = await window.ethereum.request({
        method: 'eth_chainId'
      });

      if (chainId !== '0x38') {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x38' }]
          });
        } catch (switchError) {
          if (switchError.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{
                chainId: '0x38',
                chainName: 'BNB Smart Chain',
                nativeCurrency: {
                  name: 'BNB',
                  symbol: 'BNB',
                  decimals: 18
                },
                rpcUrls: ['https://bsc-dataseed.binance.org/'],
                blockExplorerUrls: ['https://bscscan.com/']
              }]
            });
          } else {
            throw switchError;
          }
        }
      }

      if (walletLabel) {
        walletLabel.textContent = shortAddress(accounts[0]);
      }

      startBalanceRefresh(accounts[0]);
      walletButton?.classList.add('connected');
if (disconnectButton) {
  disconnectButton.style.display = 'inline-block';
}
      showToast('Wallet connected. No transaction was made.');

    } catch (error) {
      showToast(
        error?.message
          ? error.message.slice(0, 110)
          : 'Wallet connection was cancelled.'
      );
    }
  }

  if (walletButton) {
    walletButton.addEventListener('click', connectWallet);
  }
// Disconnect wallet from the website interface
if (disconnectButton) {
  disconnectButton.addEventListener('click', function () {
    if (balanceRefreshTimer) {
      clearInterval(balanceRefreshTimer);
      balanceRefreshTimer = null;
    }

    const balanceElement = document.getElementById('walletBalance');

    if (balanceElement) {
      balanceElement.textContent = '';
      balanceElement.style.display = 'none';
    }

    if (walletLabel) {
      walletLabel.textContent = 'Connect Wallet';
    }

    walletButton?.classList.remove('connected');
    disconnectButton.style.display = 'none';

    showToast('Wallet disconnected from website interface.');
  });
}
  // Detect wallet account changes
  if (window.ethereum) {
    window.ethereum.on?.('accountsChanged', function (accounts) {
      if (walletLabel) {
        walletLabel.textContent =
          accounts && accounts.length
            ? shortAddress(accounts[0])
            : 'Connect Wallet';
      }

      if (accounts && accounts.length) {
        startBalanceRefresh(accounts[0]);
      } else {
        if (balanceRefreshTimer) {
          clearInterval(balanceRefreshTimer);
          balanceRefreshTimer = null;
        }

        const balanceElement = document.getElementById('walletBalance');

        if (balanceElement) {
          balanceElement.textContent = '';
          balanceElement.style.display = 'none';
        }
      }

      walletButton?.classList.toggle(
        'connected',
        !!(accounts && accounts.length)
      );
    });
  }
if (disconnectButton) {
  disconnectButton.style.display =
    accounts && accounts.length ? 'inline-block' : 'none';
}
  // Detect network changes
  if (window.ethereum) {
    window.ethereum.on?.('chainChanged', async function (chainId) {
      const balanceElement = document.getElementById('walletBalance');

      if (chainId !== '0x38') {
        if (balanceRefreshTimer) {
          clearInterval(balanceRefreshTimer);
          balanceRefreshTimer = null;
        }

        if (balanceElement) {
          balanceElement.textContent = 'Switch to BNB Chain';
          balanceElement.style.display = 'inline';
        }

        return;
      }

      const accounts = await window.ethereum.request({
        method: 'eth_accounts'
      });

      if (accounts && accounts.length) {
        startBalanceRefresh(accounts[0]);
      }
    });
  }

  // Mobile navigation
  const menuButton = document.getElementById('menuButton');
  const mobileNav = document.getElementById('mobileNav');

  if (menuButton && mobileNav) {
    menuButton.addEventListener('click', function () {
      mobileNav.classList.toggle('open');
    });

    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.classList.remove('open');
      });
    });
  }

  // AI prompt suggestions
  document.querySelectorAll('[data-prompt]').forEach(function (button) {
    button.addEventListener('click', function () {
      const promptInput = document.getElementById('agentPrompt');

      if (!promptInput) return;

      promptInput.value = button.dataset.prompt;
      promptInput.focus();
    });
  });

  // Copy AI prompt
  const copyPromptButton = document.getElementById('copyPrompt');

  if (copyPromptButton) {
    copyPromptButton.addEventListener('click', async function () {
      const promptInput = document.getElementById('agentPrompt');
      const prompt = promptInput?.value.trim();

      if (!prompt) {
        showToast('Choose or write a prompt first.');
        return;
      }

      try {
        await navigator.clipboard.writeText(prompt);
        showToast('Prompt copied to clipboard.');
      } catch (error) {
        promptInput.select();
        showToast('Select the prompt and copy it manually.');
      }
    });
  }

  // Copy official token address
  const copyTokenButton = document.getElementById('copyTokenAddress');

  if (copyTokenButton) {
    copyTokenButton.addEventListener('click', async function () {
      const addressElement = document.getElementById('officialTokenAddress');
      const address = addressElement?.textContent.trim();

      if (!address) {
        showToast('Token address not found.');
        return;
      }

      try {
        await navigator.clipboard.writeText(address);
        showToast('Official token address copied.');
      } catch (error) {
        showToast('Copy unavailable. Press and hold the address to copy it.');
      }
    });
  }
});
