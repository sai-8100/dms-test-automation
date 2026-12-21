import { expect, type Page } from "@playwright/test";
import { SharedPage } from "../../pages/sharedPages/sharedPages.js";
import type { PrintServie } from "../../services/printService.js";
import {
  EmployeeRole,
  type Employee,
  type IWorkflowStep,
  type UserManager,
} from "../../utils/userManager.js";
import { PrintStateManager } from "./printStateManager.js";
import { PrintWorkflowFactory } from "./printWorkflowFactory.js";

export interface IAdditionalCopyPrintRequestDetails {
  requestNumber: Number;
  copyNumber: string;
  numberOfCopies: string;
  pageNumbers: string;
  selectionType: "All Pages" | "Custom Pages" | "Range";
  customPages?: string;
  rangeFromValue?: string;
  rangeToValue?: string;
  requestStatus: "Pending" | "Completed" | "Initiated";
  status: EPrintListStates;
}

export interface IReturnAndDestruction {
  usageType:
    | "Used"
    | "UnUsed"
    | "Missed"
    | "Print Not Recieved"
    | "Damaged"
    | "Others";

  returnNumber: string;
  returnStatus: EPrintListStates;
  returnedCopies: string[];
  destructionBy: string;
  destructionDate: string;
  storageLocation: string;
  isDocReturned: Boolean;
  drKey: string;
}

export interface IPrintMetaData {
  department: string;
  documentType: string;
  documentStatus: "Effective" | "Active" | string;
  documentName: string;
  copyType:
    | "Uncontrolled Copy"
    | "Controlled Copy"
    | "Issued Copy"
    | "Master Copy"
    | "Reference Copy"
    | "Display Copy"
    | "Training Copy"
    | "Regulatory Copy"
    | string;
  pageNumbers: string;
  referrals: "Yes" | "No" | string;
  copies: string;
  watermark: "Yes" | "No" | string;
  requestType: "Print" | "Download";
  purpose: string;
  printRequestListStatus: EPrintListStates;
  printedDocumentsListStatus: EPrintListStates;
  additionalDocumentPrintListStatus: EPrintListStates;
  returnAndDestructionList: EPrintListStates;
  returnDateType: "Review Date" | "Return Date";
  returnDays: number;
  returnDate: string;
  totalPages: string;
  attachmentPath: string;
  usageType: string;
  listStatus: EPrintListStates;
  createdOn: string;
  createdBy: string;
  requestNumber: Number;
  copyNumbers: string[] | string;
  returnCount: number;
  printedBy: string;
  returnAndDestructionDetails: IReturnAndDestruction[];
  additionalCopyRequestDetails: IAdditionalCopyPrintRequestDetails[];
}

export interface IPrintConfig {
  metaData: IPrintMetaData;
  workFlow: IWorkflowStep[];
  usersData: Record<string, Employee>;
}

export enum EPrintWorkflowActions {
  INITIATION = "Initiation",
  REVIEW = "Review",
  APPROVE = "Approve",
  REVERT = "Revert",
  REJECT = "Reject",
  PRINT = "Print",
  REPRINT = "Reprint",
  ACCEPT = "Accept",
  RETURN = "Return",
  VERIFICATION_REVERT = "Verification Revert",
  VERIFICATION_APPROVE = "Verification Approve",
  DESTROY = "Destroy",
  VALIDATE_DESTROY_RESTRICTION = "Validate Destroy Restriction",
  ADDITIONAL_COPY = "Additional Copy",
  MODIFY = "Modify",
}

export enum EPrintListStates {
  SENT_FOR_REVIEW = "Sent For Reviewal",
  SEND_FOR_APPROVAL = "Sent for approval",
  REVERTED = "Reverted",
  APPROVED = "Approved",
  PENDING = "Pending",
  COMPLETED = "Completed",
  REPRINTED = "Reprinted",
  ACCEPTED = "Accepted",
  RETURN_INITIATED = "Return Initiated",
  RETURN_PENDING = "Return Pending",
  RETURN_VERIFICATION_COMPLETED = "Return Verification Completed",
  LIST_REVERT = "Revert",
  LIST_RETURN_INITIATED = "Return Initiated",
  LIST_DESTRUCTION_PENDING = "Destruction Pending",
}

export class PrintWorkflow {
  private readonly page: Page;
  private readonly config: IPrintConfig;
  private readonly service: PrintServie;
  private readonly userManager: UserManager;

  private readonly factory: PrintWorkflowFactory;
  private readonly stateManager: PrintStateManager;

  private readonly sharedPages: SharedPage;

  constructor(
    page: Page,
    config: unknown,
    service: unknown,
    userManager: UserManager,
  ) {
    this.page = page;
    this.config = config as IPrintConfig;
    this.service = service as PrintServie;
    this.userManager = userManager;

    this.factory = new PrintWorkflowFactory(this.config);
    this.stateManager = new PrintStateManager(this.config, page);

    this.sharedPages = new SharedPage(page);
  }

  private getUser(workflowStep: IWorkflowStep) {
    const user = this.config.usersData[workflowStep.user];

    if (!user)
      throw new Error(
        `No user found in UsersData with the username: ${workflowStep.user}`,
      );

    return user;
  }

  async initiate(workflowStep: IWorkflowStep) {
    if (
      !this.config.metaData.printRequestListStatus &&
      this.config.metaData.printRequestListStatus !==
        EPrintListStates.SENT_FOR_REVIEW
    )
      this.config.usersData = await this.userManager.getApprovers(
        workflowStep.approvers,
      );

    const userDetails = this.getUser(workflowStep);

    await this.service.loginAndNavigateToPrintList(userDetails);

    if (
      this.config.metaData.printRequestListStatus ===
      EPrintListStates.SENT_FOR_REVIEW
    ) {
      await expect(
        this.page
          .getByRole("row", { name: this.config.metaData.documentName })
          .getByRole("button", { name: "Edit" }),
      ).toBeHidden();

      await this.sharedPages.mainList.history(
        this.config.metaData.requestNumber.toString(),
        { actionBy: userDetails.userName },
      );

      return;
    } else {
      await this.stateManager.updatePrintMetaDataFromFirstRow(
        "Request Number",
        this.config.metaData,
      );

      await this.service.initiatePrintRequest(
        this.config.metaData,
        Object.values(this.config.usersData).filter(
          (user) => user.role !== EmployeeRole.Reader,
        ),
        "Initiating a new print request",
      );

      await this.service.eSign(userDetails);

      this.config.metaData.createdBy = userDetails.userName;
      this.stateManager.updateStatus(
        workflowStep,
        userDetails,
        "Print Request List",
      );

      await this.stateManager.updatePrintMetaDataFromFirstRow(
        "Created Date",
        this.config.metaData,
      );
    }

    await this.sharedPages.mainList.listValidation(
      this.factory.getPrintRequestListValidationData(),
    );

    await this.sharedPages.logoutPage.logout();
  }

  async approve(workflowstep: IWorkflowStep) {
    const userDetails = this.getUser(workflowstep);

    await this.service.loginAndNavigateToPrintList(userDetails, workflowstep);

    await expect(
      this.page.getByRole("row", {
        name: this.config.metaData.requestNumber.toString(),
      }),
    ).toBeVisible();

    if (
      !(await this.page
        .getByRole("row", {
          name: this.config.metaData.requestNumber.toString(),
        })
        .getByRole("button", { name: "Edit" })
        .isVisible())
    ) {
      await this.sharedPages.mainList.history(
        this.config.metaData.requestNumber.toString(),
        { actionBy: userDetails.userName },
      );
    } else {
      await this.service.edit(this.config.metaData.requestNumber);

      await this.sharedPages.userAssignmentOrApproval.approveDocument(
        `${workflowstep.action} the document`,
        workflowstep.action,
      );

      await this.service.eSign(userDetails);

      this.stateManager.updateStatus(
        workflowstep,
        userDetails,
        workflowstep.action === EPrintWorkflowActions.PRINT
          ? "Printed Documents List"
          : workflowstep.action === EPrintWorkflowActions.ADDITIONAL_COPY
            ? "Additional Doc List"
            : "Print Request List",
      );
    }

    await this.sharedPages.mainList.listValidation(
      this.factory.getPrintRequestListValidationData(),
    );

    await this.sharedPages.logoutPage.logout();
  }

  async print(workflowStep: IWorkflowStep) {
    const userDetails = this.getUser(workflowStep);

    await this.service.loginAndNavigateToPrintList(userDetails, workflowStep); // Required to navigate to the Printed Document list

    if (
      this.config.metaData.printedDocumentsListStatus ===
      EPrintListStates.COMPLETED
    ) {
      await this.stateManager.updatePrintMetaDataFromFirstRow(
        ["Copy Number", "Return Date"],
        this.config.metaData,
      );

      await this.sharedPages.mainList.listValidation(
        this.factory.getPrintedDocumentsListValidationData(),
      );

      await this.sharedPages.logoutPage.logout();

      return;
    }

    await this.service.printDocument(
      this.config.metaData,
      userDetails,
      workflowStep,
    );

    const location =
      workflowStep.action === EPrintWorkflowActions.PRINT
        ? "Printed Documents List"
        : workflowStep.action === EPrintWorkflowActions.REPRINT
          ? "Printed Documents List"
          : "Additional Doc List";

    this.stateManager.updateStatus(workflowStep, userDetails, location);

    if (
      workflowStep.action === EPrintWorkflowActions.PRINT &&
      workflowStep.appliesTo !== EPrintWorkflowActions.ADDITIONAL_COPY
    )
      this.config.metaData.printedBy = userDetails.userName;

    if (
      workflowStep.action === EPrintWorkflowActions.PRINT &&
      workflowStep.appliesTo !== EPrintWorkflowActions.ADDITIONAL_COPY
    ) {
      await expect(
        this.page.getByRole("row", {
          name: this.config.metaData.requestNumber.toString(),
        }),
        `The expected row didn't appear with the request number: ${this.config.metaData.requestNumber}`,
      ).toBeVisible();

      await this.stateManager.updatePrintMetaDataFromFirstRow(
        ["Copy Number", "Return Date"],
        this.config.metaData,
      );
    }

    if (
      workflowStep.action === EPrintWorkflowActions.PRINT &&
      workflowStep.appliesTo === EPrintWorkflowActions.ADDITIONAL_COPY
    ) {
      if (this.config.metaData.additionalCopyRequestDetails?.[0]) {
        this.config.metaData.additionalCopyRequestDetails[0].requestStatus =
          "Completed";
      }
    }

    await this.sharedPages.mainList.listValidation(
      this.factory.getPrintedDocumentsListValidationData(),
    );

    await this.sharedPages.logoutPage.logout();
  }

  async accept(workflowStep: IWorkflowStep) {
    const userDetails = this.getUser(workflowStep);

    await this.service.loginAndNavigateToPrintList(userDetails);

    await this.sharedPages.leftNavigation.navigateToPrint(
      "Printed Documents List",
    );

    if (
      this.config.metaData.printedDocumentsListStatus ===
      EPrintListStates.ACCEPTED
    ) {
      await this.stateManager.updatePrintMetaDataFromFirstRow(
        ["Return Date"],
        this.config.metaData,
      );

      await this.sharedPages.mainList.listValidation(
        this.factory.getPrintedDocumentsListValidationData(),
      );

      await this.sharedPages.logoutPage.logout();

      return;
    }

    await this.service.acceptPrintedCopies(
      this.config.metaData,
      userDetails,
      "Accepting the printed documents.",
    );

    this.stateManager.updateStatus(
      workflowStep,
      userDetails,
      "Printed Documents List",
    );

    await this.sharedPages.leftNavigation.navigateToPrint("Print Request List");

    await this.sharedPages.leftNavigation.navigateToPrint(
      "Printed Documents List",
    );

    await this.stateManager.updatePrintMetaDataFromFirstRow(
      ["Return Date"],
      this.config.metaData,
    );

    await this.sharedPages.mainList.listValidation(
      this.factory.getPrintedDocumentsListValidationData(),
    );

    await this.sharedPages.logoutPage.logout();
  }

  async return(workflowStep: IWorkflowStep) {
    const userDetails = this.getUser(workflowStep);

    await this.service.loginAndNavigateToPrintList(userDetails);

    await this.sharedPages.leftNavigation.navigateToPrint(
      "Printed Documents List",
    );

    let returnAndDestructionObj: IReturnAndDestruction | undefined;

    if (this.config.metaData.returnAndDestructionDetails)
      returnAndDestructionObj =
        this.config.metaData.returnAndDestructionDetails.find(
          (obj) => obj.drKey === workflowStep.appliesTo,
        );

    if (!returnAndDestructionObj) this.factory.initiatePrintData(workflowStep);

    if (this.config.metaData.returnAndDestructionDetails)
      returnAndDestructionObj =
        this.config.metaData.returnAndDestructionDetails.find(
          (obj) => obj.drKey === workflowStep.appliesTo,
        );

    if (
      returnAndDestructionObj &&
      returnAndDestructionObj.isDocReturned === false
    )
      await this.service.returnPrintedDocuments(
        this.config.metaData,
        userDetails,
        workflowStep,
        "Returning the printed documents.",
      );

    if (
      returnAndDestructionObj &&
      returnAndDestructionObj.isDocReturned === false
    ) {
      returnAndDestructionObj.isDocReturned = true;
    }

    if (
      returnAndDestructionObj &&
      returnAndDestructionObj.returnStatus !== EPrintListStates.RETURN_INITIATED
    )
      this.stateManager.updateStatus(
        workflowStep,
        userDetails,
        "Return And Destruction List",
      );

    await this.sharedPages.mainList.clickMoreActions(
      this.config.metaData.requestNumber.toString(),
    );
    await this.page.getByRole("button", { name: "List" }).click();

    const docuemntsDialog = this.page.getByRole("dialog", {
      name: "Documents",
    });

    await expect(docuemntsDialog).toBeVisible();

    await expect(
      docuemntsDialog.getByRole("row", {
        name: `${returnAndDestructionObj!.usageType} - ${returnAndDestructionObj!.returnedCopies.join(",")}`,
      }),
    ).toBeVisible();

    await this.stateManager.updatePrintMetaDataFromFirstRow(
      ["Return Number"],
      this.config.metaData,
      workflowStep.appliesTo,
    );

    await this.sharedPages.mainList.listValidation(
      this.factory.getReturAndDestructionData(workflowStep.appliesTo ?? ""),
    );

    await docuemntsDialog.getByRole("button", { name: "Close" }).click();

    await this.sharedPages.logoutPage.logout();
  }

  async verifyReturn(workflowStep: IWorkflowStep) {
    const userDetails = this.getUser(workflowStep);

    await this.service.loginAndNavigateToPrintList(userDetails);

    await this.sharedPages.leftNavigation.navigateToPrint(
      "Printed Documents List",
    );

    const returnAndDestructionObj =
      this.config.metaData.returnAndDestructionDetails.find(
        (returnObj) => returnObj.drKey === workflowStep.appliesTo,
      );

    if (!returnAndDestructionObj)
      throw new Error(
        `Unable to find the return and destruction to verify the returned documents`,
      );

    if (
      returnAndDestructionObj &&
      returnAndDestructionObj.returnStatus !==
        EPrintListStates.RETURN_VERIFICATION_COMPLETED &&
      returnAndDestructionObj.returnStatus !==
        EPrintListStates.LIST_DESTRUCTION_PENDING
    ) {
      await this.service.verifyPrintedCopies(
        this.config.metaData,
        userDetails,
        workflowStep,
        "Document is under Return verification",
      );

      this.stateManager.updateStatus(
        workflowStep,
        userDetails,
        "Return And Destruction List",
      );
    }

    await this.sharedPages.mainList.clickMoreActions(
      this.config.metaData.requestNumber.toString(),
    );
    await this.page.getByRole("button", { name: "List" }).click();

    const docuemntsDialog = this.page.getByRole("dialog", {
      name: "Documents",
    });

    await expect(docuemntsDialog).toBeVisible();

    await expect(
      docuemntsDialog.getByRole("row", {
        name: `${returnAndDestructionObj.usageType} - ${returnAndDestructionObj.returnedCopies.join(",")}`,
      }),
    ).toBeVisible();

    if (workflowStep.destruction && workflowStep.destruction === "Yes") {
      await this.stateManager.updatePrintMetaDataFromFirstRow(
        ["Destruction By"],
        this.config.metaData,
        workflowStep.appliesTo,
      );
    }

    await this.sharedPages.mainList.listValidation(
      this.factory.getReturAndDestructionData(workflowStep.appliesTo ?? ""),
    );

    await docuemntsDialog.getByRole("button", { name: "Close" }).click();

    await this.sharedPages.logoutPage.logout();
  }

  async destroy(workflowStep: IWorkflowStep) {
    const userDetails = this.getUser(workflowStep);

    await this.service.loginAndNavigateToPrintList(userDetails);

    await this.sharedPages.leftNavigation.navigateToPrint(
      "Printed Documents List",
    );

    await this.service.destroyPrintedDocuments(
      this.config.metaData,
      userDetails,
      {
        comments: "Initiating destruction of printed documents.",
        date: new Date(),
        role: "Approver",
        user: "DMS Approver",
      },
      workflowStep,
    );

    if (
      workflowStep.action !== EPrintWorkflowActions.VALIDATE_DESTROY_RESTRICTION
    )
      this.stateManager.updateStatus(
        workflowStep,
        userDetails,
        "Return And Destruction List",
      );

    await this.sharedPages.mainList.clickMoreActions(
      this.config.metaData.requestNumber.toString(),
    );
    await this.page.getByRole("button", { name: "List" }).click();

    const docuemntsDialog = this.page.getByRole("dialog", {
      name: "Documents",
    });

    await expect(docuemntsDialog).toBeVisible();

    const returnAndDestructionDetails =
      this.config.metaData.returnAndDestructionDetails.filter(
        (returnObj) => returnObj.drKey === workflowStep.appliesTo,
      )[0];

    await expect(
      docuemntsDialog.getByRole("row", {
        name: `${returnAndDestructionDetails.usageType} - ${returnAndDestructionDetails.returnedCopies.join(",")}`,
      }),
    ).toBeVisible();

    await this.sharedPages.mainList.listValidation(
      this.factory.getReturAndDestructionData(workflowStep.appliesTo ?? ""),
    );

    await docuemntsDialog.getByRole("button", { name: "Close" }).click();

    await this.sharedPages.logoutPage.logout();
  }

  async additionalCopyPrint(workflowStep: IWorkflowStep) {
    this.config.usersData = await this.userManager.getModificationUsers({
      existingUsers: this.config.usersData,
      approvers: workflowStep.approvers ?? [],
    });

    const userDetails = this.getUser(workflowStep);

    await this.service.loginAndNavigateToPrintList(userDetails, workflowStep);

    this.factory.getAdditionalCopyPrintRequestData(workflowStep);

    await this.service.requestAdditionalCopyPrint(
      this.config.metaData,
      this.config.usersData,
    );

    await this.service.eSign(userDetails);

    if (this.config.metaData.additionalCopyRequestDetails?.[0]) {
      this.config.metaData.additionalCopyRequestDetails[0].requestStatus =
        "Pending";
    }

    // this.stateManager.updateStatus(workflowStep, userDetails);

    await this.sharedPages.logoutPage.logout();
  }

  async modify(workflowStep: IWorkflowStep) {
    const user = this.getUser(workflowStep);

    console.log("Modify method is called");
    await this.service.loginAndNavigateToPrintList(user, workflowStep);

    await this.service.edit(this.config.metaData.requestNumber);

    this.factory.getAdditionalCopyPrintRequestData(workflowStep);

    await this.service.requestAdditionalCopyPrint(
      this.config.metaData,
      this.config.usersData,
    );

    await this.sharedPages.userAssignmentOrApproval.assignUsers(
      Object.values(this.config.usersData).filter(
        (user) => user.role !== EmployeeRole.Reader,
      ),
    );

    console.log("E-Sign - triggering from workflow");
    await this.service.eSign(user);

    await this.sharedPages.logoutPage.logout();
  }
}
