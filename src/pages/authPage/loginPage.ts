import type { Locator, Page } from "@playwright/test";
import type { Employee } from "../../utils/userManager.js";
import { getPasswordFromEnv } from "../../utils/password.js";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

import "dotenv/config";
import { Spinner } from "../../components/spinnerComponent.js";

export interface ISessionDetails {
  accessToken: string;
  refreshToken: string;
  hasActiveSession: string;
}

export class LoginPage extends BasePage {
  private readonly userNameTxt: Locator;
  private readonly passwordTxt: Locator;
  private readonly signInBtn: Locator;
  private readonly closePreviousSessionBtn: Locator;
  private readonly bu: Locator;
  private readonly module: Locator;

  private sessionDetails: ISessionDetails | string = {
    accessToken: "",
    refreshToken: "",
    hasActiveSession: "",
  };

  constructor(page: Page) {
    super(page);

    this.userNameTxt = page.getByRole("textbox", {
      name: "User Name",
    });

    this.passwordTxt = page.getByRole("textbox", {
      name: "Password",
    });

    this.signInBtn = page.getByRole("button", {
      name: "Sign In",
    });

    this.bu =
      // page
      //   .getByRole("group", { name: "5" })
      //   .getByRole("img", { name: "Akums" });

      page.getByRole("img", { name: "Akums" });

    this.module = page.getByRole("img", { name: "DocuZen" });

    this.closePreviousSessionBtn = page.getByRole("button", {
      name: "Close Previous Session",
    });
  }

  async enterUserName(userName: string): Promise<void> {
    await this.fill(this.userNameTxt, userName);
  }

  async enterPassword(password: string): Promise<void> {
    await this.fill(this.passwordTxt, password);
  }

  async clickSignIn(): Promise<void> {
    await this.click(this.signInBtn);
  }

  private async closePreviousSession(): Promise<void> {
    await this.click(this.closePreviousSessionBtn);
  }

  async submitLoginRequest(userDetails: Employee) {
    const { loginId, userName } = userDetails;

    const switchToLocalSignButton = this.page.getByRole("button", {
      name: "Sign in with username and",
    });

    await this.assertVisible(switchToLocalSignButton);
    await this.click(switchToLocalSignButton);

    await this.enterUserName(loginId);
    await this.enterPassword(getPasswordFromEnv());

    const loginRes = await this.performAndWaitForResponses({
      action: () => this.clickSignIn(),
      matchers: [
        {
          description: "POST Auth/login",
          request: (request) =>
            request.url().includes(API_URL_PARTS.authentication.login) &&
            request.method() === "POST",
          response: (response) =>
            response.url().includes(API_URL_PARTS.authentication.login) &&
            response.request().method() === "POST",
        },
      ],
      callerMethod: "submitLoginRequest",
    });

    const jsonRes = await loginRes[0].json();

    if ("messages" in jsonRes && typeof jsonRes?.messages === "object") {
      const code = jsonRes?.messages[0]?.code;
      const msgDescription = jsonRes?.messages[0]?.messageDescription;

      if (code !== "SUCCESS" && msgDescription !== "Login successful") {
        console.error(
          `Mr/Mrs ${userName} the system is not allowing you to login, may be you haven't registed the your login yet.`,
        );
        this.sessionDetails = `Mr/Mrs ${userName} the system is not allowing you to login, may be you haven't registed the your login yet.`;
        return;
      }
    }

    if (
      "responseObject" in jsonRes &&
      typeof jsonRes?.responseObject === "object"
    ) {
      this.sessionDetails = jsonRes.responseObject[0];
    }
  }

  private async isSessionActive() {
    if (
      typeof this.sessionDetails !== "string" &&
      this.sessionDetails.hasActiveSession
    ) {
      const loginRes = await this.performAndWaitForResponses({
        action: () => this.closePreviousSession(),
        matchers: [
          {
            description: "POST Auth/login",
            request: (request) =>
              request.url().includes(API_URL_PARTS.authentication.login) &&
              request.method() === "POST",
            response: (response) =>
              response.url().includes(API_URL_PARTS.authentication.login) &&
              response.request().method() === "POST",
          },
        ],
        callerMethod: "isSessionActive",
      });

      const jsonRes = await loginRes[0].json();

      if (
        "responseObject" in jsonRes &&
        typeof jsonRes?.responseObject === "object"
      ) {
        this.sessionDetails = jsonRes.responseObject[0];
      }
    }
  }

  async login(userDetails: Employee): Promise<ISessionDetails | string> {
    await this.submitLoginRequest(userDetails);
    await this.isSessionActive();
    if (
      typeof this.sessionDetails !== "string" &&
      this.sessionDetails.accessToken.length === 0
    ) {
      this.sessionDetails = `No BU and module was assigned to the user ${userDetails.userName}`;
    }
    return this.sessionDetails;
  }

  private async selectBu() {
    await this.click(this.bu);

    await this.click(this.module);

    await Spinner.waitForSpinner(this.page);

    // await this.performAndWaitForResponses({
    //   action: () => this.click(this.module),
    //   matchers: [API_URL_PARTS.authentication.profilePicture],
    //   callerMethod: "selectBu",
    // });
  }

  async loginAndNavigateToDashboard(
    userDetails: Employee,
  ): Promise<ISessionDetails | string> {
    const sessionDetails = await this.login(userDetails);
    if (typeof sessionDetails === "string") return sessionDetails;
    await this.selectBu();
    return sessionDetails;
  }
}
