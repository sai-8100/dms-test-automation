import { test } from "@playwright/test";
import { Bootstrap, EFeatures } from "../src/bootstrap/bootstrap.js";
import { SharedActions } from "../src/pages/sharedPages/sharedActionsPage.js";

test("Document Flow", async ({ page }) => {
  let bootstrap: Bootstrap | undefined;

  try {
    await SharedActions.maximizeBrowser(page);
    await page.goto("/login");
    bootstrap = new Bootstrap(page, EFeatures.PRINT);
    await bootstrap.execute();
  } catch (err) {
    throw err;
  } finally {
    SharedActions.handleFileOperations(bootstrap, EFeatures.PRINT);
  }
});
