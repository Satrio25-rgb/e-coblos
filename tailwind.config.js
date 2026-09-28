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
                sans: ['Figtree', ...defaultTheme.fontFamily.sans],
            },
            colors: {
                'unusida-green': '#125b34',
                'unusida-green-dark': '#0d4225',
                'unusida-green-light': '#1a7a46',
                'unusida-yellow': '#f5a00b',
                'unusida-bg': '#f1f5f9',
            },
        },
    },

    plugins: [forms],
};
