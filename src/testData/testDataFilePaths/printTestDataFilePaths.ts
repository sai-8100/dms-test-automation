import { resolveProjectPath } from "./projectPaths.js";

export const PRINT_TEST_DATA_FILE_PATHS = {
  metaData: resolveProjectPath("src/testData/printTestData/metaData.json"),
  workFlow: resolveProjectPath("src/testData/printTestData/workFlow.json"),
  usersData: resolveProjectPath("src/testData/printTestData/usersData.json"),
};
