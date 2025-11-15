import { url } from "../env-files/environment";
import { errorHandler } from "./error-handler-fixtures";

type HookFixtures = {
    gotoURL: void;
};

export const hooks = errorHandler.extend<HookFixtures>({
    gotoURL: async ({ page, logger }, use) => {
        logger.info(`Navigating to: ${url}`, false);
        await page.goto(url);
        logger.info('Page loaded successfully', true);
        await use();
    }
});