import cryptoJs from 'crypto-js';

export default class CryptoUtils {

    private secretKey: string;

    constructor() {
        if (process.env.SECRET_KEY) {
            this.secretKey = process.env.SECRET_KEY
        } else {
            this.secretKey = "Sumit"
        }
    }

    public encryptData(data: string) {
        const encryptedData = cryptoJs.AES.encrypt(data, this.secretKey).toString();
        return encryptedData;
    }

    public decryptData(cipherText: string): string {
        const bytes = cryptoJs.AES.decrypt(cipherText, this.secretKey);
        const decrypted = bytes.toString(cryptoJs.enc.Utf8);
        return decrypted;
    }
}