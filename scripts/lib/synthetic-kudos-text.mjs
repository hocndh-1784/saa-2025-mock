// Text of the seeded kudos. Every sentence is made up and names nobody, so a
// card never carries a sender or receiver by its text.
const sentences = [
  "Cảm ơn bạn đã hỗ trợ nhóm trong đợt kiểm thử vừa rồi.",
  "Bạn luôn sẵn sàng chia sẻ kinh nghiệm với mọi người.",
  "Nhờ bạn mà buổi demo đã diễn ra suôn sẻ.",
  "Tinh thần trách nhiệm của bạn là tấm gương cho cả nhóm.",
  "Bạn đã tìm ra cách làm gọn hơn cho một việc tưởng như rất rối.",
  "Cảm ơn vì đã kiên nhẫn giải thích từng bước cho người mới.",
  "Bạn giữ cho cả nhóm bình tĩnh khi hạn chót đến gần.",
  "Một lời cảm ơn dành cho những việc nhỏ mà bạn làm mỗi ngày.",
];

const threeDigits = (value) => String(value).padStart(3, "0");

/**
 * @param {number} kudoNumber
 * @param {number} lineCount
 * @returns {string[]} the lines of one synthetic kudos, the first one numbered
 */
export function kudosBodyLines(kudoNumber, lineCount) {
  return Array.from({ length: lineCount }, (_, line) => {
    const sentence = sentences[(kudoNumber + line) % sentences.length];
    return line === 0 ? `Lời cảm ơn mẫu số ${threeDigits(kudoNumber)}. ${sentence}` : sentence;
  });
}

/**
 * The rich-text form of the same lines: one paragraph per line.
 *
 * @param {string[]} lines
 */
export function kudosBodyJson(lines) {
  return {
    type: "doc",
    content: lines.map((line) => ({ type: "paragraph", content: [{ type: "text", text: line }] })),
  };
}

/**
 * @param {number} kudoNumber
 * @returns {string | null} two kudos in three carry a title
 */
export function kudosTitle(kudoNumber) {
  return kudoNumber % 3 === 0 ? null : `Lời cảm ơn mẫu ${threeDigits(kudoNumber)}`;
}
