#! /usr/bin/env node
// @karatelabs/karate (npm) 寫死抓 io.karatelabs:karate-core:VERSION:all 這個 Maven classifier，
// 但 Karate v2 已經不發布 :all classifier 到 Maven Central，只在 GitHub Releases 提供 standalone jar。
// 這裡直接下載官方 standalone jar 來跑，不依賴那個已經跟不上 v2 的 npm wrapper。
const { existsSync, mkdirSync } = require('fs');
const { execFileSync } = require('child_process');
const path = require('path');

const KARATE_VERSION = '2.0.10';
const jarDir = path.join(__dirname, '.karate');
const jarPath = path.join(jarDir, `karate-${KARATE_VERSION}.jar`);
const jarUrl = `https://github.com/karatelabs/karate/releases/download/v${KARATE_VERSION}/karate-${KARATE_VERSION}.jar`;

if (!existsSync(jarPath)) {
  mkdirSync(jarDir, { recursive: true });
  console.log(`downloading ${jarUrl} ...`);
  execFileSync('curl', ['-fL', '-o', jarPath, jarUrl], { stdio: 'inherit' });
}

execFileSync('java', ['-jar', jarPath, 'tests'], { stdio: 'inherit', cwd: __dirname });
