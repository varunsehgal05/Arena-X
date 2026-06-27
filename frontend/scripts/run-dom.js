const path = require("path");
const jiti = require("jiti")(__filename, {
  jsx: true,
  interopDefault: true,
  esmResolve: true,
  alias: {
    "@/components/layout/AppLayout": path.join(__dirname, "mocks/AppLayout.js"),
    "@/lib/useLiveData": path.join(__dirname, "mocks/useLiveData.js"),
    "@/lib/api": path.join(__dirname, "mocks/api.js"),
    "@": path.join(__dirname, ".."),
    "next/navigation": path.join(__dirname, "mocks/next-navigation.js"),
    "next/link": path.join(__dirname, "mocks/next-link.js"),
    "next/image": path.join(__dirname, "mocks/next-image.js"),
    "framer-motion": path.join(__dirname, "mocks/framer-motion.js"),
    "motion/react": path.join(__dirname, "mocks/framer-motion.js"),
    "lucide-react": path.join(__dirname, "mocks/lucide-react.js"),
    "cropperjs/dist/cropper.css": path.join(__dirname, "mocks/empty.js"),
    "cropperjs": path.join(__dirname, "mocks/cropperjs.js")
  }
});
jiti("./test-dom.ts");
