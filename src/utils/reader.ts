import * as fs from "fs";
import path from "path";
import { INTEGRATION_TEST_DATA } from "../testData/testDataFilePaths/integrationTestDataFilePaths.js";

export interface IFilePaths {
  metaData: string;
  workFlow: string;
  usersData: string;
  integrationData?: string;
}

const integrationFilePath = path.join(
  path.dirname(INTEGRATION_TEST_DATA.integrationData),
  ".integrationMetaData.json",
);

export class Reader {
  public static readData<T>(filepath: string): T {
    if (filepath.trim() === "") throw new Error(`Received file path is empty`);
    return JSON.parse(fs.readFileSync(filepath, "utf-8"));
  }

  public static getData(filePaths: IFilePaths) {
    if (
      fs.existsSync(
        path.join(path.dirname(filePaths.workFlow), ".workFlow.json"),
      )
    ) {
      return {
        metaData: this.readData(
          path.join(path.dirname(filePaths.metaData), ".metaData.json"),
        ),
        workFlow: this.readData(
          path.join(path.dirname(filePaths.workFlow), ".workFlow.json"),
        ),
        usersData: this.readData(
          path.join(path.dirname(filePaths.usersData), ".usersData.json"),
        ),
        integrationData: fs.existsSync(integrationFilePath)
          ? this.readData(integrationFilePath)
          : undefined,
      };
    } else {
      const metaData = this.readData(filePaths.metaData);
      const workFlow = this.readData(filePaths.workFlow);

      if (!workFlow || !Array.isArray(workFlow) || workFlow.length === 0)
        throw new Error(`Workflow didn't contain workflowsteps`);
      if (!metaData) throw new Error(`Received metadata is empty`);

      return {
        metaData: this.readData(filePaths.metaData),
        workFlow: this.readData(filePaths.workFlow),
        integrationData: fs.existsSync(integrationFilePath)
          ? this.readData(integrationFilePath)
          : undefined,
      };
    }
  }
}
