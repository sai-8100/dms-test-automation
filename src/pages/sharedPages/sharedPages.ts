import type { Page } from "@playwright/test";
import { DatePicker } from "../../components/datePickerComponent.js";
import { DeleteComponent } from "../../components/deleteComponent.js";
import { FilterComponent } from "../../components/filterComponent.js";
import { LeftNavigationPage } from "../../components/leftNavigationMenu.js";
import { MainList } from "../../components/mainListComponent.js";
import { UserAssignmentComponent } from "../../components/usersAssignmentComponent.js";
import { ESignaturePage } from "../authPage/eSignPage.js";
import { LoginPage } from "../authPage/loginPage.js";
import { LogoutPage } from "../authPage/logoutPage.js";

export class SharedPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  get loginPage(): LoginPage {
    return new LoginPage(this.page);
  }

  get logoutPage(): LogoutPage {
    return new LogoutPage(this.page);
  }

  get eSignPage(): ESignaturePage {
    return new ESignaturePage(this.page);
  }

  get mainList(): MainList {
    return new MainList(this.page);
  }

  get filter(): FilterComponent {
    return new FilterComponent(this.page);
  }

  get deleteComponent() {
    return new DeleteComponent(this.page);
  }

  get leftNavigation() {
    return new LeftNavigationPage(this.page);
  }

  get userAssignmentOrApproval() {
    return new UserAssignmentComponent(this.page);
  }

  get datePicker() {
    return new DatePicker(this.page);
  }
}
