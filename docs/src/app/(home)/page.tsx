import Link from 'next/link'
import { HeroGraph } from './HeroGraph'

export default function HomePage() {
  return (
    <main className="home-main">
      <div
        className="home-grid"
        aria-hidden="true"
      />
      <section
        className="hero"
        aria-labelledby="hero-title"
      >
        <div className="hero-copy">
          <h1 id="hero-title">
            Line graphs for
            <br />
            React Native
          </h1>
          <p className="hero-description">
            Draw line graphs in React Native with Skia or TGFX, and in NitroUI
            with TGFX. Animated graphs morph the line to new points, and on
            React Native people can scrub through the points with a pan gesture.
            These docs cover 2.0, which is not released yet.
          </p>
          <div className="hero-actions">
            <Link
              className="button button-primary"
              href="/docs"
            >
              Get started <ArrowIcon />
            </Link>
            <Link
              className="button button-secondary"
              href="/api"
            >
              API reference <ArrowIcon />
            </Link>
          </div>
        </div>
        <HeroGraph />
      </section>
      <section
        className="home-links"
        aria-label="Explore react-native-graph"
      >
        <Link
          href="/docs/react-native"
          className="home-link"
        >
          <span className="home-link-number">React Native</span>
          <span className="home-link-title">
            Set up React Native <ArrowIcon />
          </span>
          <span className="home-link-description">
            Install react-native-graph or react-native-graph-tgfx and draw your
            first line graph.
          </span>
        </Link>
        <Link
          href="/docs/nitro-ui"
          className="home-link"
        >
          <span className="home-link-number">NitroUI</span>
          <span className="home-link-title">
            Set up NitroUI <ArrowIcon />
          </span>
          <span className="home-link-description">
            Install nitro-ui-graph and draw a static or animated line graph with
            TGFX.
          </span>
        </Link>
        <Link
          href="/docs/renderers"
          className="home-link"
        >
          <span className="home-link-number">Renderers</span>
          <span className="home-link-title">
            Choose Skia or TGFX <ArrowIcon />
          </span>
          <span className="home-link-description">
            Compare Expo Go and web support, native build requirements, and
            custom selection dots.
          </span>
        </Link>
        <Link
          href="/api"
          className="home-link"
        >
          <span className="home-link-number">API reference</span>
          <span className="home-link-title">
            Look up the props <ArrowIcon />
          </span>
          <span className="home-link-description">
            Find every prop and type of LineGraph and SelectionDot in each
            package.
          </span>
        </Link>
      </section>
    </main>
  )
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
    >
      <path
        d="M4 10h11m-4-4 4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
