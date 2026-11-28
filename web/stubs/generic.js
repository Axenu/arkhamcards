// Generic no-op stand-in for native-only modules when rendering the app on web
// (used only by the web preview build, see metro.config.js).
// Any property access returns another stub, calling it returns a stub,
// and it is never treated as a thenable.
function makeStub(name) {
  const fn = function() {};
  return new Proxy(fn, {
    get(_target, prop) {
      if (prop === '__esModule') return true;
      if (prop === 'then') return undefined;
      if (prop === Symbol.toPrimitive) return () => '';
      if (prop === Symbol.iterator) return undefined;
      if (prop === '$$typeof') return undefined;
      if (prop === 'toString') return () => `[stub ${name}]`;
      if (prop === 'default') return stub;
      return makeStub(`${name}.${String(prop)}`);
    },
    apply() {
      return makeStub(`${name}()`);
    },
    construct() {
      return makeStub(`new ${name}`);
    },
  });
}
const stub = makeStub('native');
module.exports = stub;
