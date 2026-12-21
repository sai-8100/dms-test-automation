import { type Locator, type Page } from "@playwright/test";
import type { IDocumentMainDetails } from "../../workflows/documentWorkflow/documentWorkflow.js";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

export interface IMainDetailsData {
  ccnRequired: string;
  ccnValue: string;
  documentType: string;
  documentName: string;
  privacy: string;
  purposeOfInitiation: string;
  templateName: string;
  departments: string[];
  filePath: string;
  formatName: string;
  additionalDocumentType: string;
}

export class MainDetailsPage extends BasePage {
  private readonly newButton: Locator;
  private readonly cCNBtn: Locator;
  private readonly cCNInputField: Locator;
  private readonly documentTypeButton: Locator;
  private readonly documentTypeSearchField: Locator;
  private readonly documentNameField: Locator;
  private readonly privacyButton: Locator;
  private readonly privacyDepartmentMultiselect: Locator;
  private readonly selectAllDepartmentsCheckbox: Locator;
  private readonly closeButton: Locator;
  private readonly purposeOfInitiationField: Locator;
  private readonly templateButton: Locator;

  constructor(protected readonly page: Page) {
    super(page);

    this.newButton = page.getByRole("button", {
      name: "New",
      exact: true,
    });

    this.cCNBtn = page.locator("span").filter({ hasText: "Enter dropdown" });

    this.cCNInputField = page
      .getByRole("textbox", { name: "Enter input" })
      .first();

    this.documentTypeButton = page.getByRole("button", {
      name: "Select Documen Type",
    });

    this.documentTypeSearchField = page.locator(".p-dropdown-filter");

    this.documentNameField = page.getByRole("textbox", {
      name: "Enter Document Name",
    });

    this.privacyButton = page.getByRole("button", {
      name: "Select privacy",
    });

    this.privacyDepartmentMultiselect = page.locator(".p-multiselect-trigger");

    this.selectAllDepartmentsCheckbox = page
      .locator("#njavo2ac9_selectall")
      .getByRole("checkbox");

    this.closeButton = page.getByRole("button", {
      name: "Close",
      exact: true,
    });

    this.purposeOfInitiationField = page.getByRole("textbox", {
      name: "Purpose Of Initiation",
    });

    this.templateButton = page.getByRole("button", {
      name: "Select Template",
    });
  }

  async navigateToDocumentInitiation(): Promise<void> {
    await this.performAndWaitForResponses({
      action: () => this.click(this.newButton),
      matchers: [
        API_URL_PARTS.documents.getFormJsonForWorkflow,
        API_URL_PARTS.documents.getUserDefaultDepartments,
        API_URL_PARTS.documents.getDocumentTypesForDropdown,
        API_URL_PARTS.shared.getDepartmentsForDropdown,
        API_URL_PARTS.documents.getTemplatesForDropdown,
      ],
      callerMethod: "navigateToDocumentInitiation",
    });
  }

  async selectCCNValue(value: string): Promise<void> {
    await this.selectDropdownOption(this.cCNBtn, [value]);
  }

  async enterccnValue(value: string): Promise<void> {
    await this.fill(this.cCNInputField, value);
  }

  async selectDocumentType(documentType: string): Promise<void> {
    await this.selectDropdownOption(this.documentTypeButton, [documentType]);
  }

  async enterDocumentName(documentName: string): Promise<void> {
    await this.documentNameField.fill(documentName);
  }

  async selectPrivacy(privacy: string): Promise<void> {
    await this.selectDropdownOption(this.privacyButton, [privacy]);
  }

  async selectDepartments(departments: string[]): Promise<void> {
    if (departments.length === 0) {
      await this.privacyDepartmentMultiselect.click();
      await this.selectAllDepartmentsCheckbox.check();
      await this.closeButton.click();
    } else {
      await this.selectDropdownOption(
        this.privacyDepartmentMultiselect,
        departments,
      );
    }
  }

  async enterPurposeOfInitiation(purpose: string): Promise<void> {
    await this.purposeOfInitiationField.fill(purpose);
  }

  async selectTemplate(templateName: string): Promise<void> {
    await this.selectDropdownOption(this.templateButton, [templateName]);
  }

  async fillMainDetails(data: IDocumentMainDetails): Promise<void> {
    await this.selectCCNValue(data.ccnRequired);
    await this.selectDocumentType(data.documentType);
    await this.enterDocumentName(data.documentName);
    await this.selectPrivacy(data.privacy);
    await this.selectDepartments(data.privacyDepartments);
    await this.enterPurposeOfInitiation(data.purposeOfInitiation);
    await this.selectTemplate(data.templateName);
    await this.enterccnValue(data.ccnValue);
  }
}
