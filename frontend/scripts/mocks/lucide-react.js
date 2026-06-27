const React = require("react");
const lucideMock = new Proxy({}, {
  get(target, prop) {
    if (prop === "__esModule") return true;
    if (prop === "default") return lucideMock;
    return function MockIcon(props) {
      return React.createElement("span", { "data-icon": String(prop) }, props.children);
    };
  }
});
module.exports = lucideMock;
