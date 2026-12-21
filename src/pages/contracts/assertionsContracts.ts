import type {
  APIResponse,
  Locator,
  Page,
  Response,
} from "@playwright/test";

export interface IAssertions {
  assertVisible(locator: Locator): Promise<void>;

  assertHidden(locator: Locator): Promise<void>;

  assertEnabled(locator: Locator): Promise<void>;

  assertDisabled(locator: Locator): Promise<void>;

  assertText(locator: Locator, expectedText: string | RegExp): Promise<void>;

  assertInputValue(
    locator: Locator,
    expectedValue: string | RegExp,
  ): Promise<void>;

  assertTitle(page: Page, expectedTitle: string | RegExp): Promise<void>;

  assertUrl(page: Page, expectedUrl: string | RegExp): Promise<void>;

  assertResponseSuccessful(
    responses: Array<Response | APIResponse>,
  ): Promise<void>;
}
