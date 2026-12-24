import {
  expect,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test";
import fs from "fs";
import path from "path";
import { type Bootstrap, type TFeature } from "../../bootstrap/bootstrap.js";
import { DOCUMENT_TEST_DATA_FILE_PATHS } from "../../testData/testDataFilePaths/documentTestDataFilePath.js";

import { DOCUMENT_TYPE_TEST_DATA_FILE_PATHS } from "../../testData/testDataFilePaths/documentTypeTestDataFilePaths.js";
import { INTEGRATION_TEST_DATA } from "../../testData/testDataFilePaths/integrationTestDataFilePaths.js";
import { EMPLOYEE_DIRECTORY_FILE_PATH } from "../../testData/testDataFilePaths/projectPaths.js";
import { TEMPLATE_TEST_DATA_FILE_PATHS } from "../../testData/testDataFilePaths/templateTestDataFilePath.js";
import { UserManager, type IWorkflowStep } from "../../utils/userManager.js";

import "dotenv/config";
import { PRINT_TEST_DATA_FILE_PATHS } from "../../testData/testDataFilePaths/printTestDataFilePaths.js";

const testDataFilePathsObj = {
  Document: DOCUMENT_TEST_DATA_FILE_PATHS,
  "Document Type": DOCUMENT_TYPE_TEST_DATA_FILE_PATHS,
  Template: TEMPLATE_TEST_DATA_FILE_PATHS,
  Print: PRINT_TEST_DATA_FILE_PATHS,
};

const pendingWorkflowDataPath = {
  workFlow: ".workFlow.json",
  metaData: ".metaData.json",
  usersData: ".usersData.json",
  features: ".features.json",
};

export class SharedActions {
  static async maximizeBrowser(page: Page): Promise<void> {
    const client = await page.context().newCDPSession(page);
    try {
      const { windowId } = await client.send("Browser.getWindowForTarget");
      await client.send("Browser.setWindowBounds", {
        windowId,
        bounds: { windowState: "maximized" },
      });
    } finally {
      await client.detach();
    }
  }

  static async navigateTo(page: Page): Promise<void> {
    await page.goto("/login");
  }

  static async generateUniqueName(data: {
    name: string;
    request: APIRequestContext;
    url?: string;
    token?: string;
    numberOfCharacters: number;
    attempts?: number;
  }): Promise<string> {
    const { name, request, url, token, numberOfCharacters, attempts } = data;

    if (url && token) {
      for (let attempt = 0; attempt < (attempts ?? 3); attempt++) {
        const uniqueName = `${name} ${Math.random().toString(36).slice(2, numberOfCharacters)}`;

        const headers = {
          "Content-Type": "application/json",
          referer: "https://zv2-sit.zenvector.com/",
          authorization: `Bearer ${token}`,
        };

        const res = await request.get(`${url}=${uniqueName}`, {
          headers,
        });

        try {
          const responseText = await res.text();

          console.log("Status:", res.status());
          console.log("Response body:", responseText);

          const jsonRes = JSON.parse(responseText);

          if ("responseObject" in jsonRes) {
            if (!jsonRes.responseObject) {
              return uniqueName;
            }
          }
        } catch (err) {
          console.error("Error:", err);
          throw err;
        }
      }

      throw new Error(`Could generate a unique name`);
    } else {
      return `${name} ${Math.random().toString(36).slice(2, numberOfCharacters)}`;
    }
  }

  public static unlinkFiles(feature: TFeature) {
    const directory = testDataFilePathsObj[feature];

    const pendingWorkflowPath = path.join(
      path.dirname(directory.workFlow),
      ".workFlow.json",
    );

    const pendingMetaDataPath = path.join(
      path.dirname(directory.metaData),
      ".metaData.json",
    );

    const usersDataPath = path.join(
      path.dirname(directory.workFlow),
      ".usersData.json",
    );

    if (fs.existsSync(pendingWorkflowPath)) {
      fs.unlinkSync(pendingWorkflowPath);
    }

    if (fs.existsSync(pendingMetaDataPath)) {
      fs.unlinkSync(pendingMetaDataPath);
    }

    if (fs.existsSync(usersDataPath)) {
      fs.unlinkSync(usersDataPath);
    }
  }

  public static getCurrentDateTime(): string {
    return (
      new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: "Asia/Kolkata",
      })
        .format(new Date())
        .replace(",", "")
        .replace(/\//g, "-") + " IST"
    );
  }

  public static async waitForPrintDocument(
    pdfPage: Page,
    timeout = 30_000,
  ): Promise<void> {
    try {
      await this.maximizeBrowser(pdfPage);
      await expect(pdfPage.locator("body")).toContainText(/.+/);
    } catch {}
    await pdfPage.close();
  }

  public static async validateFieldValue(
    fieldName: string,
    locator: Locator,
    expectedValue: string | number,
  ): Promise<void> {
    const systemData = (await locator.innerText()).trim();

    if (systemData !== String(expectedValue)) {
      throw new Error(
        `${fieldName} Mismatch | System Data: "${systemData}" | Expected Data: "${expectedValue}"`,
      );
    }
  }

  public static async waitForTableContent(page: Page): Promise<void> {
    const noDataContainer = page.getByRole("row", {
      name: " No data available",
    });
    const rows = page.getByRole("row").nth(1);

    const content = noDataContainer.or(rows);

    await expect(content).toBeVisible();
  }

  private static getPendingDataPath(feature: TFeature): {
    pendigUsersDataPath: string;
    pendingWorkflowPath: string;
    pendingMetaDataPath: string;
    pendingFeaturesPath: string;
  } {
    const directory = testDataFilePathsObj[feature];

    return {
      pendingMetaDataPath: path.join(
        path.dirname(directory.workFlow),
        pendingWorkflowDataPath.metaData,
      ),
      pendingWorkflowPath: path.join(
        path.dirname(directory.workFlow),
        pendingWorkflowDataPath.workFlow,
      ),
      pendigUsersDataPath: path.join(
        path.dirname(directory.usersData),
        pendingWorkflowDataPath.usersData,
      ),
      pendingFeaturesPath: path.join(
        path.dirname(INTEGRATION_TEST_DATA.features),
        ".features.json",
      ),
    };
  }

  private static linkFiles(
    pendingFilePaths: {
      pendigUsersDataPath: string;
      pendingMetaDataPath: string;
      pendingWorkflowPath: string;
      pendingFeaturesPath: string;
    },
    bootstrap: Bootstrap,
  ) {
    const { pendingMetaDataPath, pendingWorkflowPath, pendigUsersDataPath } =
      pendingFilePaths;

    fs.writeFileSync(
      pendingWorkflowPath,
      JSON.stringify(bootstrap.getPendingWorkflow, null, 2),
      "utf-8",
    );

    fs.writeFileSync(
      pendingMetaDataPath,
      JSON.stringify(bootstrap.getConfigMetaData, null, 2),
      "utf-8",
    );

    fs.writeFileSync(
      pendigUsersDataPath,
      JSON.stringify(bootstrap.getConfigUsersData ?? {}, null, 2),
      "utf-8",
    );
  }

  private static unlinkPendingPathFiles(pendingFilePaths: {
    pendigUsersDataPath: string;
    pendingMetaDataPath: string;
    pendingWorkflowPath: string;
    pendingFeaturesPath: string;
  }) {
    const { pendigUsersDataPath, pendingMetaDataPath, pendingWorkflowPath } =
      pendingFilePaths;

    if (fs.existsSync(pendingWorkflowPath)) {
      fs.unlinkSync(pendingWorkflowPath);
    }

    if (fs.existsSync(pendingMetaDataPath)) {
      fs.unlinkSync(pendingMetaDataPath);
    }

    if (fs.existsSync(pendigUsersDataPath)) {
      fs.unlinkSync(pendigUsersDataPath);
    }
  }

  private static pendingFeaturesFileOperation(
    pendingFeatures: TFeature[] | undefined,
    pendingFeaturesPath: string,
  ) {
    if (pendingFeatures && pendingFeatures.length > 0) {
      fs.writeFileSync(
        pendingFeaturesPath,
        JSON.stringify(pendingFeatures, null, 2),
        "utf-8",
      );
    } else if (pendingFeatures && pendingFeatures.length === 0) {
      fs.unlinkSync(pendingFeaturesPath);
      fs.unlinkSync(
        path.join(
          path.dirname(INTEGRATION_TEST_DATA.integrationData),
          ".integrationMetaData.json",
        ),
      );
    }
  }

  private static pendingWorkflowFileOperations(
    pendingWorkflow: IWorkflowStep[],
    pendingFilePaths: {
      pendigUsersDataPath: string;
      pendingMetaDataPath: string;
      pendingWorkflowPath: string;
      pendingFeaturesPath: string;
    },
    bootstrap: Bootstrap,
  ) {
    if (pendingWorkflow.length > 0) {
      this.linkFiles(pendingFilePaths, bootstrap);
    } else if (pendingWorkflow.length === 0) {
      this.unlinkPendingPathFiles(pendingFilePaths);
    }
  }

  public static handleFileOperations(
    bootstrap: Bootstrap | undefined,
    feature: TFeature | undefined,
    pendingFeatures?: TFeature[],
  ) {
    if (!feature) {
      console.error(`Feature is not received, Feature: ${feature}`);
      return;
    }

    //Handling File operation when bootstrap exists
    if (bootstrap) {
      const pendingWorkflow = bootstrap.getPendingWorkflow;
      const pendingFilePaths = this.getPendingDataPath(feature);

      this.pendingWorkflowFileOperations(
        pendingWorkflow,
        pendingFilePaths,
        bootstrap,
      );

      this.pendingFeaturesFileOperation(
        pendingFeatures,
        pendingFilePaths.pendingFeaturesPath,
      );
    }

    // When no bootstrap exists
    else {
      console.error(`Received undefined as value for the bootstrap`);
    }

    UserManager.unlinkAllocationState(EMPLOYEE_DIRECTORY_FILE_PATH);
  }

  public static async setZoom(page: Page) {
    await page.locator("body").press("ControlOrMeta+-");
    await page.locator("body").press("ControlOrMeta+-");
  }
}
