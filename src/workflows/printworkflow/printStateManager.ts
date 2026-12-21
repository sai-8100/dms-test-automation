import { expect, type Page } from "@playwright/test";
import { EFilterOptions } from "../../components/filterComponent.js";
import { SharedPage } from "../../pages/sharedPages/sharedPages.js";
import type {
  Employee,
  EmployeeRole,
  IWorkflowStep,
} from "../../utils/userManager.js";
import type { TWorkflowAction } from "../workflowActionTypes.js";
import {
  EPrintListStates,
  EPrintWorkflowActions,
  type IPrintConfig,
  type IPrintMetaData,
} from "./printworkflow.js";

export class PrintStateManager {
  private readonly config: IPrintConfig;
  private readonly page: Page;
  private readonly sharedPages: SharedPage;

  private users: number = 0;

  constructor(config: IPrintConfig, page: Page) {
    this.config = config;
    this.page = page;
    this.sharedPages = new SharedPage(page);
  }

  updateStatus(
    workflowStep: IWorkflowStep,
    userDetails: Employee,
    location:
      | "Print Request List"
      | "Printed Documents List"
      | "Additional Doc List"
      | "Return And Destruction List",
  ) {
    const { action } = workflowStep;
    const { role } = userDetails;
    const metaData = this.config.metaData;

    if (location === "Print Request List") {
      metaData.printRequestListStatus ??= "" as EPrintListStates;

      switch (metaData.printRequestListStatus) {
        case "" as EPrintListStates:
          metaData.printRequestListStatus = EPrintListStates.SENT_FOR_REVIEW;
          break;
        case EPrintListStates.SENT_FOR_REVIEW:
          this.updateWorkFlowStatus({
            role,
            action,
            location,
            expectedStatus: EPrintListStates.SEND_FOR_APPROVAL,
          });
          break;
        case EPrintListStates.REVERTED:
          metaData.printRequestListStatus = EPrintListStates.SENT_FOR_REVIEW;

          break;

        case EPrintListStates.SEND_FOR_APPROVAL:
          this.updateWorkFlowStatus({
            role,
            action,
            location,
            expectedStatus: EPrintListStates.APPROVED,
          });
          metaData.printedDocumentsListStatus ??= EPrintListStates.PENDING;
          break;
      }
    }

    if (location === "Printed Documents List") {
      switch (metaData.printedDocumentsListStatus) {
        case EPrintListStates.PENDING:
          metaData.printedDocumentsListStatus = EPrintListStates.COMPLETED;
          break;
        case EPrintListStates.COMPLETED:
          if (workflowStep.action === EPrintWorkflowActions.REPRINT) {
            metaData.printedDocumentsListStatus = EPrintListStates.REPRINTED;
          } else {
            metaData.printedDocumentsListStatus = EPrintListStates.ACCEPTED;
          }
          break;
        case EPrintListStates.REPRINTED:
          if (workflowStep.action === EPrintWorkflowActions.ACCEPT)
            metaData.printedDocumentsListStatus = EPrintListStates.ACCEPTED;
          break;
      }
    }

    if (location === "Return And Destruction List") {
      const returnObj = metaData.returnAndDestructionDetails.find(
        (value) => value.drKey === workflowStep.appliesTo,
      );

      if (!returnObj)
        throw new Error(
          `Unable to find the return object with the DR key: ${workflowStep.appliesTo}`,
        );

      switch (returnObj.returnStatus) {
        case "" as EPrintListStates:
          if (metaData.copyNumbers.length === 0) {
            metaData.printedDocumentsListStatus =
              EPrintListStates.RETURN_INITIATED;
          } else {
            metaData.printedDocumentsListStatus =
              EPrintListStates.RETURN_PENDING;
          }

          returnObj.returnStatus = EPrintListStates.RETURN_INITIATED;
          break;

        case EPrintListStates.RETURN_INITIATED:
          if (
            workflowStep.action === EPrintWorkflowActions.VERIFICATION_REVERT
          ) {
            returnObj.returnStatus = EPrintListStates.LIST_REVERT;
          } else if (workflowStep.destruction === "Yes") {
            returnObj.returnStatus = EPrintListStates.LIST_DESTRUCTION_PENDING;
          } else if (
            workflowStep.action === EPrintWorkflowActions.VERIFICATION_APPROVE
          ) {
            returnObj.returnStatus =
              EPrintListStates.RETURN_VERIFICATION_COMPLETED;
            if (
              metaData.copyNumbers.length === 0 &&
              metaData.returnAndDestructionDetails.filter(
                (obj) =>
                  obj.returnStatus !==
                  EPrintListStates.RETURN_VERIFICATION_COMPLETED,
              ).length === 0
            ) {
              metaData.printedDocumentsListStatus =
                EPrintListStates.RETURN_VERIFICATION_COMPLETED;
            }
          }
      }
    }

    if (location === "Additional Doc List") {
      metaData.additionalDocumentPrintListStatus ??= "" as EPrintListStates;

      switch (metaData.additionalDocumentPrintListStatus) {
        case "" as EPrintListStates:
          metaData.printRequestListStatus = EPrintListStates.SENT_FOR_REVIEW;
          break;
        case EPrintListStates.SENT_FOR_REVIEW:
          this.updateWorkFlowStatus({
            role,
            action,
            location,
            expectedStatus: EPrintListStates.SEND_FOR_APPROVAL,
          });
          break;
        case EPrintListStates.REVERTED:
          metaData.printRequestListStatus = EPrintListStates.SENT_FOR_REVIEW;

          break;

        case EPrintListStates.SEND_FOR_APPROVAL:
          this.updateWorkFlowStatus({
            role,
            action,
            location,
            expectedStatus: EPrintListStates.APPROVED,
          });
          metaData.additionalDocumentPrintListStatus = EPrintListStates.PENDING;
          break;
      }
    }
  }

  private updateWorkFlowStatus(data: {
    role: EmployeeRole;
    action: TWorkflowAction;
    location: "Print Request List" | "Printed List" | "Additional Doc List";
    expectedStatus: EPrintListStates;
  }) {
    const { role, action, expectedStatus, location } = data;

    const metaData = this.config.metaData;
    const usersData = this.config.usersData;

    if (action === EPrintWorkflowActions.REVERT) {
      if (location === "Print Request List") {
        metaData.printRequestListStatus = EPrintListStates.REVERTED;
      } else {
        metaData.additionalDocumentPrintListStatus = EPrintListStates.REVERTED;
      }
      return;
    }

    this.users =
      this.users === 0
        ? Object.values(usersData).filter((user) => user.role === role).length
        : this.users;

    if (this.users === 1) {
      if (location === "Print Request List") {
        metaData.printRequestListStatus = expectedStatus;
      } else if (location === "Printed List") {
        metaData.printedDocumentsListStatus = expectedStatus;
      } else {
        metaData.additionalDocumentPrintListStatus = expectedStatus;
      }
      this.users = 0;
    } else {
      this.users = this.users - 1;
    }
  }

  private verifyCopyNumbers() {
    if (
      Number(this.config.metaData.copies) !==
      this.config.metaData.copyNumbers.length
    )
      throw new Error(
        `Selected copies: ${this.config.metaData.copies}, but got ${this.config.metaData.copyNumbers.length} number of copies, they are ${this.config.metaData.copyNumbers} `,
      );
  }

  async updatePrintMetaDataFromFirstRow(
    headerName:
      | "Request Number"
      | "Copy Number"
      | "Return Date"
      | "Created Date"
      | "Return Number"
      | "Destruction Date"
      | "Destruction By"
      | (
          | "Request Number"
          | "Copy Number"
          | "Return Date"
          | "Created Date"
          | "Return Number"
          | "Destruction Date"
          | "Destruction By"
        )[],
    metaData: IPrintMetaData,
    drKey?: string,
  ): Promise<void> {
    const headers = Array.isArray(headerName) ? headerName : [headerName];

    let columnHeaders;

    if (
      headers[0] === "Return Number" ||
      headers[0] === "Destruction Date" ||
      headers[0] === "Destruction By"
    ) {
      columnHeaders = await this.page
        .getByRole("dialog")
        .getByRole("columnheader")
        .allInnerTexts();
    } else {
      columnHeaders = await this.page.getByRole("columnheader").allInnerTexts();
    }

    if (
      headers[0] !== "Request Number" &&
      headers[0] !== "Return Number" &&
      headers[0] !== "Destruction By" &&
      headers[0] !== "Destruction Date"
    )
      await this.sharedPages.filter.filterBy([
        {
          option: EFilterOptions.RequestNumber,
          value: metaData.requestNumber.toString(),
        },
      ]);

    let firstDataRow;
    if (
      headers[0] === "Return Number" ||
      headers[0] === "Destruction Date" ||
      headers[0] === "Destruction By"
    ) {
      if (!drKey) throw new Error(`DR key required to return the documents`);
      const obj = metaData.returnAndDestructionDetails.find(
        (obj) => obj.drKey === drKey,
      );
      if (!obj)
        throw new Error(
          `Unable to find the return and destruction object with the dr key: ${drKey}`,
        );
      firstDataRow = this.page.getByRole("dialog").getByRole("row", {
        name: `${obj.usageType} - ${obj.returnedCopies.join(",")}`,
      });
    } else {
      firstDataRow = this.page.getByRole("row").nth(1);
    }

    for (const header of headers) {
      const requiredHeaderValueNo = columnHeaders.findIndex(
        (value) => value.trim() === header,
      );

      if (requiredHeaderValueNo === -1) {
        throw new Error(`Required column header not found: ${header}`);
      }

      await expect(firstDataRow).toBeVisible();

      const cellValue = (
        await firstDataRow
          .getByRole("cell")
          .nth(requiredHeaderValueNo)
          .innerText()
      ).trim();

      switch (header) {
        case "Request Number":
          metaData.requestNumber = Number(cellValue) + 1;
          break;

        case "Copy Number":
          metaData.copyNumbers = cellValue
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean);

          this.verifyCopyNumbers();
          break;

        case "Return Date":
          metaData.returnDate = cellValue;
          console.log(
            "Captured return date: ",
            cellValue,
            "In metaData: ",
            metaData.returnDate,
          );
          break;

        case "Created Date":
          if (metaData.createdOn !== cellValue) {
            console.log(
              `Your date and time didn't match with the system date time, your Date&Time: ${metaData.createdOn}, System's Date&Time: ${cellValue}`,
            );
            metaData.createdOn = cellValue;
          }
          break;

        case "Return Number":
          if (!drKey)
            throw new Error(
              `Masteruuuu, Without the DR key, how will I update the return status, assign the DR key then only I will update the status`,
            );

          const returnDocObj = metaData.returnAndDestructionDetails.find(
            (returnObj) => returnObj.drKey === drKey,
          );

          if (!returnDocObj)
            throw new Error(
              `Masteruuuuuuuu, unable to find the returned doc objec with the drKey, pleas check you drKey assigned to "appliesTo" property in the workflow object`,
            );

          returnDocObj.returnNumber = cellValue;

          break;

        case "Destruction By":
          if (!drKey)
            throw new Error(
              `Masteruuuu, Without the DR key, how will I update the return status, assign the DR key then only I will update the status`,
            );

          const returnDocObj1 = metaData.returnAndDestructionDetails.find(
            (returnObj) => returnObj.drKey === drKey,
          );

          if (!returnDocObj1)
            throw new Error(
              `Masteruuuuuuuu, unable to find the returned doc objec with the drKey, pleas check you drKey assigned to "appliesTo" property in the workflow object`,
            );

          returnDocObj1.destructionBy = cellValue;
          break;

        case "Destruction Date":
          if (!drKey)
            throw new Error(
              `Masteruuuu, Without the DR key, how will I update the return status, assign the DR key then only I will update the status`,
            );

          const returnDocObj2 = metaData.returnAndDestructionDetails.find(
            (returnObj) => returnObj.drKey === drKey,
          );

          if (!returnDocObj2)
            throw new Error(
              `Masteruuuuuuuu, unable to find the returned doc objec with the drKey, pleas check you drKey assigned to "appliesTo" property in the workflow object`,
            );

          returnDocObj2.destructionDate = cellValue;
          break;

        default:
          throw new Error(`Unhandled case was received: Case: ${header}`);
      }
    }
  }
}
