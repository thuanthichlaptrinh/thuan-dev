/**
 * Đưa về chữ thường không dấu để tìm kiếm. Với chuỗi NFC, kết quả dài bằng chuỗi gốc,
 * nên vị trí tìm được trong bản không dấu dùng lại được cho bản có dấu.
 */
export function fold(text: string): string {
  return text
    .replace(/[^\x00-\x7f]/g, (char) => {
      if (char === 'đ' || char === 'Đ') return 'd';
      const plain = char.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      return plain.length === 1 ? plain : char;
    })
    .replace(/[A-Z]/g, (char) => char.toLowerCase());
}
