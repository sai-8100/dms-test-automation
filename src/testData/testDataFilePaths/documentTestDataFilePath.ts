import { resolveProjectPath } from "./projectPaths.js";

export const DOCUMENT_TEST_DATA_FILE_PATHS = {
  metaData: resolveProjectPath("src/testData/documentTestData/metaData.json"),
  workFlow: resolveProjectPath("src/testData/documentTestData/workFlow.json"),
  usersData: resolveProjectPath("src/testData/documentTestData/usersData.json"),
};
