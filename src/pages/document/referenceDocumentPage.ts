import type { Locator, Page } from "@playwright/test";
import { DeleteComponent } from "../../components/deleteComponent.js";
import type { IReferenceDocumentMetaData } from "../../workflows/documentWorkflow/documentWorkflow.js";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

export class ReferenceDocumentPage extends BasePage {
  private readonly referenceDocumentsMenu: Locator;
  private readonly addReferenceDocumentButton: Locator;
  private readonly referenceDocumentButton: Locator;

  private readonly referenceDialog: Locator;
  private readonly chooseFileButton: Locator;
  private readonly fileInput: Locator;
  private readonly closeButton: Locator;

  private readonly referenceLinkButton: Locator;
  private readonly addReferenceButton: Locator;
  private readonly titleInput: Locator;
  private readonly linkInput: Locator;
  private readonly submitButton: Locator;

  private readonly deleteComponent: DeleteComponent;

  constructor(page: Page) {
    super(page);

    this.deleteComponent = new DeleteComponent(this.page);

    this.referenceDocumentsMenu = page.getByRole("menuitem", {
      name: "Reference Documents",
    });

    this.addReferenceDocumentButton = page.getByRole("button", {
      name: "Add Reference Document",
    });

    this.referenceDialog = page.getByRole("dialog", {
      name: "Reference documents",
    });

    this.chooseFileButton = this.referenceDialog.getByRole("button", {
      name: " Choose File",
      exact: true,
    });

    this.fileInput = page.locator('input[type="file"]');

    this.closeButton = this.referenceDialog.getByRole("button", {
      name: "Close",
    });

    this.referenceDocumentButton = page.getByRole("button", {
      name: "Reference Documents",
    });

    this.referenceLinkButton = page.getByRole("button", {
      name: "Reference Link",
    });

    this.addReferenceButton = page.getByRole("button", {
      name: "Add Reference",
    });

    this.titleInput = page
      .getByRole("textbox", {
        name: "Enter input",
      })
      .first();

    this.linkInput = page
      .getByRole("textbox", {
        name: "Enter input",
      })
      .nth(1);

    this.submitButton = page.getByRole("button", {
      name: "Submit",
    });
  }

  async openReferenceDocumentSection() {
    await this.performAndWaitForResponses({
      action: () => this.click(this.referenceDocumentButton),
      matchers: [API_URL_PARTS.documents.attachments],
      callerMethod: "openReferenceDocumentSection",
    });
  }

  async openReferenceDocuments(): Promise<void> {
    await this.performAndWaitForResponses({
      action: () => this.click(this.referenceDocumentsMenu),
      matchers: [API_URL_PARTS.documents.attachments],
      callerMethod: "openReferenceDocuments",
    });
  }

  async uploadReferenceDocument(data: string | string[]): Promise<void> {
    await this.performAndWaitForResponses({
      action: () => this.click(this.addReferenceDocumentButton),
      matchers: [API_URL_PARTS.documents.attachments],
      callerMethod: "uploadReferenceDocument",
    });

    await this.performAndWaitForResponses({
      action: () =>
        this.attachDocument(() => this.click(this.chooseFileButton), data),
      matchers: [API_URL_PARTS.documents.attachments],
      callerMethod: "uploadReferenceDocument",
    });

    await this.performAndWaitForResponses({
      action: () => this.click(this.closeButton),
      matchers: [API_URL_PARTS.documents.attachments],
      callerMethod: "uploadReferenceDocument",
    });
  }

  async addReferenceLink(
    data: { tittle: string; link: string }[],
  ): Promise<void> {
    await this.click(this.referenceLinkButton);

    for (const reference of data) {
      await this.click(this.addReferenceButton);
      await this.fill(this.titleInput, reference.tittle);
      await this.fill(this.linkInput, reference.link);
      await this.click(this.submitButton);
    }
  }

  async viewReferenceDocument(
    attachments: IReferenceDocumentMetaData,
  ): Promise<void> {
    if (attachments.referenceDocumentFilePaths) {
      let attachmentCount = attachments.referenceDocumentFilePaths.length + 1; //Adding 1 for the header row in the table

      console.log("Attachments Count: ", attachmentCount);

      const rowsCont = await this.page.getByRole("row").count();

      console.log("Rows Count: ", rowsCont);

      if (attachmentCount !== (await this.page.getByRole("row").count()))
        console.error(
          `Attachment count mismatch: expected ${attachmentCount}, but found ${await this.page.getByRole("row").count()}`,
        );

      for (let i = 1; i < rowsCont; i++) {
        const viewBtn = this.page.getByRole("row").nth(i).getByTitle("Custom");

        await this.performAndWaitForResponses({
          action: () => this.click(viewBtn),
          matchers: [...API_URL_PARTS.documents.viewReferenceDocument],
          callerMethod: "viewReferenceDocument",
        });

        const closeBtn = this.page
          .getByRole("button", { name: "Close" })
          .first();

        while (await closeBtn.isVisible()) {
          await this.click(closeBtn);
        }
      }
    }
  }

  async deleteReferenceDocument() {
    await this.deleteComponent.performDelete([
      API_URL_PARTS.documents.deleteReferenceDocument,
    ]);
  }
}

/**
  
reference 

view -> Document/attachments, Document/attachments/download
delete -> Document/Delete

*/
