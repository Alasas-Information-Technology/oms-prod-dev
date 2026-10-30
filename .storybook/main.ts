import type { StorybookConfig } from "@storybook/react";

const config: StorybookConfig = {
  framework: "@storybook/react",
  stories: [
    "../components/oms/employees/form-kit/**/*.stories.*",
    "../components/oms/employees/form-kit/**/*.mdx",
  ],
  addons: [
    "@storybook/addon-links",
    "@storybook/addon-essentials",
    "@storybook/addon-interactions",
  ],
  docs: {
    autodocs: true,
  },
};

export default config;
export type { StorybookConfig };