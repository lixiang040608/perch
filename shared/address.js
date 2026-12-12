const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

export function isAddress(value) {
  if (typeof value !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return false
  let number = 0n
  for (const letter of value) number = number * 58n + BigInt(alphabet.indexOf(letter))
  const significantBytes = number ? Math.ceil(number.toString(2).length / 8) : 0
  return significantBytes + value.match(/^1*/)[0].length === 32
}
