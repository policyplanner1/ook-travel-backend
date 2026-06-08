const crypto = require('crypto');

class EncryptionUtility {
  static AES_ALGORITHM = 'aes-128-cbc';
  static CHARSET = 'utf8';

  static encrypt(key, message, iv) {
    console.log('[EncryptionUtility] encrypt key length:', key ? key.length : 'null/undefined');
    console.log('[EncryptionUtility] encrypt iv length:', iv ? iv.length : 'null/undefined');

    if (!key || key.length !== 16) {
      throw new Error('AES-128 key must be 16 characters');
    }
    if (!iv || iv.length !== 16) {
      throw new Error('IV must be 16 characters');
    }

    console.log('[EncryptionUtility] encrypt input:', message);

    const cipher = crypto.createCipheriv(
      this.AES_ALGORITHM,
      Buffer.from(key, this.CHARSET),
      Buffer.from(iv, this.CHARSET)
    );

    // PKCS7 output is compatible with Java ISO10126 decryption
    // (ISO10126 decrypt only checks last padding byte, same as PKCS7)
    let encrypted = cipher.update(message, this.CHARSET, 'base64');
    encrypted += cipher.final('base64');

    console.log('[EncryptionUtility] encrypt output:', encrypted);
    return encrypted;
  }

  static decrypt(key, encryptedText, iv) {
    console.log('[EncryptionUtility] decrypt key length:', key ? key.length : 'null/undefined');
    console.log('[EncryptionUtility] decrypt iv length:', iv ? iv.length : 'null/undefined');

    if (!key || key.length !== 16) {
      throw new Error('AES-128 key must be 16 characters');
    }
    if (!iv || iv.length !== 16) {
      throw new Error('IV must be 16 characters');
    }

    console.log('[EncryptionUtility] decrypt input:', encryptedText);

    const decipher = crypto.createDecipheriv(
      this.AES_ALGORITHM,
      Buffer.from(key, this.CHARSET),
      Buffer.from(iv, this.CHARSET)
    );

    // Java uses ISO10126Padding: random bytes fill, only last byte = pad length.
    // Node's default PKCS7 unpadding validates ALL pad bytes, so it rejects ISO10126.
    // Disable auto-padding and strip manually instead.
    decipher.setAutoPadding(false);

    let decrypted = decipher.update(encryptedText, 'base64');
    decrypted = Buffer.concat([decrypted, decipher.final()]);

    const padLength = decrypted[decrypted.length - 1];
    const unpadded = decrypted.slice(0, decrypted.length - padLength);

    const result = unpadded.toString(this.CHARSET);
    console.log('[EncryptionUtility] decrypt output:', result);
    return result;
  }
}

module.exports = EncryptionUtility;
