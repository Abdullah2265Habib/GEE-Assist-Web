import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import type { SelectedArea } from "../components/globe/Globe";
import CopyButton from "../components/CopyButton";
import EarthLoader from "../components/loader/EarthLoader";
import { DATASETS, DATASET_CATEGORIES } from "../data/datasets";
import { ANALYSIS_INFO } from "../data/analyses";

const FORMULAS_IN_APP = 79;
import { DOWNLOAD_URL } from "../config";
import { NewStrip } from "../components/newpages/NewLayout";

const Globe = lazy(() => import("../components/globe/Globe"));
const Terminal = lazy(() => import("../components/terminal/Terminal"));
const OrbitStory = lazy(() => import("../components/story/OrbitStory"));

const fmt = (n: number) => n.toFixed(2);

function AreaReadout({ area }: { area: SelectedArea | null }) {
  if (!area) {
    return (
      <p className="area-readout is-empty">
        Select a country on the globe. GEE-Assist takes an area like this as a rectangle, a circle, a drawn polygon or a
        GeoJSON file.
      </p>
    );
  }
  const [w, s, e, n] = area.bbox;
  const crosses = w > e;
  const cmd = `form aoi bbox ${fmt(w)} ${fmt(s)} ${fmt(e)} ${fmt(n)}`;
  return (
    <div className="area-readout" aria-live="polite">
      <p className="area-name">{area.name}</p>
      {crosses ? (
        <p className="area-note">
          {area.name} crosses the 180° meridian, so one rectangle cannot hold it. In the app you would import its outline
          as GeoJSON instead.
        </p>
      ) : (
        <>
          <div className="area-cmd">
            <code>{cmd}</code>
            <CopyButton text={cmd} />
          </div>
          <p className="area-note">Typed into gkonsol, this sets the area of the parameter form.</p>
        </>
      )}
    </div>
  );
}

/** The problem, and what GEE-Assist does that the Earth Engine Code Editor and other tools don't. */
const WHY = [
  {
    old: "Earth Engine is a code editor.",
    title: "No code, ever",
    body: "Describe the data in plain words, fill a form, or type a command. GEE-Assist understands places, dates, datasets and analyses — so you never write a line of JavaScript or Python.",
  },
  {
    old: "Exports cap at 48 MB and land in Google Drive.",
    title: "Data on your disk, not the cloud",
    body: "GEE-Assist splits the request into chunks, fetches eight at a time, retries, merges and resumes after a restart — straight into your project folder. A whole city fits, not just a tile.",
  },
  {
    old: "Analysis runs on a shared cloud quota.",
    title: "Analysis on your own machine",
    body: "The 79 indices and methods run on your NVIDIA GPU, or the CPU, with no quota and no queue. Your imagery never leaves your computer.",
  },
  {
    old: "Other tools stop at a GeoTIFF.",
    title: "An answer, not just a raster",
    body: "GEE-Assist asks the AI to read the result and explain what it shows, then writes it up as an A4 PDF report — pictures, colour bars and tables — all kept in one project.",
  },
];

/** Comparison with the usual ways people get data and results out of Earth Engine. */
const COMPARE_COLS = ["GEE-Assist", "Earth Engine Code Editor", "geemap (Python)", "QGIS + GEE plugin"];

type Mark = "yes" | "no" | "part";
const COMPARE_ROWS: { feature: string; cells: { m: Mark; t?: string }[] }[] = [
  { feature: "No coding required", cells: [{ m: "yes" }, { m: "no", t: "JavaScript" }, { m: "no", t: "Python" }, { m: "part", t: "setup" }] },
  { feature: "Plain-language requests", cells: [{ m: "yes" }, { m: "no" }, { m: "no" }, { m: "no" }] },
  { feature: "Large areas to disk, resumable", cells: [{ m: "yes" }, { m: "no", t: "48 MB · Drive" }, { m: "part", t: "scripted" }, { m: "part" }] },
  { feature: "Analysis on your own GPU / CPU", cells: [{ m: "yes" }, { m: "no", t: "cloud only" }, { m: "part", t: "you code it" }, { m: "yes" }] },
  { feature: "AI explanation of the result", cells: [{ m: "yes" }, { m: "no" }, { m: "no" }, { m: "no" }] },
  { feature: "One-click PDF report", cells: [{ m: "yes" }, { m: "no" }, { m: "no" }, { m: "part", t: "manual" }] },
  { feature: "Packaged Windows app", cells: [{ m: "yes" }, { m: "no", t: "web" }, { m: "no", t: "notebook" }, { m: "yes" }] },
  { feature: "Free & open source", cells: [{ m: "yes", t: "GPLv3" }, { m: "part", t: "free" }, { m: "yes" }, { m: "yes" }] },
];

const MARK_LABEL: Record<Mark, string> = { yes: "Yes", no: "No", part: "Partly" };
const MARK_GLYPH: Record<Mark, string> = { yes: "✓", no: "✕", part: "~" };

function CmpMark({ m, t }: { m: Mark; t?: string }) {
  return (
    <span className={`cmp-mark cmp-${m}`}>
      <span aria-hidden="true">{MARK_GLYPH[m]}</span>
      <span className="visually-hidden">{MARK_LABEL[m]}</span>
      {t && <span className="cmp-note">{t}</span>}
    </span>
  );
}

const STEPS = [
  {
    title: "Describe what you need",
    body: "Write a request such as “NDVI of Lahore for summer 2024 from Sentinel-2”. The AI, together with GEE-Assist's own recogniser for places, dates, datasets and analyses, fills the parameter form. If the request is unclear, it asks you a question instead of guessing.",
  },
  {
    title: "Check the parameter form",
    body: "Dataset, bands, pixel size, cloud cover, composite, dates, area and projection are all on one form. Each value is checked against what the chosen dataset supports, so you cannot ask Landsat 5 for 2020. The form only says what to download; analyses come afterwards.",
  },
  {
    title: "Download the GeoTIFF",
    body: "The request is split into 500 MB chunks and fetched as small requests, eight at a time, well under Earth Engine's 48 MB limit. Chunks are merged as they arrive, into the open project's downloads folder. Pause, close the app, and pick up where it stopped.",
  },
  {
    title: "Analyse it",
    body: "Choose water, vegetation, land surface temperature or land cover, and the processes the dataset can run. It runs on your NVIDIA GPU when there is one, otherwise on the CPU, and the result is saved only when you ask.",
  },
  {
    title: "Ask the AI to explain it",
    body: "The AI is sent the result GeoTIFF, a picture of every layer and all the metadata, and explains the result in plain words. The explanation is kept in the project.",
  },
  {
    title: "Hand in a PDF report",
    body: "One click turns an explanation into an A4 PDF with the result's pictures, colour bars, headings and tables. Export a copy anywhere.",
  },
];

const DEMO = ["ask NDVI of Lahore for summer 2024 from Sentinel-2", "form estimate", "form submit", "download start"];

export default function Home() {
  const [area, setArea] = useState<SelectedArea | null>(null);
  const yearsBack = new Date().getFullYear() - 1950;

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>
              Satellite answers, <span className="hero-accent">without writing code</span>.
            </h1>
            <p className="lede">
              Tracking floods, crop health, urban heat or land change shouldn't require a programmer. Getting usable
              imagery from Google Earth Engine normally means writing scripts, working around small export limits and
              stitching raw map files by hand. GEE-Assist turns that whole workflow into one plain-English request on
              Windows: it downloads the full area to your PC, runs the analysis locally, and hands you a ready-to-share
              PDF report.
            </p>
            <div className="btn-row">
              <a className="btn btn-primary btn-lg" href={DOWNLOAD_URL}>
                Download for Windows
              </a>
              <Link className="btn btn-secondary btn-lg" to="/terminal">
                Try it in your browser
              </Link>
            </div>
            <dl className="hero-facts">
              <div>
                <dt>Datasets</dt>
                <dd>{DATASETS.length}</dd>
              </div>
              <div>
                <dt>Years of imagery</dt>
                <dd>{yearsBack}</dd>
              </div>
              <div>
                <dt>Finest pixel</dt>
                <dd>10 m</dd>
              </div>
            </dl>
          </div>
          <div className="hero-globe">
            <Suspense
              fallback={
                <div className="globe-placeholder">
                  <EarthLoader label="Loading the globe" detail="Fetching the world map" />
                </div>
              }
            >
              <Globe onSelect={setArea} />
            </Suspense>
            <AreaReadout area={area} />
          </div>
        </div>
      </section>

      <section className="section why-section" aria-labelledby="why-title">
        <div className="container">
          <div className="section-intro why-intro">
            <p className="why-eyebrow">The problem &amp; what makes GEE-Assist different</p>
            <h2 id="why-title">Earth Engine holds the data. Getting it out is the hard part.</h2>
            <p className="lede">
              Google Earth Engine gives free access to decades of satellite imagery, but getting a single city out means
              learning JavaScript or Python, working around a 48&nbsp;MB export cap, stitching tiles by hand, and
              waiting on cloud quotas. GEE-Assist replaces that entire workflow with one desktop app.
            </p>
          </div>
          <div className="why-grid">
            {WHY.map((item) => (
              <article key={item.title} className="why-card">
                <p className="why-old">{item.old}</p>
                <h3>{item.title}</h3>
                <p className="why-body">{item.body}</p>
              </article>
            ))}
          </div>

          <div className="compare-block">
            <h3 className="compare-title">The same job, done four ways</h3>
            <p className="compare-sub">
              Getting imagery out of Earth Engine and into a finished result — compared with the tools people use today.
            </p>
            <div className="compare-wrap" role="region" aria-label="Feature comparison" tabIndex={0}>
              <table className="compare">
                <thead>
                  <tr>
                    <th scope="col">Capability</th>
                    {COMPARE_COLS.map((c, i) => (
                      <th scope="col" key={c} className={i === 0 ? "is-us" : ""}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE_ROWS.map((row) => (
                    <tr key={row.feature}>
                      <th scope="row">{row.feature}</th>
                      {row.cells.map((cell, i) => (
                        <td key={i} className={i === 0 ? "is-us" : ""}>
                          <CmpMark m={cell.m} t={cell.t} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="compare-foot">
              Comparisons reflect each tool's out-of-the-box workflow. Earth Engine, geemap and QGIS are capable tools in
              their own right — GEE-Assist just removes the code, the quotas and the glue work in between.
            </p>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="story-placeholder">
            <EarthLoader className="earth-loader-dark" label="Loading the story" detail="Preparing the orbit scenes" />
          </div>
        }
      >
        <OrbitStory />
      </Suspense>

      <section className="section">
        <div className="container">
          <div className="section-intro">
            <h2>From a sentence to a report</h2>
            <p className="lede">
              Every request goes through the same steps, whether you type, click or use the terminal, and everything it
              makes is kept in one project folder.
            </p>
          </div>
          <ol className="steps">
            {STEPS.map((s) => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section band-dark">
        <div className="container split">
          <div>
            <h2>Everything the window does, you can also type</h2>
            <p>
              gkonsol is a terminal built into GEE-Assist, docked under the page like the one in VS Code. It fills the
              same parameter form, starts the same downloads and checks your Earth Engine set-up step by step.
            </p>
            <p>This one runs in your browser. Watch a request run, then type your own.</p>
            <Link className="btn btn-secondary" to="/terminal">
              Open the full terminal and command list
            </Link>
          </div>
          <Suspense fallback={<div className="term-placeholder" />}>
            <Terminal script={DEMO} height={340} />
          </Suspense>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-intro">
            <h2>Fifteen datasets, chosen for what they can answer</h2>
            <p className="lede">
              Optical, radar, temperature, land cover and surface water. Each dataset lists only the analyses its bands
              can compute.
            </p>
          </div>
          <div className="category-list">
            {DATASET_CATEGORIES.map((cat) => {
              const items = DATASETS.filter((d) => d.category === cat);
              return (
                <div key={cat} className="category">
                  <h3>{cat}</h3>
                  <ul>
                    {items.map((d) => (
                      <li key={d.key}>
                        <span>{d.name}</span>
                        <span className="res">{d.scale >= 1000 ? `${(d.scale / 1000).toFixed(d.scale % 1000 ? 1 : 0)} km` : `${d.scale} m`}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <p className="more-link">
            <Link to="/datasets">Compare dates, resolution and analyses for every dataset</Link>
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-intro">
            <h2>Four analyses, on your own computer</h2>
            <p className="lede">
              Open a finished download or any GeoTIFF, pick an analysis and its processes. {FORMULAS_IN_APP} indices and
              methods, and only those your dataset's bands can compute are offered.
            </p>
          </div>
          <dl className="analyses">
            {ANALYSIS_INFO.map((a) => (
              <div key={a.key}>
                <dt>{a.label}</dt>
                <dd>
                  {a.subtypes.map((sub) => (
                    <span key={sub} className="pill">
                      {sub}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <NewStrip
        title="Everything the app does now"
        intro="A GeoTIFF viewer, AI explanations and PDF reports. Each has its own chapter on the Features page."
      />

      <section className="section cta">
        <div className="container cta-inner">
          <h2>Get the app, then tell us what to build next</h2>
          <p className="lede">
            GEE-Assist is free and open source. Sign in to rate it, report a bug or suggest a feature, and follow what
            happens to your suggestion.
          </p>
          <div className="btn-row">
            <Link className="btn btn-primary btn-lg" to="/download">
              Download and set up
            </Link>
            <Link className="btn btn-secondary btn-lg" to="/community">
              Rate or suggest a feature
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
