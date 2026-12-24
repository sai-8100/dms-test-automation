import { fileURLToPath } from "node:url";

const projectRootUrl = new URL("../../../", import.meta.url);

export function resolveProjectPath(relativePath: string): string {
  return fileURLToPath(new URL(relativePath, projectRootUrl));
}

export const EMPLOYEE_DIRECTORY_FILE_PATH = resolveProjectPath(
  "documents/employeeDirectory.json",
);
