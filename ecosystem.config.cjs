// http://localhost:8095 (8080 and 8081 are taken by other local projects)
module.exports = {
  apps: [
    {
      name: 'linux-victoria-website',
      script: 'npm',
      args: 'start -- --port=8095',
      cwd: __dirname,
    },
  ],
};
