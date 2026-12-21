import type { Page } from "@playwright/test";
import { DOCUMENT_APIS } from "../../pages/document/documentAPIs.js";
import { SharedActions } from "../../pages/sharedPages/sharedActionsPage.js";
import {
  EmployeeRole,
  type Employee,
  type IWorkflowStep,
  type UserManager,
} from "../../utils/userManager.js";
import { getWorkflowUser } from "../sharedWorkflow/sharedWorkflowUtils.js";
import type { TWorkflowAction } from "../workflowActionTypes.js";
import type { IDocumentConfig, IDocumentMetaData } from "./documentWorkflow.js";
import {
  EDocumentWorkflowActions,
  EDocumentWorkflowStates,
} from "./documentWorkflowEnums.js";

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

export class DocumentWorkFlowFactory {
  private readonly page: Page;
  private readonly config: IDocumentConfig;
  private readonly userManager: UserManager;

  constructor(config: IDocumentConfig, page: Page, userManager: UserManager) {
    this.config = config;
    this.page = page;
    this.userManager = userManager;
  }

  getUser(workflowStep: IWorkflowStep): Employee {
    return getWorkflowUser(this.config.usersData, workflowStep.user);
  }

  createComment(userName: string, action: TWorkflowAction): string {
    const status = this.config.metaData.mainDetailsData.status;
    switch (action) {
      case EDocumentWorkflowActions.CREATION:
        return `The document is created by ${userName} and sent for review and approval.`;
      case EDocumentWorkflowActions.SUBMIT:
        return `The document is updated, submited by ${userName} and sent for review and approval.`;
      case EDocumentWorkflowActions.REVIEW:
        return `The document is reviewed by ${userName} and sent for approval.`;
      case EDocumentWorkflowActions.APPROVE:
        return status === EDocumentWorkflowStates.AT_APPROVER
          ? `The document is approved by ${userName} and sent for activation.`
          : `The document is approved by ${userName}.`;
      case EDocumentWorkflowActions.REVERT:
        return `The document is reverted by ${userName} for updates.`;
      case EDocumentWorkflowActions.REJECT:
        return `The document is rejected by ${userName}.`;
      case EDocumentWorkflowActions.UPDATE:
        return `The document is updated by ${userName} and sent for review and approval.`;
      case EDocumentWorkflowActions.ACTIVATE:
        return `The document is activated by ${userName}.`;
      case EDocumentWorkflowActions.EFFECTIVE:
        return `The document is made effective by ${userName}.`;
      case EDocumentWorkflowActions.REVISE:
        return `The document revision is initiated by ${userName} and sent for review and approval.`;
      default:
        throw new Error(
          `No workflow comment template found for action: ${action}`,
        );
    }
  }

  async setUniqueDocumentName(token: string) {
    const mainDetails = this.config.metaData.mainDetailsData;

    if (mainDetails.documentName === "") {
      mainDetails.documentName = await SharedActions.generateUniqueName({
        name: "Document",
        request: this.page.request,
        url: DOCUMENT_APIS.DOCUMENT_NAME_CHECK_URL,
        token,
        numberOfCharacters: 8, // we will get 6 characters.
        attempts: 3,
      });
    }
  }

  async setUniqueADNames() {
    for (const ad of this.config.metaData.additionalDocumentData) {
      ad.name = await SharedActions.generateUniqueName({
        name: `${ad.type}`,
        request: this.page.request,
        numberOfCharacters: 6,
      });
    }
  }

  get24HoursFormattedDate(date: string): string {
    const normalizedDate = date?.trim();

    if (
      !normalizedDate ||
      normalizedDate.toLowerCase() === "na" ||
      normalizedDate === ""
    ) {
      return normalizedDate ?? "";
    }

    const parsedDate = new Date(
      normalizedDate.endsWith("Z") ? normalizedDate : `${normalizedDate}Z`,
    );

    if (Number.isNaN(parsedDate.getTime())) {
      return normalizedDate;
    }

    const parts = new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }).formatToParts(parsedDate);

    const get = (type: string) =>
      parts.find((p) => p.type === type)?.value ?? "";

    const formattedDate = `${get("day")}-${get("month")}-${get("year")}, ${get("hour")}:${get("minute")} IST`;
    return formattedDate;
  }

  private trimText(value: string, charLength = 13): string {
    return value.length === charLength ? `${value.slice(0, 13)}...` : value;
  }

  getListValidationData(inputs: {
    action?: TWorkflowAction;
    charLength?: number;
  }): IDocumentListValidationData {
    const data = this.config.metaData.mainDetailsData;

    const validationData: IDocumentListValidationData = {
      templateNO: data.templateNo,
      templateName: data.templateName,
      documentNo: data.documentNo,
      version: data.version,
      documentName: data.documentName,
      createdBy: data.createdBy,
      createdDate: data.createdDate,
      status: data.status,
      effectiveDate: data.effectiveDate,
      reviewDate: data.reviewDate,
      department: data.documentCreatedDept,
      documentTypeName: data.documentType,
    };

    return Object.fromEntries(
      Object.entries(validationData).map(([key, value]) => [
        key,
        this.trimText(value, inputs.charLength),
      ]),
    ) as unknown as IDocumentListValidationData;
  }

  async getUsers(data: IWorkflowStep) {
    switch (data.action) {
      case EDocumentWorkflowActions.CREATION:
        if (
          this.config.usersData !== undefined &&
          Object.values(this.config.usersData).length !== 0
        )
          return;
        this.config.usersData = await this.userManager.getCreationUsers({
          approvers: data.approvers ?? [],
          existingUsers: this.config.usersData ?? [],
        });
        break;

      case EDocumentWorkflowActions.REVISE:
        this.config.usersData = await this.userManager.getCreationUsers({
          approvers: data.approvers ?? [],
          existingUsers: this.config.usersData ?? [],
        });
        break;

      case EDocumentWorkflowActions.SUBMIT:
        if (
          this.config.usersData !== undefined &&
          Object.values(this.config.usersData).length !== 0
        )
          return;
        throw new Error(
          `Found empty users data, without users data approval process cannot be completed, action received: ${data.action}`,
        );

      case EDocumentWorkflowActions.UPDATE:
        this.config.usersData = await this.userManager.getModificationUsers({
          existingUsers: this.config.usersData,
          approvers: data.approvers ?? [],
        });
        break;
      default:
        throw new Error(
          `Unhandled action received to get users from the userManager, Received action: ${data.action}`,
        );
    }
  }

  getDocumentApproversData(
    value: "Document" | "Initiation" | "Document & Initiation",
  ) {
    if (value === "Document") {
      return Object.values(this.config.usersData).filter(
        (user) =>
          user.role !== EmployeeRole.Author &&
          user.role !== EmployeeRole.Controller &&
          user.role !== EmployeeRole.INITIATION_APPROVER &&
          user.role !== EmployeeRole.INITIATION_REVIEWER,
      );
    } else if (value === "Initiation") {
      return Object.values(this.config.usersData).filter((user) => {
        if (
          user.role !== EmployeeRole.Author &&
          user.role !== EmployeeRole.Controller &&
          user.role !== EmployeeRole.Approver &&
          user.role !== EmployeeRole.Reviewer
        ) {
          if (user.role === ("Initiation Reviewer" as EmployeeRole))
            user.role = "Document Initiation Reviewer" as EmployeeRole;
          if (user.role === ("Initiation Approver" as EmployeeRole))
            user.role = "initiation Approver" as EmployeeRole;

          return user;
        }
      });
    } else {
      return Object.values(this.config.usersData).filter((user) => {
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
      });
    }
  }

  initializeDocumentData(): IDocumentMetaData {
    const timestamp = Date.now();

    return {
      mainDetailsData: {
        ccnRequired: this.config.metaData.mainDetailsData.ccnRequired,
        ccnValue: `CCN-${timestamp}`,
        documentType: this.config.metaData.mainDetailsData.documentType,
        documentNo: "",
        documentName: `Document ${timestamp}`,
        privacy: this.config.metaData.mainDetailsData.privacy,
        purposeOfInitiation: `New Document Creation ${timestamp}`,
        templateName: this.config.metaData.mainDetailsData.templateName,
        templateNo: "",
        createdDate: "",
        createdBy: "",
        effectiveDate: "NA",
        reviewDate: "NA",
        status: "" as EDocumentWorkflowStates,
        documentCreatedDept: "",
        authorLevel: 1,
        privacyDepartments: [
          ...this.config.metaData.mainDetailsData.privacyDepartments,
        ],
        version: "0.0",
        trainingRequired: "No",
        projectCodeRequired: "No",
        areRevisionUsersSelected: false,
      },

      documentData: {
        filePath: this.config.metaData.documentData.filePath,
      },

      additionalDocumentData: this.config.metaData.additionalDocumentData.map(
        (data) => ({
          type: data.type,
          name: `${data.type} ${timestamp}`,
          filepath: data.filepath,
        }),
      ),

      referenceDocumentMetaData: {
        referenceDocumentFilePaths: [
          ...this.config.metaData.referenceDocumentMetaData
            .referenceDocumentFilePaths,
        ],
        referenceLinks:
          this.config.metaData.referenceDocumentMetaData.referenceLinks.map(
            (data) => ({
              tittle: `${data.tittle} ${timestamp}`,
              link: data.link,
            }),
          ),
      },

      stages: {
        mainDetails: false,
        documentCreation: false,
        additionalDocument: false,
        referenceDocument: false,
        usersAssignment: false,
        submission: false,
      },

      trainingCopies: [...this.config.metaData.trainingCopies],

      lastAction: {
        actor: "",
        action: "",
      },
    };
  }
}
