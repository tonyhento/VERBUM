// A configuração do app fica em app.json. Aqui só entra o que vale para a versão web:
// ela é publicada em /app, porque a raiz do endereço é o site de apresentação (D-072).
module.exports = ({ config }) =>
  process.env.VERBUM_WEB
    ? { ...config, experiments: { ...config.experiments, baseUrl: '/app' } }
    : config;
