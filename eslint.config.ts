import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import json from "@eslint/json";
import { defineConfig } from "eslint/config";

export default defineConfig([
    { 
        files: ["**/src/*.{js,mjs,cjs,ts,mts,cts}"], 
        ignores: ["**/node_modules/**", "**/dist/**", "**/*.json"],
        plugins: { js, tseslint}, 
        extends: ["js/recommended", "tseslint:recommended"], 
        languageOptions: {
            globals: globals.node,
        },
        rules: {
            "indent": ["error", 4],
            "linebreak-style": ["error", "unix"],
            "quotes": ["error", "double"],
            "semi": ["error", "always"],
            "no-unused-vars": ["warn", { "argsIgnorePattern": "^_" }],
            "eqeqeq": "off",
            "prefer-const": ["error", { ignoreReadBeforeAssign: true }],
        }
    }
   
]);