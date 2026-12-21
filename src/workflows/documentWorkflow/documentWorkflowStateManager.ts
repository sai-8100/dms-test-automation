import type { IIntegrationData } from "../../../tests/integration.spec.js";
import {
  EmployeeRole,
  type Employee,
  type IWorkflowStep,
} from "../../utils/userManager.js";
import type { TWorkflowAction } from "../workflowActionTypes.js";
import type {
  IDevelopmentStages,
  IDocumentConfig,
} from "./documentWorkflow.js";
import {
  EDocumentWorkflowActions,
  EDocumentWorkflowStates,
} from "./documentWorkflowEnums.js";

import type { Response } from "@playwright/test";

export interface IDocumentListItem {
  Sno: number;
  TemplateNo: string;
  TemplateName: string;
  DocumentNo: string;
  Version: string;
  DocumentName: string;
  CreatedBy: string;
  CreatedDate: string;
  Status: string;
  actionable: boolean;
  TemplatePublicID: string;
  DocumentPublicId: string;
  TemplateInstancePublicId: string;
  InstancePublicId: string;
  DocumentGroup: string | null;
  Category: string | null;
  VersionPublicID: string;
  IsRenewApplicable: boolean | null;
  EffectiveDate: string;
  ReviewDate: string;
  Revised: boolean;
  DepartmentId: string;
  LatestVersionId: number;
  Withdrawn: boolean;
  Lifecyclestatus: string;
  IsUnderRenew: boolean;
  DocumentTypeName: string;
  DocumentTypePublicId: string;
}

// export interface IDocumentListResponseObject {
//   totalItems: number;
//   page: number;
//   pageSize: number;
//   items: IDocumentListItem[];
// }

// export interface IDocumentListResponse {
//   responseObject: IDocumentListResponseObject;
//   messages: unknown;
//   files: unknown;
// }

export class DocumentWorkflowStateManager {
  private users: number = 0;
  private readonly config: IDocumentConfig;

  constructor(config: IDocumentConfig) {
    this.config = config;
  }

  updateStage(stage: keyof IDevelopmentStages, completed: boolean) {
    this.config.metaData.stages[stage] = completed;
  }

  updateIntegrationData() {
    if (this.config.integrationData) {
      const mainDetailsData = this.config.metaData.mainDetailsData;
      const documentTypeData = (
        this.config.integrationData as unknown as IIntegrationData
      ).documentTypeMetaData;
      mainDetailsData.documentType = documentTypeData.documentTypeName;
      mainDetailsData.trainingRequired = documentTypeData.trainingRequired;
      mainDetailsData.projectCodeRequired =
        documentTypeData.projectCodeRequired;
    }

    return;
  }

  async updateRevisionDetails(
    listRes: Response[],
    workflowStep: IWorkflowStep,
  ) {
    const listResJson = await listRes[0]?.json();

    if (listResJson as { responseObject: { items: IDocumentListItem[] } }) {
      const listItem = (
        listResJson.responseObject.items as IDocumentListItem[]
      ).find(
        (listItem) =>
          listItem.DocumentName ===
          this.config.metaData.mainDetailsData.documentName,
      );

      if (!listItem)
        throw new Error(
          `No Document found with the name ${this.config.metaData.mainDetailsData.documentName}`,
        );

      const mainDetails = this.config.metaData.mainDetailsData;

      mainDetails.documentNo = listItem.DocumentNo;
      mainDetails.templateNo = listItem.TemplateNo;
      mainDetails.createdDate = this.get24HoursFormattedDate(
        listItem.CreatedDate,
      );
      mainDetails.createdBy = listItem.CreatedBy;
      mainDetails.documentCreatedDept = listItem.DepartmentId;
      mainDetails.version = listItem.Version;
      mainDetails.status = listItem.Status as EDocumentWorkflowStates;
      mainDetails.effectiveDate = "NA";
      mainDetails.reviewDate = "NA";
      mainDetails.authorLevel = 1;
      mainDetails.templateName = listItem.TemplateName;
      mainDetails.documentType = listItem.DocumentTypeName;
    }
  }

  updateStatus(data: { role: EmployeeRole; action: TWorkflowAction }) {
    const { role, action } = data;
    const metaData = this.config.metaData.mainDetailsData;

    switch (metaData.status) {
      case "" as EDocumentWorkflowStates:
        metaData.status = EDocumentWorkflowStates.DRAFT;
        break;
      case EDocumentWorkflowStates.EFFECTIVE:
        metaData.status = EDocumentWorkflowStates.DRAFT;
        break;
      case EDocumentWorkflowStates.REVERTED:
        if (metaData.authorLevel === 1) {
          metaData.status = EDocumentWorkflowStates.AT_INITIATION_REVIEWER;
          return;
        }

        if (metaData.authorLevel === 2) {
          metaData.status = EDocumentWorkflowStates.AT_REVIEWER;
          return;
        }

        break;
      case EDocumentWorkflowStates.SENT_FOR_ACTIVE:
        metaData.status = EDocumentWorkflowStates.SENT_FOR_EFFECTIVE;
        break;
      case EDocumentWorkflowStates.SENT_FOR_EFFECTIVE:
        metaData.status = EDocumentWorkflowStates.EFFECTIVE;
        this.config.metaData.mainDetailsData.version = (
          parseInt(this.config.metaData.mainDetailsData.version, 10) + 1
        ).toFixed(1);
        break;
      case EDocumentWorkflowStates.DRAFT:
        metaData.status = EDocumentWorkflowStates.AT_INITIATION_REVIEWER;
        break;
      case EDocumentWorkflowStates.AT_INITIATION_REVIEWER:
        this.updateWorkFlowStatus({
          role,
          action,
          expectedStatus: EDocumentWorkflowStates.AT_INITIATION_APPROVER,
        });
        break;
      case EDocumentWorkflowStates.AT_INITIATION_APPROVER:
        this.updateWorkFlowStatus({
          role,
          action,
          expectedStatus: EDocumentWorkflowStates.AT_AUTHOR,
        });
        break;

      case EDocumentWorkflowStates.AT_AUTHOR:
        metaData.status = EDocumentWorkflowStates.AT_REVIEWER;
        metaData.authorLevel = 2;
        break;
      case EDocumentWorkflowStates.AT_REVIEWER:
        this.updateWorkFlowStatus({
          role,
          action,
          expectedStatus: EDocumentWorkflowStates.AT_APPROVER,
        });
        break;

      case EDocumentWorkflowStates.AT_APPROVER:
        this.updateWorkFlowStatus({
          role,
          action,
          expectedStatus: EDocumentWorkflowStates.SENT_FOR_ACTIVE,
        });
        break;
      default:
        throw new Error(`Unabled cases received, ${metaData.status}`);
    }
  }

  private updateWorkFlowStatus(data: {
    role: EmployeeRole;
    action: TWorkflowAction;
    expectedStatus: EDocumentWorkflowStates;
  }) {
    const { role, action, expectedStatus } = data;

    const metaData = this.config.metaData.mainDetailsData;
    const usersData = this.config.usersData;

    if (action === EDocumentWorkflowActions.REJECT) {
      metaData.status = EDocumentWorkflowStates.REJECT;
      return;
    }

    if (action === EDocumentWorkflowActions.REVERT) {
      metaData.status = EDocumentWorkflowStates.REVERTED;
      return;
    }

    this.users =
      this.users === 0
        ? Object.values(usersData).filter((user) => user.role === role).length
        : this.users;

    if (this.users === 1) {
      metaData.status = expectedStatus;
      this.users = 0;
      if (expectedStatus === EDocumentWorkflowStates.AT_AUTHOR)
        this.config.metaData.mainDetailsData.authorLevel = 2;
    } else {
      this.users = this.users - 1;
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

  async updateMainDetails(data: {
    responses: Response[];
    userDetails: Employee;
    action?: TWorkflowAction;
  }) {
    const { responses, userDetails, action } = data;
    const jsonRes = await responses[0]?.json();

    if (
      Object.prototype.hasOwnProperty.call(jsonRes, "responseObject") &&
      typeof jsonRes.responseObject === "object"
    ) {
      if (
        Object.prototype.hasOwnProperty.call(jsonRes.responseObject, "items") &&
        typeof jsonRes.responseObject.items === "object"
      ) {
        const mainDetails = this.config.metaData.mainDetailsData;

        const listItem = (
          jsonRes.responseObject.items as IDocumentListItem[]
        ).find(
          (listItem) =>
            listItem.DocumentName ===
            this.config.metaData.mainDetailsData.documentName,
        );

        if (!listItem)
          throw new Error(
            `No Document found with the name ${this.config.metaData.mainDetailsData.documentName}`,
          );

        if (action === EDocumentWorkflowActions.EFFECTIVE) {
          if (!listItem.EffectiveDate && !listItem.ReviewDate)
            throw new Error(
              `Received Effective: ${listItem.EffectiveDate} & Reveiw: ${listItem.ReviewDate} Dates`,
            );

          mainDetails.effectiveDate = this.get24HoursFormattedDate(
            listItem.EffectiveDate,
          );
          mainDetails.reviewDate = this.get24HoursFormattedDate(
            listItem.ReviewDate,
          );

          return;
        }

        mainDetails.documentNo = listItem.DocumentNo;
        mainDetails.templateNo = listItem.TemplateNo;
        mainDetails.createdDate = this.get24HoursFormattedDate(
          listItem.CreatedDate,
        );
        mainDetails.createdBy = userDetails.userName;
        mainDetails.documentCreatedDept = userDetails.deptName;
        return;
      }

      throw new Error(
        `Items object doesn't exist in the recevied responseObject, Response Object of the Response is: ${JSON.stringify(jsonRes.responseObject, null, 2)}`,
      );
    }

    throw new Error(
      `ResponseObject doesn't exist in the received response to update the main details of the document. Response: ${JSON.stringify(jsonRes, null, 2)}`,
    );
  }

  updateLastActionDetails(userName: string, action: TWorkflowAction) {
    this.config.metaData.lastAction.actor = userName;
    this.config.metaData.lastAction.action = action;
  }
}
