module.exports = {
  content: [
    "./dashboard/*.html",
    "./dashboard/*.js",
    "./popup/*.html",
    "./popup/*.js",
    "./content/*.html",
    "./content/*.js",
    "./content/*.css"
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "primary-fixed-dim": "#adcbd6",
        "on-primary-fixed-variant": "#2e4b54",
        "primary-fixed": "#c9e8f3",
        "primary": "#15333c",
        "on-primary": "#ffffff",
        "on-primary-container": "#9ab9c3",
        "primary-container": "#2d4a53",
        "secondary": "#505f76",
        "on-secondary": "#ffffff",
        "secondary-container": "#d0e1fb",
        "on-secondary-container": "#54647a",
        "tertiary": "#442915",
        "on-tertiary": "#ffffff",
        "tertiary-container": "#5d3f29",
        "on-tertiary-container": "#d5ab8f",
        "background": "#f7f9fb",
        "on-background": "#191c1e",
        "surface": "#f7f9fb",
        "on-surface": "#191c1e",
        "surface-variant": "#e0e3e5",
        "on-surface-variant": "#42484a",
        "outline": "#72787b",
        "outline-variant": "#c1c7ca",
        "error": "#ba1a1a",
        "on-error": "#ffffff",
        "error-container": "#ffdad6",
        "on-error-container": "#93000a",
      },
      borderRadius: {
        "DEFAULT": "0.125rem",
        "lg": "0.25rem",
        "xl": "0.5rem",
        "full": "0.75rem"
      },
      spacing: {
        "xs": "4px",
        "container-max": "1200px",
        "unit": "4px",
        "xl": "40px",
        "sm": "8px",
        "xxl": "64px",
        "md": "16px",
        "margin-mobile": "16px",
        "gutter": "24px",
        "lg": "24px"
      },
      maxWidth: {
        "xs": "20rem",
        "sm": "24rem",
        "md": "28rem",
        "lg": "32rem",
        "xl": "36rem",
      },
      fontFamily: {
        "label-sm": ["JetBrains Mono"],
        "body-md": ["Inter"],
        "body-lg": ["Inter"],
        "display-lg": ["Hanken Grotesk"],
        "headline-md": ["Hanken Grotesk"],
        "headline-lg-mobile": ["Hanken Grotesk"],
        "headline-lg": ["Hanken Grotesk"]
      },
      fontSize: {
        "label-sm": ["12px", { "lineHeight": "16px", "letterSpacing": "0.05em", "fontWeight": "500" }],
        "body-md": ["16px", { "lineHeight": "24px", "fontWeight": "400" }],
        "body-lg": ["18px", { "lineHeight": "28px", "fontWeight": "400" }],
        "display-lg": ["48px", { "lineHeight": "56px", "letterSpacing": "-0.02em", "fontWeight": "700" }],
        "headline-md": ["24px", { "lineHeight": "32px", "fontWeight": "600" }],
        "headline-lg-mobile": ["28px", { "lineHeight": "36px", "fontWeight": "600" }],
        "headline-lg": ["32px", { "lineHeight": "40px", "letterSpacing": "-0.01em", "fontWeight": "600" }]
      }
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
}
