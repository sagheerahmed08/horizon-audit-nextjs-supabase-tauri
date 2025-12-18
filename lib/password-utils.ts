import { pbkdf2Async } from "@noble/hashes/pbkdf2"
import { sha256 as nobleSha256 } from "@noble/hashes/sha256"

const textEncoder = new TextEncoder()

function bytesToHex(bytes: Uint8Array) {
  let hex = ""
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, "0")
  }
  return hex
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = ""
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToBytes(encoded: string) {
  const binary = atob(encoded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function getCrypto() {
  if (typeof globalThis !== "undefined" && globalThis.crypto) {
    return globalThis.crypto
  }
  return undefined
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const { buffer, byteOffset, byteLength } = bytes
  if (buffer instanceof ArrayBuffer) {
    if (byteOffset === 0 && byteLength === buffer.byteLength) {
      return buffer
    }
    return buffer.slice(byteOffset, byteOffset + byteLength)
  }
  const copy = new Uint8Array(byteLength)
  copy.set(bytes)
  return copy.buffer
}

async function derivePbkdf2(passwordData: Uint8Array, saltArray: Uint8Array) {
  const cryptoObj = getCrypto()
  const subtle = cryptoObj?.subtle
  if (subtle && typeof subtle.importKey === "function") {
    const keyMaterial = await subtle.importKey("raw", toArrayBuffer(passwordData), "PBKDF2", false, ["deriveBits"])
    const buffer = await subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: toArrayBuffer(saltArray),
        iterations: 100000,
        hash: "SHA-256",
      },
      keyMaterial,
      256,
    )
    return new Uint8Array(buffer)
  }

  return pbkdf2Async(nobleSha256, passwordData, saltArray, { c: 100000, dkLen: 32 })
}

async function sha256Digest(data: Uint8Array) {
  const cryptoObj = getCrypto()
  const subtle = cryptoObj?.subtle
  if (subtle && typeof subtle.digest === "function") {
    const buffer = await subtle.digest("SHA-256", toArrayBuffer(data))
    return new Uint8Array(buffer)
  }
  return nobleSha256(data)
}

function generateSalt(bytes: number) {
  const cryptoObj = getCrypto()
  if (cryptoObj?.getRandomValues) {
    return cryptoObj.getRandomValues(new Uint8Array(bytes))
  }
  const fallback = new Uint8Array(bytes)
  for (let i = 0; i < bytes; i += 1) {
    fallback[i] = Math.floor(Math.random() * 256)
  }
  return fallback
}

export type PasswordCheckResult =
  | { ok: true; userId: number; username: string; role: "founder" | "staff" | "cashier" | "intern" }
  | { ok: false; message: string }

export async function hashPasswordWithPBKDF2(password: string, salt?: string) {
  const passwordData = textEncoder.encode(password)
  const saltArray = salt ? base64ToBytes(salt) : generateSalt(16)

  const derived = await derivePbkdf2(passwordData, saltArray)

  const hash = bytesToHex(derived)

  const saltBase64 = bytesToBase64(saltArray)

  return { hash, salt: saltBase64 }
}

export async function verifyPassword(rawPassword: string, storedHash: string) {
  if (!storedHash) return false
  const pieces = storedHash.split(":")
  if (pieces.length === 2) {
    const [hash, salt] = pieces
    const { hash: attempted } = await hashPasswordWithPBKDF2(rawPassword, salt)
    return attempted === hash
  }

  const encoded = textEncoder.encode(rawPassword)
  const digest = await sha256Digest(encoded)
  const attempt = bytesToHex(digest)
  return attempt === storedHash
}

export async function updateUserPassword(newPassword: string) {
  const { hash, salt } = await hashPasswordWithPBKDF2(newPassword)
  return { hash, salt }
}

