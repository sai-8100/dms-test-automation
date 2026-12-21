import { test } from "@playwright/test";
import { SharedActions } from "../src/pages/sharedPages/sharedActionsPage.js";
import { Bootstrap, EFeatures } from "../src/bootstrap/bootstrap.js";

test("TT", async ({ page }) => {
  try {
    await SharedActions.maximizeBrowser(page);
    await SharedActions.navigateTo(page);

    const bootstrap = new Bootstrap(page, EFeatures.TEMPLATE);
  } catch (err) {
    throw err;
  }
});
