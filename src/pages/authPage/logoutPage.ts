import type { Locator, Page } from "@playwright/test";
import { BasePage } from "../basePage/basePage.js";

export class LogoutPage extends BasePage {
  readonly userProfileButton: Locator;
  readonly signOutButton: Locator;
  readonly logoutButton: Locator;

  constructor(page: Page) {
    super(page);

    this.userProfileButton = page.getByRole("button", {
      name: "User Profile",
    });

    this.signOutButton = page.getByRole("button", {
      name: "Sign Out",
    });

    this.logoutButton = page.getByRole("button", {
      name: "Logout",
    });
  }

  async openUserProfile(): Promise<void> {
    await this.click(this.userProfileButton);
  }

  async clickSignOut(): Promise<void> {
    await this.click(this.signOutButton);
  }

  async confirmLogout(): Promise<void> {
    await this.click(this.logoutButton);
  }

  async logout(): Promise<void> {
    await this.openUserProfile();
    await this.clickSignOut();
    await this.confirmLogout();
  }
}
