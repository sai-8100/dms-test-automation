import type { Locator, Page } from "@playwright/test";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

export interface DocumentTypeDetails {
  documentTypeName: string;
  documentCode: string;
  projectCodeRequired: "Yes" | "No";
  trainingProcessType: "Yes" | "No";
  reviewPeriod: string;
  headerRequired: "Yes" | "No";
  numberFormatRequired: "Yes" | "No";
  BUs: string[];
}

const mandatoryFields = [
  "Please Enter Document Type",
  "Please Enter Document Code",
  "Please Select Project Code /",
  "Please Select Training",
  "Please Select Review Period",
  "Please Select Header Option",
  "Please Select Number Format",
];

export class DocumentTypeDetailsPage extends BasePage {
  readonly createDocumentTypeButton: Locator;
  readonly documentTypeNameInput: Locator;
  readonly documentCodeInput: Locator;

  readonly projectCodeDropdown: Locator;
  readonly trainingProcessDropdown: Locator;
  readonly reviewPeriodDropdown: Locator;
  readonly headerOptionDropdown: Locator;
  readonly numberFormatDropdown: Locator;

  readonly buMultiSelect: Locator;

  readonly nextButton: Locator;
  readonly nextAndAssignUserButton: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    super(page);

    this.createDocumentTypeButton = page.getByRole("button", {
      name: "Create Document Type",
    });

    this.documentTypeNameInput = page.getByRole("textbox", {
      name: "Enter Document Type Name",
    });

    this.documentCodeInput = page.getByRole("textbox", {
      name: "Enter Document Code",
    });

    this.projectCodeDropdown = page.getByRole("button", {
      name: "Select Project Code / Batch",
    });

    this.trainingProcessDropdown = page.getByRole("button", {
      name: "Select Training Process Type",
    });

    this.reviewPeriodDropdown = page.getByRole("button", {
      name: "Select Review Period",
    });

    this.headerOptionDropdown = page.getByRole("button", {
      name: "Select Header Option Required",
    });

    this.numberFormatDropdown = page.getByRole("button", {
      name: "Select Number Format Required",
    });

    this.buMultiSelect = page.locator(".p-multiselect-trigger");

    this.closeButton = page.getByRole("button", {
      name: "Close",
    });

    this.nextButton = page.getByRole("button", {
      name: "Next",
    });

    this.nextAndAssignUserButton = page.getByRole("button", {
      name: "Next & Assign Users",
    });
  }

  async clickCreateDocumentType(): Promise<void> {
    const responses = await this.performAndWaitForResponses({
      action: () => this.click(this.createDocumentTypeButton),
      matchers: [API_URL_PARTS.documentTypes.getFormJsonForWorkflow],
      callerMethod: "clickCreateDocumentType",
    });
  }

  async enterDocumentTypeName(name: string): Promise<void> {
    await this.fill(this.documentTypeNameInput, name);
  }

  async enterDocumentCode(code: string): Promise<void> {
    await this.fill(this.documentCodeInput, code);
  }

  async selectProjectCodeRequired(value: "Yes" | "No"): Promise<void> {
    await this.selectDropdownOption(this.projectCodeDropdown, [value]);
  }

  async selectTrainingProcessType(value: "Yes" | "No"): Promise<void> {
    await this.selectDropdownOption(this.trainingProcessDropdown, [value]);
  }

  async selectReviewPeriod(period: string): Promise<void> {
    await this.selectDropdownOption(this.reviewPeriodDropdown, [period]);
  }

  async selectHeaderRequired(value: "Yes" | "No"): Promise<void> {
    await this.selectDropdownOption(this.headerOptionDropdown, [value]);
  }

  async selectNumberFormatRequired(value: "Yes" | "No"): Promise<void> {
    await this.selectDropdownOption(this.numberFormatDropdown, [value]);
  }

  async closeWindows() {
    while (await this.closeButton.isVisible({ timeout: 5000 })) {
      await this.click(this.closeButton);
      return;
    }
  }

  async selectBUs(BUs: string[]): Promise<void> {
    await this.selectDropdownOption(this.buMultiSelect, BUs);
  }

  async fillMainDetails(data: DocumentTypeDetails): Promise<void> {
    await this.enterDocumentTypeName(data.documentTypeName.trim());

    await this.enterDocumentCode(data.documentCode.trim());

    await this.selectProjectCodeRequired(data.projectCodeRequired);

    await this.selectTrainingProcessType(data.trainingProcessType);

    await this.selectReviewPeriod(data.reviewPeriod);

    await this.selectHeaderRequired(data.headerRequired);

    await this.selectNumberFormatRequired(data.numberFormatRequired);

    await this.selectBUs(data.BUs);
  }

  async goToNextStep(data: {
    headerRequired: string;
    numberFormatRequired: string;
  }): Promise<void> {
    if (data.headerRequired === "Yes") {
      await this.performAndWaitForResponses({
        action: async () => await this.click(this.nextButton),
        matchers: [
          API_URL_PARTS.documentTypes.getDynamicHeaderMasters,
          API_URL_PARTS.documentTypes.getCoverPageTemplateNames,
          API_URL_PARTS.documentTypes.getSubsequentPageTemplateNames,
        ],
        callerMethod: "goToNextStep",
      });
    } else if (data.numberFormatRequired === "Yes") {
      await this.performAndWaitForResponses({
        action: () => this.click(this.nextButton),
        matchers: [API_URL_PARTS.documentTypes.getNumberingFormatTypeMaster],
        callerMethod: "goToNextStep",
      });
    } else {
      await this.click(this.nextAndAssignUserButton);
    }
  }

  async verifyMandatoryFields() {
    await this.click(this.nextAndAssignUserButton);

    for (const mandatoryFieldText of [...mandatoryFields]) {
      if (await this.page.getByText(mandatoryFieldText).isVisible()) {
        mandatoryFields.splice(mandatoryFields.indexOf(mandatoryFieldText), 1);
      }
    }

    if (mandatoryFields.length > 0) {
      console.error(
        `Supposed to be mandatory fields are not considered as mandatory, they are ${mandatoryFields.join(", ")}`,
      );
    }
  }
}
