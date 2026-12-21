import {
  expect,
  type APIResponse,
  type Locator,
  type Page,
  type Response,
} from "@playwright/test";
import type { IAssertions } from "../pages/contracts/assertionsContracts.js";

export class Assertions implements IAssertions {
  public async assertVisible(locator: Locator): Promise<void> {
    await expect(locator).toBeVisible();
  }

  public async assertHidden(locator: Locator, timeout?: number): Promise<void> {
    await expect(locator).toBeHidden({ timeout });
  }

  public async assertEnabled(locator: Locator): Promise<void> {
    await expect(locator).toBeEnabled();
  }

  public async assertDisabled(locator: Locator): Promise<void> {
    await expect(locator).toBeDisabled();
  }

  public async assertText(
    locator: Locator,
    expectedText: string | RegExp,
  ): Promise<void> {
    await expect(locator).toContainText(expectedText);
  }

  public async assertInputValue(
    locator: Locator,
    expectedValue: string | RegExp,
  ): Promise<void> {
    await expect(locator).toHaveValue(expectedValue);
  }

  public async assertTitle(
    page: Page,
    expectedTitle: string | RegExp,
  ): Promise<void> {
    await expect(page).toHaveTitle(expectedTitle);
  }

  public async assertUrl(
    page: Page,
    expectedUrl: string | RegExp,
  ): Promise<void> {
    await expect(page).toHaveURL(expectedUrl);
  }

  public async assertResponseSuccessful(
    responses: Array<Response | APIResponse>,
  ): Promise<void> {
    const failedResponses = responses
      .filter((response) => !response.ok())
      .map(
        (response) =>
          `Response failed APIs url: ${response.url()}, status received: ${response.status()}`,
      );

    if (failedResponses.length > 0) {
      throw new Error(
        `one or more APIs are failed, \n Failed APIs details - ${failedResponses.join(", ")}`,
      );
    }
  }
}
