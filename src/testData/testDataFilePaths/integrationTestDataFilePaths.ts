import { resolveProjectPath } from "./projectPaths.js";

export const INTEGRATION_TEST_DATA = {
  integrationData: resolveProjectPath(
    "src/testData/integrationData/integrationData.json",
  ),
  features: resolveProjectPath("src/testData/integrationData/features.json"),
};
