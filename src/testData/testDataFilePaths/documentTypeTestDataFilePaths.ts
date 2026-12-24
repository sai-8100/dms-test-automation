import { resolveProjectPath } from "./projectPaths.js";

export const DOCUMENT_TYPE_TEST_DATA_FILE_PATHS = {
  metaData: resolveProjectPath(
    "src/testData/documentTypeTestData/metaData.json",
  ),
  workFlow: resolveProjectPath(
    "src/testData/documentTypeTestData/workFlow.json",
  ),
  usersData: resolveProjectPath(
    "src/testData/documentTypeTestData/usersData.json",
  ),
};
