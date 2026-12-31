// Só a versão web usa este ajuste: o SQLite do navegador é um arquivo .wasm.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('wasm');
module.exports = config;
