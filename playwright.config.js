const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
    testDir: './tests',
    timeout: 90_000,
    retries: 0,
    workers: 1, // execução sequencial: mede performance real, sem concorrência distorcendo os números
    reporter: [['list']],
    use: {
        headless: true,
    },
});
