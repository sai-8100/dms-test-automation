import type { Locator, Page, Response } from "@playwright/test";
import { EDocumentWorkflowActions } from "../../workflows/documentWorkflow/documentWorkflowEnums.js";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";
import type { TResponseMatcher } from "../contracts/basePageContracts.js";

import { Spinner } from "../../components/spinnerComponent.js";
import { ETemplateActions } from "../../workflows/templateWorkflow/templateWorkflow.js";
import type { TWorkflowAction } from "../../workflows/workflowActionTypes.js";
import { SharedActions } from "../sharedPages/sharedActionsPage.js";

export class ESignaturePage extends BasePage {
  readonly eSignatureDialog: Locator;
  readonly passwordTextbox: Locator;
  readonly submitButton: Locator;

  readonly successDialog: Locator;
  readonly successOkButton: Locator;

  constructor(page: Page) {
    super(page);

    this.eSignatureDialog = page.getByRole("dialog", {
      name: /\bE?Signature\b/i,
    });

    this.passwordTextbox = this.eSignatureDialog.getByRole("textbox", {
      name: "Password",
    });

    this.submitButton = this.eSignatureDialog.getByRole("button", {
      name: "Submit",
    });

    this.successDialog = page.locator(".aizen-success-dialog");

    this.successOkButton = this.successDialog.getByRole("button", {
      name: "OK",
    });
  }

  async waitForESignatureDialog(): Promise<void> {
    await this.assertVisible(this.eSignatureDialog);
  }

  async enterPassword(password: string): Promise<void> {
    await this.fill(this.passwordTextbox, password);
  }

  async clickSubmit(urlPart?: string | string[]): Promise<Response[] | void> {
    if (urlPart) {
      const responses = await this.performAndWaitForResponses({
        action: () => this.click(this.submitButton),
        matchers: Array.isArray(urlPart)
          ? [API_URL_PARTS.shared.validateEsign, ...urlPart]
          : [API_URL_PARTS.shared.validateEsign, urlPart],

        callerMethod: "clickSubmit",
      });

      return responses;
    } else {
      await this.click(this.submitButton);
      await Spinner.waitForSpinner(this.page);
    }
  }

  async submitESign(
    password: string,
    responseMatchers: TResponseMatcher[],
    documentName?: string,
    action?: TWorkflowAction,
  ): Promise<void> {
    if (
      documentName &&
      (action === EDocumentWorkflowActions.REVISE ||
        action === ETemplateActions.REVISION)
    ) {
      const reviseDialog = this.page.getByRole("dialog", {
        name: `Revise - ${documentName}`,
      });
      await this.waitForVisible(reviseDialog);
      await this.fill(
        reviseDialog.getByRole("textbox", { name: "Password" }),
        password,
      );
      await this.performAndWaitForResponses({
        action: () =>
          this.click(reviseDialog.getByRole("button", { name: "Submit" })),
        matchers: responseMatchers,
        callerMethod: "E-Sign Submission",
      });
    } else {
      await this.waitForVisible(this.eSignatureDialog);

      await this.enterPassword(password);
      await this.performAndWaitForResponses({
        action: () => this.click(this.submitButton),
        matchers: responseMatchers,
        callerMethod: "E-Sign Submission",
      });
    }
  }

  async completeESignature(data: {
    password: string;
    submissionUrl: string | string[];
    successConfirmationUrl?: string;
  }): Promise<Response[] | void> {
    let responses: Response[] | void = [];
    await this.waitForESignatureDialog();
    await this.enterPassword(data.password);
    await this.clickSubmit(data.submissionUrl);
    if (data.successConfirmationUrl)
      responses = await this.confirmSuccessDialog(data.successConfirmationUrl);
    return responses;
  }

  async eSign_(password: string, isSuccessDialog = true) {
    await this.waitForESignatureDialog();
    await this.enterPassword(password);
    await this.clickSubmit();
    if (isSuccessDialog) await this.confirmSuccessDialog();
  }

  async waitForSuccessDialog(): Promise<void> {
    await this.assertVisible(this.successDialog);
  }

  async confirmSuccessDialog(urlPart?: string): Promise<Response[] | void> {
    if (urlPart) {
      await this.waitForSuccessDialog();
      const responses = await this.performAndWaitForResponses({
        action: () => this.click(this.successOkButton),
        matchers: [urlPart],
        callerMethod: "confirmSuccessDialog",
      });

      return responses;
    } else {
      await this.waitForSuccessDialog();
      await this.click(this.successOkButton);
    }
  }
}
