module.exports = (api) => {
  const platform = api.caller((caller) => caller && caller.platform);
  return {
  presets: [
    ['babel-preset-expo', {
      decorators: {
        legacy: true,
      },
    }],
  ],
  plugins: [
    // Web preview only: Hermes runs `const` like `var`, so a few circular imports
    // that are harmless on device would throw TDZ errors in a browser.
    ...(platform === 'web' ? ['@babel/plugin-transform-block-scoping'] : []),
    [
      'module-resolver',
      {
        root: ['./src'],
        extensions: [
          '.ios.js',
          '.android.js',
          '.js',
          '.ts',
          '.tsx',
          '.json',
        ],
        alias: {
          '@assets': './assets',
          '@app': './src/application',
          '@actions': './src/actions',
          '@components': './src/components',
          '@app_constants': './src/app_constants.ts',
          '@data': './src/data',
          '@generated': './src/generated',
          '@icons': './src/icons',
          '@lib': './src/lib',
          '@navigation': './src/navigation',
          '@reducers': './src/reducers',
          '@styles': './src/styles',
        },
      },
    ],
  ],
};
};
