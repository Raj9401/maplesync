import { beforeAll } from "vitest";

beforeAll(() => {
  (process.env as Record<string, string>).NODE_ENV = "test";
});
