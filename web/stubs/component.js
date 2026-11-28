// Web preview stand-in for native-only view modules: renders children (if any).
const React = require('react');
const { View } = require('react-native');

function StubView(props) {
  return React.createElement(View, { style: props.style }, props.children);
}
const handler = {
  get(_t, prop) {
    if (prop === '__esModule') return true;
    if (prop === 'then') return undefined;
    return StubView;
  },
};
module.exports = new Proxy({}, handler);
