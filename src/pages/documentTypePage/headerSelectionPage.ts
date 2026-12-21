import type { Locator, Page } from "@playwright/test";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

export interface HeaderSelectionData {
  name: string;
  fields: string[];
}

export class HeaderSelectionPage extends BasePage {
  readonly headerSelectionMenu: Locator;

  readonly coverPageDesignDropdown: Locator;
  readonly subsequentPageDesignDropdown: Locator;

  readonly coverPageMenu: Locator;
  readonly subsequentPageMenu: Locator;

  readonly nextButton: Locator;
  readonly nextAndAssignUserButton: Locator;

  private readonly fieldsDropDown: Locator;

  private readonly finalPreview: Locator;

  constructor(page: Page) {
    super(page);

    this.headerSelectionMenu = page.getByRole("menuitem", {
      name: "Header Selection",
    });

    this.coverPageDesignDropdown = page.getByRole("button", {
      name: "Select Cover Page Design",
    });

    this.subsequentPageDesignDropdown = page.getByRole("button", {
      name: "Select Subsequent Page Design",
    });

    this.coverPageMenu = page.getByRole("menuitem", {
      name: "Cover Page",
    });

    this.subsequentPageMenu = page.getByRole("menuitem", {
      name: "Subsequent Page",
    });

    this.nextButton = page.getByRole("button", {
      name: "Next",
    });

    this.nextAndAssignUserButton = page.getByRole("button", {
      name: "Next & Assign Users",
    });

    this.fieldsDropDown = page.locator(".p-multiselect-trigger");

    this.finalPreview = page.getByRole("button", { name: "View Preview" });
  }

  async navigateToHeaderFormatMenu(): Promise<void> {
    await this.click(this.headerSelectionMenu);
  }

  async selectCoverPageDesign(designName: string): Promise<void> {
    await this.selectDropdownOption(this.coverPageDesignDropdown, [designName]);
  }

  async selectSubsequentPageDesign(designName: string): Promise<void> {
    await this.selectDropdownOption(this.subsequentPageDesignDropdown, [
      designName,
    ]);
  }

  async openCoverPageMenu(): Promise<void> {
    await this.click(this.coverPageMenu);
  }

  async openSubsequentPageMenu(): Promise<void> {
    await this.click(this.subsequentPageMenu);
  }

  async openCoverPagePreview() {
    await this.performAndWaitForResponses({
      action: () => this.click(this.page.locator("#blehcrgcl")),
      matchers: [API_URL_PARTS.documentTypes.getDynamicHeadersPreviewPdf],
      callerMethod: "previewConfiguredHeaders",
    });

    await this.closeWindows();
  }

  async subsequentPagePreview() {
    await this.performAndWaitForResponses({
      action: () =>
        this.click(
          this.page.locator("#lnssdpljj").getByRole("button", { name: "View" }),
        ),
      matchers: [API_URL_PARTS.documentTypes.getDynamicHeadersPreviewPdf],
      callerMethod: "previewConfiguredHeaders",
    });

    await this.closeWindows();
  }

  async configureCoverPageHeaders(headerDetails: {
    name: string;
    fields: string[];
  }) {
    const { name, fields } = headerDetails;
    await this.selectCoverPageDesign(name);
    await this.openCoverPagePreview();
    await this.openCoverPageMenu();
    await this.selectDropdownOption(this.fieldsDropDown, fields);
  }

  async configureSubseqentPageHeaders(headerDetails: {
    name: string;
    fields: string[];
  }) {
    const { name, fields } = headerDetails;
    await this.selectSubsequentPageDesign(name);
    await this.subsequentPagePreview();
    await this.openSubsequentPageMenu();
    await this.selectDropdownOption(this.fieldsDropDown, fields);
  }

  async viewFinalPreview() {
    await this.performAndWaitForResponses({
      action: () => this.click(this.finalPreview),
      matchers: [API_URL_PARTS.documentTypes.finalPreview],
      callerMethod: "View Final Preview ",
    });

    await this.closeWindows();
  }

  async goToNextStep(numberingFormatRequired: "Yes" | "No"): Promise<void> {
    if (numberingFormatRequired === "Yes") {
      const responses = await this.performAndWaitForResponses({
        action: () => this.click(this.nextButton),
        matchers: [API_URL_PARTS.documentTypes.getNumberingFormatTypeMaster],
        callerMethod: "goToNextStep",
      });
    } else {
      await this.click(this.nextAndAssignUserButton);
    }
  }

  async closeWindows() {
    const closeBtn = this.page.getByRole("button", { name: "Close" }).first();

    while (await closeBtn.isVisible({ timeout: 5000 })) {
      await this.click(closeBtn);
    }
  }
}
