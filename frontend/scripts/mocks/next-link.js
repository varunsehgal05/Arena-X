const React = require("react");
function MockLink({ children, href }) {
  return React.createElement("a", { href }, children);
}
module.exports = {
  __esModule: true,
  default: MockLink,
  Link: MockLink
};
