import type { Locator, Response } from "@playwright/test";
import type { IAssertions } from "./assertionsContracts.js";

import type { Request } from "@playwright/test";

export type TWaitForResponseOptions = { timeout?: number; message?: string };
export type TRequestMatcher = string | ((request: Request) => boolean);
export type TPerformAndWaitForResponsesOptions = {
  action: () => Promise<void>;
  matchers: TResponseMatcher[];
  callerMethod: string;
  options?: TWaitForResponseOptions;
};
export type TResponseMatcher =
  | string
  | {
      request: TRequestMatcher;
      response: (response: Response) => boolean;
      description?: string;
    };

export interface IBasePage extends Pick<
  IAssertions,
  | "assertVisible"
  | "assertHidden"
  | "assertEnabled"
  | "assertDisabled"
  | "assertText"
  | "assertInputValue"
  | "assertResponseSuccessful"
> {
  retry<T>(
    operation: string,
    action: () => Promise<T>,
    attempts: number,
  ): Promise<T>;

  click(locator: Locator, timeout?: number): Promise<void>;

  fill(locator: Locator, value: string, timeout?: number): Promise<void>;

  type(locator: Locator, value: string, delay?: number): Promise<void>;

  clear(locator: Locator): Promise<void>;

  check(locator: Locator): Promise<void>;

  uncheck(locator: Locator): Promise<void>;

  selectOption(locator: Locator, value: string): Promise<void>;

  selectDropdownOption(
    dropdown: Locator,
    options: string[],
    closeBtn?: boolean,
    search?: boolean,
    timeout?: number,
    attempts?: number,
  ): Promise<void | string>;

  getText(locator: Locator): Promise<string>;

  getInputValue(locator: Locator): Promise<string>;

  waitForVisible(locator: Locator, timeout?: number): Promise<void>;

  waitForHidden(locator: Locator, timeout?: number): Promise<void>;

  waitForResponse(
    urlOrPredicate: string | RegExp | ((response: Response) => boolean),
    options?: TWaitForResponseOptions,
  ): Promise<Response>;

  performAndWaitForResponses(
    options: TPerformAndWaitForResponsesOptions,
  ): Promise<Response[]>;

  performAndWaitForRequests(
    action: () => Promise<void>,
    matchers: TRequestMatcher[],
    options?: TWaitForResponseOptions,
  ): Promise<void>;

  attachDocument(action: () => Promise<void>, filePath: string): Promise<void>;
}
