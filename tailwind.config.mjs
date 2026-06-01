/** @type {import('tailwindcss').Config} */
export default {
    content: [
      "./src/renderer/index.html",
      "./src/renderer/src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                "surface-variant": "#353534",
                "tertiary": "#4cd7f6",
                "tertiary-fixed": "#acedff",
                "background": "#131313",
                "surface-container": "#201f1f",
                "surface": "#131313",
                "error-container": "#93000a",
                "tertiary-fixed-dim": "#4cd7f6",
                "on-error-container": "#ffdad6",
                "surface-dim": "#131313",
                "surface-bright": "#393939",
                "on-surface-variant": "#c7c4d8",
                "surface-container-low": "#1c1b1b",
                "on-primary": "#1d00a5",
                "on-error": "#690005",
                "primary-container": "#4f46e5",
                "on-secondary-fixed": "#07006c",
                "secondary-fixed-dim": "#c0c1ff",
                "on-primary-container": "#dad7ff",
                "inverse-primary": "#4d44e3",
                "secondary-fixed": "#e1e0ff",
                "tertiary-container": "#006a7c",
                "primary": "#c3c0ff",
                "surface-container-highest": "#353534",
                "on-tertiary-fixed-variant": "#004e5c",
                "on-primary-fixed-variant": "#3323cc",
                "secondary-container": "#3131c0",
                "on-tertiary-container": "#93e8ff",
                "surface-tint": "#c3c0ff",
                "on-primary-fixed": "#0f0069",
                "outline": "#918fa1",
                "primary-fixed-dim": "#c3c0ff",
                "on-secondary-container": "#b0b2ff",
                "primary-fixed": "#e2dfff",
                "on-tertiary-fixed": "#001f26",
                "outline-variant": "#464555",
                "surface-container-lowest": "#0e0e0e",
                "inverse-on-surface": "#313030",
                "error": "#ffb4ab",
                "secondary": "#c0c1ff",
                "surface-container-high": "#2a2a2a",
                "on-surface": "#e5e2e1",
                "on-tertiary": "#003640",
                "on-secondary": "#1000a9",
                "on-background": "#e5e2e1",
                "on-secondary-fixed-variant": "#2f2ebe",
                "inverse-surface": "#e5e2e1"
            },
            borderRadius: {
                "DEFAULT": "0.125rem",
                "lg": "0.25rem",
                "xl": "0.5rem",
                "full": "0.75rem"
            },
            spacing: {
                "container-padding": "24px",
                "edge-margin": "12px",
                "unit": "4px",
                "gutter": "16px",
                "sidebar-width": "260px"
            },
            fontFamily: {
                "title-sm": ["Inter", "sans-serif"],
                "display-lg": ["Inter", "sans-serif"],
                "headline-md": ["Inter", "sans-serif"],
                "body-md": ["Inter", "sans-serif"],
                "label-sm": ["Inter", "sans-serif"],
                "code-terminal": ["JetBrains Mono", "monospace"]
            },
            fontSize: {
                "title-sm": ["16px", { lineHeight: "24px", fontWeight: "600" }],
                "display-lg": ["32px", { lineHeight: "40px", letterSpacing: "-0.02em", fontWeight: "700" }],
                "headline-md": ["24px", { lineHeight: "32px", fontWeight: "600" }],
                "body-md": ["14px", { lineHeight: "20px", fontWeight: "400" }],
                "label-sm": ["12px", { lineHeight: "16px", fontWeight: "500" }],
                "code-terminal": ["13px", { lineHeight: "18px", fontWeight: "400" }]
            }
        }
    },
    plugins: [
        require('@tailwindcss/container-queries'),
    ],
}
