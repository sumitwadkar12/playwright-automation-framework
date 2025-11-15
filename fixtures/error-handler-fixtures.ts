import { common } from "./common-fixtures";

type ErrorHandlerFixtures = {
    errorCapture: void;
};

export const errorHandler = common.extend<ErrorHandlerFixtures>({
    errorCapture: [
        async ({ page, logger }, use, testInfo) => {
            logger.setPage(page);
            logger.testStart(testInfo.title);
            let testPassed = true;
            try {
                await use();
            } catch (error: any) {
                testPassed = false;
                logger.error(`TEST FAILED: ${testInfo.title}`, true);
                logger.error(`MESSAGE: ${error.message}`, false);
                logger.error(`STACK:\n${error.stack}`, false);
                throw error;
            } finally {
                const status = testPassed ? 'PASSED' : 'FAILED';
                logger.testEnd(testInfo.title, status, !testPassed);
            }
        },
        { auto: true }
    ]
});