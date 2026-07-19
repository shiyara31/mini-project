const crypto = require('crypto');

// Simulate blockchain functionality
class BlockchainSimulator {
  constructor() {
    this.chain = [];
  }

  // Generate hash for blockchain entry
  generateHash(data) {
    const timestamp = Date.now();
    const dataString = JSON.stringify({ ...data, timestamp });
    return crypto
      .createHash('sha256')
      .update(dataString)
      .digest('hex');
  }

  // Add user to blockchain
  addUserToBlockchain(userData) {
    const blockHash = this.generateHash({
      type: 'USER_REGISTRATION',
      data: userData
    });

    const block = {
      blockHash,
      type: 'USER_REGISTRATION',
      data: userData,
      timestamp: Date.now(),
      previousHash: this.chain.length > 0 ? this.chain[this.chain.length - 1].blockHash : '0'
    };

    this.chain.push(block);
    console.log(`✅ User added to blockchain: ${blockHash}`);
    return blockHash;
  }

  // Add prescription to blockchain
  addPrescriptionToBlockchain(prescriptionData) {
    const blockHash = this.generateHash({
      type: 'PRESCRIPTION_CREATED',
      data: prescriptionData
    });

    const block = {
      blockHash,
      type: 'PRESCRIPTION_CREATED',
      data: prescriptionData,
      timestamp: Date.now(),
      previousHash: this.chain.length > 0 ? this.chain[this.chain.length - 1].blockHash : '0'
    };

    this.chain.push(block);
    console.log(`✅ Prescription added to blockchain: ${blockHash}`);
    return blockHash;
  }

  // Verify blockchain integrity
  verifyChain() {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      if (currentBlock.previousHash !== previousBlock.blockHash) {
        return false;
      }
    }
    return true;
  }

  // Get blockchain info
  getChainInfo() {
    return {
      length: this.chain.length,
      latestBlock: this.chain[this.chain.length - 1],
      isValid: this.verifyChain()
    };
  }
}

// Create singleton instance
const blockchain = new BlockchainSimulator();

module.exports = blockchain;