import { createDefaultPreset } from "ts-jest"

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import("jest").Config} **/
export default {
  testEnvironment: "node",
  transform: {
    ...tsJestTransformCfg,
  },
  moduleNameMapper: {
    "@app/(.*)": "<rootDir>/src/$1",
    "@data-sources/(.*)": "<rootDir>/src/data-sources/$1",
    "@services/(.*)": "<rootDir>/src/services/$1",
  }
};