import { type Locator, type Page } from "@playwright/test";

import { UserAssignmentComponent } from "../../components/usersAssignmentComponent.js";
import type { Employee } from "../../utils/userManager.js";
import type { IPrintMetaData } from "../../workflows/printworkflow/printworkflow.js";
import { BasePage } from "../basePage/basePage.js";

export class PrintInitiationPage extends BasePage {
  private readonly initiatePrintRequestButton: Locator;
  private readonly addDocumentButton: Locator;
  private readonly addDocumentsDialog: Locator;

  private readonly departmentDropdown: Locator;
  private readonly documentTypeDropdown: Locator;
  private readonly documentStatusDropdown: Locator;
  private readonly documentsDropdown: Locator;
  private readonly copyTypeDropdown: Locator;
  private readonly watermarkDropdown: Locator;
  private readonly enterPageNumbers: Locator;
  private readonly referralsDropdown: Locator;

  private readonly noOfCopiesTextbox: Locator;
  private readonly documentSubmitButton: Locator;

  private readonly requestTypeDropdown: Locator;
  private readonly purposeTextbox: Locator;
  private readonly nextButton: Locator;

  private readonly commentsTextbox: Locator;
  private readonly submitButton: Locator;

  private readonly userAssignmentComponent: UserAssignmentComponent;

  constructor(page: Page) {
    super(page);

    this.userAssignmentComponent = new UserAssignmentComponent(page);

    this.initiatePrintRequestButton = page.getByRole("button", {
      name: "Initiate Print Request",
    });

    this.addDocumentButton = page.getByRole("button", {
      name: "Add Document",
    });

    this.addDocumentsDialog = page.getByRole("dialog", {
      name: "Add Documents",
    });

    this.departmentDropdown = page.getByRole("button", {
      name: "Select Department",
    });

    this.documentTypeDropdown = page.getByRole("button", {
      name: "Select Document Type",
    });

    this.documentStatusDropdown = page.getByRole("button", {
      name: "Select Document Status",
    });

    this.documentsDropdown = page.getByRole("button", {
      name: "Select Documents",
    });

    this.copyTypeDropdown = page.getByRole("button", {
      name: "Select Type Of Copy",
    });

    this.enterPageNumbers = page.getByRole("textbox", {
      name: "Enter Page Numbers",
    });

    this.watermarkDropdown = page.getByRole("button", {
      name: "Select Yes / No",
    });

    this.referralsDropdown = page.getByRole("button", {
      name: "select Yes/No",
    });

    this.noOfCopiesTextbox = page.getByRole("textbox", {
      name: "Enter No of Copies",
    });

    this.documentSubmitButton = page.getByRole("button", {
      name: "Submit",
    });

    this.requestTypeDropdown = page.getByRole("button", {
      name: "Select Type of Request",
    });

    this.purposeTextbox = page.getByRole("textbox", {
      name: "Enter text area",
    });

    this.nextButton = page.getByRole("button", {
      name: "Next",
    });

    this.commentsTextbox = page.getByRole("textbox", {
      name: "Enter Comments",
    });

    this.submitButton = page.getByRole("button", {
      name: "Submit",
    });
  }

  private async selectDropdownValue(
    dropdown: Locator,
    value?: string,
  ): Promise<string> {
    return (await this.selectDropdownOption(dropdown, [value ?? ""])) ?? value!;
  }

  public async openPrintRequest(): Promise<void> {
    await this.click(this.initiatePrintRequestButton);
  }

  public async openAddDocumentDialog(): Promise<void> {
    await this.click(this.addDocumentButton);

    await this.assertVisible(this.addDocumentsDialog);
  }

  public async addDocument(data: IPrintMetaData): Promise<void> {
    data.department = await this.selectDropdownValue(
      this.departmentDropdown,
      data.department,
    );

    data.documentType = await this.selectDropdownValue(
      this.documentTypeDropdown,
      data.documentType,
    );

    data.documentStatus = await this.selectDropdownValue(
      this.documentStatusDropdown,
      data.documentStatus,
    );

    data.documentName = await this.selectDropdownValue(
      this.documentsDropdown,
      data.documentName,
    );

    data.copyType = await this.selectDropdownValue(
      this.copyTypeDropdown,
      data.copyType,
    );

    data.watermark = await this.selectDropdownValue(
      this.watermarkDropdown,
      data.watermark,
    );

    if (
      data.pageNumbers &&
      data.pageNumbers.length > 0 &&
      data.pageNumbers !== "All"
    )
      await this.fill(this.enterPageNumbers, data.pageNumbers);

    await this.fill(this.noOfCopiesTextbox, data.copies);

    data.referrals = await this.selectDropdownValue(
      this.referralsDropdown,
      data.referrals,
    );

    await this.click(this.documentSubmitButton);
  }

  public async enterRequestDetails(data: IPrintMetaData): Promise<void> {
    const { requestType, purpose } = data;

    await this.selectDropdownOption(this.requestTypeDropdown, [requestType]);

    await this.fill(this.purposeTextbox, purpose);

    await this.click(this.nextButton);
  }

  public async assignApprovers(users: Employee[]): Promise<void> {
    await this.userAssignmentComponent.assignUsers(users);
  }

  public async submitRequest(comments: string): Promise<void> {
    for (const locator of [
      this.commentsTextbox,
      this.page.getByPlaceholder("Enter input").nth(1),
    ]) {
      if (await locator.isVisible()) {
        await this.fill(locator, comments);
        break;
      }
    }

    await this.click(this.submitButton);
  }
}
