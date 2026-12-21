import type { Page } from "@playwright/test";
import { DOCUMENT_TYPE_APIS } from "../../pages/documentTypePage/documentTypeAPIs.js";
import { SharedActions } from "../../pages/sharedPages/sharedActionsPage.js";
import type {
  Employee,
  IWorkflowStep,
  UserManager,
} from "../../utils/userManager.js";
import { getWorkflowUser } from "../sharedWorkflow/sharedWorkflowUtils.js";
import type { TWorkflowAction } from "../workflowActionTypes.js";
import type { IDocumentTypeConfigData } from "./documentTypeWorkflow.js";
import { EDocumentTypeWorkflowActions } from "./documentTypeWorkflowEnums.js";

export interface IDocumentListValidationData {
  templateNO: string;
  templateName: string;
  documentNo: string;
  version: string;
  documentName: string;
  createdBy: string;
  createdDate: string;
  status: string;
  effectiveDate: string;
  reviewDate: string;
  department: string;
  documentTypeName: string;
}

export interface IDocumentTypeListValidationData {
  documentType: string;
  projectCode: string;
  businessUnit: string;
  reviewPeriod: string;
  trainingRequired: string;
  approverRequired: string;
  status: string;
  numberingFormat: string;
  headeroption: string;
}

export class DocumentTypeFactory {
  private readonly page: Page;
  private readonly config: IDocumentTypeConfigData;
  private readonly userManager: UserManager;

  constructor(
    config: IDocumentTypeConfigData,
    page: Page,
    userManager: UserManager,
  ) {
    this.config = config;
    this.page = page;
    this.userManager = userManager;
  }

  getUser(userKey: string): Employee {
    return getWorkflowUser(this.config.usersData, userKey);
  }

  createComment(userName: string, action: TWorkflowAction): string {
    switch (action) {
      case EDocumentTypeWorkflowActions.CREATION:
        return `The document is created by ${userName} and sent for review and approval.`;
      case EDocumentTypeWorkflowActions.SUBMIT:
        return `The document is updated, submited by ${userName} and sent for review and approval.`;
      case EDocumentTypeWorkflowActions.REVIEW:
        return `The document is reviewed by ${userName} and sent for approval.`;
      case EDocumentTypeWorkflowActions.APPROVE:
        return `The document type is approved by ${userName}.`;
      case EDocumentTypeWorkflowActions.REVERT:
        return `The document is reverted by ${userName} for updates.`;
      case EDocumentTypeWorkflowActions.REJECT:
        return `The document is rejected by ${userName}.`;
      case EDocumentTypeWorkflowActions.UPDATE:
        return `The document is updated by ${userName} and sent for review and approval.`;
      default:
        throw new Error(
          `No workflow comment template found for action: ${action}`,
        );
    }
  }

  async setUniqueDocumentName(data: { token: string; charLength: number }) {
    const { token, charLength } = data;
    const mainDetails = this.config.metaData;

    if (!mainDetails.documentTypeName) {
      mainDetails.documentTypeName = await SharedActions.generateUniqueName({
        name: "Document Type ",
        request: this.page.request,
        url: DOCUMENT_TYPE_APIS.DOCUMENT_TYPE_NAME_CHECK_URL,
        token,
        numberOfCharacters: charLength, // we will get 6 characters.
        attempts: 3,
      });
    }
  }

  async setUniqueCode(data: { token: string; codeLength: number }) {
    const { token, codeLength } = data;
    const mainDetails = this.config.metaData;

    if (!mainDetails.documentCode) {
      mainDetails.documentCode = await SharedActions.generateUniqueName({
        name: "",
        request: this.page.request,
        url: DOCUMENT_TYPE_APIS.DOCUMENT_CODE_CHECK_URL,
        token,
        numberOfCharacters: codeLength, // we will get 6 characters.
        attempts: 3,
      });
    }
  }

  async setDocumentTypeNameAndCode(data: {
    token: string;
    charLength: number;
    codeLength: number;
  }) {
    const { token, charLength, codeLength } = data;
    await this.setUniqueDocumentName({ token, charLength });
    await this.setUniqueCode({ token, codeLength });
  }

  async getUsers(workflowStep: IWorkflowStep) {
    switch (workflowStep.action) {
      case EDocumentTypeWorkflowActions.CREATION:
        console.log("Creation statement is executed");
        if (
          this.config.usersData !== undefined &&
          Object.values(this.config.usersData).length !== 0
        ) {
          console.log(
            "Users have already been existed, continuing with the existing users",
          );
          return;
        }

        if (
          !workflowStep.approvers ||
          typeof workflowStep.approvers !== "object"
        )
          throw new Error(`Approvers objet isn't included in the workflow`);

        console.log("Returning the new users");

        this.config.usersData = await this.userManager.getCreationUsers({
          approvers: workflowStep.approvers,
          existingUsers: this.config.usersData,
        });
        break;
      case EDocumentTypeWorkflowActions.SUBMIT:
        if (
          this.config.usersData !== undefined &&
          Object.values(this.config.usersData).length !== 0
        )
          return;
        throw new Error(
          `Found empty users data, without users data approval process cannot be completed, action received: ${workflowStep.action}`,
        );
      case EDocumentTypeWorkflowActions.UPDATE:
        this.config.usersData = await this.userManager.getModificationUsers({
          existingUsers: this.config.usersData,
          approvers: workflowStep.approvers ?? [],
        });
        break;
      default:
        throw new Error(
          `Unhandled action received to get users from the userManager, Received action: ${workflowStep.action}`,
        );
    }
  }

  getListValidationData(
    action?: TWorkflowAction,
  ): IDocumentTypeListValidationData {
    const metaData = this.config.metaData;

    return {
      documentType: metaData.documentTypeName,
      projectCode: metaData.projectCodeRequired,
      businessUnit: "-",
      reviewPeriod: metaData.reviewPeriod,
      trainingRequired: metaData.trainingProcessType,
      approverRequired: metaData.approverRequired === "Yes" ? "true" : "false",
      status: metaData.status,
      numberingFormat: "-",
      headeroption: metaData.headerRequired === "Yes" ? "true" : "false",
    };
  }
}
