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
            Draw line graphs in React Native with Skia. Animated graphs morph
            the line to new points, and people can scrub through the points with
            a pan gesture. The docs cover the released version, 1.5. Version
            2.0, not released yet, adds TGFX and NitroUI.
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
            <Link
              className="button button-secondary"
              href="/docs/2.0-next"
            >
              Preview 2.0 <ArrowIcon />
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
          href="/docs/first-graph"
          className="home-link"
        >
          <span className="home-link-number">React Native</span>
          <span className="home-link-title">
            Draw your first graph <ArrowIcon />
          </span>
          <span className="home-link-description">
            Draw a static line graph with react-native-graph 1.5, animate it,
            and add the pan gesture.
          </span>
        </Link>
        <Link
          href="/docs/props"
          className="home-link"
        >
          <span className="home-link-number">LineGraph props</span>
          <span className="home-link-title">
            Look up the props <ArrowIcon />
          </span>
          <span className="home-link-description">
            Find every prop of LineGraph with its type, its default, and whether
            it needs an animated graph.
          </span>
        </Link>
        <Link
          href="/docs/2.0-next/nitro-ui"
          className="home-link"
        >
          <span className="home-link-number">NitroUI, 2.0 preview</span>
          <span className="home-link-title">
            Set up NitroUI <ArrowIcon />
          </span>
          <span className="home-link-description">
            Install nitro-ui-graph and draw a static or animated line graph with
            TGFX.
          </span>
        </Link>
        <Link
          href="/docs/2.0-next/renderers"
          className="home-link"
        >
          <span className="home-link-number">Renderers, 2.0 preview</span>
          <span className="home-link-title">
            Choose Skia or TGFX <ArrowIcon />
          </span>
          <span className="home-link-description">
            Compare Expo Go and web support, native build requirements, and
            custom selection dots.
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
