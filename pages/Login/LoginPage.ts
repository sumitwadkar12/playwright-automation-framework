import { Locator, Page } from "@playwright/test";
import { url } from "../../env-files/environment";
import { FileInfo, Locators } from "./constants";

export class LoginPage {

    public static file_path = FileInfo.LOGIN_DATA_PATH;
    public static sheet_name = FileInfo.SHEET_NAME;

    private readonly page: Page;
    private readonly userName: Locator;
    private readonly passWord: Locator;
    private readonly loginButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.userName = page.locator(Locators.USERNAME_INPUT);
        this.passWord = page.locator(Locators.PASSWORD_INPUT);
        this.loginButton = page.locator(Locators.LOGIN_BUTTON);
    }

    async gotoOrangeHrm() {
        await this.page.goto(process.env.BASE_URL || url);
        const screenSize = await this.page.evaluate(() => ({
            width: window.screen.width,
            height: window.screen.height
        }));
        await this.page.setViewportSize(screenSize);
    }

    async loginOrangeHrm(userName: string, password: string) {
        await this.userName.fill(userName);
        await this.passWord.fill(password);
        await this.loginButton.click();
    }
}