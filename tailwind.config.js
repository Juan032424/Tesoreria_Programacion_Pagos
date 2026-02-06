/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                brand: {
                    900: '#0a3d54', // Darkest blue (Logo text dark variant)
                    800: '#10597a', // Primary Brand Blue (DISCOL Text)
                    700: '#1676a1',
                    600: '#1d92c7',
                    500: '#2ab7ca', // Secondary Brand Cyan (Logo Icon)
                    400: '#5dd0e0',
                    50: '#f0f9fb', // Very light background tint
                }
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            boxShadow: {
                'soft': '0 2px 10px rgba(0, 0, 0, 0.03)',
                'card': '0 0 0 1px rgba(0,0,0,0.03), 0 1px 3px rgba(0,0,0,0.05)',
            }
        },
    },
    plugins: [],
}
