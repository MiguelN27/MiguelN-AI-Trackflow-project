import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { StaffOnly } from "@/components/auth/StaffOnly";
import { FilmLayers, JourneyDefs, StationFrame } from "./JourneyWorld";
import { ParcelJourney } from "./ParcelJourney";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { BAND_WEIGHTS, stations, type BoardRow } from "./stations";
import styles from "./journey.module.css";

/*
 * Where each band's anchor lands in the film: the point where the parcel
 * rests at that station (see `holds` in ParcelJourney).
 */
function bandStyle(index: number): CSSProperties {
  const w = BAND_WEIGHTS[index];
  const room = `(${w} * var(--stage-h) - var(--board-h))`;
  const hold = index === 0 ? "0px" : index === BAND_WEIGHTS.length - 1 ? `calc(${room} * 0.55)` : `calc(${room} / 2)`;
  return { "--w": w, "--hold": hold } as CSSProperties;
}

function Tiles({ text }: { text: string }) {
  return (
    <span className={styles.tiles} aria-hidden="true">
      {Array.from(text).map((ch, i) =>
        ch === " " ? (
          <span key={i} className={styles.blank} />
        ) : (
          <span key={i} className={`flap ${styles.tile}`} style={{ "--i": i } as CSSProperties}>
            {ch}
          </span>
        ),
      )}
    </span>
  );
}

function TileRows({ rows }: { rows: BoardRow[] }) {
  return (
    <div className={styles.rows} aria-hidden="true">
      {rows.map((row) => (
        <div key={row.label} className={styles.row}>
          <Tiles text={row.tiles} />
          <span className={styles.rowLabel}>{row.label}</span>
        </div>
      ))}
    </div>
  );
}

type ListItem = { label: string; tiles: string };

/**
 * The board's list panel: one row per item, its tiles then its label. Tiles
 * that carry a figure are also read out; decorative tiles are not.
 */
function ListPanel({
  label,
  items,
  decorative = false,
  children,
}: {
  label: string;
  items: readonly ListItem[];
  decorative?: boolean;
  children?: ReactNode;
}) {
  return (
    <aside aria-label={label} className={styles.panel}>
      <dl className={styles.rows}>
        {items.map((item) => (
          <div key={item.label} className={styles.row}>
            <dt className={styles.rowLabel}>{item.label}</dt>
            <dd>
              <Tiles text={item.tiles} />
              {decorative ? null : <span className="sr-only">{item.tiles}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {children}
    </aside>
  );
}

const asItems = (metrics: readonly { label: string; value: string }[]): ListItem[] =>
  metrics.map((metric) => ({ label: metric.label, tiles: metric.value }));

function Actions({ primary, staff }: { primary: string; staff: string }) {
  return (
    <div className={styles.actions}>
      <Link href="#contact" className="btn-accent">
        {primary}
      </Link>
      {/* The candidate tracker is a staff tool: visitors and customers never see its door. */}
      <StaffOnly>
        <Link href="/candidates" className={`btn ${styles.ghost}`}>
          {staff}
        </Link>
      </StaffOnly>
    </div>
  );
}

function Pin({ children }: { children: ReactNode }) {
  return (
    <div className={styles.pin} data-pin="">
      <div className={styles.pinInner}>{children}</div>
    </div>
  );
}

function Rail({ label, stops }: { label: string; stops: { anchor: string; rail: string }[] }) {
  return (
    <nav aria-label={label} data-route-rail="" className={styles.rail}>
      <ol>
        {stops.map(({ anchor, rail }, i) => (
          <li key={anchor}>
            <a
              href={`#${anchor}`}
              className={styles.railLink}
              data-rail=""
              data-state={i === 0 ? "current" : "next"}
              aria-current={i === 0 ? "step" : undefined}
            >
              <span className={styles.dot} aria-hidden="true" />
              <span className={styles.railLabel}>{rail}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * The home page's hero: a parcel's journey from a Monterrey shelf to the
 * doorstep and back, told as a departures board over a drawn world. Scroll
 * moves the camera; every station's copy is ordinary HTML in reading order.
 */
export async function Journey() {
  const locale = await getLocale();
  const { home, nav } = await getMessages();
  const copy = home.journey;
  const { intro, services, finale } = stations(copy);
  return (
    <ParcelJourney key={locale}>
      <JourneyDefs />

      <div className={styles.stage} data-stage="">
        <div className={styles.board} data-board="" />
        <div className={styles.world} data-world="">
          <FilmLayers />
          <Rail label={copy.rail} stops={[intro, ...services, finale]} />
        </div>
      </div>

      <section
        id={intro.anchor}
        className={`${styles.band} ${styles.bandFirst}`}
        style={bandStyle(0)}
        data-band=""
        aria-labelledby="journey-intro-title"
      >
        <Pin>
          <div className={styles.copy}>
            <h1 id="journey-intro-title" className={styles.headline}>
              {intro.heading[0]} <span>{intro.heading[1]}</span>
            </h1>
            <p className={styles.lede}>{intro.body}</p>
            <Actions primary={copy.primaryAction} staff={copy.staffAction} />
          </div>
          <ListPanel label={intro.panel} items={asItems(intro.metrics)} />
        </Pin>
        <StationFrame station={0} />
      </section>

      <section id="services" className={styles.services} style={bandStyle(1)} aria-labelledby="services-title">
        {/* The section's heading, read before its stations; each station's board carries its own title. */}
        <h2 id="services-title" className="sr-only">
          {copy.servicesHeading}
        </h2>
        {services.map((service, k) => {
          const index = k + 1;
          return (
            <div key={service.anchor} id={service.anchor} className={styles.band} style={bandStyle(index)} data-band="">
              <Pin>
                <div className={styles.copy}>
                  <h3 className={styles.title}>{service.title}</h3>
                  <p className={styles.lede}>{service.description}</p>
                </div>
                {service.list ? (
                  <ListPanel label={service.list.label} items={service.list.rows} decorative />
                ) : (
                  <div className={`${styles.panel} ${styles.figure}`}>
                    {service.fact ? (
                      <dl>
                        <dt className={styles.term}>{service.fact.term}</dt>
                        <dd>
                          <span className="sr-only">{service.fact.detail}</span>
                          <TileRows rows={service.fact.rows} />
                        </dd>
                      </dl>
                    ) : null}
                  </div>
                )}
              </Pin>
              <StationFrame station={index} />
            </div>
          );
        })}
      </section>

      <section
        id={finale.anchor}
        className={styles.band}
        style={bandStyle(5)}
        data-band=""
        aria-labelledby="journey-finale-title"
      >
        <Pin>
          <div className={styles.copy}>
            <h2 id="journey-finale-title" className={styles.title}>
              {finale.heading}
            </h2>
            <p className={styles.lede}>{finale.body}</p>
            <Actions primary={copy.primaryAction} staff={copy.staffAction} />
          </div>
          <ListPanel label={finale.panel} items={asItems(finale.metrics)}>
            <p className={`${styles.motto} mt-5`}>{nav.subtitle}</p>
          </ListPanel>
        </Pin>
        <StationFrame station={5} />
      </section>
      <div className={styles.tail} aria-hidden="true" />
    </ParcelJourney>
  );
}
