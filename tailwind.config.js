import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],

    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', ...defaultTheme.fontFamily.sans],
            },
            colors: {
                primary: '#006B2D',
                secondary: '#009B4D',
                accent: '#F5B700',
                background: '#F8FAFC',
                canvas: '#F8FAFC',
                card: '#FFFFFF',
                'unusida-text': '#1E293B',
                'unusida-border': '#E2E8F0',
                'unusida-green': '#006B2D',
                'unusida-green-dark': '#005423',
                'unusida-green-light': '#009B4D',
                'unusida-yellow': '#F5B700',
                'unusida-bg': '#F8FAFC',
            },
        },
    },

    plugins: [forms],
};
