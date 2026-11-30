import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{ts,tsx}'], theme: { extend: { colors: { ink: '#23352b', moss: '#3f684b', fern: '#6f9b65', cream: '#f7f5ed', gold: '#e8b758', clay: '#bb7656' }, boxShadow: { soft: '0 18px 50px rgba(35,53,43,.08)' } } }, plugins: [] };
export default config;
