import type { Page } from "@playwright/test";
import { SharedActions } from "../../pages/sharedPages/sharedActionsPage.js";
import {
  type Employee,
  type IWorkflowStep,
  type UserManager,
} from "../../utils/userManager.js";
import { getWorkflowUser } from "../sharedWorkflow/sharedWorkflowUtils.js";
import { ETemplateActions, type ITemplateConfig } from "./templateWorkflow.js";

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

export class TemplateFactory {
  private readonly page: Page;
  private readonly config: ITemplateConfig;
  private readonly userManager: UserManager;

  constructor(config: ITemplateConfig, page: Page, userManager: UserManager) {
    this.config = config;
    this.page = page;
    this.userManager = userManager;
  }

  getUser(workflowStep: IWorkflowStep): Employee {
    return getWorkflowUser(this.config.usersData, workflowStep.user);
  }

  createComment(userName: string, action: ETemplateActions): string {
    const status = this.config.metaData.status;
    switch (action) {
      case ETemplateActions.CREATION:
        return `The document is created by ${userName} and sent for review and approval.`;
      case ETemplateActions.REVIEW:
        return `The document is reviewed by ${userName} and sent for approval.`;
      case ETemplateActions.APPROVE:
        return status === ETemplateActions.AT_APPROVER
          ? `The document is approved by ${userName} and sent for activation.`
          : `The document is approved by ${userName}.`;
      case ETemplateActions.REVERT:
        return `The document is reverted by ${userName} for updates.`;
      case ETemplateActions.REJECT:
        return `The document is rejected by ${userName}.`;
      case ETemplateActions.UPDATE:
        return `The document is updated by ${userName} and sent for review and approval.`;
      case ETemplateActions.REVISION:
        return `The document revision is initiated by ${userName} and sent for review and approval.`;
      default:
        throw new Error(
          `No workflow comment template found for action: ${action}`,
        );
    }
  }

  async setUniqueDocumentName(data: { token: string; templateName?: string }) {
    const mainDetails = this.config.metaData;

    if (!mainDetails.templateName) {
      mainDetails.templateName = await SharedActions.generateUniqueName({
        name: "Template",
        request: this.page.request,
        // url: API_URL_PARTS.template.templateNameUrl,
        // token: data.token,
        numberOfCharacters: 8, // we will get 6 characters.
        attempts: 3,
      });
    }
  }

  async setAliasName(name?: string, numberOfChars?: number) {
    if (!this.config.metaData.aliasName)
      this.config.metaData.aliasName = await SharedActions.generateUniqueName({
        name: name ?? "",
        request: this.page.request,
        numberOfCharacters: numberOfChars ?? 6,
      });
  }

  //   get24HoursFormattedDate(date: string): string {
  //     const normalizedDate = date?.trim();

  //     if (
  //       !normalizedDate ||
  //       normalizedDate.toLowerCase() === "na" ||
  //       normalizedDate === ""
  //     ) {
  //       return normalizedDate ?? "";
  //     }

  //     const parsedDate = new Date(
  //       normalizedDate.endsWith("Z") ? normalizedDate : `${normalizedDate}Z`,
  //     );

  //     if (Number.isNaN(parsedDate.getTime())) {
  //       return normalizedDate;
  //     }

  //     const parts = new Intl.DateTimeFormat("en-GB", {
  //       day: "2-digit",
  //       month: "2-digit",
  //       year: "numeric",
  //       hour: "2-digit",
  //       minute: "2-digit",
  //       hour12: false,
  //       timeZone: "Asia/Kolkata",
  //     }).formatToParts(parsedDate);

  //     const get = (type: string) =>
  //       parts.find((p) => p.type === type)?.value ?? "";

  //     const formattedDate = `${get("day")}-${get("month")}-${get("year")}, ${get("hour")}:${get("minute")} IST`;
  //     return formattedDate;
  //   }

  //   getListValidationData(action?: TWorkflowAction): IDocumentListValidationData {
  //     const data = this.config.metaData;

  //     return {
  //       templateNO: data.templateNo,
  //       templateName: data.templateName,
  //       documentNo: data.documentNo,
  //       version: data.version,
  //       documentName: data.documentName,
  //       createdBy: data.createdBy,
  //       createdDate: data.createdDate,
  //       status: data.status,
  //       effectiveDate: data.effectiveDate,
  //       reviewDate: data.reviewDate,
  //       department: data.documentCreatedDept,
  //       documentTypeName: data.documentType,
  //     };
  //   }

  async getUsers(data: IWorkflowStep) {
    switch (data.action) {
      case ETemplateActions.CREATION:
        this.config.usersData = await this.userManager.getCreationUsers({
          approvers: data.approvers ?? [],
          existingUsers: this.config.usersData ?? [],
        });
        break;
      case ETemplateActions.REVISION:

      default:
        throw new Error(
          `Unhandled action received to get users from the userManager, Received action: ${data.action}`,
        );
    }
  }
}
