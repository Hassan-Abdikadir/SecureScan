/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Outfit', 'Inter', 'Segoe UI', 'Tahoma', 'Geneva', 'Verdana', 'Arial', 'sans-serif'],
        sans: ['Inter', 'Outfit', 'Segoe UI', 'Arial', 'Tahoma', 'Geneva', 'Verdana', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'SF Mono', 'Consolas', 'Courier New', 'monospace'],
        serif: ['Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
