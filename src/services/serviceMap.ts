import type { Page } from "@playwright/test";
import { EFeatures, type TFeature } from "../bootstrap/bootstrap.js";
import { DocumentService } from "./documentService.js";
import { DocumentTypeService } from "./documentTypeService.js";
import { TemplateService } from "./templateService.js";
import { PrintServie } from "./printService.js";

export interface EServiceMap {
  [EFeatures.DOCUMENT]: DocumentService;
  [EFeatures.DOCUMENTTYPE]: DocumentTypeService;
  [EFeatures.TEMPLATE]: TemplateService;
  [EFeatures.PRINT]: PrintServie;
}

export class ServiceMap {
  getService(page: Page, feature: TFeature) {
    const services = {
      [EFeatures.DOCUMENT]: () => new DocumentService(page),
      [EFeatures.DOCUMENTTYPE]: () => new DocumentTypeService(page),
      [EFeatures.TEMPLATE]: () => new TemplateService(page),
      [EFeatures.PRINT]: () => new PrintServie(page),
    };

    if (!services[feature])
      throw new Error(
        `No service is found to return, please check the feature, Feature: ${feature}`,
      );

    return services[feature]();
  }
}
