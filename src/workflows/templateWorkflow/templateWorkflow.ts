import type { Page } from "@playwright/test";
import { EFilterOptions } from "../../components/filterComponent.js";
import { SharedPage } from "../../pages/sharedPages/sharedPages.js";
import type { TemplateService } from "../../services/templateService.js";
import {
  EmployeeRole,
  type Employee,
  type IWorkflowStep,
  type UserManager,
} from "../../utils/userManager.js";
import { SharedWorkflowUtils } from "../sharedWorkflow/sharedWorkflowUtils.js";
import { TemplateStateManager } from "./templateStateManger.js";
import { TemplateFactory } from "./templateWorkflowFactory.js";

export enum ETemplateActions {
  CREATION = "Creation",
  MODIFY = "Modify",
  REVIEW = "Review",
  REVISION = "Revision",
  APPROVE = "Approve",
  UPDATE = "Update",
  REVERT = "Revert",
  AT_APPROVER = "At Approver",
  AT_REVIEWER = "At Reviewer",
  REJECT = "Reject",
}

export enum ETemplateStates {
  Draft = "In Draft",
  REVIEW = "Review",
  REVISE = "Revise",
  APPROVE = "Approve",
  UPDATE = "Update",
  REVERT = "Revert",
  AT_APPROVER = "At Approver",
  AT_REVIEWER = "At Reviewer",
  REJECT = "Reject",
  APPROVED = "Approved",
}

export interface ITemplateMetaData {
  templateName: string;
  aliasName: string;
  department: string[];
  ccnNumber: string;
  documentType: string;
  sharedBuSelection: "Yes" | "No";
  sharedBus: string;
  documentPath: string;
  lastAction: {
    action: string;
    actor: string;
  };
  status: string;
}

export interface ITemplateConfig {
  metaData: ITemplateMetaData;
  workFlow: IWorkflowStep[];
  usersData: Record<string, Employee>;
}

export class TemplateWorkflow {
  private readonly page: Page;
  private readonly service: TemplateService;
  private readonly config: ITemplateConfig;
  private readonly userManager: UserManager;
  private readonly utility: SharedWorkflowUtils;
  private readonly sharedPage: SharedPage;
  private readonly factory: TemplateFactory;
  private readonly stateManager: TemplateStateManager;

  constructor(
    page: Page,
    config: unknown,
    service: unknown,
    userManager: UserManager,
  ) {
    this.page = page;

    this.config = config as unknown as ITemplateConfig;
    this.service = service as unknown as TemplateService;
    this.sharedPage = new SharedPage(page);
    this.factory = new TemplateFactory(this.config, page, userManager);

    this.userManager = userManager;

    this.stateManager = new TemplateStateManager(this.config);

    this.utility = new SharedWorkflowUtils({
      page,
      lastActionDetails: this.config.metaData.lastAction,
      workflowItemName: () => this.config.metaData.templateName,
    });
  }

  async create(workflowStep: IWorkflowStep) {
    this.config.usersData ??= await this.userManager.getApprovers(
      workflowStep.approvers,
    );

    if (
      workflowStep.action === ETemplateActions.REVISION &&
      this.config.metaData.status === ETemplateStates.APPROVED
    )
      this.config.usersData = await this.userManager.getApprovers(
        workflowStep.approvers,
      );

    const userDetails = this.factory.getUser(workflowStep);

    const session =
      await this.sharedPage.loginPage.loginAndNavigateToDashboard(userDetails);

    if (typeof session === "string") throw new Error(`${session}`);

    await this.service.navigateToTemplateList_();

    await this.factory.setUniqueDocumentName({ token: session.accessToken });

    await this.factory.setAliasName();

    if (this.config.metaData.status === ETemplateStates.Draft) {
      await this.service.edit(this.config.metaData.templateName);
      await this.service.navigateToEditor(workflowStep);
    }

    if (this.config.metaData.status === ETemplateStates.APPROVED) {
      await this.sharedPage.filter.filterBy([
        {
          option: EFilterOptions.TemplateName,
          value: this.config.metaData.templateName,
        },
      ]);
      await this.sharedPage.mainList.revise(this.config.metaData.templateName);
      await this.service.eSign(userDetails, workflowStep.action);
      await this.service.navigateToEditor(workflowStep);
      this.stateManager.updateStatus(workflowStep, userDetails);
    }

    if (this.config.metaData.status === ETemplateActions.REVERT) {
      await this.service.edit(this.config.metaData.templateName);
      await this.service.creationpage.createAndContinue(workflowStep.action);
      await this.service.uploadAndSave(this.config.metaData);
      this.stateManager.updateStatus(workflowStep, userDetails);
    }

    if (this.config.metaData.status !== ETemplateStates.Draft) {
      await this.service.fillTemplateForm(this.config.metaData, workflowStep);
      await this.service.uploadAndSave(this.config.metaData);
      this.stateManager.updateStatus(workflowStep, userDetails);
    }

    await this.service.assignUsersAndSubmit(
      Object.values(this.config.usersData).filter(
        (user) => user.role !== EmployeeRole.Author,
      ),
      "Comment Comment Comment Comment",
    );

    await this.service.eSign(userDetails);

    this.stateManager.updateStatus(workflowStep, userDetails);

    await this.sharedPage.logoutPage.logout();
  }

  async approve(workflowStep: IWorkflowStep) {
    const userDetails = this.factory.getUser(workflowStep);

    const session =
      await this.sharedPage.loginPage.loginAndNavigateToDashboard(userDetails);

    if (typeof session === "string") throw new Error(`${session}`);

    await this.service.navigateToTemplateList_();

    await this.service.edit(this.config.metaData.templateName);

    await this.service.verifyAndReview(
      this.config.metaData,
      workflowStep,
      "Comment Comment Comment",
    );

    await this.service.eSign(userDetails);

    this.stateManager.updateStatus(workflowStep, userDetails);

    await this.sharedPage.logoutPage.logout();
  }
}
