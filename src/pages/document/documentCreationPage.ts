import { type FrameLocator, type Locator, type Page } from "@playwright/test";
import { Spinner } from "../../components/spinnerComponent.js";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

export class DocumentCreationPage extends BasePage {
  private readonly createDocumentMenuItem: Locator;
  private readonly openButton: Locator;
  private readonly fileInput: Locator;
  private readonly saveAsDraftButton: Locator;
  private readonly documentEditorFrame: FrameLocator;
  private readonly checkOutButton: Locator;
  private readonly checkInButton: Locator;
  private readonly additionalDocumentMenuItem: Locator;
  private readonly addDocumentButton: Locator;
  private readonly documentTypeButton: Locator;

  constructor(protected readonly page: Page) {
    super(page);

    this.createDocumentMenuItem = page.getByRole("menuitem", {
      name: "Create Document",
      exact: true,
    });

    this.openButton = page.getByRole("button", {
      name: "Open",
      exact: true,
    });

    this.fileInput = page.locator('input[type="file"]');

    this.saveAsDraftButton = page.getByRole("button", {
      name: "Save As Draft",
      exact: true,
    });

    this.documentEditorFrame = page.frameLocator(
      'iframe[title="Document Editor"]',
    );

    this.checkOutButton = page.getByLabel("Check Out", {
      exact: true,
    });

    this.checkInButton = page.getByRole("button", {
      name: "Check In",
      exact: true,
    });

    this.additionalDocumentMenuItem = page.getByRole("menuitem", {
      name: "Additional Document",
      exact: true,
    });

    this.addDocumentButton = page.getByRole("button", {
      name: "Add Document",
      exact: true,
    });

    this.documentTypeButton = page.getByRole("button", {
      name: "Select Document type",
      exact: true,
    });
  }

  async navigateToDocumentCreation(): Promise<void> {
    // const responses = await this.performAndWaitForResponses({
    //   action: () => this.click(this.createDocumentMenuItem),
    //   matchers: [API_URL_PARTS.documents.editorImport],
    //   callerMethod: "navigateToDocumentCreation",
    // });

    await this.click(this.createDocumentMenuItem);
    await Spinner.waitForSpinner(this.page);
  }

  async openDocument(): Promise<void> {
    await this.click(this.openButton);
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

  async saveAsDraft(): Promise<void> {
    // const responses = await this.performAndWaitForResponses({
    //   action: () => this.click(this.saveAsDraftButton),
    //   matchers: [
    //     API_URL_PARTS.documents.initiationSubmit,
    //     API_URL_PARTS.documents.editorImport,
    //   ],
    //   callerMethod: "saveAsDraft",
    // });

    await this.click(this.saveAsDraftButton);
    await Spinner.waitForSpinner(this.page);
  }

  async interactWithDocumentEditor(): Promise<void> {
    const viewerContainer = this.documentEditorFrame.locator(
      '[id$="_editor_viewerContainer"]',
    );

    await this.click(viewerContainer);

    await this.fill(viewerContainer, "sjdlfjsldjflsdjflsjdflsdfjlsjdlsd");
  }

  async checkOutDocument(): Promise<void> {
    await this.click(this.checkOutButton);
  }

  async checkInDocument(): Promise<void> {
    await this.click(this.checkInButton);
  }

  async uploadAndSaveAsDraft(filePath: string): Promise<void> {
    await this.uploadDocument(filePath);
    await this.saveAsDraft();
  }
}
