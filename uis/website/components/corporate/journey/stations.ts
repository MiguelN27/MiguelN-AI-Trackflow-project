import type { Messages } from "@/lib/i18n/messages";

export type BoardRow = { tiles: string; label: string };

type Service = {
  anchor: string;
  rail: string;
  title: string;
  description: string;
  fact?: { term: string; detail: string; rows: BoardRow[] };
  list?: { label: string; rows: BoardRow[] };
};

export const BAND_WEIGHTS = [1, 1.35, 1.35, 1.35, 1.35, 1.2] as const;

export function stations(copy: Messages["home"]["journey"]) {
  const intro = {
    ...copy.intro,
    anchor: "home",
    metrics: [
      { label: copy.intro.since, value: "2009" },
      { label: copy.intro.people, value: "130" },
      { label: copy.intro.services, value: "3" },
    ],
  };
  const services: Service[] = [
    {
      ...copy.services,
      anchor: "journey-our-services",
      list: {
        label: copy.services.panel,
        rows: [
          { tiles: copy.services.inTile, label: copy.services.inLabel },
          { tiles: copy.services.outTile, label: copy.services.outLabel },
          { tiles: copy.services.backTile, label: copy.services.backLabel },
        ],
      },
    },
    {
      ...copy.coverage,
      anchor: "journey-coverage",
      fact: {
        term: copy.coverage.panel,
        detail: copy.coverage.detail,
        rows: [
          { tiles: "2", label: copy.coverage.countries },
          { tiles: "2", label: copy.coverage.warehouses },
          { tiles: "8", label: copy.coverage.carriers },
        ],
      },
    },
    {
      ...copy.lastMile,
      anchor: "journey-last-mile",
      fact: {
        term: copy.lastMile.panel,
        detail: copy.lastMile.detail,
        rows: [
          { tiles: "3-5", label: copy.lastMile.standard },
          { tiles: "1-2", label: copy.lastMile.express },
        ],
      },
    },
    {
      ...copy.returns,
      anchor: "journey-returns",
      fact: {
        term: copy.returns.panel,
        detail: copy.returns.detail,
        rows: [{ tiles: "30", label: copy.returns.days }],
      },
    },
  ];
  const finale = {
    ...copy.finale,
    anchor: "journey-why",
    metrics: [
      { label: copy.finale.onTime, value: "90%" },
      { label: copy.finale.storage, value: "30" },
      { label: copy.finale.support, value: "24/7" },
    ],
  };
  return { intro, services, finale };
}
