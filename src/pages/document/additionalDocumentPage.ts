import { type Locator, type Page } from "@playwright/test";
import { DeleteComponent } from "../../components/deleteComponent.js";
import type { IAdditionalDocumentMetaData } from "../../workflows/documentWorkflow/documentWorkflow.js";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

// export type IAdditionalDocumentData = {
//   documentType: string;
//   documentName: string;
//   filePath: string;
// };

export class AdditionalDocumentPage extends BasePage {
  private readonly additionalDocumentMenu: Locator;
  private readonly addDocumentButton: Locator;
  private readonly documentTypeDropdown: Locator;
  private readonly documentNameInput: Locator;
  private readonly openButton: Locator;
  private readonly saveButton: Locator;
  private readonly closeButton: Locator;

  private readonly additionalDocumentDialog: Locator;
  private readonly additionalDocumentViewDialog: Locator;

  private readonly deleteComponent: DeleteComponent;

  constructor(protected readonly page: Page) {
    super(page);

    this.deleteComponent = new DeleteComponent(this.page);

    this.additionalDocumentMenu = page.getByRole("menuitem", {
      name: "Additional Document",
    });

    this.addDocumentButton = page.getByRole("button", {
      name: "Add Document",
    });

    this.documentTypeDropdown = page.getByRole("button", {
      name: "Select Document type",
    });

    this.documentNameInput = page.getByRole("textbox", {
      name: "Enter Document Name",
    });

    this.openButton = page.getByRole("button", {
      name: "Open",
    });

    this.saveButton = page.getByRole("button", {
      name: "Save",
      exact: true,
    });

    this.closeButton = page.getByRole("button", {
      name: "Close",
      exact: true,
    });

    this.additionalDocumentDialog = page.getByRole("dialog", {
      name: "Additional Document",
    });

    this.additionalDocumentViewDialog = page.getByRole("dialog", {
      name: "Additional Document View",
    });
  }

  async navigate(): Promise<void> {
    const responses = await this.performAndWaitForResponses({
      action: () => this.click(this.additionalDocumentMenu),
      matchers: [API_URL_PARTS.documents.getQmsAdditionalDocuments],
      callerMethod: "navigate",
    });
  }

  async openCreationForm(): Promise<void> {
    const responses = await this.performAndWaitForResponses({
      action: () => this.click(this.addDocumentButton),
      matchers: [API_URL_PARTS.documents.getQmsAdditionalDocuments],
      callerMethod: "openCreationForm",
    });
  }

  async selectDocumentType(documentType: string): Promise<void> {
    await this.selectDropdownOption(this.documentTypeDropdown, [documentType]);
  }

  async enterDocumentName(documentName: string): Promise<void> {
    const responses = await this.performAndWaitForResponses({
      action: () => this.documentNameInput.fill(documentName),
      matchers: [
        API_URL_PARTS.documents.consolidated,
        API_URL_PARTS.documents.editorImport,
      ],
      callerMethod: "enterDocumentName",
    });
  }

  async uploadDocument(filePath: string): Promise<void> {
    const responses = await this.performAndWaitForResponses({
      action: () =>
        this.attachDocument(() => this.click(this.openButton), filePath),
      matchers: [
        API_URL_PARTS.documents.openAndMerge,
        API_URL_PARTS.documents.editorImport,
      ],
      callerMethod: "uploadDocument",
    });
  }

  async save(): Promise<void> {
    const responses = await this.performAndWaitForResponses({
      action: () => this.click(this.saveButton),
      matchers: [
        API_URL_PARTS.documents.qmsAdditionalDocumentSubmit,
        API_URL_PARTS.documents.getQmsAdditionalDocuments,
        API_URL_PARTS.documents.getFormValuesByPublicId,
        API_URL_PARTS.documents.consolidated,
        API_URL_PARTS.documents.editorImport,
      ],
      callerMethod: "save",
    });
  }

  async close(): Promise<void> {
    const responses = await this.performAndWaitForResponses({
      action: () => this.click(this.closeButton),
      matchers: [API_URL_PARTS.documents.getQmsAdditionalDocuments],
      callerMethod: "close",
    });
  }

  async createAdditionalDocument(
    data: IAdditionalDocumentMetaData[],
  ): Promise<void> {
    for (const additionalDocumentDetails of data) {
      await this.openCreationForm();
      await this.selectDocumentType(additionalDocumentDetails.type);
      await this.enterDocumentName(additionalDocumentDetails.name);
      await this.uploadDocument(additionalDocumentDetails.filepath);
      await this.save();

      while (await this.closeButton.first().isVisible()) {
        await this.click(this.closeButton.first());
      }
    }
  }

  async viewCreatedAdditionalDocument(
    additionalDocuments: IAdditionalDocumentMetaData[],
  ) {
    for (const document of additionalDocuments) {
      let responses = await this.performAndWaitForResponses({
        action: () =>
          this.click(
            this.page
              .getByRole("row", { name: document.name })
              .getByTitle("Custom"),
          ),
        matchers: [API_URL_PARTS.documents.generatePdf],
        callerMethod: "viewCreatedAdditionalDocument",
      });

      await this.waitForVisible(this.additionalDocumentViewDialog, 5000);

      const closeBtn = this.additionalDocumentViewDialog.getByRole("button", {
        name: "Close",
        exact: true,
      });

      responses = await this.performAndWaitForResponses({
        action: () => this.click(closeBtn),
        matchers: [API_URL_PARTS.documents.getQmsAdditionalDocuments],
        callerMethod: "viewCreatedAdditionalDocument",
      });
    }
  }

  async editCreatedADDocument(name: string) {
    const editLocator = this.page
      .getByRole("row", { name })
      .getByRole("button", { name: "Edit" });

    const responses = await this.performAndWaitForResponses({
      action: () => this.click(editLocator),
      matchers: [
        API_URL_PARTS.documents.consolidated,
        API_URL_PARTS.documents.editorImport,
      ],
      callerMethod: "editCreatedADDocument",
    });
  }

  async deleteAddedAdditionalDocuments() {
    await this.deleteComponent.performDelete([
      API_URL_PARTS.documents.deleteAdditionalDocuments,
    ]);
  }
}
