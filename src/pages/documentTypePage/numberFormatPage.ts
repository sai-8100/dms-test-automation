import type { Locator, Page } from "@playwright/test";
import { BasePage } from "../basePage/basePage.js";

export interface NumberFormatData {
  requiredDigits: number;
  formats: string[];
}

const mandatoryFields = [
  "Enter required number of digits",
  "Please select the required fields",
];

export class NumberFormatPage extends BasePage {
  private readonly numberFormatMenu: Locator;

  readonly requiredDigitsInput: Locator;

  readonly numberFormatMultiSelect: Locator;

  readonly nextAndAssignUsersButton: Locator;

  constructor(page: Page) {
    super(page);

    this.numberFormatMenu = page.getByRole("menuitem", {
      name: "Numbering Format",
    });

    this.requiredDigitsInput = page.getByRole("spinbutton", {
      name: "Enter Required Digits",
    });

    this.numberFormatMultiSelect = page.locator(".p-multiselect-trigger");

    this.nextAndAssignUsersButton = page.getByRole("button", {
      name: "Next & Assign Users",
    });
  }

  async navigateToNumberFormatMenu() {
    this.click(this.numberFormatMenu);
  }

  async enterRequiredDigits(digits: number): Promise<void> {
    await this.fill(this.requiredDigitsInput, digits.toString());
  }

  async openNumberFormatSelector(): Promise<void> {
    await this.click(this.numberFormatMultiSelect);
  }

  async selectFormats(formats: string[]): Promise<void> {
    await this.selectDropdownOption(this.numberFormatMultiSelect, formats);
  }

  async configureNumberFormat(data: NumberFormatData): Promise<void> {
    await this.enterRequiredDigits(data.requiredDigits);
    await this.selectFormats(data.formats);
  }

  async goToAssignUsers(): Promise<void> {
    await this.click(this.nextAndAssignUsersButton);
  }

  async verifyMadatoryFields() {
    await this.click(this.nextAndAssignUsersButton);

    for (const mandatoryField of [...mandatoryFields]) {
      if (await this.page.getByText(mandatoryField).isVisible())
        mandatoryFields.splice(mandatoryFields.indexOf(mandatoryField), 1);
    }

    if (mandatoryFields.length > 0) {
      console.error(
        `Supposed to be mandatory fields are not mandatory, they are: ${mandatoryFields.join(", ")}`,
      );
    }
  }

  async verifySelectedFormat(formats: string[]) {
    let locator: string = "";

    for (const format of formats) {
      if (format.length === 1) {
        locator = locator + `::\/UpDown`;
      } else {
        locator = locator + `::${format}UpDown`;
      }
    }
    await this.page.locator("div").getByText(locator).isVisible();
  }
}
