import type { Page, Response } from "@playwright/test";

import type { IIntegrationData } from "../../../tests/integration.spec.js";
import { EFilterOptions } from "../../components/filterComponent.js";
import { API_URL_PARTS } from "../../pages/apiUrlParts.js";
import { SharedPage } from "../../pages/sharedPages/sharedPages.js";
import type { DocumentService } from "../../services/documentService.js";
import {
  EmployeeRole,
  type Employee,
  type IWorkflowStep,
  type UserManager,
} from "../../utils/userManager.js";
import { getPasswordFromEnv } from "../../utils/password.js";
import { SharedWorkflowUtils } from "../sharedWorkflow/sharedWorkflowUtils.js";
import {
  EDocumentWorkflowActions,
  EDocumentWorkflowStates,
} from "./documentWorkflowEnums.js";
import { DocumentWorkFlowFactory } from "./documentWorkflowFactory.js";
import { DocumentWorkflowStateManager } from "./documentWorkflowStateManager.js";

export interface IDocumentMainDetails {
  ccnRequired: string;
  ccnValue: string;
  documentType: string;
  documentName: string;
  documentNo: string;
  privacy: "Private" | "Public";
  purposeOfInitiation: string;
  templateName: string;
  templateNo: string;
  createdDate: string;
  createdBy: string;
  version: string;
  status: EDocumentWorkflowStates;
  effectiveDate: string;
  reviewDate: string;
  documentCreatedDept: string;
  privacyDepartments: string[];
  authorLevel: number;
  trainingRequired: "Yes" | "No";
  projectCodeRequired: "Yes" | "No";
  areRevisionUsersSelected: boolean;
}

export interface IDocumentData {
  filePath: string;
}

export interface IAdditionalDocumentMetaData {
  type: string;
  name: string;
  filepath: string;
}

export interface IReferenceDocumentMetaData {
  referenceDocumentFilePaths: string | string[];
  referenceLinks: { tittle: string; link: string }[];
}

export interface IDevelopmentStages {
  mainDetails: boolean;
  documentCreation: boolean;
  additionalDocument: boolean;
  referenceDocument: boolean;
  usersAssignment: boolean;
  submission: boolean;
}

export interface IDocumentMetaData {
  mainDetailsData: IDocumentMainDetails;
  documentData: IDocumentData;
  additionalDocumentData: IAdditionalDocumentMetaData[];
  referenceDocumentMetaData: IReferenceDocumentMetaData;
  stages: IDevelopmentStages;
  trainingCopies: string | string[];
  lastAction: {
    actor: string;
    action: string;
  };
}

export interface IDocumentConfig {
  metaData: IDocumentMetaData;
  workFlow: IWorkflowStep[];
  usersData: Record<string, Employee>;
  integrationData?: IIntegrationData;
}

export class DocumentWorkflow {
  private readonly page: Page;

  private readonly config: IDocumentConfig;
  private readonly service: DocumentService;
  private readonly userManager: UserManager;
  private readonly sharedPages: SharedPage;

  private readonly stateManager: DocumentWorkflowStateManager;
  private readonly workflowFactory: DocumentWorkFlowFactory;
  private readonly utility: SharedWorkflowUtils;

  private isNavigationToDocumentMenuRequired: boolean = true;

  constructor(
    page: Page,
    config: unknown,
    service: unknown,
    userManager: UserManager,
  ) {
    this.page = page;
    this.config = config as unknown as IDocumentConfig;
    this.service = service as unknown as DocumentService;
    this.userManager = userManager;
    this.sharedPages = new SharedPage(page);
    this.stateManager = new DocumentWorkflowStateManager(this.config);
    this.workflowFactory = new DocumentWorkFlowFactory(
      this.config,
      page,
      userManager,
    );

    this.utility = new SharedWorkflowUtils({
      page,
      lastActionDetails: this.config.metaData.lastAction,
      workflowItemName: () => this.config.metaData.mainDetailsData.documentName,
    });
  }

  async create(workflowStep: IWorkflowStep) {
    //====================== Get Users & Login ==============================

    if (!this.config.metaData.mainDetailsData.status)
      this.config.usersData ??= await this.userManager.getApprovers(
        workflowStep.approvers,
      );

    const userDetails = this.workflowFactory.getUser(workflowStep);

    await this.service.loginAndNavigateToTransaction(userDetails);

    //====================== Filling out the main Details ================================

    if (!this.config.metaData.stages.mainDetails) {
      this.stateManager.updateIntegrationData();

      this.config.metaData = this.workflowFactory.initializeDocumentData();

      await this.service.populateMainDetails(this.config.metaData);
    }

    //Continuing the document creation using the drafted document.

    if (
      this.config.metaData.mainDetailsData.status ===
        EDocumentWorkflowStates.DRAFT ||
      this.config.metaData.mainDetailsData.status ===
        EDocumentWorkflowStates.AT_AUTHOR
    ) {
      await this.utility.editAfterFilter({
        filterOption: EFilterOptions.DocumentName,
        value: this.config.metaData.mainDetailsData.documentName,
        editUrls: [
          API_URL_PARTS.documents.getFormValuesByPublicId,
          API_URL_PARTS.documents.getFormJsonForWorkflow,
        ],
      });
    }

    //================ Document Creation ====================

    if (!this.config.metaData.stages.documentCreation) {
      this.isNavigationToDocumentMenuRequired = false;

      await this.service.documentCreationPage.navigateToDocumentCreation();

      this.stateManager.updateStage("mainDetails", true);

      await this.service.createDocument(this.config.metaData);

      this.stateManager.updateStatus({
        role: userDetails.role,
        action: workflowStep.action,
      });

      this.stateManager.updateStage("documentCreation", true);
    }

    //============ Additional Document ===============

    if (
      !this.config.metaData.stages.additionalDocument &&
      this.config.metaData.mainDetailsData.authorLevel === 2
    ) {
      await this.service.addAdditionalDoc(this.config.metaData);

      this.stateManager.updateStage("additionalDocument", true);
    }

    //============== Reference Document ===============

    if (
      !this.config.metaData.stages.referenceDocument &&
      this.config.metaData.mainDetailsData.authorLevel === 2
    ) {
      // await this.service.attachReferences(
      //   this.config.metaData.referenceDocumentMetaData,
      // );
      this.stateManager.updateStage("referenceDocument", true);
    }

    const comment = this.workflowFactory.createComment(
      userDetails.userName,
      workflowStep.action,
    );

    //============= Users Assignment =============

    if (
      !this.config.metaData.stages.usersAssignment &&
      this.config.metaData.mainDetailsData.authorLevel === 1
    ) {
      if (this.isNavigationToDocumentMenuRequired)
        await this.service.documentCreationPage.navigateToDocumentCreation();

      console.log("Assignment user submit section is called");

      await this.service.assignUsersAndSubmit({
        businessUnit: "Akums",
        approvers: this.workflowFactory.getDocumentApproversData("Document"),
        comment,
      });

      await this.page
        .getByRole("button", { name: "Cancel", exact: true })
        .click();

      await this.utility.editAfterFilter({
        filterOption: EFilterOptions.DocumentName,
        value: this.config.metaData.mainDetailsData.documentName,
        editUrls: [
          API_URL_PARTS.documents.getFormValuesByPublicId,
          API_URL_PARTS.documents.getFormJsonForWorkflow,
        ],
      });

      if (this.isNavigationToDocumentMenuRequired)
        await this.service.documentCreationPage.navigateToDocumentCreation();

      await this.service.usersAssignmentPage.openUsersSection();

      await this.service.usersAssignmentPage.assignUser({
        businessUnit: "Akums",
        approvers: this.workflowFactory.getDocumentApproversData("Initiation"),
        comment: "Comment Comment",
      });

      await this.service.usersAssignmentPage.enterCommentsAndSubmit(
        "Comment Comment Comment",
      );

      const responses = await this.sharedPages.eSignPage.completeESignature({
        password: getPasswordFromEnv(),
        submissionUrl: API_URL_PARTS.documents.initiationSubmit,
        successConfirmationUrl: API_URL_PARTS.documents.getDmsListCommon,
      });

      // await this.stateManager.updateMainDetails({
      //   responses,
      //   userDetails,
      // });

      this.stateManager.updateStage("usersAssignment", true);
      this.isNavigationToDocumentMenuRequired = true;
    }

    //================= Verifying the Assigned users =====================

    if (
      this.config.metaData.stages.usersAssignment &&
      this.config.metaData.mainDetailsData.authorLevel === 2
    ) {
      if (this.isNavigationToDocumentMenuRequired)
        await this.service.documentCreationPage.navigateToDocumentCreation();

      await this.service.usersAssignmentPage.openUsersSection(
        this.config.metaData.mainDetailsData.authorLevel,
      );
      await this.service.usersAssignmentPage.verifySelectedUsers(
        this.workflowFactory.getDocumentApproversData("Document & Initiation"),
      );
      await this.service.documentApprovalPage.performAction(
        workflowStep.action,
        comment,
      );

      await this.sharedPages.eSignPage.completeESignature({
        password: getPasswordFromEnv(),
        submissionUrl: API_URL_PARTS.documents.initiationSubmit,
        successConfirmationUrl: API_URL_PARTS.documents.getDmsListCommon,
      });
    }

    if (
      this.config.metaData.mainDetailsData.status !==
        EDocumentWorkflowStates.AT_INITIATION_REVIEWER &&
      this.config.metaData.mainDetailsData.status !==
        EDocumentWorkflowStates.AT_REVIEWER
    )
      this.stateManager.updateStatus({
        role: userDetails.role,
        action: workflowStep.action,
      });

    this.stateManager.updateLastActionDetails(
      userDetails.userName,
      workflowStep.action,
    );

    await this.sharedPages.mainList.listValidation(
      this.workflowFactory.getListValidationData({}),
    );

    await this.sharedPages.logoutPage.logout();
  }

  async approve(data: IWorkflowStep) {
    //==================== Login & Navigation ======================//

    const userDetails = this.workflowFactory.getUser(data);

    await this.loginAndNavigateToTransactionList(userDetails);

    const comment = this.workflowFactory.createComment(
      userDetails.userName,
      data.action,
    );

    //================ Verifying the action completion ====================//

    await this.utility.ensureWorkflowActionCompleted({
      userDetails,
      workflowStep: data,
      action: async () => {
        await this.editDocumentAfterFilter();

        if (this.config.metaData.mainDetailsData.authorLevel === 2) {
          // await this.service.approvalAdditionalDocPreview(this.config.metaData.additionalDocumentData);
          // await this.service.approvalReferenceDocumentsPreview(
          //   this.config.metaData.referenceDocumentMetaData,
          // );
          await this.service.reviewSelectedUsers(this.config.usersData);
        }

        await this.service.performAction({ action: data.action, comment });

        await this.finalizeWorkflowAction({
          userDetails,
          workflowStep: data,
        });
      },
    });
  }

  async update(data: IWorkflowStep) {
    const userDetails = this.workflowFactory.getUser(data);

    await this.loginAndNavigateToTransactionList(userDetails);

    await this.utility.ensureWorkflowActionCompleted({
      userDetails,
      workflowStep: data,
      action: async () => {
        await this.editDocumentAfterFilter();

        await this.service.documentCreationPage.navigateToDocumentCreation();

        if (this.config.metaData.mainDetailsData.authorLevel === 1) {
          await this.authorLevelOneUpdation(data, userDetails);
        }

        if (this.config.metaData.mainDetailsData.authorLevel === 2) {
          await this.authorLeveTwoUpdation(data, userDetails);
        }

        await this.finalizeWorkflowAction({
          userDetails,
          workflowStep: data,
        });
      },
    });
  }

  async activate(data: IWorkflowStep) {
    this.config.usersData ??= await this.userManager.getApprovers([
      { role: data.user as EmployeeRole, count: 1 },
    ]);

    const userDetails = this.config.usersData[data.user];

    await this.loginAndNavigateToTransactionList(userDetails);

    if (
      this.config.metaData.mainDetailsData.status ===
      EDocumentWorkflowStates.SENT_FOR_ACTIVE
    ) {
      await this.utility.ensureWorkflowActionCompleted({
        userDetails,
        workflowStep: data,
        action: async () => {
          await this.editDocumentAfterFilter();

          await this.service.documentCreationPage.navigateToDocumentCreation();

          await this.service.activateDocument({
            action: data.action,
            option: "Yes",
            comment: this.workflowFactory.createComment(
              userDetails.userName,
              data.action,
            ),
          });

          await this.finalizeWorkflowAction({
            userDetails,
            workflowStep: data,
          });
        },
      });
    } else {
      await this.sharedPages.mainList.listValidation(
        this.workflowFactory.getListValidationData({}),
      );
      await this.sharedPages.logoutPage.logout();
    }
  }

  async effective(data: IWorkflowStep) {
    this.config.usersData ??= await this.userManager.getApprovers([
      { role: data.user as EmployeeRole, count: 1 },
    ]);

    const userDetails = this.workflowFactory.getUser(data);

    await this.loginAndNavigateToTransactionList(userDetails);

    if (
      this.config.metaData.mainDetailsData.status !==
      EDocumentWorkflowStates.EFFECTIVE
    ) {
      await this.utility.ensureWorkflowActionCompleted({
        userDetails,
        workflowStep: data,
        action: async () => {
          // await this.sharedPages.mainList.listValidation(
          //   this.workflowFactory.getListValidationData(),
          // );

          await this.editDocumentAfterFilter();

          await this.service.documentCreationPage.navigateToDocumentCreation();

          await this.service.effectiveDocument(
            this.workflowFactory.createComment(
              userDetails.userName,
              data.action,
            ),
            this.config.metaData.trainingCopies,
          );

          const effectiveDate = new Date();
          const reviewDate = new Date(effectiveDate);

          reviewDate.setFullYear(reviewDate.getFullYear() + 2);

          this.config.metaData.mainDetailsData.effectiveDate =
            this.stateManager.get24HoursFormattedDate(
              effectiveDate.toISOString(),
            );

          this.config.metaData.mainDetailsData.reviewDate =
            this.stateManager.get24HoursFormattedDate(reviewDate.toISOString());

          await this.finalizeWorkflowAction({
            userDetails,
            workflowStep: data,
          });
        },
      });
    } else {
      await this.sharedPages.logoutPage.logout();
    }
  }

  async authorLevelOneUpdation(data: IWorkflowStep, userDetails: Employee) {
    //================= If no modification required ================

    if (!data.approvers) {
      await this.service.usersAssignmentPage.openUsersSection(
        this.config.metaData.mainDetailsData.authorLevel,
      );
      await this.service.usersAssignmentPage.enterCommentsAndSubmit(
        this.workflowFactory.createComment(userDetails.userName, data.action),
      );
    }

    //================== If modification required ======================
    else {
      await this.workflowFactory.getUsers(data);

      await this.service.assignUsersAndSubmit({
        businessUnit: "Akums",
        approvers: Object.values(this.config.usersData).filter((user) => {
          if (
            user.role !== EmployeeRole.Author &&
            user.role !== EmployeeRole.Controller
          ) {
            if (user.role === ("Initiation Reviewer" as EmployeeRole))
              user.role = "Document Initiation Reviewer" as EmployeeRole;

            if (user.role === ("Initiation Approver" as EmployeeRole))
              user.role = "initiation Approver" as EmployeeRole;

            return user;
          }
        }),
        comment: this.workflowFactory.createComment(
          userDetails.userName,
          data.action,
        ),
      });
    }
  }

  async authorLeveTwoUpdation(data: IWorkflowStep, userDetails: Employee) {
    await this.service.additionalDocumentPage.navigate();
    await this.service.referenceDocumentPage.openReferenceDocuments();
    await this.service.usersAssignmentPage.openUsersSection(
      this.config.metaData.mainDetailsData.authorLevel,
    );
    await this.service.reviewSelectedUsers(this.config.usersData);
    await this.service.performAction({
      action: EDocumentWorkflowActions.SUBMIT,
      comment: this.workflowFactory.createComment(
        userDetails.userName,
        EDocumentWorkflowActions.SUBMIT,
      ),
    });
  }

  async finalizeWorkflowAction(data: {
    userDetails: Employee;
    workflowStep: IWorkflowStep;
  }) {
    const { userDetails, workflowStep } = data;

    const responses = await this.sharedPages.eSignPage.completeESignature({
      password: getPasswordFromEnv(),
      submissionUrl: API_URL_PARTS.documents.initiationSubmit,
      successConfirmationUrl: API_URL_PARTS.documents.getDmsListCommon,
    });

    this.stateManager.updateStatus({
      role: userDetails.role,
      action: workflowStep.action,
    });

    this.stateManager.updateLastActionDetails(
      userDetails.userName,
      workflowStep.action,
    );

    // await this.sharedPages.mainList.listValidation(
    //   this.workflowFactory.getListValidationData(),
    // );

    await this.sharedPages.logoutPage.logout();
  }

  async revise(workflowStep: IWorkflowStep) {
    let isDrafted: boolean = true;

    if (
      workflowStep.approvers &&
      !this.config.metaData.mainDetailsData.areRevisionUsersSelected
    ) {
      await this.workflowFactory.getUsers(workflowStep);
      this.config.metaData.mainDetailsData.areRevisionUsersSelected = true;
    }

    const userDetails = this.workflowFactory.getUser(workflowStep);

    await this.sharedPages.loginPage.loginAndNavigateToDashboard(userDetails);

    const listResponses = await this.service.navigateToTransactionList();

    //If the document is in Initiation Reviewer state, then validate the list and logout

    if (
      this.config.metaData.mainDetailsData.status ===
      EDocumentWorkflowStates.AT_INITIATION_REVIEWER
    ) {
      await this.sharedPages.mainList.listValidation(
        this.workflowFactory.getListValidationData({}),
      );

      await this.sharedPages.logoutPage.logout();
      return;
    }

    //update main details if the document is individually revised and the status is not effective.

    if (!this.config.metaData.mainDetailsData.status) {
      await this.stateManager.updateRevisionDetails(
        listResponses as Response[],
        workflowStep,
      );
    }

    const comment = this.workflowFactory.createComment(
      userDetails.userName,
      workflowStep.action,
    );

    //================= Revising the document after effective =========================

    if (
      this.config.metaData.mainDetailsData.status ===
      EDocumentWorkflowStates.EFFECTIVE
    ) {
      await this.sharedPages.filter.filterBy([
        {
          option: EFilterOptions.DocumentName,
          value: this.config.metaData.mainDetailsData.documentName,
        },
      ]);

      await this.sharedPages.mainList.revise(
        this.config.metaData.mainDetailsData.documentName,
      );

      await this.sharedPages.eSignPage.submitESign(
        getPasswordFromEnv(),
        [
          API_URL_PARTS.shared.validateEsign,
          API_URL_PARTS.documents.ReviseQMSDocument,
          API_URL_PARTS.documents.getFormValuesByPublicId,
          API_URL_PARTS.documents.getFormJsonForWorkflow,
          API_URL_PARTS.documents.getUserDefaultDepartments,
          API_URL_PARTS.documents.GetDynamicheaderfieldsbasedDocumenttypeid,
          API_URL_PARTS.shared.getDepartmentsForDropdown,
        ],
        this.config.metaData.mainDetailsData.documentName,
        workflowStep.action,
      );

      const mainDetails = this.config.metaData.mainDetailsData;

      mainDetails.effectiveDate = "NA";
      mainDetails.reviewDate = "NA";
      mainDetails.createdBy = userDetails.userName;
      mainDetails.version = (Number(mainDetails.version) + 0.1).toFixed(1);
      mainDetails.authorLevel = 1;
      mainDetails.createdDate = this.stateManager.get24HoursFormattedDate(
        new Date().toISOString(),
      );

      this.stateManager.updateStatus({
        role: userDetails.role,
        action: workflowStep.action,
      });

      isDrafted = false;
    }

    //If the revision document is in Draft state, then click on Edit button to edit the document

    if (
      this.config.metaData.mainDetailsData.status ===
        EDocumentWorkflowStates.DRAFT &&
      isDrafted
    ) {
      await this.sharedPages.mainList.clickEdit({
        urlParts: [
          API_URL_PARTS.documents.getFormValuesByPublicId,
          API_URL_PARTS.documents.getFormJsonForWorkflow,
          API_URL_PARTS.documents.getUserDefaultDepartments,
          API_URL_PARTS.documents.GetDynamicheaderfieldsbasedDocumenttypeid,
          API_URL_PARTS.shared.getDepartmentsForDropdown,
          API_URL_PARTS.documents.getTemplatesForDropdown,
        ],
        name: this.config.metaData.mainDetailsData.documentName,
      });
    }

    //================= Revising the document after effective =========================

    if (
      this.config.metaData.mainDetailsData.status ===
        EDocumentWorkflowStates.DRAFT ||
      this.config.metaData.mainDetailsData.status ===
        EDocumentWorkflowStates.EFFECTIVE
    ) {
      await this.service.documentCreationPage.navigateToDocumentCreation();
      await this.service.additionalDocumentPage.navigate();
      // await this.service.referenceDocumentPage.openReferenceDocuments()

      if (workflowStep.approvers) {
        await this.service.assignUsersAndSubmit({
          businessUnit: "Akums",
          approvers: this.workflowFactory.getDocumentApproversData(
            "Document & Initiation",
          ),
          comment,
        });
      }
    } else {
      await this.service.usersAssignmentPage.enterCommentsAndSubmit(comment);
    }

    await this.finalizeWorkflowAction({ userDetails, workflowStep });
  }

  async withdraw(workflowStep: IWorkflowStep) {
    if (!workflowStep.approvers) throw new Error(`Approver list is required`);

    await this.workflowFactory.getUsers(workflowStep);

    const userDetails = this.workflowFactory.getUser(workflowStep);

    const comment = this.workflowFactory.createComment(
      userDetails.userName,
      workflowStep.action,
    );

    await this.loginAndNavigateToTransactionList(userDetails);

    await this.sharedPages.mainList.withdraw(
      this.config.metaData.mainDetailsData.documentName,
    );

    await this.service.initiateWithdraw(
      Object.values(this.config.usersData).filter((user) => {
        if (user.role !== EmployeeRole.Author) {
          if (user.role === EmployeeRole.INITIATION_APPROVER) {
            user.role = "initiation Approver" as EmployeeRole;
          }
          return user;
        }
      }),
      comment,
    );

    await this.finalizeWorkflowAction({ userDetails, workflowStep });
  }

  private async loginAndNavigateToTransactionList(
    userDetails: Employee,
  ): Promise<void> {
    const session = await this.utility.loginAndNavigateToTransactionList(
      userDetails,
      async () => {
        await this.service.navigateToTransactionList();
      },
    );

    if (typeof session === "string") {
      throw new Error(`${session}`);
    }
  }

  private async editDocumentAfterFilter(): Promise<void> {
    const isDraft =
      this.config.metaData.mainDetailsData.status ===
      EDocumentWorkflowStates.DRAFT;

    await this.utility.editAfterFilter({
      filterOption: EFilterOptions.DocumentName,
      value: this.config.metaData.mainDetailsData.documentName,
      editUrls: isDraft
        ? [
            API_URL_PARTS.documents.getFormValuesByPublicId,
            API_URL_PARTS.documents.getFormJsonForWorkflow,
            API_URL_PARTS.documents.getUserDefaultDepartments,
            API_URL_PARTS.documents.getDocumentTypesForDropdown,
            API_URL_PARTS.shared.getDepartmentsForDropdown,
            API_URL_PARTS.documents.getTemplatesForDropdown,
          ]
        : [
            API_URL_PARTS.documents.getFormValuesByPublicId,
            API_URL_PARTS.documents.getFormJsonForWorkflow,
            API_URL_PARTS.documents.getUserDefaultDepartments,
          ],
    });
  }
}
