CREATE DATABASE IF NOT EXISTS charity_blockchain;
USE charity_blockchain;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('donor','charity','admin') DEFAULT 'donor',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS campaigns (
  id INT AUTO_INCREMENT PRIMARY KEY,
  blockchain_id INT,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  target_eth DECIMAL(18,8) NOT NULL,
  beneficiary_wallet VARCHAR(100) NOT NULL,
  status ENUM('pending','active','closed') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS donations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  campaign_id INT NOT NULL,
  donor_wallet VARCHAR(100) NOT NULL,
  amount_eth DECIMAL(18,8) NOT NULL,
  tx_hash VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
);
