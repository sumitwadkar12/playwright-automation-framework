import * as XLSX from "xlsx";
import CryptoUtils from "./CryptoUtils";

export default class ExcelUtils {
    private crypto = new CryptoUtils();
    readExcelSheet<T>(filePath: string, sheetName: string): T[] {
        const workbook = XLSX.readFile(filePath);
        const worksheet = workbook.Sheets[sheetName];
        if (!worksheet) {
            throw new Error(`Sheet "${sheetName}" not found in ${filePath}`);
        }
        const jsonData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: "" });
        const processedData = jsonData.map((row) => {
            const encryptedRow: Record<string, any> = {};
            const decryptedRow: Record<string, any> = {};
            for (const [key, value] of Object.entries(row)) {
                const encrypted = this.crypto.encryptData(String(value));
                const decrypted = this.crypto.decryptData(encrypted);
                encryptedRow[key] = encrypted;
                decryptedRow[key] = decrypted;
            }
            return decryptedRow as T;
        });
        return processedData;
    }


    readCell(filePath: string, sheetName: string, cellAddress: string): any {
        const workbook = XLSX.readFile(filePath);
        const worksheet = workbook.Sheets[sheetName];
        if (!worksheet) {
            throw new Error(`Sheet "${sheetName}" not found in ${filePath}`);
        }
        const cell = worksheet[cellAddress];
        if (!cell) return null;
        const encrypted = this.crypto.encryptData(String(cell.v));
        const decrypted = this.crypto.decryptData(encrypted);
        return decrypted;
    }
}
