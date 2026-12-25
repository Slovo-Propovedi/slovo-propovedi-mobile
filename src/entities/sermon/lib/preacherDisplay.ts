const splitArtist = (artist: string): string[] => artist.trim().split(/\s+/).filter(Boolean)

/**
 * Короткая подпись проповедника для списков: фамилия как в источнике и до двух
 * инициалов имени и отчества. У одной инициалы точка остаётся («Иванов И.»),
 * у двух — точка после последней опускается («Вовк А.А»). Однословное имя
 * («Мадонна») возвращается как есть, пустая строка и пробелы — пустая строка.
 * @param artist - Строка проповедника свободного формата, например «Вовк Андрей Александрович».
 */
export const getPreacherShortName = (artist: string): string => {
  const tokens = splitArtist(artist)
  if (tokens.length === 0) return ''

  const [surname, ...rest] = tokens
  const initials = rest.slice(0, 2).map(token => token.charAt(0))

  if (initials.length === 0) return surname
  if (initials.length === 1) return `${surname} ${initials[0]}.`

  return `${surname} ${initials[0]}.${initials[1]}`
}

/**
 * Инициалы проповедника без точек, до двух: первые буквы имени и отчества
 * («Вовк Андрей Александрович» → «АА»). Для одного слова берётся его первая
 * буква («Мадонна» → «М»); пустая строка и пробелы дают пустую строку.
 * Регистр символов сохраняется как в источнике.
 * @param artist - Строка проповедника свободного формата.
 */
export const getPreacherInitials = (artist: string): string => {
  const tokens = splitArtist(artist)
  if (tokens.length === 0) return ''

  if (tokens.length === 1) return tokens[0].charAt(0)

  return tokens
    .slice(1, 3)
    .map(token => token.charAt(0))
    .join('')
}
