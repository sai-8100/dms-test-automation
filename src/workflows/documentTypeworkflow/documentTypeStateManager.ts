import { EmployeeRole } from "../../utils/userManager.js";
import type { TWorkflowAction } from "../workflowActionTypes.js";

import type { IDocumentTypeConfigData } from "./documentTypeWorkflow.js";
import { EDocumentTypeWorkflowActions } from "./documentTypeWorkflowEnums.js";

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

export enum EDocumentTypeStates {
  ACTIVE = "Active",
  REVERT = "Revert",
  REJECT = "Reject",
  SENT_FOR_REVIEW = "Sent for review",
  SENT_FOR_APPROVE = "Sent For Approve",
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

export class DocumentTypeStateManager {
  private users: number = 0;
  private readonly config: IDocumentTypeConfigData;

  constructor(config: IDocumentTypeConfigData) {
    this.config = config;
  }

  updateStatus(data: { role: EmployeeRole; action: TWorkflowAction }) {
    const { role, action } = data;
    const metaData = this.config.metaData;

    if (metaData.approverRequired === "No") {
      metaData.status = EDocumentTypeStates.ACTIVE;
      console.log("Status set to 'Active'");
      return;
    }

    console.log("Executing switch statements");
    switch (metaData.status) {
      case "":
        metaData.status = EDocumentTypeStates.SENT_FOR_REVIEW;
        break;
      case EDocumentTypeStates.REVERT:
        metaData.status = EDocumentTypeStates.SENT_FOR_REVIEW;
        break;

      case EDocumentTypeStates.SENT_FOR_REVIEW:
        this.updateWorkFlowStatus({
          role,
          action,
          expectedStatus: EDocumentTypeStates.SENT_FOR_APPROVE,
        });
        break;
      case EDocumentTypeStates.SENT_FOR_APPROVE:
        this.updateWorkFlowStatus({
          role,
          action,
          expectedStatus: EDocumentTypeStates.ACTIVE,
        });
        break;
      default:
        throw new Error(`Unabled cases received, ${metaData.status}`);
    }
  }

  private updateWorkFlowStatus(data: {
    role: EmployeeRole;
    action: TWorkflowAction;
    expectedStatus: EDocumentTypeStates;
  }) {
    const { role, action, expectedStatus } = data;

    const metaData = this.config.metaData;
    const usersData = this.config.usersData;

    if (action === EDocumentTypeWorkflowActions.REJECT) {
      metaData.status = EDocumentTypeStates.REJECT;
      return;
    }

    if (action === EDocumentTypeWorkflowActions.REVERT) {
      metaData.status = EDocumentTypeStates.REVERT;
      return;
    }

    this.users =
      this.users === 0
        ? Object.values(usersData).filter((user) => user.role === role).length
        : this.users;

    if (this.users === 1) {
      metaData.status = expectedStatus;
      this.users = 0;
    } else {
      this.users = this.users - 1;
    }
  }

  updateLastActionDetails(userName: string, action: TWorkflowAction) {
    this.config.metaData.lastAction.actor = userName;
    this.config.metaData.lastAction.action = action;
  }
}
