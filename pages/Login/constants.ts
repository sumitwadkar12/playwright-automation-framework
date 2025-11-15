import path from "path";

export const FileInfo = {
    LOGIN_DATA_PATH: path.resolve(__dirname, "../Login/Data/test_data.xlsx"),
    SHEET_NAME: "data",
};


export const Locators = {
    USERNAME_INPUT: "//input[@name='username']",
    PASSWORD_INPUT: "//input[@type='password']",
    LOGIN_BUTTON: "//button[@type='submit' and contains(@class,'oxd-button')]",
};


export interface LoginDto {
    Username: string;
    Password: string;
    VerifyUrl: string;
    ExpectedText: string;
}
