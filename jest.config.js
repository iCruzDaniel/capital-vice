module.exports = {
  projects: [
    {
      displayName: 'core',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/src/core/__tests__/**/*.test.ts'],
      moduleNameMapper: {
        '^@core/(.*)$': '<rootDir>/src/core/$1',
      },
      transform: {
        '^.+\\.(ts|tsx)$': ['babel-jest', { configFile: './babel.config.js' }],
      },
    },
  ],
};
