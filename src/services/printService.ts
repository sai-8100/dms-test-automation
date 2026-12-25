import type { Page } from "@playwright/test";
import { PrintInitiationPage } from "../pages/printPages/initiationPage.js";
import {
  PrintActionsPage,
  type IDestroyPrintDocumentData,
} from "../pages/printPages/printActionsPage.js";
import { SharedActions } from "../pages/sharedPages/sharedActionsPage.js";
import { SharedPage } from "../pages/sharedPages/sharedPages.js";
import {
  EmployeeRole,
  type Employee,
  type IWorkflowStep,
} from "../utils/userManager.js";
import { getPasswordFromEnv } from "../utils/password.js";
import {
  EPrintWorkflowActions,
  type IPrintMetaData,
} from "../workflows/printworkflow/printworkflow.js";

export class PrintServie {
  private readonly page: Page;

  private readonly initiate: PrintInitiationPage;
  private readonly printActions: PrintActionsPage;

  private readonly sharedPages: SharedPage;

  constructor(page: Page) {
    this.page = page;
    this.initiate = new PrintInitiationPage(page);
    this.printActions = new PrintActionsPage(page);

    this.sharedPages = new SharedPage(page);
  }

  get initiation() {
    return this.initiate;
  }

  async initiatePrintRequest(
    metaData: IPrintMetaData,
    users: Employee[],
    comments: string,
  ) {
    await this.initiate.openPrintRequest();
    await this.initiate.openAddDocumentDialog();
    await this.initiate.addDocument(metaData);
    await this.initiate.enterRequestDetails(metaData);
    await this.initiate.assignApprovers(users);
    await this.initiate.submitRequest(comments);
  }

  async requestAdditionalCopyPrint(
    metaData: IPrintMetaData,
    usersData: Record<string, Employee>,
  ): Promise<void> {
    await this.sharedPages.leftNavigation.navigateToPrint(
      "Printed Documents List",
    );

    await this.printActions.additionalCopyPrintRequest(metaData);

    await this.sharedPages.userAssignmentOrApproval.assignUsers(
      Object.values(usersData).filter(
        (user) => user.role !== EmployeeRole.Reader,
      ),
    );

    await this.initiate.submitRequest("Requesting additiona print request.");
  }

  async printDocument(
    metaData: IPrintMetaData,
    userDetails: Employee,
    workflowStep: IWorkflowStep,
  ) {
    await this.sharedPages.leftNavigation.navigateToPrint(
      workflowStep.action === EPrintWorkflowActions.ADDITIONAL_COPY
        ? "Additional Copy Print List"
        : "Printed Documents List",
    );

    if (workflowStep.appliesTo === EPrintWorkflowActions.ADDITIONAL_COPY) {
      await this.sharedPages.mainList.clickMoreActions(
        metaData.requestNumber.toString(),
      );
    } else {
      workflowStep.action === EPrintWorkflowActions.PRINT
        ? await this.printActions.printDocument(metaData)
        : await this.printActions.reprintDocument(
            metaData.documentName,
            "Comment Comment Comment",
          );
    }

    const popupPromise = this.page.waitForEvent("popup");

    if (workflowStep.appliesTo === EPrintWorkflowActions.ADDITIONAL_COPY) {
      await this.printActions.printAdditionalCopy();
    } else {
      await this.sharedPages.eSignPage.eSign_(getPasswordFromEnv(), false);
    }

    const popup = await popupPromise;

    await SharedActions.waitForPrintDocument(popup);

    if (await this.page.getByText("Unable to print the document.").isVisible())
      throw new Error(`Unable to print the Document`);

    await this.sharedPages.leftNavigation.waitForTableContent();
  }

  /**
   * Accepts the printed copies and completes e-signature.
   */
  async acceptPrintedCopies(
    metaData: IPrintMetaData,
    userDetails: Employee,
    comments: string,
  ): Promise<void> {
    await this.printActions.acceptPrintedCopies(
      metaData.documentName,
      comments,
    );

    await this.eSign(userDetails);
  }

  /**
   * Returns the printed documents and completes e-signature.
   */
  async returnPrintedDocuments(
    metaData: IPrintMetaData,
    userDetails: Employee,
    workflowStep: IWorkflowStep,
    comments: string,
  ): Promise<void> {
    await this.printActions.returnPrintedDocuments(
      metaData,
      comments,
      workflowStep,
    );

    await this.eSign(userDetails);
  }

  /**
   * Verifies the returned printed copies and completes e-signature.
   */
  async verifyPrintedCopies(
    metaData: IPrintMetaData,
    userDetails: Employee,
    workflowStep: IWorkflowStep,
    comments: string,
  ): Promise<void> {
    await this.printActions.verifyPrintedCopies(
      metaData,
      workflowStep,
      comments,
    );

    await this.eSign(userDetails);
  }

  /**
   * Destroys the printed documents and completes e-signature.
   */
  async destroyPrintedDocuments(
    metaData: IPrintMetaData,
    userDetails: Employee,
    data: IDestroyPrintDocumentData,
    worflowStep: IWorkflowStep,
  ): Promise<void> {
    await this.printActions.destroyPrintedDocuments(
      metaData,
      data,
      worflowStep,
    );

    if (
      worflowStep.action !== EPrintWorkflowActions.VALIDATE_DESTROY_RESTRICTION
    )
      await this.eSign(userDetails);
  }

  async loginAndNavigateToPrintList(
    userDetails: Employee,
    workflowStep?: IWorkflowStep,
  ) {
    await this.sharedPages.loginPage.loginAndNavigateToDashboard(userDetails);

    await this.sharedPages.leftNavigation.navigateToPrint(
      workflowStep?.action === EPrintWorkflowActions.PRINT
        ? "Printed Documents List"
        : workflowStep?.appliesTo === EPrintWorkflowActions.ADDITIONAL_COPY
          ? "Additional Copy Print List"
          : "Print Request List",
    );
  }

  async eSign(userDetails: Employee) {
    await this.sharedPages.eSignPage.eSign_(getPasswordFromEnv());
    await SharedActions.waitForTableContent(this.page);
  }

  async edit(requestNumber: Number) {
    // await this.sharedPages.filter.filterBy([
    //   { option: EFilterOptions.RequestNumber, value: requestNumber.toString() },
    // ]);
    await this.sharedPages.mainList.clickEdit({});
  }
}
