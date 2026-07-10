import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#dbe6ff",
          500: "#3b6ef5",
          600: "#2c57d4",
          700: "#2447b0",
        },
      },
    },
  },
  plugins: [],
};

export default config;
