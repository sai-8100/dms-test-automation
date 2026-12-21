import type { Page } from "@playwright/test";

// // Spinner Locator Keys
// export enum SpinnerType {
//   PAGE_LOADING = "PAGE_LOADING",
//   ALGO_LOGO = "ALGO_LOGO",
//   ALGO_LOGO_SVG = "ALGO_LOGO_SVG",
//   DROPDOWN_LOADING = "DROPDOWN_LOADING",
// }

// // Spinner Locator Mapping
// const SPINNER_LOCATORS: Record<SpinnerType, string> = {
//   [SpinnerType.PAGE_LOADING]: "[data-aizen-loading-center]",
//   [SpinnerType.ALGO_LOGO]: '[data-name="Algo_New_Blue"]',
//   [SpinnerType.ALGO_LOGO_SVG]: '[data-name="Algo_New_Blue"] svg',
//   [SpinnerType.DROPDOWN_LOADING]:
//     "span.pi.pi-spinner.pi-spin.p-dropdown-trigger-icon.p-clickable",
// };

export enum SpinnerType {
  PAGE_LOADING = "PAGE_LOADING",
  DROPDOWN_LOADING = "DROPDOWN_LOADING",
}

// Spinner Locator Mapping
const SPINNER_LOCATORS: Record<SpinnerType, string> = {
  [SpinnerType.PAGE_LOADING]: "[data-aizen-loading-center]",
  [SpinnerType.DROPDOWN_LOADING]:
    "span.pi.pi-spinner.pi-spin.p-dropdown-trigger-icon.p-clickable",
};

export class Spinner {
  static async waitForSpinner(page: Page, timeout = 30000): Promise<void> {
    const selectors = Object.values(SPINNER_LOCATORS);

    for (const selector of selectors) {
      const spinner = page.locator(selector).first();

      if (await spinner.isVisible()) {
        await spinner.waitFor({
          state: "hidden",
          timeout,
        });
      }
    }
  }
}
