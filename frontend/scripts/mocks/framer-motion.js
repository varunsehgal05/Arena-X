const React = require("react");
const motionProxy = new Proxy(() => null, {
  get(target, prop) {
    if (prop === "custom") {
      return () => (props) => React.createElement("div", props);
    }
    return (props) => React.createElement(prop, props);
  },
});
module.exports = {
  __esModule: true,
  default: motionProxy,
  motion: motionProxy,
  AnimatePresence: ({ children }) => children,
};
