const React = require("react");
function MockAppLayout({ children }) {
  return React.createElement("div", { id: "app-layout-root" }, children);
}
module.exports = {
  __esModule: true,
  default: MockAppLayout,
  AppLayout: MockAppLayout
};
