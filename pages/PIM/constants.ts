import path from "path";

export const FileInfo = {
    LOGIN_DATA_PATH: path.resolve(__dirname, "../PIM/Data/test_data.xlsx"),
    SHEET_NAME: "data",
};

export const Locators = {
    PIM_TAB: "//span[text()='PIM']",
    ADDEMPLOYEE_SECTION: "//a[text()='Add Employee']",
    FIRSTNAME_INPUT: "//input[@name='firstName']", 
    MIDDLENAME_INPUT: "//input[@name='middleName']",
    LASTNAME_INPUT: "//input[@name='lastName']",
    EMPLOYEE_ID: "//label[text()='Employee Id']/parent::div/following-sibling::div//input",
    SAVE_BTN: "//button[@type='submit']"
};


export interface AddEmployeeDTO {
    FirstName: string;
    MiddleName: string;
    LastName: string;
    EmployeeId: string;
}
