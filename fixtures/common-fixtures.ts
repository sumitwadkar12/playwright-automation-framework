import { test as base } from "@playwright/test";
import ExcelUtils from "../utils/ExcelUtils";
import { getLogger } from "../utils/ReportsUtils";
import Logger from "../utils/ReportsUtils";

type CommonFixtures = {
    excelUtils: ExcelUtils;
    logger: Logger;
};

export const common = base.extend<CommonFixtures>({
    excelUtils: async ({}, use) => {
        await use(new ExcelUtils());
    },
    logger: async ({}, use) => {
        const logger = getLogger();
        await use(logger);
        await logger.flush();
    },
});