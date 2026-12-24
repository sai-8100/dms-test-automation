import { resolveProjectPath } from "./projectPaths.js";

export const TEMPLATE_TEST_DATA_FILE_PATHS = {
  metaData: resolveProjectPath("src/testData/templateTestData/metaData.json"),
  workFlow: resolveProjectPath("src/testData/templateTestData/workFlow.json"),
  usersData: resolveProjectPath("src/testData/templateTestData/usersData.json"),
};
