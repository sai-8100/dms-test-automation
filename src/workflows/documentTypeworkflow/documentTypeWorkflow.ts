import type { Page } from "@playwright/test";
import { EFilterOptions } from "../../components/filterComponent.js";
import { SharedPage } from "../../pages/sharedPages/sharedPages.js";
import type { DocumentTypeService } from "../../services/documentTypeService.js";
import {
  EmployeeRole,
  type Employee,
  type IWorkflowStep,
  type UserManager,
} from "../../utils/userManager.js";

import { API_URL_PARTS } from "../../pages/apiUrlParts.js";
import {
  SharedWorkflowUtils,
  WorkflowActionResult,
} from "../sharedWorkflow/sharedWorkflowUtils.js";
import { DocumentTypeStateManager } from "./documentTypeStateManager.js";
import type { EDocumentTypeWorkflowActions } from "./documentTypeWorkflowEnums.js";
import { DocumentTypeFactory } from "./documentTypeworkflowFactory.js";

export interface IDocumentTypeMetaData {
  documentTypeName: string;
  documentCode: string;

  projectCodeRequired: "Yes" | "No";
  trainingProcessType: "Yes" | "No";

  reviewPeriod: string;

  headerRequired: "Yes" | "No";
  numberFormatRequired: "Yes" | "No";

  BUs: string[];

  coverPageDesign: { name: string; fields: string[] };
  subsequentPageDesign: { name: string; fields: string[] };

  requiredDigits: number;
  formats: string[];

  approverRequired: "Yes" | "No";

  verification: "Yes" | "No";

  status: string;

  lastAction: {
    actor: string;
    action: string;
  };
}

export interface IDocumentTypeConfigData {
  metaData: IDocumentTypeMetaData;
  workFlow: IWorkflowStep[];
  usersData: Record<string, Employee>;
}

export class DocumentTypeWrokflow {
  private readonly page: Page;

  private readonly config: IDocumentTypeConfigData;
  private readonly service: DocumentTypeService;
  private readonly sharedPage: SharedPage;
  private readonly userManager: UserManager;
  private readonly factory: DocumentTypeFactory;
  private readonly stateManager: DocumentTypeStateManager;
  private readonly utility: SharedWorkflowUtils;

  constructor(
    page: Page,
    config: unknown,
    service: unknown,
    userManager: UserManager,
  ) {
    this.page = page;

    this.sharedPage = new SharedPage(page);

    this.config = config as unknown as IDocumentTypeConfigData;
    this.service = service as unknown as DocumentTypeService;
    this.userManager = userManager;
    this.factory = new DocumentTypeFactory(this.config, page, this.userManager);
    this.stateManager = new DocumentTypeStateManager(this.config);
    this.utility = new SharedWorkflowUtils({
      page,
      lastActionDetails: this.config.metaData.lastAction,
      workflowItemName: () => this.config.metaData.documentTypeName,
    });
  }

  async create(workflowStep: IWorkflowStep) {
    await this.factory.getUsers(workflowStep);

    const userDetails = this.factory.getUser(workflowStep.user);

    const session =
      await this.sharedPage.loginPage.loginAndNavigateToDashboard(userDetails);

    if (typeof session === "string")
      throw new Error(
        `The system is not allowing the user ${userDetails.userName} to login, may be, he didn't register his login`,
      );

    await this.factory.setDocumentTypeNameAndCode({
      token: session.accessToken,
      charLength: 8, //if you required 4 character then the number should be actual + 2
      codeLength: 6,
    });

    await this.sharedPage.leftNavigation.navigateToMasters(
      "Document Type",
      API_URL_PARTS.masterMenu.documentType,
    );

    if (
      await this.page
        .getByRole("row", { name: this.config.metaData.documentTypeName })
        .isVisible({ timeout: 15_000 })
    ) {
      await this.sharedPage.mainList.listValidation(
        this.factory.getListValidationData(),
      );
      await this.sharedPage.logoutPage.logout();
      return;
    }

    await this.service.fillMainDetailsForm(this.config.metaData);

    if (this.config.metaData.headerRequired === "Yes")
      await this.service.configureHeaderSelection(this.config.metaData);

    if (this.config.metaData.numberFormatRequired === "Yes")
      await this.service.configureNumberFormat(this.config.metaData);

    await this.service.handleSubmission({
      approvers: Object.values(this.config.usersData).filter(
        (user) => user.role !== EmployeeRole.Author,
      ),
      comments: this.factory.createComment(
        userDetails.userName,
        workflowStep.action as EDocumentTypeWorkflowActions,
      ),
      password: userDetails.password,
      approvalRequired: this.config.metaData.approverRequired,
    });

    await this.finalizeWorkflowAction(userDetails, workflowStep);
  }

  //====================== Approve Method =======================

  async approve(workflowStep: IWorkflowStep) {
    const userDetails = this.factory.getUser(workflowStep.user);

    await this.sharedPage.loginPage.loginAndNavigateToDashboard(userDetails);

    await this.sharedPage.leftNavigation.navigateToMasters("Document Type");

    const approvalResult = await this.utility.ensureWorkflowActionCompleted({
      userDetails,
      workflowStep,
      action: async () => {
        await this.editDocumentTypeAfterFilter();

        await this.service.headerSelectionPage.navigateToHeaderFormatMenu();

        await this.service.headerSelectionPage.openCoverPagePreview();
        await this.service.headerSelectionPage.openSubsequentPageMenu();

        await this.service.numberFormatPage.navigateToNumberFormatMenu();

        await this.service.performAction({
          action: workflowStep.action,
          comments: this.factory.createComment(
            userDetails.userName,
            workflowStep.action,
          ),
        });

        await this.finalizeWorkflowAction(userDetails, workflowStep);
      },
    });

    if (approvalResult === WorkflowActionResult.AlreadyPerformed) {
      await this.sharedPage.mainList.listValidation(
        this.factory.getListValidationData(),
      );

      await this.sharedPage.logoutPage.logout();
    }
  }

  //===================== Update ========================

  async update(workflowStep: IWorkflowStep) {
    const userDetails = this.factory.getUser(workflowStep.user);

    await this.sharedPage.loginPage.loginAndNavigateToDashboard(userDetails);

    await this.sharedPage.leftNavigation.navigateToMasters("Document Type");

    const comment = this.factory.createComment(
      userDetails.userName,
      workflowStep.action,
    );

    const updateResult = await this.utility.ensureWorkflowActionCompleted({
      userDetails,
      workflowStep,
      action: async () => {
        await this.editDocumentTypeAfterFilter();

        await this.service.headerSelectionPage.navigateToHeaderFormatMenu();

        await this.service.numberFormatPage.navigateToNumberFormatMenu();

        if (workflowStep.approvers) {
          await this.factory.getUsers(workflowStep);
          await this.service.modifyUsers(
            Object.values(this.config.usersData).filter(
              (user) => user.role !== EmployeeRole.Author,
            ),
            comment,
          );
        } else {
          await this.service.userAssignmentPage.submitWithoutApproval({
            comment,
            password: userDetails.password,
          });
        }

        await this.finalizeWorkflowAction(userDetails, workflowStep);
      },
    });

    if (updateResult === WorkflowActionResult.AlreadyPerformed) {
      await this.sharedPage.mainList.listValidation(
        this.factory.getListValidationData(),
      );

      await this.sharedPage.logoutPage.logout();
    }
  }

  async finalizeWorkflowAction(
    userDetails: Employee,
    workflowStep: IWorkflowStep,
  ) {
    await this.sharedPage.eSignPage.completeESignature({
      password: userDetails.password,
      submissionUrl: API_URL_PARTS.documentTypes.submit,
      successConfirmationUrl: API_URL_PARTS.documentTypes.getDmsListCommon,
    });

    this.stateManager.updateStatus({
      role: userDetails.role,
      action: workflowStep.action,
    });

    this.stateManager.updateLastActionDetails(
      userDetails.userName,
      workflowStep.action,
    );

    await this.sharedPage.mainList.listValidation(
      this.factory.getListValidationData(),
    );

    await this.sharedPage.logoutPage.logout();
  }

  private async editDocumentTypeAfterFilter(): Promise<void> {
    await this.utility.editAfterFilter({
      filterOption: EFilterOptions.DocumentType,
      value: this.config.metaData.documentTypeName,
      editUrls: [API_URL_PARTS.documentTypes.getFormJsonForWorkflow],
    });
  }
}
