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
            people scrub through them with a finger. Version 2.0, now in alpha,
            adds several lines on one scale, grid lines, and support for
            NitroUI.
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
              href="/docs/2.0-alpha"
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
            Draw a static line graph, animate it, and add the pan gesture.
          </span>
        </Link>
        <Link
          href="/docs/using-the-graph"
          className="home-link"
        >
          <span className="home-link-number">LineGraph</span>
          <span className="home-link-title">
            Use the graph <ArrowIcon />
          </span>
          <span className="home-link-description">
            Size, style and animate the graph, and let users scrub through its
            points.
          </span>
        </Link>
        <Link
          href="/docs/2.0-alpha/nitro-ui"
          className="home-link"
        >
          <span className="home-link-number">NitroUI, 2.0 preview</span>
          <span className="home-link-title">
            Set up NitroUI <ArrowIcon />
          </span>
          <span className="home-link-description">
            Install nitro-ui-graph and draw a static or animated line graph.
          </span>
        </Link>
        <Link
          href="/docs/2.0-alpha/renderers"
          className="home-link"
        >
          <span className="home-link-number">React Native, 2.0 preview</span>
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
