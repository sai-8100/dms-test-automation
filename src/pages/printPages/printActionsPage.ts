import { type Locator, type Page } from "@playwright/test";

import { DeleteComponent } from "../../components/deleteComponent.js";
import type { IWorkflowStep } from "../../utils/userManager.js";
import {
  EPrintListStates,
  EPrintWorkflowActions,
  type IPrintMetaData,
} from "../../workflows/printworkflow/printworkflow.js";
import { BasePage } from "../basePage/basePage.js";
import { SharedActions } from "../sharedPages/sharedActionsPage.js";
import { SharedPage } from "../sharedPages/sharedPages.js";

export interface IVerifyPrintReturnData {
  comments: string;
  storageLocation: string;
  destructionStatus: "Yes" | "No";
  date: Date;
  attachmentPath: string;
  actionType: "Revert" | "Approve";
}

export interface IDestroyPrintDocumentData {
  comments: string;
  date: Date;
  role: string;
  user: string;
}

export interface IAdditionalCopyPrintData {
  printedBy: string;
  copies: string;
  customPages: string;
}

export class PrintActionsPage extends BasePage {
  //Delete Component
  private readonly delete: DeleteComponent;

  // More Actions
  private readonly moreActionsButton: Locator;

  // Additional Copy Print
  private readonly additionalCopyPrintButton: Locator;
  private readonly additionalCopySelectionDropdownBtn: Locator;
  private readonly numberOfADCopiesTextbox: Locator;
  private readonly additionalCopyPrintNextButton: Locator;

  // Print
  private readonly printButton: Locator;
  private readonly returnDateDropdown: Locator;
  private readonly reviewDateOption: Locator;
  private readonly returnDateTextBox: Locator;
  private readonly reviewDateTextBox: Locator;

  // Re-print
  private readonly reprintButton: Locator;
  private readonly editReprintButton: Locator;
  private readonly reprintCommentsTextbox: Locator;

  // Accept Printed Copies
  private readonly printAcceptButton: Locator;
  private readonly acceptCommentsTextbox: Locator;
  private readonly acceptButton: Locator;

  // Return Printed Documents
  private readonly printReturnButton: Locator;
  private readonly printCopiesMultiSelect: Locator;
  private readonly usageTypeDropdown: Locator;
  private readonly usedOption: Locator;
  private readonly addButton: Locator;
  private readonly returnCommentsTextbox: Locator;
  private readonly submitButton: Locator;

  // Verify Printed Copies
  private readonly listButton: Locator;
  private readonly verifyReturnButton: Locator;
  private readonly verifyCommentsTextbox: Locator;
  private readonly storageLocationTextbox: Locator;
  private readonly destructionStatusDropdown: Locator;
  private readonly chooseDateButton: Locator;
  private readonly chooseFileButton: Locator;
  private readonly nextButton: Locator;
  private readonly actionTypeDropdown: Locator;

  // Destroy Printed Documents
  private readonly destructionCommentsTextbox: Locator;
  private readonly roleDropdown: Locator;
  private readonly userDropdown: Locator;

  private readonly sharedPages: SharedPage;

  constructor(page: Page) {
    super(page);

    this.sharedPages = new SharedPage(page);

    this.delete = new DeleteComponent(page);

    // More Actions
    this.moreActionsButton = page.getByRole("button", {
      name: "More actions",
    });

    // Additional Copy Print
    this.additionalCopyPrintButton = page.getByRole("button", {
      name: "Additional Copy Print",
    });

    this.additionalCopySelectionDropdownBtn = page.getByRole("button", {
      name: "Enter input",
    });

    this.numberOfADCopiesTextbox = page.getByRole("textbox", {
      name: "Enter input",
    });

    this.additionalCopyPrintNextButton = page.getByRole("button", {
      name: "Next",
    });

    // Print
    this.printButton = page.getByRole("button", {
      name: "Print",
      exact: true,
    });

    this.returnDateDropdown = page.getByRole("button", {
      name: "Select type of Return Date",
    });

    this.reviewDateOption = page.getByRole("option", {
      name: "Review Date",
    });

    this.returnDateTextBox = page.getByRole("combobox", {
      name: "Return Date",
    });

    this.reviewDateTextBox = page.locator("#review_date");

    // Re-print
    this.reprintButton = page.getByRole("button", {
      name: "Re-print",
      exact: true,
    });

    this.editReprintButton = page.getByRole("button", {
      name: "Edit Reprint",
    });

    this.reprintCommentsTextbox = page.getByRole("textbox", {
      name: "Enter input",
    });

    // Accept Printed Copies
    this.printAcceptButton = page.getByRole("button", {
      name: "Print Accept",
    });

    this.acceptCommentsTextbox = page.getByRole("textbox", {
      name: "Enter Comments",
    });

    this.acceptButton = page.getByRole("button", {
      name: "Accept",
      exact: true,
    });

    // Return Printed Documents
    this.printReturnButton = page.getByRole("button", {
      name: "Print Return",
    });

    this.printCopiesMultiSelect = page.locator(".p-multiselect-trigger");

    this.usageTypeDropdown = page.getByRole("button", {
      name: "Select Usage Type",
    });

    this.usedOption = page.getByRole("option", {
      name: "Used",
      exact: true,
    });

    this.addButton = page.getByRole("button", {
      name: "Add",
      exact: true,
    });

    this.returnCommentsTextbox = page.getByRole("textbox", {
      name: "Enter comments",
    });

    this.submitButton = page.getByRole("button", {
      name: "Submit",
      exact: true,
    });

    // Verify Printed Copies
    this.listButton = page.getByRole("button", {
      name: "List",
    });

    this.verifyReturnButton = page.getByRole("button", {
      name: "Verify Return",
    });

    this.verifyCommentsTextbox = page.getByRole("textbox", {
      name: "Enter comments",
    });

    this.storageLocationTextbox = page.getByRole("textbox", {
      name: "Enter Storage Location",
    });

    this.destructionStatusDropdown = page.getByRole("button", {
      name: "Select Destruction status",
    });

    this.chooseDateButton = page.getByRole("button", {
      name: "Choose Date",
    });

    this.chooseFileButton = page.getByRole("button", {
      name: " Choose File",
      exact: true,
    });

    this.nextButton = page.getByRole("button", {
      name: "Next",
      exact: true,
    });

    this.actionTypeDropdown = page.getByRole("button", {
      name: "Select Action Type",
    });

    // Destroy Printed Documents
    this.destructionCommentsTextbox = page.getByRole("textbox", {
      name: "Enter comments",
    });

    this.roleDropdown = page.getByRole("button", {
      name: "Select Role",
    });

    this.userDropdown = page.getByRole("button", {
      name: "Select User",
    });
  }

  /**
   * Opens the More Actions menu.
   */
  private async openMoreActions(name: string): Promise<void> {
    // await this.sharedPages.filter.filterBy([{option: EFilterOptions.RequestNumber, value:name}])
    await this.sharedPages.mainList.clickMoreActions(name);
  }

  /**
   * Starts an additional copy print request for a printed document.
   */
  public async additionalCopyPrintRequest(
    metaData: IPrintMetaData,
  ): Promise<void> {
    await this.openMoreActions(metaData.requestNumber.toString());
    await this.click(this.additionalCopyPrintButton);

    await SharedActions.validateFieldValue(
      "Document Name",
      this.page.locator("#document_name"),
      metaData.documentName,
    );

    await SharedActions.validateFieldValue(
      "Department Name",
      this.page.locator("#doc_department_name"),
      metaData.department,
    );

    await SharedActions.validateFieldValue(
      "Printed By",
      this.page.locator("#printed_by"),
      metaData.printedBy,
    );

    if (!metaData.additionalCopyRequestDetails?.[0]?.copyNumber)
      throw new Error("Copy number is not provided in the metadata.");
    if (!metaData.additionalCopyRequestDetails?.[0]?.numberOfCopies)
      throw new Error("Number of copies is not provided in the metadata.");

    await this.selectDropdownOption(this.additionalCopySelectionDropdownBtn, [
      metaData.additionalCopyRequestDetails?.[0]?.copyNumber,
    ]);

    await this.fill(
      this.numberOfADCopiesTextbox,
      metaData.additionalCopyRequestDetails?.[0]?.numberOfCopies,
    );

    // await this.click(this.page.getByRole("menuitem", { name: "Range Pages" }));
    // await this.click(this.page.getByRole("menuitem", { name: "Custom Pages" }));
    await this.click(this.additionalCopyPrintNextButton);
  }

  /**
   * Selects a date from the calendar.
   */
  private async selectCalendarDate(date: Date): Promise<void> {
    await this.click(this.chooseDateButton);

    const calendar = this.page.locator(".p-datepicker-calendar").last();

    await this.assertVisible(calendar);

    await this.click(
      calendar.getByText(String(date.getDate()), {
        exact: true,
      }),
    );
  }

  /**
   * Initiates the document printing process.
   */

  public async printDocument(metaData: IPrintMetaData): Promise<void> {
    await this.openMoreActions(metaData.requestNumber.toString());
    await this.click(this.printButton);

    await this.selectDropdownOption(this.returnDateDropdown, [
      metaData.returnDateType,
    ]);

    if (metaData.returnDateType === "Return Date") {
      const returnDate = new Date();
      returnDate.setDate(returnDate.getDate() + metaData.returnDays);

      await this.sharedPages.datePicker.selectDate(returnDate);

      await this.assertHidden(
        this.page.getByRole("dialog", { name: "Choose Date" }),
      );
    }

    await this.click(this.printButton, 100);
  }

  /**
   * Opens the Re-print dialog and updates the reason.
   */
  public async reprintDocument(name: string, comments: string): Promise<void> {
    await this.openMoreActions(name);
    await this.click(this.reprintButton);

    await this.assertVisible(this.page.getByRole("dialog"));

    await this.click(this.editReprintButton);
    await this.fill(this.reprintCommentsTextbox, comments);

    await this.click(this.reprintButton);
  }

  public async printAdditionalCopy() {
    await this.click(this.printButton);
  }

  /**
   * Accepts the printed copies.
   */
  public async acceptPrintedCopies(
    name: string,
    comments: string,
  ): Promise<void> {
    await this.openMoreActions(name);

    await this.click(this.printAcceptButton);

    await this.fill(this.acceptCommentsTextbox, comments);

    await this.click(this.acceptButton);
  }

  /**
   * Returns the printed documents.
   */
  public async returnPrintedDocuments(
    metaData: IPrintMetaData,
    comments: string,
    workflowStep: IWorkflowStep,
  ): Promise<void> {
    const { action } = workflowStep;

    await this.openMoreActions(metaData.requestNumber.toString());

    if (action === EPrintWorkflowActions.RETURN) {
      await this.assertVisible(this.printReturnButton);
      await this.click(this.printReturnButton);
    } else {
      await this.assertVisible(this.listButton);
      await this.click(this.listButton);
      await this.click(this.verifyReturnButton);
    }

    await this.assertVisible(this.page.locator("#document_name"));
    await this.assertVisible(this.page.locator("#document_no"));

    // await this.delete.performDelete([]);

    // Select all printed copies.

    if (!(await this.page.getByRole("row").getByTitle("Delete").isVisible())) {
      await this.selectDropdownOption(
        this.printCopiesMultiSelect,
        metaData.returnAndDestructionDetails[0].returnedCopies,
      );

      // Select usage type.
      await this.selectDropdownOption(this.usageTypeDropdown, [
        metaData.returnAndDestructionDetails[0].usageType,
      ]);

      await this.click(this.addButton);
    }

    // Enter return comments.
    await this.fill(this.returnCommentsTextbox, comments);

    await this.click(this.submitButton);
  }

  /**
   * Verifies the returned printed copies.
   */
  public async verifyPrintedCopies(
    metaData: IPrintMetaData,
    workflowStep: IWorkflowStep,
    comments: string,
  ): Promise<void> {
    const issues: string[] = [];

    if (workflowStep.destruction === "Yes") {
      if (!workflowStep.daysToDestruct)
        issues.push(
          `Arrey babu, you forgot to assign days to destruct the document.`,
        );
    }

    const returnAndDestructionObj = metaData.returnAndDestructionDetails.find(
      (returnObj) => returnObj.drKey === workflowStep.appliesTo,
    );

    if (!returnAndDestructionObj)
      issues.push(
        `Masteruuuuuuuu, assign DR value to "appliesTo" property in the return verification step \n or \n check the assigned DR value`,
      );

    if (
      returnAndDestructionObj?.returnStatus ===
      EPrintListStates.RETURN_VERIFICATION_COMPLETED
    )
      issues.push(
        `Masteruuuu, please check the DR value, you have sent the verification completed DR.`,
      );

    if (issues.length > 0) throw new Error(`Errors - ${issues.join("-\n")}`);

    await this.openMoreActions(metaData.documentName);

    await this.click(this.listButton);
    // await this.fill(
    //   this.page.getByRole("dialog").getByPlaceholder("Search"),
    //   returnAndDestructionObj!.returnNumber,
    // );

    // await this.click(this.verifyReturnButton);

    await this.click(
      this.page
        .getByRole("dialog")
        .getByRole("row", { name: returnAndDestructionObj!.returnNumber })
        .getByRole("button", {
          name: "Verify",
        }),
    );

    await this.fill(this.verifyCommentsTextbox, comments);

    await this.fill(
      this.storageLocationTextbox,
      returnAndDestructionObj!.storageLocation,
    );

    // Select destruction status.
    await this.selectDropdownOption(this.destructionStatusDropdown, [
      workflowStep.destruction ?? "No",
    ]);

    // Select verification date.
    if (workflowStep.destruction === "Yes") {
      const date = new Date();
      date.setDate(date.getDate() + (workflowStep.daysToDestruct ?? 60));
      await this.sharedPages.datePicker.selectDate(date);
    }

    // Attach audit log/document evidence.
    // await this.attachDocument(async () => {
    //   await this.click(this.chooseFileButton);
    // }, metaData.attachmentPath);

    await this.click(this.nextButton);

    await this.selectDropdownOption(this.actionTypeDropdown, [
      workflowStep.action.split(" ")[1],
    ]);

    await this.click(this.submitButton);
  }

  /**
   * Initiates the destruction of printed documents.
   */
  public async destroyPrintedDocuments(
    metaData: IPrintMetaData,
    data: IDestroyPrintDocumentData,
    worflowStep: IWorkflowStep,
  ): Promise<void> {
    const issues: string[] = [];

    if (!worflowStep.appliesTo)
      issues.push(`No DR means, No Destruction or Destruction verification`);

    if (issues.length > 0) throw new Error(`${issues.join("\n")}`);

    const returnAndDestructionObj = metaData.returnAndDestructionDetails.find(
      (obj) => obj.drKey === worflowStep.appliesTo,
    );

    if (!returnAndDestructionObj)
      throw new Error(
        `Please check the DR value buddy, no return and destruction found with the DR you have sent`,
      );

    if (
      returnAndDestructionObj &&
      returnAndDestructionObj.returnStatus ===
        EPrintListStates.RETURN_VERIFICATION_COMPLETED
    )
      throw new Error(
        `Buddy please check the DR that you have sent, I received the verification completed DR`,
      );

    await this.openMoreActions(metaData.requestNumber.toString());

    await this.click(this.listButton);

    const verifyButton = this.page
      .getByRole("dialog", { name: "Documents" })
      .getByRole("row", {
        name: `${returnAndDestructionObj.returnNumber}`,
      })
      .getByRole("button", { name: "Verify" });

    if (
      worflowStep.action === EPrintWorkflowActions.VALIDATE_DESTROY_RESTRICTION
    ) {
      await this.assertHidden(verifyButton);
      await this.click(
        this.page
          .getByRole("dialog", { name: "Documents" })
          .getByRole("button", { name: "Close" }),
      );
      return;
    }

    await this.click(verifyButton);

    await this.fill(this.destructionCommentsTextbox, data.comments);

    await this.selectCalendarDate(data.date);

    // Assign the destruction role.
    await this.selectDropdownOption(this.roleDropdown, [data.role]);

    // Assign the responsible user.
    await this.selectDropdownOption(this.userDropdown, [data.user]);

    await this.click(this.submitButton);
  }
}
