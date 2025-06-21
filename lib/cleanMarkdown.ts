function cleanForTTS(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s*[-*+] \[[ xX]\] /gm, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\|.*\|$/gm, "")
    .replace(/^(-{3,}|_{3,}|\*{3,})$/gm, "")
    .replace(/<[^>]+>/g, "")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/\n{2,}/g, "\n")
    .replace(/[|]/g, "")
    .replace(/^\s+|\s+$/g, "")
    .replace(/!\[.*?\]/g, "")
    .replace(/\[.*?\]/g, "")
    .replace(/`/g, "");
}

export default cleanForTTS;
