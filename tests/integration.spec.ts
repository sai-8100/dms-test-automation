import { test } from "@playwright/test";
import {
  Bootstrap,
  EFeatures,
  type TFeature,
} from "../src/bootstrap/bootstrap.js";
import { SharedActions } from "../src/pages/sharedPages/sharedActionsPage.js";
import { INTEGRATION_TEST_DATA } from "../src/testData/testDataFilePaths/integrationTestDataFilePaths.js";
import { Reader } from "../src/utils/reader.js";
import type { IDocumentTypeMetaData } from "../src/workflows/documentTypeworkflow/documentTypeWorkflow.js";

import fs from "fs";
import path from "path";

export interface IIntegrationData {
  documentTypeMetaData: {
    documentTypeName: string;
    trainingRequired: "Yes" | "No";
    projectCodeRequired: "Yes" | "No";
  };
}

const integrationData: IIntegrationData = {
  documentTypeMetaData: {
    documentTypeName: "",
    projectCodeRequired: "No",
    trainingRequired: "No",
  },
};

test("DocumentType", async ({ page }) => {
  let features: TFeature[];

  const pendingFeaturesPath = path.join(
    path.dirname(INTEGRATION_TEST_DATA.features),
    ".features.json",
  );

  if (fs.existsSync(pendingFeaturesPath)) {
    features = Reader.readData(pendingFeaturesPath);
  } else {
    features = Reader.readData(INTEGRATION_TEST_DATA.features) as TFeature[];
  }

  const pendingFeatures = [...features];

  let bootstrap: Bootstrap | undefined;
  let feature_: TFeature | undefined;

  try {
    await SharedActions.maximizeBrowser(page);

    await SharedActions.navigateTo(page);

    for (const feature of features) {
      feature_ = feature;
      bootstrap = new Bootstrap(page, feature);
      await bootstrap.execute();
      if (feature === EFeatures.DOCUMENTTYPE) {
        const metaData = bootstrap.getConfigMetaData as IDocumentTypeMetaData;
        integrationData.documentTypeMetaData.documentTypeName =
          metaData.documentTypeName;
        integrationData.documentTypeMetaData.projectCodeRequired =
          metaData.projectCodeRequired;
        integrationData.documentTypeMetaData.trainingRequired =
          metaData.trainingProcessType;

        const integrationDataPath = path.join(
          path.dirname(INTEGRATION_TEST_DATA.integrationData),
          ".integrationMetaData.json",
        );

        fs.writeFileSync(
          integrationDataPath,
          JSON.stringify(integrationData, null, 2),
          "utf-8",
        );
      }

      await bootstrap.userManagerObj.returnUsers(bootstrap.getConfigUsersData);

      pendingFeatures.splice(0, 1);

      SharedActions.unlinkFiles(feature);
    }
  } catch (err) {
    console.error(JSON.stringify(err, null, 2));
    throw err;
  } finally {
    SharedActions.handleFileOperations(bootstrap, feature_, pendingFeatures);
  }
});
