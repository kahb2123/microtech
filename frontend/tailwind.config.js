/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#176F8A",
        secondary: "#12586D",
        "primary-tint": "#E7F7FA",
        "primary-hover": "#12586D",
        dark: "#2B2B2B",
        "sidebar-bg": "#1E293B",
        "page-bg": "#E8F9FF",
        white: "#FFFFFF",
        light: "#E8F9FF",
        card: "#FFFFFF",
        highlight: "#176F8A",
        "text-primary": "#1E293B",
        "text-secondary": "#64748B",
        "text-on-dark": "#F8FAFC",
        border: "#E2E8F0",
        success: "#10B981",
        "success-bg": "#ECFDF5",
        warning: "#F59E0B",
        "warning-bg": "#FFFBEB",
        danger: "#EF4444",
        "danger-bg": "#FEF2F2",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      animation: {
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
}
