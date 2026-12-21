import type { Page } from "@playwright/test";
import { EFeatures, type TFeature } from "../bootstrap/bootstrap.js";
import type { UserManager } from "../utils/userManager.js";
import { DocumentTypeWrokflow } from "./documentTypeworkflow/documentTypeWorkflow.js";
import { DocumentWorkflow } from "./documentWorkflow/documentWorkflow.js";
import { TemplateWorkflow } from "./templateWorkflow/templateWorkflow.js";
import { PrintWorkflow } from "./printworkflow/printworkflow.js";

export type TWorkflowMap = {
  [EFeatures.DOCUMENT]: DocumentWorkflow;
  [EFeatures.DOCUMENTTYPE]: DocumentTypeWrokflow;
  [EFeatures.TEMPLATE]: TemplateWorkflow;
  [EFeatures.PRINT]: PrintWorkflow;
};

export class WorkflowMap {
  getWorkflow(data: {
    page: Page;
    feature: TFeature;
    config: unknown;
    service: unknown;
    userManager: UserManager;
  }) {
    const { page, feature, config, service, userManager } = data;
    const workflows = {
      [EFeatures.DOCUMENT]: () =>
        new DocumentWorkflow(page, config, service, userManager),
      [EFeatures.DOCUMENTTYPE]: () =>
        new DocumentTypeWrokflow(page, config, service, userManager),
      [EFeatures.TEMPLATE]: () =>
        new TemplateWorkflow(page, config, service, userManager),
      [EFeatures.PRINT]: () =>
        new PrintWorkflow(page, config, service, userManager),
    };

    if (!workflows[feature])
      throw new Error(
        `No workflow was found, check the feature, Feature: ${feature}`,
      );

    return workflows[feature]();
  }
}
