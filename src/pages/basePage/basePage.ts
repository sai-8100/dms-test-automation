import {
  expect,
  type APIResponse,
  type Locator,
  type Page,
  type Response,
} from "@playwright/test";

import type { Request } from "@playwright/test";

import type {
  TPerformAndWaitForResponsesOptions,
  TRequestMatcher,
  TWaitForResponseOptions,
} from "../contracts/basePageContracts.js";

import { Spinner } from "../../components/spinnerComponent.js";
import { Assertions } from "../../utils/assertions.js";
import type { IBasePage } from "../contracts/basePageContracts.js";

export abstract class BasePage implements IBasePage {
  private readonly assertions = new Assertions();

  protected constructor(protected readonly page: Page) {}

  public async click(
    locator: Locator,
    delay?: number,
    timeout?: number,
  ): Promise<void> {
    await this.assertVisible(locator);

    return this.withErrorContext(`click (${locator})`, async () => {
      await locator.click({ timeout, delay });
      await Spinner.waitForSpinner(this.page);
    });
  }

  public async fill(
    locator: Locator,
    value: string,
    timeout?: number,
  ): Promise<void> {
    return this.withErrorContext(`fill (${locator})`, async () => {
      await this.assertVisible(locator);
      await locator.clear({ timeout });
      await locator.fill(value, { timeout });
      await Spinner.waitForSpinner(this.page);
    });
  }

  public async type(
    locator: Locator,
    value: string,
    delay = 20,
  ): Promise<void> {
    return this.withErrorContext(`type into (${locator})`, async () => {
      await this.assertVisible(locator);
      await this.clear(locator);
      await locator.pressSequentially(value, { delay });
      await Spinner.waitForSpinner(this.page);
    });
  }

  public async clear(locator: Locator): Promise<void> {
    return this.withErrorContext(`clear (${locator})`, () => locator.clear());
  }

  public async check(locator: Locator): Promise<void> {
    return this.withErrorContext(`check (${locator})`, () => locator.check());
  }

  public async uncheck(locator: Locator): Promise<void> {
    return this.withErrorContext(`uncheck (${locator})`, () =>
      locator.uncheck(),
    );
  }

  public async selectOption(locator: Locator, value: string): Promise<void> {
    return this.withErrorContext(`select option in (${locator})`, async () => {
      await locator.selectOption(value);
    });
  }

  public async selectDropdownOption(
    dropdown: Locator,
    options: string[],
    closeBtn = false,
    search = true,
    timeout = 5000,
    attempts = 3,
  ): Promise<void | string> {
    return this.retry(
      `select dropdown options (${options?.join(", ")})`,
      async () => {
        await this.assertVisible(dropdown);
        await this.click(dropdown);

        const listBox = this.page.getByRole("listbox").first();
        await this.assertVisible(listBox);

        if (!options[0]) {
          const availableOptions = await this.waitForDropdownOptions(listBox);

          return availableOptions[
            Math.floor(Math.random() * availableOptions.length)
          ];
        }

        const filter = search ? await this.getDropdownFilter() : undefined;

        await this.selectOptions(listBox, options, filter, timeout);

        if (closeBtn) {
          await this.closeDropdown(timeout);
        }
      },
      attempts,
      dropdown,
    );
  }

  // Wait until actual dropdown options are loaded.
  private async waitForDropdownOptions(listBox: Locator): Promise<string[]> {
    const listItems = listBox.locator("li");

    await expect
      .poll(
        async () => {
          const texts = (await listItems.allInnerTexts()).map((text) =>
            text.trim(),
          );

          return (
            texts.length > 0 &&
            !texts.includes("Loading...") &&
            !texts.includes("Unable to load options")
          );
        },
        { timeout: 15_000, intervals: [500, 1000, 2000] },
      )
      .toBe(true);

    const texts = (await listItems.allInnerTexts()).map((text) => text.trim());

    return texts.filter((text) => text && text !== "Loading...");
  }

  // Identify the dropdown search input.
  private async getDropdownFilter(): Promise<Locator | undefined> {
    const filterSelectors = [
      ".p-dropdown-filter",
      "input[data-pc-section='filterinput']",
      "input[role='searchbox']",
    ];

    for (const selector of filterSelectors) {
      const candidate = this.page.locator(selector).first();

      if (await candidate.isVisible()) {
        return candidate;
      }
    }

    return undefined;
  }

  // Select the requested dropdown options.
  private async selectOptions(
    listBox: Locator,
    options: string[],
    filter?: Locator,
    timeout = 5000,
  ): Promise<void> {
    const listItems = listBox.locator("li");

    for (const option of options) {
      if (filter) {
        await filter.fill(option, { timeout });
      }

      await this.click(listItems.getByText(option, { exact: true }));
    }
  }

  // Close the dropdown when required.
  private async closeDropdown(timeout = 5000): Promise<void> {
    const closeButton = this.page.getByRole("button", {
      name: "Close",
    });

    if (await closeButton.isVisible()) {
      await closeButton.click({ timeout });
    }
  }

  public async getText(locator: Locator): Promise<string> {
    return this.withErrorContext(`get text from (${locator})`, async () => {
      const text = await locator.textContent();
      return text?.trim() ?? "";
    });
  }

  public async getInputValue(locator: Locator): Promise<string> {
    return this.withErrorContext(`get input value from (${locator})`, () =>
      locator.inputValue(),
    );
  }

  public async waitForVisible(
    locator: Locator,
    timeout = 30_000,
  ): Promise<void> {
    return this.withErrorContext(`wait for visible (${locator})`, () =>
      locator.waitFor({
        state: "visible",
        timeout,
      }),
    );
  }

  public async waitForHidden(
    locator: Locator,
    timeout = 30_000,
  ): Promise<void> {
    return this.withErrorContext(`wait for hidden (${locator})`, () =>
      locator.waitFor({
        state: "hidden",
        timeout,
      }),
    );
  }

  public async waitForResponse(
    urlOrPredicate: string | RegExp | ((response: Response) => boolean),
    options: TWaitForResponseOptions = {},
  ): Promise<Response> {
    return this.withErrorContext(
      `wait for response (${String(urlOrPredicate)})`,
      () => this.page.waitForResponse(urlOrPredicate, options),
    );
  }

  public async performAndWaitForResponses({
    action,
    matchers,
    callerMethod,
    options = {},
  }: TPerformAndWaitForResponsesOptions): Promise<Response[]> {
    const undefinedMatchers: string[] = [];

    matchers.forEach((matcher, index) => {
      if (matcher === undefined) {
        const message = `${index + 1}`;
        undefinedMatchers.push(message);
      }
    });

    if (undefinedMatchers.length > 0) {
      throw new Error(
        `One or more matchers received undefined as value in ${callerMethod}, Undefined value index: ${undefinedMatchers.join(", ")}`,
      );
    }

    const matcherDescriptions = matchers.map((matcher) =>
      typeof matcher === "string"
        ? `"${matcher}" (URL contains)`
        : (matcher.description ?? String(matcher.request)),
    );
    const matcherContext =
      matcherDescriptions.length > 0
        ? matcherDescriptions.join(", ")
        : "no response matchers";

    return this.withErrorContext(
      `${callerMethod}: perform action and wait for responses [${matcherContext}]`,
      async () => {
        const responsePromises = matchers.map((matcher) => {
          const responsePredicate =
            typeof matcher === "string"
              ? (response: Response) => response.url().includes(matcher)
              : matcher.response;
          return this.page.waitForResponse(responsePredicate, options);
        });

        const responsesResult = Promise.all(responsePromises).then(
          (responses) => ({ responses }),
          (error: unknown) => ({ error }),
        );

        const requestMatchers = matchers.map((matcher) =>
          typeof matcher === "string" ? matcher : matcher.request,
        );
        await this.performAndWaitForRequests(action, requestMatchers);

        const result = await responsesResult;
        if ("error" in result) {
          throw result.error;
        }

        const responses = result.responses;
        await this.assertResponseSuccessful(responses);
        return responses;
      },
    );
  }

  public async performAndWaitForRequests(
    action: () => Promise<void>,
    matchers: TRequestMatcher[],
    options: TWaitForResponseOptions = { timeout: 30_000 },
  ): Promise<void> {
    const matcherDescriptions = matchers.map((matcher) =>
      typeof matcher === "string"
        ? `"${matcher}" (URL contains)`
        : matcher.name || matcher.toString(),
    );

    return this.withErrorContext(
      `perform action and wait for requests [${
        matcherDescriptions.join(", ") || "no request matchers"
      }]`,
      async () => {
        const requests = matchers.map((matcher) => {
          const predicate =
            typeof matcher === "string"
              ? (request: Request) => request.url().includes(matcher)
              : matcher;
          return this.page.waitForRequest(predicate, options);
        });

        await action();

        await Promise.all(requests);
      },
    );
  }

  public async assertVisible(locator: Locator): Promise<void> {
    return this.withErrorContext(`assert visible (${locator})`, () =>
      this.assertions.assertVisible(locator),
    );
  }

  public async assertHidden(locator: Locator, timeout?: number): Promise<void> {
    return this.withErrorContext(`assert hidden (${locator})`, () =>
      this.assertions.assertHidden(locator, timeout),
    );
  }

  public async assertEnabled(locator: Locator): Promise<void> {
    return this.withErrorContext(`assert enabled (${locator})`, () =>
      this.assertions.assertEnabled(locator),
    );
  }

  public async assertDisabled(locator: Locator): Promise<void> {
    return this.withErrorContext(`assert disabled (${locator})`, () =>
      this.assertions.assertDisabled(locator),
    );
  }

  public async assertText(
    locator: Locator,
    expectedText: string | RegExp,
  ): Promise<void> {
    return this.withErrorContext(
      `assert text (${locator}; expected ${String(expectedText)})`,
      () => this.assertions.assertText(locator, expectedText),
    );
  }

  public async assertInputValue(
    locator: Locator,
    expectedValue: string | RegExp,
  ): Promise<void> {
    return this.withErrorContext(
      `assert input value (${locator}; expected ${String(expectedValue)})`,
      () => this.assertions.assertInputValue(locator, expectedValue),
    );
  }

  public async assertTitle(expectedTitle: string | RegExp): Promise<void> {
    return this.withErrorContext(
      `assert title (expected ${String(expectedTitle)})`,
      () => this.assertions.assertTitle(this.page, expectedTitle),
    );
  }

  public async assertUrl(expectedUrl: string | RegExp): Promise<void> {
    return this.withErrorContext(
      `assert URL (expected ${String(expectedUrl)})`,
      () => this.assertions.assertUrl(this.page, expectedUrl),
    );
  }

  public async assertResponseSuccessful(
    responses: Array<Response | APIResponse>,
  ): Promise<void> {
    return this.assertions.assertResponseSuccessful(responses);
  }

  private async withErrorContext<T>(
    operation: string,
    action: () => Promise<T>,
  ): Promise<T> {
    try {
      return await action();
    } catch (error) {
      const details = error instanceof Error ? error.message : String(error);
      throw new Error(`\nBasePage.${operation} failed: ${details}\n`, {
        cause: error,
      });
    }
  }

  public async retry<T>(
    operation: string,
    action: () => Promise<T>,
    attempts = 3,
    locator?: Locator,
  ): Promise<T> {
    try {
      return await this.withErrorContext(`retry ${operation}`, async () => {
        if (!Number.isInteger(attempts) || attempts < 1) {
          throw new RangeError("Retry attempts must be a positive integer.");
        }

        let lastError: unknown;

        for (let attempt = 1; attempt <= attempts; attempt += 1) {
          try {
            return await action();
          } catch (error) {
            lastError = error;
          }
        }

        throw lastError;
      });
    } catch (error) {
      console.error(
        `BasePage.retry (${operation}) failed after ${attempts} attempts.`,
        error,
      );
      throw error;
    }
  }

  async attachDocument(
    action: () => Promise<void>,
    filePath: string | string[],
  ): Promise<void> {
    this.page.once(
      "filechooser",
      async (fileChooser) => await fileChooser.setFiles(filePath),
    );
    this.page.once("dialog", async (dialog) => await dialog.accept());
    await action();
  }
}
