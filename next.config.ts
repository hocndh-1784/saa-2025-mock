import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

// One kudos image may be 5,242,880 bytes (validate-image-file.ts) and travels to
// the upload action as form data. 6 MB leaves room for the form's own bytes and
// is the limit of every server action, since Next.js has no limit per action.
const nextConfig: NextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default withNextIntl(nextConfig);
