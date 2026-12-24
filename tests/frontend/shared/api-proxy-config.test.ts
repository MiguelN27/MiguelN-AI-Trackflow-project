import type { NextConfig } from "next";

const keys = [
  "API_PROXY_TARGET",
  "NEXT_PUBLIC_API_URL",
  "NEXT_PUBLIC_AUTH_API_URL",
  "NEXT_PUBLIC_TELEMETRY_ENDPOINT",
] as const;

function configWith(values: Partial<Record<(typeof keys)[number], string>>): NextConfig {
  const saved = keys.map((key) => process.env[key]);
  for (const key of keys) {
    if (values[key] === undefined) delete process.env[key];
    else process.env[key] = values[key];
  }
  try {
    let config!: NextConfig;
    jest.isolateModules(() => {
      config = require("@/next.config").default;
    });
    return config;
  } finally {
    keys.forEach((key, index) => {
      if (saved[index] === undefined) delete process.env[key];
      else process.env[key] = saved[index];
    });
  }
}

async function expectProxy(config: NextConfig, target: string): Promise<void> {
  expect(await config.rewrites?.()).toEqual([
    { source: "/backend/:path*", destination: `${target}/:path*` },
  ]);
  expect(config.env).toEqual(expect.objectContaining(
    "NEXT_PUBLIC_AUTH_API_URL" in (config.env ?? {})
      ? { NEXT_PUBLIC_AUTH_API_URL: "/backend" }
      : { NEXT_PUBLIC_API_URL: "/backend" },
  ));
}

describe("same-origin internal API routing", () => {
  it("works locally without environment settings or Docker DNS", async () => {
    await expectProxy(configWith({}), "http://127.0.0.1:8000");
  });

  it("accepts the Docker upstream without exposing its hostname to the browser", async () => {
    await expectProxy(configWith({ API_PROXY_TARGET: " http://api:8000/// " }), "http://api:8000");
  });

  it("keeps legacy absolute API settings as server-side upstreams", async () => {
    await expectProxy(configWith({
      NEXT_PUBLIC_API_URL: "https://identity.example.test/v1/",
      NEXT_PUBLIC_AUTH_API_URL: "https://identity.example.test/v1/",
    }), "https://identity.example.test/v1");
  });

  it("gives the server-only upstream precedence over legacy browser settings", async () => {
    await expectProxy(configWith({
      API_PROXY_TARGET: "http://api:8000",
      NEXT_PUBLIC_API_URL: "http://localhost:8000",
      NEXT_PUBLIC_AUTH_API_URL: "http://localhost:8000",
    }), "http://api:8000");
  });

  it("does not proxy back to itself when the public setting is /backend", async () => {
    await expectProxy(configWith({
      NEXT_PUBLIC_API_URL: "/backend",
      NEXT_PUBLIC_AUTH_API_URL: "/backend",
    }), "http://127.0.0.1:8000");
  });

  it("never overwrites the website's external candidate-records API", () => {
    const config = configWith({ NEXT_PUBLIC_API_URL: "https://records.example.test" });
    if ("NEXT_PUBLIC_AUTH_API_URL" in (config.env ?? {})) {
      expect(config.env).not.toHaveProperty("NEXT_PUBLIC_API_URL");
    }
  });

  it("proxies backoffice telemetry on the same API while preserving opt-out and external collectors", () => {
    const values = {
      NEXT_PUBLIC_API_URL: "http://localhost:8000",
      NEXT_PUBLIC_AUTH_API_URL: "http://localhost:8000",
    };
    const internal = configWith({
      ...values,
      NEXT_PUBLIC_TELEMETRY_ENDPOINT: "http://localhost:8000/telemetry/events",
    });
    if ("NEXT_PUBLIC_API_URL" in (internal.env ?? {})) {
      expect(internal.env?.NEXT_PUBLIC_TELEMETRY_ENDPOINT).toBe("/backend/telemetry/events");
      expect(configWith(values).env?.NEXT_PUBLIC_TELEMETRY_ENDPOINT).toBe("");
      expect(configWith({
        ...values,
        NEXT_PUBLIC_TELEMETRY_ENDPOINT: "https://telemetry.example.test/events",
      }).env?.NEXT_PUBLIC_TELEMETRY_ENDPOINT).toBe("https://telemetry.example.test/events");
    }
  });
});
