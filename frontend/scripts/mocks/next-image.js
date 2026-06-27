const React = require("react");
function MockImage({ src, alt, ...props }) {
  return React.createElement("img", { src, alt, ...props });
}
module.exports = {
  __esModule: true,
  default: MockImage,
  Image: MockImage
};
