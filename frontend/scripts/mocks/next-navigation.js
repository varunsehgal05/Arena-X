const React = require("react");
const routerMock = {
  push: (url) => console.log(`   [Router] Navigating to: ${url}`),
  back: () => console.log(`   [Router] Navigating back`),
  prefetch: () => {},
  replace: () => {},
};
module.exports = {
  __esModule: true,
  default: {
    useRouter: () => routerMock,
    useParams: () => ({ id: "t1" }),
    usePathname: () => "/dashboard",
  },
  useRouter: () => routerMock,
  useParams: () => ({ id: "t1" }),
  usePathname: () => "/dashboard",
};
