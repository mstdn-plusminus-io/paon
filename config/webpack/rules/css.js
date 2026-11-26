const rspack = require('@rspack/core');

module.exports = {
  test: /\.s?css$/i,
  use: [
    rspack.CssExtractRspackPlugin.loader,
    {
      loader: 'css-loader',
      options: {
        sourceMap: true,
        importLoaders: 2,
      },
    },
    {
      loader: 'postcss-loader',
      options: {
        sourceMap: true,
      },
    },
    {
      loader: 'sass-loader',
      options: {
        implementation: require('sass'),
        sourceMap: true,
        sassOptions: {
          // Sass prepends a byte-order mark to compressed output that contains
          // non-ASCII characters. The CSS minimizer reads that mark as part of
          // the first rule and drops it, which removed Font Awesome's
          // `@font-face`.
          charset: false,
        },
      },
    },
  ],
};
