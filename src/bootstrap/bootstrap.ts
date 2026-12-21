import type { Page } from "@playwright/test";
import { MainList } from "../components/mainListComponent.js";
import { Engine } from "../engine/engine.js";
import { SharedPage } from "../pages/sharedPages/sharedPages.js";
import { ServiceMap, type EServiceMap } from "../services/serviceMap.js";
import { DOCUMENT_TEST_DATA_FILE_PATHS } from "../testData/testDataFilePaths/documentTestDataFilePath.js";
import { DOCUMENT_TYPE_TEST_DATA_FILE_PATHS } from "../testData/testDataFilePaths/documentTypeTestDataFilePaths.js";
import { PRINT_TEST_DATA_FILE_PATHS } from "../testData/testDataFilePaths/printTestDataFilePaths.js";
import { TEMPLATE_TEST_DATA_FILE_PATHS } from "../testData/testDataFilePaths/templateTestDataFilePath.js";
import { Reader } from "../utils/reader.js";
import { UserManager, type IWorkflowStep } from "../utils/userManager.js";
import type { IDocumentTypeConfigData } from "../workflows/documentTypeworkflow/documentTypeWorkflow.js";
import type { IDocumentConfig } from "../workflows/documentWorkflow/documentWorkflow.js";
import type { IPrintConfig } from "../workflows/printworkflow/printworkflow.js";
import type { ITemplateConfig } from "../workflows/templateWorkflow/templateWorkflow.js";
import { WorkflowMap, type TWorkflowMap } from "../workflows/workflowMaps.js";

export enum EFeatures {
  DOCUMENT = "Document",
  DOCUMENTTYPE = "Document Type",
  TEMPLATE = "Template",
  PRINT = "Print",
}

const filePathsDirectory = {
  [EFeatures.DOCUMENT]: DOCUMENT_TEST_DATA_FILE_PATHS,
  [EFeatures.DOCUMENTTYPE]: DOCUMENT_TYPE_TEST_DATA_FILE_PATHS,
  [EFeatures.TEMPLATE]: TEMPLATE_TEST_DATA_FILE_PATHS,
  [EFeatures.PRINT]: PRINT_TEST_DATA_FILE_PATHS,
};

type TConfigs = {
  [EFeatures.DOCUMENT]: IDocumentConfig;
  [EFeatures.DOCUMENTTYPE]: IDocumentTypeConfigData;
  [EFeatures.TEMPLATE]: ITemplateConfig;
  [EFeatures.PRINT]: IPrintConfig;
};

export type TFeature =
  | EFeatures.DOCUMENT
  | EFeatures.DOCUMENTTYPE
  | EFeatures.TEMPLATE
  | EFeatures.PRINT;

export class Bootstrap {
  private readonly page: Page;
  private readonly feature: TFeature;
  private readonly service: EServiceMap[TFeature];
  private readonly config: TConfigs[TFeature];
  private readonly workFlow: TWorkflowMap[TFeature];
  private readonly sharedPages: SharedPage;
  private readonly mainList: MainList;
  private readonly userManager: UserManager;
  private readonly engine: Engine;
  private readonly pendingWorkFlows: IWorkflowStep[];

  constructor(page: Page, feature: TFeature) {
    this.page = page;
    this.feature = feature;

    this.sharedPages = new SharedPage(page);
    this.mainList = new MainList(page);
    this.userManager = new UserManager();

    this.config = this.buildConfigData();
    this.service = this.initializeService();
    this.workFlow = this.initializeWorkflow();

    this.engine = new Engine(this.feature, this.workFlow);

    this.pendingWorkFlows = structuredClone(this.config.workFlow);
  }

  private initializeService(): EServiceMap[TFeature] {
    return new ServiceMap().getService(this.page, this.feature);
  }

  private buildConfigData() {
    return Reader.getData(
      filePathsDirectory[this.feature],
    ) as TConfigs[TFeature];
  }

  private initializeWorkflow() {
    return new WorkflowMap().getWorkflow({
      page: this.page,
      feature: this.feature,
      config: this.config,
      service: this.service,
      userManager: this.userManager,
    });
  }

  get getPendingWorkflow() {
    return this.pendingWorkFlows;
  }

  get getConfigWorkflow() {
    return this.config.workFlow;
  }

  get getConfigMetaData() {
    return this.config.metaData;
  }

  get getConfigUsersData() {
    return this.config.usersData;
  }

  get userManagerObj() {
    return this.userManager;
  }

  async execute() {
    for (const workflowStep of this.config.workFlow) {
      await this.engine.execute(workflowStep);
      this.pendingWorkFlows.splice(0, 1);
    }
  }
}
