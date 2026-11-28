const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { mergeConfig } = require("@react-native/metro-config");

const defaultConfig = getDefaultConfig(__dirname);
const { assetExts, sourceExts } = defaultConfig.resolver;

// Web preview build only (`yarn web`): native-only modules are swapped for
// stand-ins so the UI can be rendered in a browser at arbitrary screen sizes
// (e.g. the iPhone Duo's folded and unfolded displays). Native builds are unaffected.
const WEB_STUB_DIR = path.resolve(__dirname, "web/stubs");
const WEB_MODULE_STUBS = {
  "@op-engineering/op-sqlite": "op-sqlite.js",
  "lottie-react-native": "component.js",
  "@shopify/react-native-skia": "component.js",
  "victory-native": "component.js",
  "react-native-zoom-view": "component.js",
  "react-native-color-matrix-image-filters": "component.js",
};
const WEB_GENERIC_STUB_PREFIXES = [
  "@react-native-firebase/",
  "@react-native-google-signin/",
  "@invertase/react-native-apple-authentication",
  "react-native-keychain",
  "rn-fetch-blob",
  "react-native-share",
  "react-native-haptic-feedback",
  "react-native-sha256",
  "reactotron-react-native",
  "reactotron-redux",
  "react-native-config",
  "@react-native-documents/picker",
  "expo-key-event",
  "expo-keep-awake",
];

function resolveWebStub(moduleName) {
  if (WEB_MODULE_STUBS[moduleName]) {
    return path.join(WEB_STUB_DIR, WEB_MODULE_STUBS[moduleName]);
  }
  if (WEB_GENERIC_STUB_PREFIXES.some((prefix) => moduleName === prefix || moduleName.startsWith(prefix))) {
    return path.join(WEB_STUB_DIR, "generic.js");
  }
  return null;
}

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  transformer: {
    babelTransformerPath: require.resolve("react-native-svg-transformer")
  },
  resolver: {
    assetExts: [...assetExts.filter((ext) => ext !== "svg"), "txt", "db"],
    sourceExts: [...sourceExts, "svg"],
    resolveRequest: (context, moduleName, platform) => {
      if (platform === "web") {
        const stub = resolveWebStub(moduleName);
        if (stub) {
          return { type: "sourceFile", filePath: stub };
        }
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  }
};

module.exports = mergeConfig(defaultConfig, config);
