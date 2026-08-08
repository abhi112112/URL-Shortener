/**
 * ============================================================================
 * BASE62 ENCODING & DECODING UTILITY
 * ============================================================================
 * 
 * INTERVIEW EXPLANATION:
 * ----------------------
 * Q: How does Base62 work and why is it preferred over Base64 or MD5/UUID hash strings?
 * 
 * 1. Why Base62?
 *    - Base62 uses [0-9] (10) + [a-z] (26) + [A-Z] (26) = 62 alphanumeric characters.
 *    - Unlike Base64, Base62 omits non-alphanumeric special characters like '+' and '/'
 *      which require percent-encoding in HTTP URLs (e.g. '+' becomes '%2B').
 * 
 * 2. Why Base62-from-Auto-Increment-ID vs Random Hash String Generation?
 *    - Random String Generation (e.g., nanoid or MD5 hash slice):
 *      - Subject to the Birthday Paradox (hash collisions).
 *      - Requires checking the database on every write (SELECT short_code FROM urls WHERE ...).
 *      - If a collision occurs, requires retry loops (O(1) to O(N) database calls).
 *    - Base62 Bijective Integer Conversion:
 *      - Guaranteed 1-to-1 deterministic mathematical bijection (ID <-> ShortCode).
 *      - Insert into DB first -> Get unique auto-increment integer ID (e.g. 1000000).
 *      - Convert 1000000 -> Base62 string ("1c4G").
 *      - ZERO risk of collisions. ZERO retry loops. Guaranteed unique!
 * 
 * 3. Scalability:
 *    - 6-character Base62 string (62^6)  = 56,800,235,584 (56.8 Billion unique URLs).
 *    - 7-character Base62 string (62^7)  = 3,521,614,606,208 (3.5 Trillion unique URLs).
 * ============================================================================
 */

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BASE = ALPHABET.length; // 62

/**
 * Encodes a positive integer ID (Base 10) into a Base62 string.
 * @param {number|bigint} numericId - Auto-increment primary key ID from database
 * @returns {string} - Base62 encoded short code
 */
function encode(numericId) {
    let num = typeof numericId === 'bigint' ? numericId : BigInt(numericId);
    
    if (num === 0n) return ALPHABET[0];
    
    let result = '';
    const baseBig = BigInt(BASE);

    while (num > 0n) {
        const remainder = Number(num % baseBig);
        result = ALPHABET[remainder] + result; // Prepend character
        num = num / baseBig; // Integer division
    }

    return result;
}

/**
 * Decodes a Base62 string back into its original positive integer ID.
 * @param {string} shortCode - Base62 encoded short code
 * @returns {bigint} - Original auto-increment integer ID
 */
function decode(shortCode) {
    let id = 0n;
    const baseBig = BigInt(BASE);

    for (let i = 0; i < shortCode.length; i++) {
        const char = shortCode[i];
        const charIndex = ALPHABET.indexOf(char);
        
        if (charIndex === -1) {
            throw new Error(`Invalid Base62 character '${char}' in short code '${shortCode}'.`);
        }

        id = id * baseBig + BigInt(charIndex);
    }

    return id;
}

module.exports = {
    encode,
    decode,
    ALPHABET
};
