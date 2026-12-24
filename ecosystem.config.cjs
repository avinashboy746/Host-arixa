module.exports = {
  apps: [
    {
      name: "oa-panel",
      script: "./dist/server.cjs",
      instances: 1,
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: "production",
        PORT: 6767,
      },
    },
  ],
};
