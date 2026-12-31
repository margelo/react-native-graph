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
            Draw a line from a list of points, move it to new points, and let
            people scrub through them with a finger. Version 2.0 adds several
            lines on one scale, grid lines, and support for NitroUI.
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
        aria-label="Explore graph"
      >
        <Link
          href="/docs/first-graph"
          className="home-link"
        >
          <span className="home-link-number">React Native and NitroUI</span>
          <span className="home-link-title">
            Draw your first graph <ArrowIcon />
          </span>
          <span className="home-link-description">
            Draw a static line graph, animate it, and add the pan gesture.
          </span>
        </Link>
        <Link
          href="/docs/guides/upgrade-to-v2"
          className="home-link"
        >
          <span className="home-link-number">From 1.x</span>
          <span className="home-link-title">
            Upgrade to 2.0 <ArrowIcon />
          </span>
          <span className="home-link-description">
            See what looks different in 2.0, and what it adds.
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
            Install nitro-ui-graph in a NitroUI app, and run the example app.
          </span>
        </Link>
        <Link
          href="/docs/react-native#choose-skia-or-tgfx"
          className="home-link"
        >
          <span className="home-link-number">React Native</span>
          <span className="home-link-title">
            Choose Skia or TGFX <ArrowIcon />
          </span>
          <span className="home-link-description">
            Compare the two graphics libraries that can draw the graph on React
            Native.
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
