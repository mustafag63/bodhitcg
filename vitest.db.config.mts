import { mergeConfig } from "vitest/config";
import base from "./vitest.config.mts";

const config = mergeConfig(base, { test: { testTimeout: 20_000, hookTimeout: 20_000 } });
// Set directly, because merging would add to the list of unit tests.
config.test.include = ["tests/db/*.test.ts"];

export default config;
