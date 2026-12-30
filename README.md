# Frontend Mentor – Clipboard landing page

This is my solution to the [Clipboard landing page challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/clipboard-landing-page-5cc9bccd6c4c91111378ecb9). The project focuses on building a responsive, accessible landing page while preserving the original design.

## Screenshot

![Screenshot of the Clipboard landing page](./screenshot.png)

## Links

- [Live site](https://yehudahason.github.io/clipboard-landing-page/)
- [Frontend Mentor challenge](https://www.frontendmentor.io/challenges/clipboard-landing-page-5cc9bccd6c4c91111378ecb9)

## Built with

- Semantic HTML5
- CSS custom properties
- Flexbox and CSS Grid
- Mobile-first responsive design
- Node.js test runner
- Playwright and axe-core for browser and accessibility testing

## Accessibility

- Semantic landmarks and logical heading hierarchy
- Keyboard navigation, visible focus indicators, and a skip link
- Descriptive alternative text for meaningful images
- Improved text and focus indicator contrast
- Support for forced colors and reduced motion
- Accessible unavailable states for demonstration-only download buttons and links

## What I learned

- How to organize CSS using reusable design tokens and descriptive class names.
- How to build responsive layouts with Flexbox, Grid, and media queries.
- How to preserve an existing design while improving keyboard and screen-reader accessibility.
- How to calculate color contrast and apply accessible color choices.
- How to use Playwright and axe-core to test responsive layouts, keyboard navigation, and accessibility.
- How to keep a static website lightweight without requiring a JavaScript framework.

## Running locally

Open `index.html` in a browser, or use a local static server.

To install the testing dependencies:

```bash
npm ci
npx playwright install chromium
```

Run the tests:

```bash
npm test
npm run test:browser
```

The test suite covers color contrast, keyboard focus, semantic structure, responsive layouts, image loading, and automated WCAG A/AA accessibility checks.

## Author

Coded by **Yehuda Hason**.

- GitHub – [@yehudahason](https://github.com/yehudahason)
- Frontend Mentor – [@yehudahason](https://www.frontendmentor.io/profile/yehudahason)
